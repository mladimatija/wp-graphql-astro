import { getViteConfig } from "astro/config";

// Astro's own Vite config, so tests can import `.astro` components and
// `astro:*` virtual modules exactly as the build does.
export default getViteConfig({
	test: {
		environment: "node",
		include: ["src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
		coverage: {
			provider: "v8",
			include: ["src/lib/**", "src/pages/api/**", "src/components/**"],
			exclude: ["**/__tests__/**"],
		},
	},
});
