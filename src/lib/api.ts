/** WordPress GraphQL client: every query the site makes. */
import { DEFAULT_APP_NAME, DEFAULT_APP_DESCRIPTION, log } from "./constants";

interface CacheEntry<T> {
	data: T;
	timestamp: number;
}

interface GraphQLErrorObject {
	message: string;
	locations?: { line: number; column: number }[];
	path?: string[];
}

interface GraphQLResponse<T> {
	data: T;
	errors?: GraphQLErrorObject[];
}

interface FetchOptions extends RequestInit {
	cache?: "force-cache" | "no-store" | "reload" | "no-cache" | "default";
}

interface MediaNode {
	mediaItemUrl: string;
	altText: string;
}

/** A category or tag as linked from a post: its name and archive URI */
interface TermLinkNode {
	name: string;
	uri: string;
}
type CategoryNode = TermLinkNode;

export interface PostNode {
	id: string;
	postId?: number;
	title: string;
	date: string;
	dateGmt: string;
	modified: string;
	modifiedGmt: string;
	uri: string;
	guid?: string;
	excerpt: string;
	content: string;
	categories?: {
		nodes: CategoryNode[];
	};
	tags?: {
		nodes: TermLinkNode[];
	};
	featuredImage?: {
		node: MediaNode;
	};
	next?: {
		id: string;
		title: string;
		uri: string;
	} | null;
	previous?: {
		id: string;
		title: string;
		uri: string;
	} | null;
}

interface PageNode {
	id: string;
	title: string;
	slug: string;
	uri: string;
	date: string;
	content: string;
	featuredImage?: {
		node: MediaNode;
	};
}

interface CategoryPageNode {
	id: string;
	name: string;
	slug: string;
	uri: string;
}

interface TagNode {
	id: string;
	name: string;
	slug: string;
	uri: string;
}

interface MenuItemNode {
	uri: string;
	url: string;
	order: number;
	label: string;
}

interface MenuNode {
	name: string;
	menuItems: {
		nodes: MenuItemNode[];
	};
}

interface PageInfo {
	total: number;
	hasNextPage: boolean;
	hasPreviousPage?: boolean;
	endCursor?: string;
}

export type PostEntry = { __typename: "Post" } & PostNode;
export type PageEntry = { __typename: "Page" } & PageNode;
export type TermEntry =
	| ({ __typename: "Category" } & CategoryPageNode)
	| ({ __typename: "Tag" } & TagNode);

/** Anything `nodeByUri` can resolve to */
export type WordPressNode = PostEntry | PageEntry | TermEntry;

interface NodeByUriResponse {
	nodeByUri: WordPressNode | null;
}

/** One page of a cursor-paginated connection */
interface ConnectionPage<N> {
	nodes: N[];
	pageInfo: { hasNextPage: boolean; endCursor: string | null };
}

interface UriParams {
	params: {
		uri: string;
	};
}

export interface SettingsResponse {
	generalSettings: {
		title: string;
		url: string;
		description: string;
	};
	allSettings: {
		readingSettingsPostsPerPage: number;
	};
}

/** Result of settingsQuery (data + whether fallback or stale cache was used) */
export interface SettingsQueryResult {
	data: SettingsResponse;
	fromFallback: boolean;
}

/** Result of navQuery (data + whether fallback or stale cache was used) */
export interface NavQueryResult {
	data: MenusResponse;
	fromFallback: boolean;
}

export interface MenusResponse {
	menus: {
		nodes: MenuNode[];
	};
}

interface PostsResponse {
	posts: {
		edges: {
			node: PostNode;
		}[];
		pageInfo: PageInfo;
	};
}

/**
 * In-memory cache of GraphQL responses, so a build does not repeat a query
 */
const queryCache = new Map<string, CacheEntry<unknown>>();

/**
 * Cache duration in milliseconds
 * - 30 minutes for build-time operations
 * - 5 minutes for runtime operations
 */
const RUNTIME_CACHE_DURATION = 5 * 60 * 1000;
const BUILD_CACHE_DURATION = 30 * 60 * 1000;

