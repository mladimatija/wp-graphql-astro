import { describe, it, expect } from "vitest";
import { topoSvg } from "../topo";

describe("topoSvg", () => {
	it("draws the same map for the same seed", () => {
		expect(topoSvg({ seed: 3 })).toBe(topoSvg({ seed: 3 }));
	});

	it("draws a different map for another seed", () => {
		expect(topoSvg({ seed: 3 })).not.toBe(topoSvg({ seed: 4 }));
	});

	it("is one path of whole-number coordinates", () => {
		const svg = topoSvg();
		expect(svg).toMatch(/^<svg [^>]*viewBox="0 0 1200 1200"/);
		const d = svg.match(/ d="([^"]*)"/)[1];
		expect(d).toMatch(/^M\d+ \d+[QL]/);
		expect(d).not.toMatch(/NaN|Infinity|\./);
	});

	it("stays small enough to load on every page", () => {
		expect(topoSvg().length).toBeLessThan(60_000);
	});
});
