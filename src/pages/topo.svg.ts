import type { APIRoute } from "astro";
import { topoSvg } from "../lib/topo";

export const prerender = true;

/** The contour lines behind page heads, used as a CSS mask (see pages.css) */
export const GET: APIRoute = () =>
	new Response(topoSvg(), { headers: { "Content-Type": "image/svg+xml" } });
