/**
 * Pagination helpers shared by the writing archive and the category/tag archives.
 */

/** Number of pages needed for `totalItems`; never less than 1. */
export function pageCount(totalItems: number, perPage: number): number {
	if (!(totalItems > 0) || !(perPage > 0)) return 1;
	return Math.ceil(totalItems / perPage);
}

/**
 * URL of page `page` of a listing.
 *
 * @param basePath Where page 1 lives: "/" for the homepage, or a term URI such
 *   as "/slug/" or "/tag/astro/".
 */
export function pageUrl(basePath: string, page: number): string {
	const base = basePath.replace(/\/+$/, "");
	return page <= 1 ? `${base}/` : `${base}/page/${page}/`;
}

/** Previous/next URLs for a listing page; `null` at either end. */
export function paginationLinks(
	basePath: string,
	currentPage: number,
	lastPage: number,
): { prev: string | null; next: string | null } {
	return {
		prev: currentPage > 1 ? pageUrl(basePath, currentPage - 1) : null,
		next: currentPage < lastPage ? pageUrl(basePath, currentPage + 1) : null,
	};
}