/** Default request timeout in ms (prevents builds hanging on slow/unresponsive WordPress) */
const API_FETCH_TIMEOUT_MS = 30_000;

/** Number of retries for transient failures (5xx or network errors) */
const API_FETCH_RETRIES = 3;

/** Initial backoff in ms; doubles each retry */
const API_FETCH_RETRY_INITIAL_MS = 1_000;

const IS_BUILD_CONTEXT =
	typeof process !== "undefined" && process.env.NODE_ENV === "production";
const CACHE_DURATION = IS_BUILD_CONTEXT
	? BUILD_CACHE_DURATION
	: RUNTIME_CACHE_DURATION;

/**
 * Run a GraphQL query, with caching, a timeout and retries
 */
async function executeQuery<T>(
	query: string,
	variables: Record<string, unknown> = {},
	cacheKey: string = "",
	bypassCache: boolean = false,
): Promise<T> {
	const finalCacheKey = cacheKey || `${query}${JSON.stringify(variables)}`;

	log.debug(
		`executeQuery called for ${cacheKey} (bypass cache: ${bypassCache})`,
	);

	if (!bypassCache && queryCache.has(finalCacheKey)) {
		const { data, timestamp } = queryCache.get(finalCacheKey) as CacheEntry<T>;
		if (Date.now() - timestamp < CACHE_DURATION) {
			log.debug(
				`Using cached data for ${cacheKey}, age: ${(Date.now() - timestamp) / 1000}s`,
			);
			return data;
		}
		log.debug(`Cache expired for ${cacheKey}, fetching fresh data`);
		queryCache.delete(finalCacheKey);
	}

	try {
		const headers: Record<string, string> = {
			"Content-Type": "application/json",
			Accept: "application/json",
		};

		log.debug("Preparing authentication headers...");

		// Add authentication if environment variables are set.
		// Never log WP_APP_PASSWORD, REVALIDATE_TOKEN, WP_JWT_TOKEN, WP_AUTH_NONCE or other secrets.
		// Method 1: Application Password (WordPress 5.6+)
		if (import.meta.env.WP_APP_USERNAME && import.meta.env.WP_APP_PASSWORD) {
			try {
				log.debug("Using Basic Auth for API request");
				const auth =
					typeof btoa === "function"
						? btoa(
								`${import.meta.env.WP_APP_USERNAME}:${import.meta.env.WP_APP_PASSWORD}`,
							)
						: Buffer.from(
								`${import.meta.env.WP_APP_USERNAME}:${import.meta.env.WP_APP_PASSWORD}`,
							).toString("base64");

				headers["Authorization"] = `Basic ${auth}`;
				log.debug("Added Basic Auth header for API request");
			} catch (e) {
				log.error(`Error creating Basic Auth header: ${e}`);
			}
		} else if (import.meta.env.WP_JWT_TOKEN) {
			// Method 2: JWT Authentication if using a JWT plugin
			headers["Authorization"] = `Bearer ${import.meta.env.WP_JWT_TOKEN}`;
			log.debug("Added JWT Auth header for API request");
		} else if (import.meta.env.WP_AUTH_NONCE) {
			// Method 3: WPGraphQL Authentication plugin (nonce-based)
			headers["X-WP-Nonce"] = import.meta.env.WP_AUTH_NONCE;
			log.debug("Added WP Nonce header for API request");
		} else {
			log.debug("No auth credentials found in environment variables");
		}

		const fetchOptions: FetchOptions = {
			method: "post",
			headers,
			body: JSON.stringify({
				query,
				variables,
			}),
		};

		// Add cache options if in Astro SSG/SSR context (not in browser)
		// Since we can't directly check for Astro, check if we're in a browser context
		if (typeof window === "undefined") {
			fetchOptions.cache = bypassCache ? "no-store" : "force-cache";
			log.debug(`Using fetch cache policy: ${fetchOptions.cache}`);
		} else {
			log.debug("Running in browser context, not setting fetch cache policy");
		}

		log.debug(
			`Fetching from WordPress API URL: ${import.meta.env.WORDPRESS_API_URL}`,
		);
		log.debug(
			"Headers: " +
				Object.fromEntries(
					Object.entries(headers).map(([k, v]) =>
						k === "Authorization" ? [k, "Basic ***"] : [k, v],
					),
				),
		);
		log.debug("Request body length: " + fetchOptions.body?.toString().length);

		const sleep = (ms: number) =>
			new Promise<void>((resolve) => setTimeout(resolve, ms));

		let lastError: unknown;
		for (let attempt = 0; attempt <= API_FETCH_RETRIES; attempt++) {
			const controller = new AbortController();
			const timeoutId = setTimeout(
				() => controller.abort(),
				API_FETCH_TIMEOUT_MS,
			);
			const requestOptions: RequestInit = {
				...fetchOptions,
				signal: controller.signal,
			};

			try {
				log.debug(
					`Sending fetch request...${attempt > 0 ? ` (retry ${attempt}/${API_FETCH_RETRIES})` : ""}`,
				);
				const response = await fetch(
					import.meta.env.WORDPRESS_API_URL,
					requestOptions,
				);
				clearTimeout(timeoutId);

				log.debug(`Response status: ${response.status} ${response.statusText}`);
				log.debug(
					"Response headers:",
					Object.fromEntries([...response.headers.entries()]),
				);

				if (!response.ok) {
					const errorText = await response.text();
					log.error(`Error response body: ${errorText}`);
					const err = new Error(
						`GraphQL request failed: ${response.status} ${response.statusText}`,
					);
					if (response.status >= 500 && attempt < API_FETCH_RETRIES) {
						const backoff = API_FETCH_RETRY_INITIAL_MS * Math.pow(2, attempt);
						log.debug(
							`Server error ${response.status}, retrying in ${backoff}ms...`,
						);
						lastError = err;
						await sleep(backoff);
						continue;
					}
					throw err;
				}

				log.debug("Response OK, parsing JSON...");
				const result = (await response.json()) as GraphQLResponse<T>;

				if (result.errors && result.errors.length) {
					log.error(
						`GraphQL result contains errors: ${JSON.stringify(result.errors)}`,
					);
					throw new Error(
						`GraphQL errors: ${result.errors.map((e) => e.message).join(", ")}`,
					);
				}

				log.debug("GraphQL query successful");

				queryCache.set(finalCacheKey, {
					data: result.data,
					timestamp: Date.now(),
				});

				return result.data;
			} catch (fetchError) {
				clearTimeout(timeoutId);
				const isAbort =
					(fetchError as { name?: string })?.name === "AbortError";
				const isNetwork =
					fetchError instanceof TypeError &&
					((fetchError as Error).message === "fetch failed" ||
						(fetchError as { cause?: { code?: string } })?.cause?.code ===
							"ECONNREFUSED");
				const retryable = (isAbort || isNetwork) && attempt < API_FETCH_RETRIES;
				if (retryable) {
					const backoff = API_FETCH_RETRY_INITIAL_MS * Math.pow(2, attempt);
					log.debug(
						`Request failed (${isAbort ? "timeout" : "network"}), retrying in ${backoff}ms...`,
					);
					lastError = fetchError;
					await sleep(backoff);
					continue;
				}
				log.error(`Fetch operation failed: ${fetchError}`);
				throw fetchError;
			}
		}
		log.error(`Fetch operation failed after retries: ${lastError}`);
		throw lastError;
	} catch (error) {
		log.error(`GraphQL query error: ${error}`);
		throw error;
	}
}

