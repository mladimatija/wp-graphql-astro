import { defineConfig, fontProviders } from "astro/config";
import sitemap from "@astrojs/sitemap";
import netlify from "@astrojs/netlify";

// Astro loads .env for the app, but not for this file. Node can read it itself;
// in CI and on Netlify there is no .env and the real environment is used.
try {
	process.loadEnvFile();
} catch {
	// No .env file
}

// https://astro.build/config
// Fallback for CI when PUBLIC_SITE_URL is not set (e.g. forks, PRs)
const siteUrl = process.env.PUBLIC_SITE_URL || "https://example.com";
export default defineConfig({
	site: siteUrl,
	output: "static", // Changed from server to static for build-time rendering
	integrations: [
		sitemap({
			filter: (page) =>
				!["/success", "/404", "/offline"].some((path) => page.includes(path)),
		}),
	],
	vite: {
		build: {
			chunkSizeWarningLimit: 1000,
		},
		dev: {
			sourcemap: {
				css: true,
			},
		},
	},
	// Downloaded at build time and served from this site, so pages need no
	// render-blocking request to Google Fonts. All three are variable fonts, so one
	// file per style and subset covers the whole weight range. `latin-ext` is
	// needed for Croatian (č, ć, đ, š, ž).
	fonts: [
		{
			provider: fontProviders.google(),
			name: "Open Sans",
			cssVariable: "--font-open-sans",
			weights: ["300 700"],
			styles: ["normal", "italic"],
			subsets: ["latin", "latin-ext"],
			fallbacks: ["-apple-system", "Segoe UI", "Roboto", "Arial", "sans-serif"],
		},
		{
			provider: fontProviders.google(),
			name: "Bricolage Grotesque",
			cssVariable: "--font-bricolage",
			weights: ["400 800"],
			styles: ["normal"],
			subsets: ["latin", "latin-ext"],
			fallbacks: ["Arial", "sans-serif"],
		},
		{
			provider: fontProviders.google(),
			name: "Lora",
			cssVariable: "--font-lora",
			weights: ["400 700"],
			styles: ["normal", "italic"],
			subsets: ["latin", "latin-ext"],
			fallbacks: ["Georgia", "Times New Roman", "serif"],
		},
	],
	image: {
		domains: [],
		remotePatterns: [{ protocol: "https" }],
		service: {
			entrypoint: "astro/assets/services/sharp",
		},
	},

	// Images are resized at build time (sharp) rather than by Netlify's image
	// CDN, so the output is plain files that work on any host and offline.
	adapter: netlify({ imageCDN: false }),
});
