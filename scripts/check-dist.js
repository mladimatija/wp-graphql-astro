#!/usr/bin/env node
/**
 * Smoke test for the built site: run after `npm run build`.
 *
 * Unit tests cannot see problems that only exist in the generated output - a
 * pagination link to a page that was never built, an archive rendered twice
 * under two URLs, a template that emits a second <h1>. This walks `dist/` and
 * fails on:
 *
 *   - internal links and local images in the site chrome that point at nothing
 *   - pages without exactly one <h1> and one <main>
 *   - two pages sharing a <title> and the same content (duplicate routes)
 *   - sitemap entries with no page behind them
 *
 * Links inside post bodies are written in WordPress, not in this repo, so a
 * broken one is reported as a warning and does not fail the build.
 */

import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

const distDir = path.resolve(process.argv[2] ?? "dist");

/** Standalone documents that do not use the site layout. */
const LAYOUT_EXEMPT = new Set(["offline/index.html"]);

if (!fs.existsSync(distDir)) {
	console.error(
		`error: ${distDir} does not exist - run \`npm run build\` first.`,
	);
	process.exit(1);
}

/** @returns {string[]} Every .html file under `dir`, relative to dist. */
function htmlFiles(dir) {
	return fs
		.readdirSync(dir, { recursive: true })
		.filter((file) => file.endsWith(".html"))
		.map((file) => file.split(path.sep).join("/"));
}

/** Does a site-relative URL path resolve to a file in dist? */
function resolves(urlPath) {
	const clean = decodeURIComponent(urlPath.split(/[?#]/)[0]);
	const target = path.join(distDir, clean);
	if (!target.startsWith(distDir)) return false;
	if (fs.existsSync(target) && fs.statSync(target).isFile()) return true;
	return fs.existsSync(path.join(target, "index.html"));
}

/** Routes that only exist on the deployed site (server function, Netlify) */
const isRuntimeRoute = (href) => href.startsWith("/api/");

const count = (html, pattern) => (html.match(pattern) ?? []).length;

const errors = [];
const warnings = [];
const fingerprints = new Map();

const pages = htmlFiles(distDir);

for (const page of pages) {
	const html = fs.readFileSync(path.join(distDir, page), "utf8");

	// Split off the WordPress-authored body so its links are judged separately
	const bodyStart = html.indexOf('class="post-content-body"');
	const bodyEnd =
		bodyStart === -1
			? -1
			: Math.min(
					...["post-separator", "</article>"]
						.map((marker) => html.indexOf(marker, bodyStart))
						.filter((index) => index !== -1),
				);
	const content = bodyStart === -1 ? "" : html.slice(bodyStart, bodyEnd);
	const chrome =
		bodyStart === -1 ? html : html.slice(0, bodyStart) + html.slice(bodyEnd);

	const linksIn = (source) =>
		[...source.matchAll(/<a\s[^>]*?href="(\/[^"/][^"]*|\/)"/g)].map(
			(match) => match[1],
		);

	for (const href of new Set(linksIn(chrome))) {
		if (!isRuntimeRoute(href) && !resolves(href)) {
			errors.push(`${page}: link to ${href} points at nothing`);
		}
	}
	const localImages = [...chrome.matchAll(/<img\s[^>]*?src="(\/[^"/][^"]*)"/g)];
	for (const src of new Set(localImages.map((match) => match[1]))) {
		if (!resolves(src)) errors.push(`${page}: image ${src} does not exist`);
	}
	for (const href of new Set(linksIn(content))) {
		if (!isRuntimeRoute(href) && !resolves(href)) {
			warnings.push(
				`${page}: post content links to ${href}, which is not built`,
			);
		}
	}

	if (LAYOUT_EXEMPT.has(page)) continue;

	const h1 = count(chrome, /<h1[\s>]/g);
	if (h1 !== 1) errors.push(`${page}: expected one <h1>, found ${h1}`);
	const contentH1 = count(content, /<h1[\s>]/g);
	if (contentH1 > 0) {
		warnings.push(
			`${page}: post content has ${contentH1} <h1> of its own, next to the page title`,
		);
	}
	const main = count(html, /<main[\s>]/g);
	if (main !== 1) errors.push(`${page}: expected one <main>, found ${main}`);

	// Same title and same main content under two URLs means a duplicate route
	const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
	if (!title.trim()) errors.push(`${page}: empty <title>`);
	const mainHtml = html.match(/<main[\s>][\s\S]*<\/main>/)?.[0] ?? "";
	const fingerprint = createHash("sha1")
		.update(title)
		// Astro scopes view-transition names per route, so ignore them
		.update(mainHtml.replace(/astro-[a-z0-9]+-\d+/g, ""))
		.digest("hex");
	const twin = fingerprints.get(fingerprint);
	if (twin) errors.push(`${page}: same title and content as ${twin}`);
	else fingerprints.set(fingerprint, page);
}

for (const sitemap of fs
	.readdirSync(distDir)
	.filter((file) => /^sitemap-\d+\.xml$/.test(file))) {
	const xml = fs.readFileSync(path.join(distDir, sitemap), "utf8");
	for (const [, loc] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
		const { pathname } = new URL(loc);
		if (!resolves(pathname)) {
			errors.push(`${sitemap}: ${pathname} is listed but was not built`);
		}
	}
}

for (const warning of warnings) console.warn(`warning: ${warning}`);
for (const error of errors) console.error(`error: ${error}`);

console.log(
	`\nChecked ${pages.length} pages: ${errors.length} error(s), ${warnings.length} warning(s).`,
);
process.exit(errors.length > 0 ? 1 : 0);