/**
 * Fallback data exists so `astro dev` stays usable while WordPress is
 * unreachable. A production build must never publish it: failing the build
 * keeps the previous deploy live, while succeeding would replace the whole site
 * with placeholder posts.
 *
 * The one exception is a build that is never deployed and has no backend to
 * talk to (CI on a fork or a repository without the WordPress secrets). Such a
 * build opts in with ALLOW_PLACEHOLDER_CONTENT=true, which only proves that the
 * site compiles.
 */
const ALLOW_PLACEHOLDER_CONTENT =
	typeof process !== "undefined" &&
	process.env.ALLOW_PLACEHOLDER_CONTENT === "true";

function throwInProduction(error: unknown, what: string): void {
	if (import.meta.env.PROD && !ALLOW_PLACEHOLDER_CONTENT) {
		throw new Error(
			`WordPress request for ${what} failed; aborting instead of building with placeholder content`,
			{ cause: error },
		);
	}
}

const SETTINGS_CACHE_KEY = "settings";
const NAV_CACHE_KEY = "navigation";

const SETTINGS_FALLBACK: SettingsResponse = {
	generalSettings: {
		title: DEFAULT_APP_NAME,
		url: import.meta.env.PUBLIC_SITE_URL || "https://example.com",
		description: DEFAULT_APP_DESCRIPTION,
	},
	allSettings: {
		readingSettingsPostsPerPage: 10,
	},
};

