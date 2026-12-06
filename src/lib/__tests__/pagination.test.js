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
		expect(pageUrl("/cldt/", 1)).toBe("/cldt/");
	});

	it("nests later pages under /page/N/", () => {
		expect(pageUrl("/", 2)).toBe("/page/2/");
		expect(pageUrl("/cldt/", 3)).toBe("/cldt/page/3/");
		expect(pageUrl("/tag/astro", 2)).toBe("/tag/astro/page/2/");
	});
});

describe("paginationLinks", () => {
	it("has no prev on the first page", () => {
		expect(paginationLinks("/cldt/", 1, 7)).toEqual({
			prev: null,
			next: "/cldt/page/2/",
		});
	});

	it("links page 2 back to the base path", () => {
		expect(paginationLinks("/", 2, 9)).toEqual({
			prev: "/",
			next: "/page/3/",
		});
	});

	it("has no next on the last page but keeps prev", () => {
		expect(paginationLinks("/cldt/", 7, 7)).toEqual({
			prev: "/cldt/page/6/",
			next: null,
		});
	});
});
