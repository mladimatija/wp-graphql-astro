import type { APIRoute } from "astro";
// A `?raw` import needs the real file name
// eslint-disable-next-line import/extensions
import source from "../service-worker.js?raw";

/**
 * Serves src/service-worker.js at the site root (a service worker can only
 * control pages at or below its own path), prerendered at build time.
 *
 * The cache prefix comes from the site's hostname and the version from the
 * build time, so every deploy starts with fresh caches and the worker deletes
 * the ones it left behind.
 */
export const GET: APIRoute = ({ site }) => {
	const hostname = site?.hostname ?? "site";
	const cachePrefix = hostname
		.replace(/^www\./, "")
		.replace(/[^a-z0-9]+/gi, "-");
	const cacheVersion = new Date()
		.toISOString()
		.replace(/[-:]|\.\d+Z$/g, "")
		.toLowerCase();

	const body = source
		.replace("__CACHE_PREFIX__", cachePrefix)
		.replace("__CACHE_VERSION__", cacheVersion);

	return new Response(body, {
		headers: { "Content-Type": "text/javascript; charset=utf-8" },
	});
};
