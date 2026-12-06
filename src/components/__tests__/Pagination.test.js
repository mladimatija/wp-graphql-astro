// @vitest-environment node
import { describe, it, expect, beforeAll } from "vitest";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import Pagination from "../Pagination.astro";

let container;
const render = (props) => container.renderToString(Pagination, { props });

beforeAll(async () => {
	container = await AstroContainer.create();
});

describe("Pagination.astro", () => {
	it("renders nothing for a single page", async () => {
		const html = await render({ basePath: "/", currentPage: 1, lastPage: 1 });
		expect(html).not.toContain("pagination");
	});

	it("links the first page forward but not back", async () => {
		const html = await render({ basePath: "/", currentPage: 1, lastPage: 9 });
		expect(html).toContain("Page 1 of 9");
		expect(html).toContain('href="/page/2/"');
		expect(html).not.toContain("Prev");
	});

	it("links the last page back but not forward", async () => {
		const html = await render({
			basePath: "/cldt/",
			currentPage: 7,
			lastPage: 7,
		});
		expect(html).toContain("Page 7 of 7");
		expect(html).toContain('href="/cldt/page/6/"');
		expect(html).not.toContain("Next");
	});
});
