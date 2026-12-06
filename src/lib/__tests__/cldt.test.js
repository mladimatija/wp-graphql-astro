import { describe, it, expect } from "vitest";
import {
	daysLabel,
	formatKm,
	isCldtPost,
	parseStage,
	trailPercent,
} from "../cldt";

describe("parseStage", () => {
	it("reads the days, the distance and the bare name", () => {
		expect(
			parseStage("CLDT: Biokovo ❤️ (dan 87 – 88) (1922.31 – 1991.54 km)"),
		).toEqual({
			name: "Biokovo ❤️",
			days: [87, 88],
			km: [1922.31, 1991.54],
		});
	});

	it.each([
		["CLDT: Bye-bye Papuk (dan 15-17) (284.8 – 342.8 km)", [15, 17]],
		["CLDT: Živjela Parenzana (dan 54 -56) (1126.33 – 1184.4 km)", [54, 56]],
	])("copes with the dash written as in %s", (title, days) => {
		expect(parseStage(title).days).toEqual(days);
	});

	it("treats a single day as a one-day range", () => {
		const stage = parseStage(
			"CLDT: Sinjal, Cetina, Zagora (dan 81) (1767.42 – 1800.48 km)",
		);
		expect(stage.days).toEqual([81, 81]);
		expect(stage.name).toBe("Sinjal, Cetina, Zagora");
	});

	it("keeps a hyphen that is part of the name", () => {
		expect(
			parseStage("CLDT: Putevima DUT-a (dan 84 – 86) (1872.55 – 1922.31 km)")
				.name,
		).toBe("Putevima DUT-a");
	});

	it("reads whole-number kilometres", () => {
		expect(parseStage("CLDT: Prvih 100 km (dan 1 – 5) (0 – 100 km)")).toEqual({
			name: "Prvih 100 km",
			days: [1, 5],
			km: [0, 100],
		});
	});

	it("leaves a post without stage details alone", () => {
		expect(parseStage("Croatian Long Distance Trail (2019) – prolog")).toEqual({
			name: "Croatian Long Distance Trail (2019) – prolog",
		});
	});
});

describe("labels", () => {
	it("names one day or a range", () => {
		expect(daysLabel([81, 81])).toBe("Day 81");
		expect(daysLabel([87, 88])).toBe("Days 87–88");
	});

	it("rounds kilometres and groups thousands", () => {
		expect(formatKm(1922.31)).toBe("1,922");
		expect(formatKm(100)).toBe("100");
	});

	it("places a kilometre mark along the trail", () => {
		expect(trailPercent(0)).toBe(0);
		expect(trailPercent(2194.41)).toBe(100);
		expect(trailPercent(5000)).toBe(100);
	});
});

describe("isCldtPost", () => {
	it("goes by the post's categories", () => {
		expect(isCldtPost({ categories: { nodes: [{ uri: "/cldt/" }] } })).toBe(
			true,
		);
		expect(isCldtPost({ categories: { nodes: [{ uri: "/essays/" }] } })).toBe(
			false,
		);
		expect(isCldtPost({})).toBe(false);
	});
});
