import { describe, it, expect, beforeAll } from "vitest";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import PostMeta from "../PostMeta.astro";
import PostTags from "../PostTags.astro";

let container;

beforeAll(async () => {
	container = await AstroContainer.create();
});

const post = (categories) => ({
	content: "<p>Some words here</p>",
	date: "2019-10-17T15:52:14",
	dateGmt: "2019-10-17T13:52:14",
	categories: { nodes: categories },
});

describe("PostMeta.astro", () => {
	it("links each category to its archive", async () => {
		const html = await container.renderToString(PostMeta, {
			props: { post: post([{ name: "CLDT", uri: "/cldt/" }]) },
		});
		expect(html).toMatch(/<a href="\/cldt\/"[^>]*>\s*CLDT\s*<\/a>/);
	});

	it("leaves out Uncategorized", async () => {
		const html = await container.renderToString(PostMeta, {
			props: {
				post: post([{ name: "Uncategorized", uri: "/uncategorized/" }]),
			},
		});
		expect(html).not.toContain("Uncategorized");
	});

	it("marks the timestamp as UTC", async () => {
		const html = await container.renderToString(PostMeta, {
			props: { post: post([]) },
		});
		expect(html).toContain('datetime="2019-10-17T13:52:14Z"');
	});
});

describe("PostTags.astro", () => {
	it("links each tag to its archive", async () => {
		const html = await container.renderToString(PostTags, {
			props: { tags: [{ name: "alkemija", uri: "/tag/alkemija/" }] },
		});
		expect(html).toContain('href="/tag/alkemija/"');
		expect(html).toContain('rel="tag"');
	});

	it("renders nothing for a post without tags", async () => {
		const html = await container.renderToString(PostTags, {
			props: { tags: [] },
		});
		expect(html).not.toContain("<ul");
	});
});