const NAV_FALLBACK: MenusResponse = {
	menus: {
		nodes: [
			{
				name: "Primary",
				menuItems: {
					nodes: [
						{ uri: "/", url: "/", order: 1, label: "Home" },
						{ uri: "/about/", url: "/about/", order: 2, label: "About" },
						{
							uri: "/contact/",
							url: "/contact/",
							order: 3,
							label: "Contact",
						},
					],
				},
			},
		],
	},
};

/**
 * Get site settings from WordPress.
 * On failure, returns stale data from cache if available (stale-while-revalidate), else static fallback.
 */
export async function settingsQuery(): Promise<SettingsQueryResult> {
	try {
		const data = await executeQuery<SettingsResponse>(
			`{
      generalSettings { title url description }
      allSettings { readingSettingsPostsPerPage }
    }`,
			{},
			SETTINGS_CACHE_KEY,
		);
		return { data, fromFallback: false };
	} catch (error) {
		log.error(`Error fetching settings: ${error}`);
		throwInProduction(error, "settings");
		const cached = queryCache.get(SETTINGS_CACHE_KEY) as
			CacheEntry<SettingsResponse> | undefined;
		if (cached?.data) {
			return { data: cached.data, fromFallback: false };
		}
		return { data: SETTINGS_FALLBACK, fromFallback: true };
	}
}

/**
 * Get navigation menu from WordPress.
 * On failure, returns stale data from cache if available, else static fallback.
 */
export async function navQuery(): Promise<NavQueryResult> {
	try {
		const data = await executeQuery<MenusResponse>(
			`{
      menus(where: {location: PRIMARY}) {
        nodes {
          name
          menuItems { nodes { uri url order label } }
        }
      }
    }`,
			{},
			NAV_CACHE_KEY,
		);
		return { data, fromFallback: false };
	} catch (error) {
		log.error(`Error fetching nav: ${error}`);
		throwInProduction(error, "navigation");
		const cached = queryCache.get(NAV_CACHE_KEY) as
			CacheEntry<MenusResponse> | undefined;
		if (cached?.data) {
			return { data: cached.data, fromFallback: false };
		}
		return { data: NAV_FALLBACK, fromFallback: true };
	}
}

/**
 * The fields every post listing and single post needs. Shared as a GraphQL
 * fragment so the three queries that return posts cannot drift apart.
 */
const POST_FIELDS = `fragment PostFields on Post {
    id
    title
    date
    dateGmt
    modified
    modifiedGmt
    uri
    excerpt
    content
    categories {
      nodes {
        name
        uri
      }
    }
    tags {
      nodes {
        name
        uri
      }
    }
    featuredImage {
      node {
        mediaItemUrl
        altText
      }
    }
  }`;

/** A category's database id, or null when WordPress has no such category */
async function getCategoryId(slug: string): Promise<number | null> {
	const data = await executeQuery<{
		category: { databaseId: number } | null;
	}>(
		`query GET_CATEGORY_ID($slug: ID!) {
      category(id: $slug, idType: SLUG) { databaseId }
    }`,
		{ slug },
		`category-id-${slug}`,
	);
	return data.category?.databaseId ?? null;
}

