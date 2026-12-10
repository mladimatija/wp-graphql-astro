/**
 * The trail diary: posts in the "cldt" category. A stage's days and kilometres
 * are read from its title, e.g. "CLDT: Biokovo (dan 87 – 88) (1922.31 – 1991.54 km)".
 */

/** Where the diary ended, per the last stage post */
export const TRAIL_KM = 2194.41;
export const TRAIL_DAYS = 95;
export const CLDT_URI = "/cldt/";
/** Slug of the diary's category in WordPress */
export const CLDT_SLUG = "cldt";

export interface Stage {
	/** The title without the "CLDT:" prefix and the bracketed days and distance */
	name: string;
	/** First and last day on trail; the same number twice for a one-day stage */
	days?: [number, number];
	/** Kilometre marks where the stage starts and ends */
	km?: [number, number];
}

// Hyphen, en dash or em dash, with or without spaces: the titles use them all
const DASH = String.raw`\s*[-–—]\s*`;
const DAYS = new RegExp(String.raw`\(dan\s*(\d+)(?:${DASH}(\d+))?\)`, "i");
const KM = new RegExp(
	String.raw`\((\d+(?:\.\d+)?)${DASH}(\d+(?:\.\d+)?)\s*km\)`,
	"i",
);

export function parseStage(title: string): Stage {
	const days = title.match(DAYS);
	const km = title.match(KM);
	const name = title
		.replace(DAYS, "")
		.replace(KM, "")
		.replace(/^\s*CLDT:\s*/i, "")
		.replace(/\s+/g, " ")
		.trim();

	return {
		name,
		...(days && {
			days: [Number(days[1]), Number(days[2] ?? days[1])] as [number, number],
		}),
		...(km && { km: [Number(km[1]), Number(km[2])] as [number, number] }),
	};
}

/** "Day 81" or "Days 87–88" */
export function daysLabel([from, to]: [number, number]): string {
	return from === to ? `Day ${from}` : `Days ${from}–${to}`;
}

/** Whole kilometres with a thousands separator: 1922.31 becomes "1,922" */
export function formatKm(km: number): string {
	return Math.round(km).toLocaleString("en-US");
}

/** A kilometre mark as a percentage of the whole trail, for positioning */
export function trailPercent(km: number): number {
	return Math.min(100, Math.max(0, (km / TRAIL_KM) * 100));
}

/** Is a post part of the diary? */
export function isCldtPost(post: {
	categories?: { nodes: { uri: string }[] };
}): boolean {
	return (post.categories?.nodes ?? []).some(
		(category) => category.uri === CLDT_URI,
	);
}
