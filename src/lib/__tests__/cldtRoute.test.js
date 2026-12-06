import { describe, it, expect } from "vitest";
import {
	MAP_VIEW_BOX,
	SECTIONS,
	pointAt,
	routePath,
	sectionAt,
} from "../cldtRoute";

describe("sections", () => {
	it("cover the trail end to end without gaps", () => {
		expect(SECTIONS.map((section) => section.name)).toEqual(["A", "B", "C"]);
		expect(SECTIONS[0].from).toBe(0);
		expect(SECTIONS.at(-1).to).toBe(1);
		expect(SECTIONS[1].from).toBe(SECTIONS[0].to);
		expect(SECTIONS[2].from).toBe(SECTIONS[1].to);
	});

	it("put a kilometre mark in its section", () => {
		expect(sectionAt(0).name).toBe("A");
		// "Kraj sekcije A i novi početak" starts at 555.3 km
		expect(sectionAt(555.3).name).toBe("A");
		expect(sectionAt(726.47).name).toBe("B");
		expect(sectionAt(1922.31).name).toBe("C");
		expect(sectionAt(2194.41).name).toBe("C");
	});
});

describe("route geometry", () => {
	it("starts in the east and ends in the south", () => {
		const [width, height] = MAP_VIEW_BOX;
		const [startX, startY] = pointAt(0);
		const [endX, endY] = pointAt(1);
		expect(startX).toBeGreaterThan(width * 0.9);
		expect(startY).toBeLessThan(height * 0.5);
		expect(endY).toBeGreaterThan(height * 0.85);
		expect(endX).toBeLessThan(startX);
	});

	it("draws a stretch from its own start to its own end", () => {
		const path = routePath(0.25, 0.3);
		const [x, y] = pointAt(0.25);
		expect(path.startsWith(`M${Math.round(x * 10) / 10} `)).toBe(true);
		expect(path).toContain("L");
		expect(y).toBeGreaterThan(0);
	});

	it("draws a longer line for a longer stretch", () => {
		expect(routePath(0, 1).length).toBeGreaterThan(routePath(0.4, 0.5).length);
	});
});
