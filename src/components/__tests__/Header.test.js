import { describe, it, expect, beforeAll } from "vitest";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import Header from "../Header.astro";

const settings = {
	generalSettings: {
		title: "Test Site",
		url: "https://example.com",
		description: "A site",
	},
	allSettings: { readingSettingsPostsPerPage: 5 },
};
const nav = { menus: { nodes: [] } };

let container;
const renderAt = (path, props = {}) =>
	container.renderToString(Header, {
		props: { settings, nav, ...props },
		request: new Request(`https://example.com${path}`),
	});

beforeAll(async () => {
	container = await AstroContainer.create();
});

describe("Header.astro", () => {
	it.each(["/", "/page/2/", "/page/14"])(
		"treats %s as the homepage listing",
		async (path) => {
			const html = await renderAt(path);
			expect(html).toContain("header-description");
			expect(html).toMatch(/<h1[^>]*>\s*<a href="\/"/);
			expect(html).not.toContain("header-site-name");
		},
	);

	it.each(["/cldt/", "/cldt/page/2/", "/tag/astro/page/3/"])(
		"shows the site name, not the homepage intro, on %s",
		async (path) => {
			const html = await renderAt(path);
			expect(html).not.toContain("header-description");
			expect(html).toContain("header-site-name");
			// Archive pages render their own <h1>
			expect(html).not.toContain("<h1");
		},
	);

	it("leaves the heading to the post on single pages", async () => {
		const html = await renderAt("/some-post/", { isSinglePost: true });
		expect(html).not.toContain("<h1");
		expect(html).not.toContain("header-site-name");
	});
});
