/**
 * Service worker: makes visited pages readable offline.
 *
 * Served by src/pages/service-worker.js.ts, which fills in the two placeholders
 * below at build time. Three rules cover every request:
 *
 *   pages             network first, so readers always get the current page when
 *                     online; the last copy, or the offline page, when not
 *   /_astro/ files    cache first; their names contain a content hash, so a
 *                     cached copy can never be stale
 *   other same-origin stale-while-revalidate (images, icons, the manifest)
 *
 * Requests to other origins and to /api/ are left to the browser.
 */

const CACHE_PREFIX = "__CACHE_PREFIX__";
const CACHE_VERSION = "__CACHE_VERSION__";
const PAGES_CACHE = `${CACHE_PREFIX}-pages-${CACHE_VERSION}`;
const ASSETS_CACHE = `${CACHE_PREFIX}-assets-${CACHE_VERSION}`;

const OFFLINE_URL = "/offline/";
const PRECACHE = [OFFLINE_URL, "/logo.svg", "/favicon.svg"];

self.addEventListener("install", (event) => {
	event.waitUntil(
		caches
			.open(ASSETS_CACHE)
			.then((cache) => cache.addAll(PRECACHE))
			.then(() => self.skipWaiting()),
	);
});

// Drop the caches of earlier versions of this worker
self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((names) =>
				Promise.all(
					names
						.filter(
							(name) =>
								name.startsWith(`${CACHE_PREFIX}-`) &&
								name !== PAGES_CACHE &&
								name !== ASSETS_CACHE,
						)
						.map((name) => caches.delete(name)),
				),
			)
			.then(() => self.clients.claim()),
	);
});

/** Store a copy of a successful response without delaying the caller. */
function remember(cacheName, request, response) {
	if (response.ok) {
		const copy = response.clone();
		caches.open(cacheName).then((cache) => cache.put(request, copy));
	}
	return response;
}

async function pageResponse(request) {
	try {
		return remember(PAGES_CACHE, request, await fetch(request));
	} catch {
		return (
			(await caches.match(request)) ??
			(await caches.match(OFFLINE_URL)) ??
			new Response("You are offline.", {
				status: 503,
				headers: { "Content-Type": "text/plain" },
			})
		);
	}
}

async function hashedAssetResponse(request) {
	return (
		(await caches.match(request)) ??
		remember(ASSETS_CACHE, request, await fetch(request))
	);
}

async function staleWhileRevalidate(request) {
	const cached = await caches.match(request);
	const fresh = fetch(request).then((response) =>
		remember(ASSETS_CACHE, request, response),
	);
	if (!cached) return fresh;
	// The refresh happens in the background; a failure there is not an error
	fresh.catch(() => {});
	return cached;
}

self.addEventListener("fetch", (event) => {
	const { request } = event;
	const url = new URL(request.url);

	if (request.method !== "GET" || url.origin !== self.location.origin) return;
	if (url.pathname.startsWith("/api/")) return;

	// Full navigations, and the HTML the client router fetches for soft ones.
	// The router's requests look like any other fetch, but page URLs are the
	// only ones on this site whose last path segment has no file extension.
	const isPage =
		request.mode === "navigate" || !/\.[a-z0-9]+$/i.test(url.pathname);

	if (isPage) {
		event.respondWith(pageResponse(request));
	} else if (url.pathname.startsWith("/_astro/")) {
		event.respondWith(hashedAssetResponse(request));
	} else {
		event.respondWith(staleWhileRevalidate(request));
	}
});
