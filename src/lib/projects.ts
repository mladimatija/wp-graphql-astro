/**
 * Public projects in display order. /projects/ shows all of them, the homepage
 * the first HOMEPAGE_PROJECT_COUNT. Forks are left out.
 */
import type { ImageMetadata } from "astro";
import ftmsTreadmillGarmin from "../assets/projects/ftms-treadmill-garmin.png";
import githubRepoSearch from "../assets/projects/github-repo-search.jpg";
import japanActivityMap from "../assets/projects/japan-activity-map.png";
import naSljeme from "../assets/projects/na-sljeme.png";
import stravaBulkGpx from "../assets/projects/strava-bulk-gpx.png";
import stravaBulkPhotoExport from "../assets/projects/strava-bulk-photo-export.png";
import wpGraphqlAstro from "../assets/projects/wp-graphql-astro.jpg";

export interface Project {
	name: string;
	summary: string;
	/** What kind of thing it is, shown as a short label */
	kind: string;
	/** Source code on GitHub */
	repo: string;
	/** Card colour */
	tone: "orange" | "red" | "yellow" | "green" | "blue" | "violet";
	/** A screenshot */
	image?: ImageMetadata;
	/** Show the whole image rather than filling the frame, for tall screenshots */
	imageFit?: "contain";
	/** Without a screenshot: draw the trail map instead */
	showTrailMap?: boolean;
	/** Without a screenshot: one large character instead (the name's first letter by default) */
	glyph?: string;
	/** The running product, when there is one: a site, a demo or a store page */
	live?: {
		href: string;
		/** Link text: the host, or what the page is */
		label: string;
	};
}

export const HOMEPAGE_PROJECT_COUNT = 6;

export const projects: Project[] = [
	{
		name: "CLDT Map",
		tone: "green",
		showTrailMap: true,
		summary:
			"An offline-first map and trail data book for the 2,200 km Croatian Long Distance Trail.",
		kind: "Web map",
		repo: "https://github.com/mladimatija/cldt-map",
		live: { href: "https://map.cldt.hr", label: "map.cldt.hr" },
	},
	{
		name: "Na Sljeme",
		tone: "blue",
		image: naSljeme,
		summary:
			"Is the Sljeme cable car in Zagreb running right now? One clear answer, then everything else you need for the trip.",
		kind: "Installable web app",
		repo: "https://github.com/mladimatija/na-sljeme-showcase",
		live: { href: "https://nasljeme.net", label: "nasljeme.net" },
	},
	{
		name: "Japan Activity Map",
		tone: "red",
		image: japanActivityMap,
		summary:
			"A personal map of Japan that ticks off famous peaks, trails and pilgrimage routes as you hike, run and ride them.",
		kind: "Map generator",
		repo: "https://github.com/mladimatija/japan-activity-map",
		live: {
			href: "https://mladimatija.github.io/japan-activity-map/",
			label: "Live demo",
		},
	},
	{
		name: "Strava Bulk GPX Export",
		tone: "orange",
		image: stravaBulkGpx,
		summary:
			"Adds bulk export to Strava's My Activities page: many activities at once as GPX, TCX or the original file.",
		kind: "Chrome extension",
		repo: "https://github.com/mladimatija/strava-bulk-gpx",
		live: {
			href: "https://chromewebstore.google.com/detail/strava-bulk-gpx-export/nabkcpkedegngoebodobopcojpahgbba",
			label: "Chrome Web Store",
		},
	},
	{
		name: "FTMS Treadmill for Garmin",
		tone: "yellow",
		image: ftmsTreadmillGarmin,
		imageFit: "contain",
		summary:
			"Connects a Garmin watch to a Bluetooth treadmill: shows and records its data, and drives speed and incline from your workout.",
		kind: "Garmin data field",
		repo: "https://github.com/mladimatija/garmin-treadmill-ftms-field",
	},
	{
		name: "Strava Bulk Photo Export",
		tone: "violet",
		image: stravaBulkPhotoExport,
		summary:
			"Pulls every photo, and optionally every video, from a set of Strava activities into a single zip.",
		kind: "Chrome extension",
		repo: "https://github.com/mladimatija/strava-bulk-photo-export",
		live: {
			href: "https://chromewebstore.google.com/detail/strava-bulk-photo-export/gjflabjekffabmfdchildjbdkkepacdk",
			label: "Chrome Web Store",
		},
	},
	{
		name: "Disable Kanji Animation for Migaku",
		tone: "blue",
		glyph: "字",
		summary:
			"Opens Migaku kanji cards on the finished character instead of replaying the stroke-order animation on every flip.",
		kind: "Chrome extension",
		repo: "https://github.com/mladimatija/migaku-disable-kanji-animation",
	},
	{
		name: "WP GraphQL Astro",
		tone: "orange",
		image: wpGraphqlAstro,
		summary:
			"The code behind this site: a headless WordPress front end built with Astro and GraphQL, open for anyone to reuse.",
		kind: "Site template",
		repo: "https://github.com/mladimatija/wp-graphql-astro",
	},
	{
		name: "GitHub Repo Search",
		tone: "green",
		image: githubRepoSearch,
		summary:
			"Searches GitHub repositories by keyword with language filters, sorting and a debounced input that keeps its state in the URL.",
		kind: "Web app",
		repo: "https://github.com/mladimatija/nextjs-github-repo-search",
		live: {
			href: "https://nextjs-github-repo-search.vercel.app",
			label: "Live demo",
		},
	},
];
