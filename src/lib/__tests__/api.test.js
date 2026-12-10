/**
 * Tests for the GraphQL client against a mocked fetch: what each query sends,
 * how results are cached, and how transient failures are retried.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

function graphqlResponse(data) {
	return {
		ok: true,
		status: 200,
		headers: new Headers(),
		json: () => Promise.resolve({ data }),
		text: () => Promise.resolve(""),
	};
}

const postsPage = (total = 31) => ({
	posts: {
		edges: [{ node: { id: "1", title: "Post", uri: "/post/" } }],
		pageInfo: { total, hasNextPage: false },
	},
});

const fetchMock = vi.fn();
let api;

/** Body of the nth request, parsed */
const sent = (call = 0) => JSON.parse(fetchMock.mock.calls[call][1].body);

beforeEach(async () => {
	vi.useFakeTimers();
	vi.stubEnv("WORDPRESS_API_URL", "https://example.com/graphql");
	// Never let credentials from a local .env reach a test
	vi.stubEnv("WP_APP_USERNAME", "");
	vi.stubEnv("WP_APP_PASSWORD", "");
	vi.stubEnv("WP_JWT_TOKEN", "");
	vi.stubEnv("WP_AUTH_NONCE", "");
	global.fetch = fetchMock;
	// A fresh module per test, so the in-memory query cache starts empty
	vi.resetModules();
	api = await import("../api");
});

afterEach(() => {
	fetchMock.mockReset();
	vi.unstubAllEnvs();
	vi.useRealTimers();
});

describe("getPosts", () => {
	it("turns a page number into an offset", async () => {
		fetchMock.mockResolvedValue(graphqlResponse(postsPage()));

		await api.getPosts(5, 3);

		expect(sent().variables).toEqual({ first: 5, offset: 10, without: [] });
		expect(sent().query).toContain("offsetPagination");
	});
});

describe("getPostsByTerm", () => {
	it("filters categories by categoryName and tags by tag", async () => {
		fetchMock.mockResolvedValue(graphqlResponse(postsPage()));

		await api.getPostsByTerm("Category", "cldt", 5, 2);
		await api.getPostsByTerm("Tag", "astro", 5, 1);

		expect(sent(0).query).toContain("categoryName: $slug");
		expect(sent(0).variables).toEqual({ slug: "cldt", first: 5, offset: 5 });
		expect(sent(1).query).toContain("tag: $slug");
		expect(sent(1).variables).toEqual({ slug: "astro", first: 5, offset: 0 });
	});

	it("reports the same total on every page", async () => {
		fetchMock.mockResolvedValue(graphqlResponse(postsPage(31)));

		const first = await api.getPostsByTerm("Category", "cldt", 5, 1);
		const last = await api.getPostsByTerm("Category", "cldt", 5, 7);

		expect(first.posts.pageInfo.total).toBe(31);
		expect(last.posts.pageInfo.total).toBe(31);
	});
});

describe("query cache", () => {
	it("serves a repeated query from memory", async () => {
		fetchMock.mockResolvedValue(graphqlResponse(postsPage()));

		await api.getPosts(5, 1);
		await api.getPosts(5, 1);

		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	it("keeps different pages apart", async () => {
		fetchMock.mockResolvedValue(graphqlResponse(postsPage()));

		await api.getPosts(5, 1);
		await api.getPosts(5, 2);

		expect(fetchMock).toHaveBeenCalledTimes(2);
	});
});

describe("retries", () => {
	it("retries a 5xx response and returns the eventual result", async () => {
		fetchMock
			.mockResolvedValueOnce({
				ok: false,
				status: 503,
				statusText: "Service Unavailable",
				headers: new Headers(),
				text: () => Promise.resolve("down"),
			})
			.mockResolvedValueOnce(graphqlResponse(postsPage(7)));

		const pending = api.getPosts(5, 1);
		await vi.runAllTimersAsync();
		const result = await pending;

		expect(fetchMock).toHaveBeenCalledTimes(2);
		expect(result.posts.pageInfo.total).toBe(7);
	});

	it("does not retry a 4xx response", async () => {
		fetchMock.mockResolvedValue({
			ok: false,
			status: 403,
			statusText: "Forbidden",
			headers: new Headers(),
			text: () => Promise.resolve("no"),
		});

		const pending = api.getPosts(5, 1);
		await vi.runAllTimersAsync();
		await pending;

		expect(fetchMock).toHaveBeenCalledTimes(1);
	});
});

describe("authentication", () => {
	it("sends Basic auth when an application password is configured", async () => {
		vi.stubEnv("WP_APP_USERNAME", "editor");
		vi.stubEnv("WP_APP_PASSWORD", "secret");
		vi.resetModules();
		api = await import("../api");
		fetchMock.mockResolvedValue(graphqlResponse(postsPage()));

		await api.getPosts(5, 1);

		expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe(
			`Basic ${Buffer.from("editor:secret").toString("base64")}`,
		);
	});

	it("sends no Authorization header without credentials", async () => {
		fetchMock.mockResolvedValue(graphqlResponse(postsPage()));

		await api.getPosts(5, 1);

		expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined();
	});
});
