import type { APIRoute } from "astro";
import { settingsQuery } from "../lib/api";
import { getSiteConfig } from "../lib/content";
import { DEFAULT_BG_COLOR, DEFAULT_THEME_COLOR } from "../lib/constants";

/**
 * Web app manifest, prerendered at build time from the WordPress site settings.
 * Being an ordinary page, it shares the API client (auth, retries, cache) with
 * the rest of the build instead of fetching WordPress a second time in a
 * separate script.
 */
export const GET: APIRoute = async () => {
	const { generalSettings } = (await settingsQuery()).data;
	const siteConfig = await getSiteConfig();

	// Home-screen labels have little room: keep the first two words
	const shortName = generalSettings.title.split(/\s+/).slice(0, 2).join(" ");

	const manifest = {
		name: generalSettings.title,
		short_name: shortName,
		description: generalSettings.description,
		lang: siteConfig?.data.lang ?? "en",
		start_url: "/",
		scope: "/",
		display: "standalone",
		orientation: "any",
		background_color: DEFAULT_BG_COLOR,
		theme_color: DEFAULT_THEME_COLOR,
		icons: [
			{ src: "/icon-192.png", sizes: "192x192", type: "image/png" },
			{ src: "/icon-512.png", sizes: "512x512", type: "image/png" },
			{
				src: "/icon-maskable-512.png",
				sizes: "512x512",
				type: "image/png",
				purpose: "maskable",
			},
			{ src: "/favicon.svg", sizes: "any", type: "image/svg+xml" },
		],
	};

	return new Response(JSON.stringify(manifest, null, 2), {
		headers: { "Content-Type": "application/manifest+json" },
	});
};
