import "dotenv/config";
import { defineConfig, fontProviders } from "astro/config";
import sitemap from "@astrojs/sitemap";
import react from "@astrojs/react";
import netlify from "@astrojs/netlify";
import tailwindcss from "@tailwindcss/vite";

// https://astro.build/config
// Fallback for CI when PUBLIC_SITE_URL is not set (e.g. forks, PRs)
const siteUrl = process.env.PUBLIC_SITE_URL || "https://example.com";
export default defineConfig({
	site: siteUrl,
	output: "static", // Changed from server to static for build-time rendering
	integrations: [
		react(),
		sitemap({
			filter: (page) => !page.includes("/success") && !page.includes("/404"),
		}),
	],
	vite: {
		plugins: [tailwindcss()],
		build: {
			chunkSizeWarningLimit: 1000,
		},
		// Optimize CSS
		dev: {
			sourcemap: {
				css: true,
			},
		},
	},
	// Downloaded at build time and served from this site, so pages need no
	// render-blocking request to Google Fonts. Both are variable fonts, so one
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

	// Add Netlify adapter for all environments
	adapter: netlify(),
});
