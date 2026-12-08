import { describe, it, expect, beforeAll } from "vitest";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import SiteHeader from "../SiteHeader.astro";

const menu = (items) => ({
	menus: { nodes: [{ name: "Primary", menuItems: { nodes: items } }] },
});
const nav = menu([
	{ uri: "/projects/", url: "/projects/", order: 1, label: "Projects" },
	{ uri: "/writing/", url: "/writing/", order: 2, label: "Writing" },
	{ uri: "/about/", url: "/about/", order: 3, label: "About" },
	{ uri: "/contact/", url: "/contact/", order: 4, label: "Contact" },
]);

let container;
const renderAt = (path, props = { nav }) =>
	container.renderToString(SiteHeader, {
		props: { siteName: "Test Site", ...props },
		request: new Request(`https://example.com${path}`),
	});

beforeAll(async () => {
	container = await AstroContainer.create();
});

describe("SiteHeader.astro", () => {
	it("lists the menu it is given, in order", async () => {
		const html = await renderAt("/");
		const labels = [...html.matchAll(/<a href="[^"]+"[^>]*>\s*(\w+)\s*<\/a>/g)]
			.map((match) => match[1])
			.filter((label) => label !== "Test");
		expect(labels).toEqual(["Projects", "Writing", "About", "Contact"]);
	});

	it("marks the name as the current page on the homepage only", async () => {
		expect(await renderAt("/")).toMatch(
			/class="brand"[^>]*aria-current="page"/,
		);
		expect(await renderAt("/about/")).not.toMatch(
			/class="brand"[^>]*aria-current/,
		);
	});

	it("marks the link of the page being viewed", async () => {
		const html = await renderAt("/about/");
		expect(html).toMatch(/<a href="\/about\/" aria-current="page"/);
		expect(html).not.toMatch(/<a href="\/projects\/" aria-current/);
	});

	it("marks the section for a deeper page, without calling it the page", async () => {
		const html = await renderAt("/writing/page/3/");
		expect(html).toMatch(/<a href="\/writing\/" aria-current="true"/);
	});

	it("matches a path without its trailing slash", async () => {
		expect(await renderAt("/contact")).toMatch(
			/<a href="\/contact\/" aria-current="page"/,
		);
	});

	it("does not treat a link home as the section of every page", async () => {
		const html = await renderAt("/about/", {
			nav: menu([{ uri: "/", url: "/", order: 1, label: "Home" }]),
		});
		expect(html).not.toMatch(/<a href="\/" aria-current[^>]*>\s*Home/);
	});

	it("accepts a full URL from WordPress as a menu address", async () => {
		const html = await renderAt("/about/", {
			nav: menu([
				{
					uri: "https://wp.example.com/about",
					url: "https://wp.example.com/about",
					order: 1,
					label: "About",
				},
			]),
		});
		expect(html).toMatch(/<a href="\/about\/" aria-current="page"/);
	});

	it("colours a menu item by the page it opens, not by its position", async () => {
		const html = await renderAt("/", {
			nav: menu([
				{ uri: "/contact/", url: "/contact/", order: 1, label: "Contact" },
				{ uri: "/writing/", url: "/writing/", order: 2, label: "Writing" },
				{ uri: "/elsewhere/", url: "/elsewhere/", order: 3, label: "Other" },
			]),
		});
		expect(html).toMatch(/<li class="tone-violet"><a href="\/contact\/"/);
		expect(html).toMatch(/<li class="tone-orange"><a href="\/writing\/"/);
		expect(html).toMatch(/<li class="tone-green"><a href="\/elsewhere\/"/);
	});

	it("leaves the heading to the page", async () => {
		expect(await renderAt("/")).not.toContain("<h1");
	});
});