/**
 * Get posts from WordPress with pagination support
 *
 * @requires WPGraphQL Offset Pagination plugin (https://github.com/valu-digital/wp-graphql-offset-pagination)
 * This function uses the offsetPagination argument which requires the plugin to be installed on WordPress.
 */
export async function getPosts(
	$first: number = 20,
	$page: number = 1,
	/** Slug of a category to leave out, for a series that has its own page */
	withoutCategory?: string,
): Promise<PostsResponse> {
	try {
		const $offset = ($page - 1) * $first;
		// `categoryNotIn` takes ids; a slug WordPress doesn't know leaves nothing out
		const excluded = withoutCategory
			? await getCategoryId(withoutCategory)
			: null;
		const $without = excluded === null ? [] : [excluded];

		const query = `query GET_POSTS($first: Int, $offset: Int, $without: [ID]) {
      posts(where: { categoryNotIn: $without, offsetPagination: { offset: $offset, size: $first } }) {
        edges {
          node {
            ...PostFields
          }
        }
        pageInfo {
          total
          hasNextPage
          endCursor
        }
      }
    }
    ${POST_FIELDS}`;

		const cacheKey = `posts-${$first}-${$page}-${withoutCategory ?? ""}`;

		return await executeQuery<PostsResponse>(
			query,
			{ first: $first, offset: $offset, without: $without },
			cacheKey,
		);
	} catch (error) {
		log.error(`Error fetching posts: ${error}`);
		throwInProduction(error, "posts");
		// Development-only fallback data
		return {
			posts: {
				edges: [
					{
						node: {
							id: "post-1",
							title: "Example Post 1",
							date: new Date().toISOString(),
							dateGmt: new Date().toISOString(),
							modified: new Date().toISOString(),
							modifiedGmt: new Date().toISOString(),
							uri: "/example-post-1/",
							excerpt: "<p>This is a sample post excerpt.</p>",
							content: "<p>This is sample post content.</p>",
							categories: {
								nodes: [{ name: "Sample Category", uri: "/category/sample/" }],
							},
							featuredImage: {
								node: {
									mediaItemUrl: "/logo.svg",
									altText: "Example image",
								},
							},
						},
					},
				],
				pageInfo: {
					total: 1,
					hasNextPage: false,
					endCursor: "",
				},
			},
		};
	}
}

/** Argument on the root `posts` connection that filters by each taxonomy's slug */
const TERM_FILTER = { Category: "categoryName", Tag: "tag" } as const;

/**
 * Get one page of the posts in a category or tag.
 *
 * Queries the root `posts` connection with offset pagination, like `getPosts`,
 * rather than `category.posts(after: ...)`: with a cursor, `pageInfo.total`
 * counts only the posts after it, so every page reported a different total.
 *
 * @requires WPGraphQL Offset Pagination plugin (see `getPosts`)
 */
export async function getPostsByTerm(
	typename: keyof typeof TERM_FILTER,
	$slug: string,
	$first: number = 20,
	$page: number = 1,
): Promise<PostsResponse> {
	try {
		const $offset = ($page - 1) * $first;

		const query = `query GET_POSTS_BY_TERM($slug: String, $first: Int, $offset: Int) {
      posts(where: { ${TERM_FILTER[typename]}: $slug, offsetPagination: { offset: $offset, size: $first } }) {
        edges {
          node {
            ...PostFields
          }
        }
        pageInfo {
          total
          hasNextPage
        }
      }
    }
    ${POST_FIELDS}`;

		return await executeQuery<PostsResponse>(
			query,
			{ slug: $slug, first: $first, offset: $offset },
			`term-${typename}-${$slug}-${$first}-${$page}`,
		);
	} catch (error) {
		log.error(`Error fetching posts for ${typename} ${$slug}: ${error}`);
		throwInProduction(error, `posts in ${typename} ${$slug}`);
		// Development-only fallback data
		return {
			posts: {
				edges: [],
				pageInfo: { total: 0, hasNextPage: false },
			},
		};
	}
}

/**
 * Get a node by its URI from WordPress
 */
