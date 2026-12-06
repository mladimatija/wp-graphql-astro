/**
 * Tests for API error paths (response.ok === false, GraphQL errors).
 * Uses real api module with mocked fetch (no vi.mock of ../api).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

function mockResponse(overrides = {}) {
	return {
		ok: true,
		headers: new Headers(),
		json: () => Promise.resolve({}),
		text: () => Promise.resolve(""),
		...overrides,
	};
}

/**
 * Resolves a query that goes through the retry loop without waiting for the
 * real backoff (1s + 2s + 4s per failing request). Needs fake timers.
 */
async function settle(promise) {
	await vi.runAllTimersAsync();
	return promise;
}

const fetchMock = vi.fn();
let apiModule;

beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
});

describe("API error paths", () => {
	beforeEach(async () => {
		vi.stubEnv("WORDPRESS_API_URL", "https://example.com/graphql");
		global.fetch = fetchMock;
		vi.resetModules();
		apiModule = await import("../api");
	});

	afterEach(() => {
		fetchMock.mockReset();
		if (typeof vi.unstubAllEnvs === "function") vi.unstubAllEnvs();
	});

	it("settingsQuery returns fromFallback when response.ok is false (e.g. 500)", async () => {
		// 5xx triggers retries with backoff, so mock all attempts
		fetchMock.mockResolvedValue(
			mockResponse({
				ok: false,
				status: 500,
				statusText: "Internal Server Error",
				text: () => Promise.resolve("Server Error"),
			}),
		);

		const result = await settle(apiModule.settingsQuery());

		expect(result.fromFallback).toBe(true);
		expect(result.data).toBeDefined();
		expect(result.data.generalSettings).toBeDefined();
		expect(result.data.generalSettings.title).toBeDefined();
	});

	it("settingsQuery returns fromFallback when GraphQL response has errors array", async () => {
		fetchMock.mockResolvedValueOnce(
			mockResponse({
				json: () =>
					Promise.resolve({
						data: null,
						errors: [{ message: "GraphQL error" }],
					}),
			}),
		);

		const result = await settle(apiModule.settingsQuery());

		expect(result.fromFallback).toBe(true);
		expect(result.data).toBeDefined();
		expect(result.data.generalSettings).toBeDefined();
	});

	it("navQuery returns fromFallback when response.ok is false", async () => {
		fetchMock.mockResolvedValue(
			mockResponse({
				ok: false,
				status: 503,
				text: () => Promise.resolve("Unavailable"),
			}),
		);

		const result = await settle(apiModule.navQuery());

		expect(result.fromFallback).toBe(true);
		expect(result.data).toBeDefined();
		expect(result.data.menus).toBeDefined();
		expect(Array.isArray(result.data.menus.nodes)).toBe(true);
	});

	it("getNodeByURI returns fallback post when fetch fails", async () => {
		fetchMock.mockResolvedValue(
			mockResponse({
				ok: false,
				status: 500,
				text: () => Promise.resolve("Server Error"),
			}),
		);

		const result = await settle(apiModule.getNodeByURI("/some-post/"));

		expect(result.nodeByUri).toBeDefined();
		expect(result.nodeByUri.__typename).toBe("Post");
		expect(result.nodeByUri.title).toBe("Fallback Post");
		expect(result.nodeByUri.id).toBe("post-fallback");
	});
});

describe("API failures in a production build", () => {
	beforeEach(async () => {
		vi.stubEnv("WORDPRESS_API_URL", "https://example.com/graphql");
		vi.stubEnv("PROD", true);
		global.fetch = fetchMock;
		// A GraphQL error is not retried, so these tests don't wait on backoff
		fetchMock.mockResolvedValue(
			mockResponse({
				json: () =>
					Promise.resolve({ data: null, errors: [{ message: "boom" }] }),
			}),
		);
		vi.resetModules();
		apiModule = await import("../api");
	});

	afterEach(() => {
		fetchMock.mockReset();
		vi.unstubAllEnvs();
	});

	it.each([
		["settingsQuery", () => apiModule.settingsQuery()],
		["navQuery", () => apiModule.navQuery()],
		["getPosts", () => apiModule.getPosts()],
		["getNodeByURI", () => apiModule.getNodeByURI("/hello/")],
		["getTopLevelTaxonomies", () => apiModule.getTopLevelTaxonomies()],
		["getAllUris", () => apiModule.getAllUris()],
	])("%s throws instead of returning placeholder data", async (_name, call) => {
		await expect(call()).rejects.toThrow(/aborting instead of building/);
	});
});

