import { describe, it, expect } from "vitest";
import { pageCount, pageUrl, paginationLinks } from "../pagination";

describe("pageCount", () => {
	it("rounds up to whole pages", () => {
		expect(pageCount(31, 5)).toBe(7);
		expect(pageCount(30, 5)).toBe(6);
	});

	it("is never less than 1", () => {
		expect(pageCount(0, 5)).toBe(1);
		expect(pageCount(undefined, 5)).toBe(1);
		expect(pageCount(10, 0)).toBe(1);
	});
});

describe("pageUrl", () => {
	it("puts page 1 at the base path", () => {
		expect(pageUrl("/", 1)).toBe("/");
		expect(pageUrl("/slug/", 1)).toBe("/slug/");
	});

	it("nests later pages under /page/N/", () => {
		expect(pageUrl("/", 2)).toBe("/page/2/");
		expect(pageUrl("/slug/", 3)).toBe("/slug/page/3/");
		expect(pageUrl("/tag/astro", 2)).toBe("/tag/astro/page/2/");
	});
});

describe("paginationLinks", () => {
	it("has no prev on the first page", () => {
		expect(paginationLinks("/slug/", 1, 7)).toEqual({
			prev: null,
			next: "/slug/page/2/",
		});
	});

	it("links page 2 back to the base path", () => {
		expect(paginationLinks("/", 2, 9)).toEqual({
			prev: "/",
			next: "/page/3/",
		});
	});

	it("has no next on the last page but keeps prev", () => {
		expect(paginationLinks("/slug/", 7, 7)).toEqual({
			prev: "/slug/page/6/",
			next: null,
		});
	});
});