export async function getNodeByURI(uri: string): Promise<NodeByUriResponse> {
	try {
		const query = `query GetNodeByURI($uri: String!) {
      nodeByUri(uri: $uri) {
        __typename
        ... on Post {
          ...PostFields
          postId
          guid
          next {
            id
            title
            uri
          }
          previous {
            id
            title
            uri
          }
        }
        ... on Page {
          id
          title
          slug
          uri
          date
          content
          featuredImage {
            node {
              mediaItemUrl
              altText
            }
          }
        }
        ... on Category {
          id
          name
          slug
          uri
        }
        ... on Tag {
          id
          name
          slug
          uri
        }
      }
    }
    ${POST_FIELDS}`;

		// Cache by URI. We previously bypassed the cache on every call, which meant a
		// single page render (page + layout + footer) triggered 3 round-trips for the
		// same node. The build-time cache TTL (30 min) and runtime TTL (5 min) already
		// give us a reasonable freshness/perf trade-off.
		return await executeQuery<NodeByUriResponse>(query, { uri }, `uri-${uri}`);
	} catch (error) {
		log.error(`Error fetching node by URI ${uri}: ` + error);
		throwInProduction(error, `node ${uri}`);
		// Development-only fallback data
		return {
			nodeByUri: {
				__typename: "Post",
				id: "post-fallback",
				postId: 999,
				title: "Fallback Post",
				date: new Date().toISOString(),
				dateGmt: new Date().toISOString(),
				modified: new Date().toISOString(),
				modifiedGmt: new Date().toISOString(),
				uri: uri,
				guid: `https://example.com${uri}`,
				excerpt: "<p>This is a fallback post excerpt.</p>",
				content: "<p>This is fallback post content.</p>",
				categories: {
					nodes: [{ name: "Fallback Category", uri: "/category/fallback/" }],
				},
				featuredImage: {
					node: {
						mediaItemUrl: "/logo.svg",
						altText: "Fallback image",
					},
				},
				next: null,
				previous: null,
			},
		};
	}
}

/**
 * Slug, URI and typename of a category or tag that has posts. Used by
 * build-time static path generation for the archive pages.
 */
export interface TaxonomyEntry {
	slug: string;
	/** WordPress URI of the term's archive, e.g. "/slug/" or "/tag/astro/" */
	uri: string;
	typename: "Category" | "Tag";
}

/**
 * WPGraphQL caps `first` at 100 per request and defaults to 10 when it is
 * omitted, so every "fetch everything" query has to walk the cursor.
 */
const CONNECTION_PAGE_SIZE = 100;

/**
 * Fetch every node of a root connection (posts or pages) by following
 * `pageInfo.endCursor` until `hasNextPage` is false.
 */
async function fetchAllNodes<N>(
	field: "posts" | "pages",
	selection: string,
	cacheKeyPrefix: string,
): Promise<N[]> {
	const query = `query FetchAll_${field}($after: String) {
      ${field}(first: ${CONNECTION_PAGE_SIZE}, after: $after) {
        nodes { ${selection} }
        pageInfo { hasNextPage endCursor }
      }
    }`;
	const nodes: N[] = [];
	let after: string | null = null;
	do {
		const data: Record<string, ConnectionPage<N>> = await executeQuery(
			query,
			{ after },
			`${cacheKeyPrefix}-${after ?? "initial"}`,
		);
		const page = data[field];
		nodes.push(...page.nodes);
		after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
	} while (after !== null);
	return nodes;
}

type TermSlugNode = { slug: string; uri: string };

/** A post's URI and the categories and tags it is in */
type PostWithTerms = {
	uri: string;
	categories: {
		nodes: (TermSlugNode & { ancestors: { nodes: TermSlugNode[] } | null })[];
	};
	tags: { nodes: TermSlugNode[] };
};

/**
 * Every post with its categories and tags. A post's own term connections stop
 * at 10 too unless asked for more.
 */
function getPostsWithTerms(): Promise<PostWithTerms[]> {
	return fetchAllNodes<PostWithTerms>(
		"posts",
		`uri
		categories(first: ${CONNECTION_PAGE_SIZE}) { nodes { slug uri ancestors { nodes { slug uri } } } }
		tags(first: ${CONNECTION_PAGE_SIZE}) { nodes { slug uri } }`,
		"posts-with-terms",
	);
}

