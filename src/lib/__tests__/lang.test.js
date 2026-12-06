import { describe, it, expect } from "vitest";
import { guessPostLang } from "../lang";

describe("guessPostLang", () => {
	it("labels Croatian text as hr", () => {
		expect(
			guessPostLang(
				"Probudio sam se u nedoumici, doručkovali smo i krenuo već žedan na Pelješac",
			),
		).toBe("hr");
	});

	it("labels English text as en", () => {
		expect(guessPostLang("You probably don't need jQuery")).toBe("en");
	});

	it("does not flip on a single Croatian name in English text", () => {
		expect(guessPostLang("A review of a book by Darko Milošić")).toBe("en");
	});

	it("treats empty text as en", () => {
		expect(guessPostLang("")).toBe("en");
	});
});
