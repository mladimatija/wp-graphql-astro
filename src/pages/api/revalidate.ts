import { createHash, timingSafeEqual } from "node:crypto";
import type { APIRoute } from "astro";
import { log } from "../../lib/constants";

// This endpoint must run as a server function, not be prerendered at build time.
// With `output: "static"`, Astro prerenders every route unless explicitly opted out.
export const prerender = false;

/**
 * In-memory rate limit: max requests per window per client. It lives in one
 * function instance, so on serverless hosting it is best-effort: it slows a
 * burst against a warm instance, it is not a global quota.
 */
const REVALIDATE_RATE_LIMIT_WINDOW_MS = 60 * 1000;
const REVALIDATE_RATE_LIMIT_MAX = 10;

const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function getClientKey(request: Request): string {
	// Netlify sets this itself; x-forwarded-for can be supplied by the caller.
	const netlifyIp = request.headers.get("x-nf-client-connection-ip");
	if (netlifyIp) return netlifyIp;
	const forwarded = request.headers.get("x-forwarded-for");
	if (forwarded) return forwarded.split(",")[0].trim();
	const realIp = request.headers.get("x-real-ip");
	if (realIp) return realIp;
	return "unknown";
}

/**
 * Counts this request against the client's window and reports whether the
 * client is over the limit. Every request counts, authorised or not, so the
 * limit also covers attempts to guess the token.
 */
function isRateLimited(key: string): boolean {
	const now = Date.now();
	const entry = rateLimitStore.get(key);
	if (!entry || now >= entry.resetAt) {
		rateLimitStore.set(key, {
			count: 1,
			resetAt: now + REVALIDATE_RATE_LIMIT_WINDOW_MS,
		});
		return false;
	}
	entry.count += 1;
	return entry.count > REVALIDATE_RATE_LIMIT_MAX;
}

/** Compares two secrets without leaking, through timing, how much matched. */
function tokensMatch(received: string, expected: string): boolean {
	const digest = (value: string) => createHash("sha256").update(value).digest();
	return timingSafeEqual(digest(received), digest(expected));
}

function json(body: Record<string, unknown>, status: number): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

/**
 * API endpoint to revalidate pages on-demand
 * Used by WordPress webhooks to trigger rebuilds when content changes
 *
 * POST: Accepts webhook requests with paths to revalidate
 * GET: Returns a friendly message explaining usage
 */
export const POST: APIRoute = async ({ request }) => {
	try {
		if (isRateLimited(getClientKey(request))) {
			return json(
				{ success: false, message: "Too many requests; try again later" },
				429,
			);
		}

		// Validate that request includes proper security token (never log the token)
		const receivedToken = request.headers.get("x-revalidate-token");
		const expectedToken = import.meta.env.REVALIDATE_TOKEN;

		if (
			!expectedToken ||
			!receivedToken ||
			!tokensMatch(receivedToken, expectedToken)
		) {
			return json(
				{ success: false, message: "Unauthorized: Invalid token" },
				401,
			);
		}

		// Only read the body once the caller is authorised
		let body: { paths?: unknown; path?: unknown };
		try {
			body = await request.json();
		} catch {
			return json(
				{ success: false, message: "Request body must be valid JSON" },
				400,
			);
		}

		// Get the post/page path that needs revalidation
		const candidates = Array.isArray(body?.paths)
			? body.paths
			: body?.path
				? [body.path]
				: [];
		const paths = candidates.filter(
			(path): path is string => typeof path === "string" && path !== "",
		);

		if (paths.length === 0) {
			return json({ success: false, message: "No paths to revalidate" }, 400);
		}

		const normalizedPaths = paths.map((path) =>
			path.startsWith("/") ? path : `/${path}`,
		);

		// Optionally trigger a Netlify deploy (full rebuild) when build hook URL is set
		const buildHookUrl = import.meta.env.NETLIFY_BUILD_HOOK_URL;
		let buildTriggered = false;
		if (buildHookUrl) {
			try {
				const title = `Revalidate: ${normalizedPaths.slice(0, 3).join(", ")}${normalizedPaths.length > 3 ? "…" : ""}`;
				const url = new URL(buildHookUrl);
				url.searchParams.set("trigger_title", title);
				const hookRes = await fetch(url.toString(), {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: "{}",
				});
				buildTriggered = hookRes.ok;
				if (!hookRes.ok) {
					log.error(
						`Netlify build hook failed: ${hookRes.status} ${hookRes.statusText}`,
					);
				}
			} catch (err) {
				log.error(`Netlify build hook request failed: ${err}`);
			}
		} else {
			log.info(
				`Revalidate received ${normalizedPaths.length} path(s); set NETLIFY_BUILD_HOOK_URL to trigger a deploy.`,
			);
		}

		return json(
			{
				success: true,
				message: buildTriggered
					? "Revalidation triggered; deploy in progress"
					: "Revalidation acknowledged",
				buildTriggered,
				results: normalizedPaths.map((path) => ({ path, success: true })),
			},
			200,
		);
	} catch (error) {
		log.error(`Revalidation error: ${error}`);
		return json({ success: false, message: "Revalidation failed" }, 500);
	}
};

/**
 * GET handler that explains how to use the revalidation endpoint
 */
export const GET: APIRoute = async () => {
	return new Response(
		JSON.stringify({
			message:
				"This endpoint requires a POST request with a JSON body and proper authentication",
			usage: {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"x-revalidate-token": "your-token-here",
				},
				body: {
					paths: ["/path-to-revalidate", "/another-path"],
				},
			},
		}),
		{
			status: 405,
			headers: { "Content-Type": "application/json" },
		},
	);
};
