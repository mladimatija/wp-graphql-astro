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

/** One page of a root connection, as WPGraphQL returns it */
function connectionPage(field, nodes, endCursor = null) {
	return mockResponse({
		json: () =>
			Promise.resolve({
				data: {
					[field]: {
						nodes,
						pageInfo: { hasNextPage: endCursor !== null, endCursor },
					},
				},
			}),
	});
}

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

	it("getAllUris lists posts, pages and the terms posts are in, with trimmed URIs", async () => {
		const fetchMock = global.fetch;
		const uncategorized = {
			slug: "uncategorized",
			uri: "/uncategorized/",
			ancestors: null,
		};
		// Posts (two pages, to prove the cursor is followed)
		fetchMock.mockResolvedValueOnce(
			connectionPage(
				"posts",
				[
					{
						uri: "/hello-world/",
						categories: { nodes: [uncategorized] },
						tags: { nodes: [{ slug: "tech", uri: "/tag/tech/" }] },
					},
				],
				"cursor-1",
			),
		);
		fetchMock.mockResolvedValueOnce(
			connectionPage("posts", [
				{
					uri: "/second-post/",
					categories: { nodes: [uncategorized] },
					tags: {
						nodes: [
							{ slug: "tech", uri: "/tag/tech/" },
							{ slug: "astro", uri: "/tag/astro/" },
						],
					},
				},
			]),
		);
		fetchMock.mockResolvedValueOnce(
			connectionPage("pages", [{ uri: "/about/" }]),
		);

		const result = await settle(apiModule.getAllUris());

		// URIs are trimmed (no leading/trailing slashes), and a term is listed
		// once however many posts are in it
		expect(result.map((r) => r.params.uri).sort()).toEqual([
			"about",
			"hello-world",
			"second-post",
			"tag/astro",
			"tag/tech",
			"uncategorized",
		]);

		// The second posts request carries the cursor from the first
		const postsSecondPage = JSON.parse(fetchMock.mock.calls[1][1].body);
		expect(postsSecondPage.variables).toEqual({ after: "cursor-1" });
		// A post's tags stop at 10 unless more are asked for
		expect(postsSecondPage.query).toContain("tags(first: 100)");
	});

	it("getTopLevelTaxonomies lists the terms posts are in, with each category's parents", async () => {
		global.fetch.mockResolvedValueOnce(
			connectionPage("posts", [
				{
					uri: "/shibuya/",
					categories: {
						nodes: [
							{
								slug: "japan",
								uri: "/travel/japan/",
								ancestors: { nodes: [{ slug: "travel", uri: "/travel/" }] },
							},
						],
					},
					tags: { nodes: [{ slug: "hiking", uri: "/tag/hiking/" }] },
				},
			]),
		);

		const terms = await settle(apiModule.getTopLevelTaxonomies());

		expect(terms).toEqual([
			{ slug: "japan", uri: "/travel/japan/", typename: "Category" },
			{ slug: "travel", uri: "/travel/", typename: "Category" },
			{ slug: "hiking", uri: "/tag/hiking/", typename: "Tag" },
		]);
	});

	it("getPosts leaves out a category by its id, and nothing for an unknown slug", async () => {
		const fetchMock = global.fetch;
		const json = (data) =>
			mockResponse({ json: () => Promise.resolve({ data }) });
		const posts = { edges: [], pageInfo: { total: 0, hasNextPage: false } };
		fetchMock
			.mockResolvedValueOnce(json({ category: { databaseId: 268 } }))
			.mockResolvedValueOnce(json({ posts }))
			.mockResolvedValueOnce(json({ category: null }))
			.mockResolvedValueOnce(json({ posts }));

		await settle(apiModule.getPosts(10, 1, "cldt"));
		await settle(apiModule.getPosts(10, 1, "no-such-category"));

		const variables = (call) =>
			JSON.parse(fetchMock.mock.calls[call][1].body).variables;
		expect(variables(1).without).toEqual([268]);
		expect(variables(3).without).toEqual([]);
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
