#!/usr/bin/env node
/**
 * Builds src/data/cldt-route.json (Croatia's outline, the trail's line and its
 * section boundaries) from a checkout of github.com/mladimatija/cldt-map.
 * The data derives from OpenStreetMap (ODbL), which the series page credits.
 *
 *   node scripts/build-cldt-route.mjs ../cldt-map
 */

import fs from "node:fs";
import path from "node:path";

const source = path.resolve(process.argv[2] ?? "../cldt-map");
const read = (file) => fs.readFileSync(path.join(source, file), "utf8");

const roadAccess = JSON.parse(read("public/data/road-access.json"));
const boundary = JSON.parse(
	read("public/data/croatia-boundary-simplified.json"),
);
const sectionsSource = read("src/lib/trail-sections.ts");
const { totalKm } = JSON.parse(read("public/trail-osm-tags.json"));

// Section boundaries, read from the map's own definition so the two agree
const sectionEnds = [
	...sectionsSource.matchAll(/shortName: '(\w)'.*?endKm: ([\d.]+|Infinity)/g),
].map(([, name, endKm]) => ({
	name,
	endKm: endKm === "Infinity" ? totalKm : Number(endKm),
}));
if (sectionEnds.length !== 3) {
	throw new Error("Could not read three sections from trail-sections.ts");
}

// Equirectangular, squeezed east-west by the cosine of a middle latitude
const WIDTH = 1000;
const { lngMin, lngMax, latMin, latMax } = boundary.bbox;
const squeeze = Math.cos((((latMin + latMax) / 2) * Math.PI) / 180);
const scale = WIDTH / ((lngMax - lngMin) * squeeze);
const height = Math.round((latMax - latMin) * scale);
const round = (n) => Math.round(n * 10) / 10;
const project = (lng, lat) => [
	round((lng - lngMin) * squeeze * scale),
	round((latMax - lat) * scale),
];

/** Douglas-Peucker: drop points that lie within `tolerance` of the line */
function simplify(points, tolerance) {
	if (points.length < 3) return points;
	const [ax, ay] = points[0];
	const [bx, by] = points.at(-1);
	const length = Math.hypot(bx - ax, by - ay) || 1;
	let worst = 0;
	let index = 0;
	for (let i = 1; i < points.length - 1; i++) {
		const [px, py] = points[i];
		const distance =
			Math.abs((by - ay) * px - (bx - ax) * py + bx * ay - by * ax) / length;
		if (distance > worst) {
			worst = distance;
			index = i;
		}
	}
	if (worst <= tolerance) return [points[0], points.at(-1)];
	return [
		...simplify(points.slice(0, index + 1), tolerance).slice(0, -1),
		...simplify(points.slice(index), tolerance),
	];
}

// Each route point is [x, y, fraction of the trail walked at that point]
const route = simplify(
	roadAccess
		.toSorted((a, b) => a.trailKm - b.trailKm)
		.map(({ lat, lng, trailKm }) => [
			...project(lng, lat),
			Math.round((trailKm / totalKm) * 1e4) / 1e4,
		]),
	1.5,
);

const outline =
	boundary.ring
		.map(
			([lng, lat], i) => `${i === 0 ? "M" : "L"}${project(lng, lat).join(" ")}`,
		)
		.join("") + "Z";

let from = 0;
const sections = sectionEnds.map(({ name, endKm }) => {
	const to = Math.round((endKm / totalKm) * 1e4) / 1e4;
	const section = { name, from, to };
	from = to;
	return section;
});

const output = {
	source: "github.com/mladimatija/cldt-map (OpenStreetMap data, ODbL)",
	routeKm: totalKm,
	viewBox: [WIDTH, height],
	sections,
	outline,
	route,
};

const target = path.resolve("src/data/cldt-route.json");
fs.writeFileSync(target, JSON.stringify(output) + "\n");
console.log(
	`${route.length} route points (from ${roadAccess.length}), ${boundary.ring.length} outline points -> ${target}`,
);