/**
 * The categories and tags that posts are in, which are the ones that get an
 * archive. WordPress's own term count also counts pages, so a tag that is only
 * on a page would get an archive with nothing in it. A category archive lists
 * the posts of its subcategories as well, so a post also counts for the
 * categories above its own.
 */
function termsWithPosts(posts: PostWithTerms[]): TaxonomyEntry[] {
	const terms = new Map<string, TaxonomyEntry>();
	const add = (term: TermSlugNode, typename: TaxonomyEntry["typename"]) => {
		terms.set(term.uri, { slug: term.slug, uri: term.uri, typename });
	};
	for (const post of posts) {
		for (const category of post.categories.nodes) {
			add(category, "Category");
			for (const parent of category.ancestors?.nodes ?? []) {
				add(parent, "Category");
			}
		}
		for (const tag of post.tags.nodes) add(tag, "Tag");
	}
	return [...terms.values()];
}

export async function getTopLevelTaxonomies(): Promise<TaxonomyEntry[]> {
	try {
		return termsWithPosts(await getPostsWithTerms());
	} catch (error) {
		log.error(`Error fetching top-level taxonomies: ${error}`);
		throwInProduction(error, "taxonomies");
		return [];
	}
}

/** What a post's social preview image is built from */
export interface SocialImagePost {
	uri: string;
	title: string;
	date: string;
	/** The featured image at WordPress's "large" size (about 1024px wide) */
	featuredImage?: { node: { sourceUrl: string | null } } | null;
}

/** Every post, with the few fields its social preview image needs. */
export async function getSocialImagePosts(): Promise<SocialImagePost[]> {
	try {
		return await fetchAllNodes<SocialImagePost>(
			"posts",
			"uri title date featuredImage { node { sourceUrl(size: LARGE) } }",
			"social-image-posts",
		);
	} catch (error) {
		log.error(`Error fetching posts for social images: ${error}`);
		throwInProduction(error, "posts for social images");
		return [];
	}
}

const ALL_URIS_MERGED_CACHE_KEY = "all-uris-merged";

function uriNodeToParams(node: { uri: string }): UriParams {
	let trimmedURI = node.uri.substring(1);
	trimmedURI = trimmedURI.substring(0, trimmedURI.length - 1);
	return { params: { uri: trimmedURI } };
}

/**
 * Get all URIs from WordPress for static path generation: posts, pages, and
 * the categories and tags that posts are in. Both connections are
 * cursor-paginated, so sites with more than 100 posts or pages are fully
 * covered.
 */
export async function getAllUris(): Promise<UriParams[]> {
	try {
		if (queryCache.has(ALL_URIS_MERGED_CACHE_KEY)) {
			const entry = queryCache.get(ALL_URIS_MERGED_CACHE_KEY) as
				CacheEntry<UriParams[]> | undefined;
			if (entry && Date.now() - entry.timestamp < CACHE_DURATION) {
				log.debug("Returning cached merged URIs");
				return entry.data;
			}
		}

		type UriNode = { uri: string };
		const posts = await getPostsWithTerms();
		const pageNodes = await fetchAllNodes<UriNode>(
			"pages",
			"uri",
			"all-uris-pages",
		);

		const allNodes: UriNode[] = [
			...termsWithPosts(posts),
			...posts,
			...pageNodes,
		];
		const result = allNodes.map(uriNodeToParams);

		queryCache.set(ALL_URIS_MERGED_CACHE_KEY, {
			data: result,
			timestamp: Date.now(),
		});
		log.debug(`Total URIs fetched for static paths: ${result.length}`);
		return result;
	} catch (error) {
		log.error(`Error fetching all URIs: ${error}`);
		throwInProduction(error, "all URIs");
		return [
			{ params: { uri: "example-post-1" } },
			{ params: { uri: "example-post-2" } },
			{ params: { uri: "about" } },
			{ params: { uri: "contact" } },
			{ params: { uri: "category/sample" } },
		];
	}
}