describe("production build with ALLOW_PLACEHOLDER_CONTENT", () => {
	afterEach(() => {
		fetchMock.mockReset();
		vi.unstubAllEnvs();
	});

	it("returns the fallback instead of throwing", async () => {
		vi.stubEnv("WORDPRESS_API_URL", "");
		vi.stubEnv("PROD", true);
		vi.stubEnv("ALLOW_PLACEHOLDER_CONTENT", "true");
		global.fetch = fetchMock;
		fetchMock.mockRejectedValue(new TypeError("Failed to parse URL from "));
		vi.resetModules();
		apiModule = await import("../api");

		const result = await settle(apiModule.settingsQuery());

		expect(result.fromFallback).toBe(true);
	});
});

describe("getAllUris integration (mocked fetch)", () => {
	beforeEach(async () => {
		vi.stubEnv("WORDPRESS_API_URL", "https://example.com/graphql");
		global.fetch = vi.fn();
		vi.resetModules();
		apiModule = await import("../api");
	});

	afterEach(() => {
		if (typeof vi.unstubAllEnvs === "function") vi.unstubAllEnvs();
	});

	it("getAllUris merges categories, tags, posts, pages and trims URIs", async () => {
		const fetchMock = global.fetch;
		// Categories (one page, hasNextPage false)
		fetchMock.mockResolvedValueOnce(
			mockResponse({
				json: () =>
					Promise.resolve({
						data: {
							categories: {
								nodes: [{ uri: "/uncategorized/" }],
								pageInfo: { hasNextPage: false, endCursor: null },
							},
						},
					}),
			}),
		);
		// Tags (two pages, to prove the cursor is followed)
		fetchMock.mockResolvedValueOnce(
			mockResponse({
				json: () =>
					Promise.resolve({
						data: {
							tags: {
								nodes: [{ uri: "/tag/tech/" }],
								pageInfo: { hasNextPage: true, endCursor: "cursor-1" },
							},
						},
					}),
			}),
		);
		fetchMock.mockResolvedValueOnce(
			mockResponse({
				json: () =>
					Promise.resolve({
						data: {
							tags: {
								nodes: [{ uri: "/tag/astro/" }],
								pageInfo: { hasNextPage: false, endCursor: null },
							},
						},
					}),
			}),
		);
		// Posts (one page, hasNextPage false)
		fetchMock.mockResolvedValueOnce(
			mockResponse({
				json: () =>
					Promise.resolve({
						data: {
							posts: {
								nodes: [{ uri: "/hello-world/" }],
								pageInfo: { hasNextPage: false, endCursor: null },
							},
						},
					}),
			}),
		);
		// Pages (one page, hasNextPage false)
		fetchMock.mockResolvedValueOnce(
			mockResponse({
				json: () =>
					Promise.resolve({
						data: {
							pages: {
								nodes: [{ uri: "/about/" }],
								pageInfo: { hasNextPage: false, endCursor: null },
							},
						},
					}),
			}),
		);

		const result = await settle(apiModule.getAllUris());

		expect(Array.isArray(result)).toBe(true);
		expect(result.length).toBe(5);
		// URIs are trimmed (no leading/trailing slashes)
		const uris = result.map((r) => r.params.uri);
		expect(uris).toContain("tag/tech");
		expect(uris).toContain("tag/astro");
		expect(uris).toContain("uncategorized");

		// The second tags request carries the cursor from the first
		const tagsSecondPage = JSON.parse(fetchMock.mock.calls[2][1].body);
		expect(tagsSecondPage.variables).toEqual({ after: "cursor-1" });
		// Empty terms are excluded so no empty archive pages are built
		expect(tagsSecondPage.query).toContain("hideEmpty: true");
		expect(uris).toContain("hello-world");
		expect(uris).toContain("about");
	});

	it("getAllUris returns fallback array when fetch fails", async () => {
		const fetchMock = global.fetch;
		fetchMock.mockResolvedValue(
			mockResponse({
				ok: false,
				status: 500,
				text: () => Promise.resolve("Server Error"),
			}),
		);

		const result = await settle(apiModule.getAllUris());

		expect(Array.isArray(result)).toBe(true);
		expect(result.length).toBe(5);
		const uris = result.map((r) => r.params.uri);
		expect(uris).toContain("example-post-1");
		expect(uris).toContain("example-post-2");
		expect(uris).toContain("about");
		expect(uris).toContain("contact");
		expect(uris).toContain("category/sample");
	});
});
