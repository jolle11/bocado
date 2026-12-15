import { format } from "date-fns";
import { describe, expect, it } from "vitest";
import {
	getDateLocale,
	getMessages,
	LANGUAGES,
	parseAcceptLanguage,
	resolveRequestLanguage,
	setActiveLanguage,
} from "./index";

describe("i18n", () => {
	it.each(
		LANGUAGES.map((lang) => lang.code),
	)("%s formats every date pattern and has complete lists", (code) => {
		setActiveLanguage(code);
		const t = getMessages();
		const locale = getDateLocale();
		const date = new Date(2026, 3, 15, 9, 5);
		for (const pattern of Object.values(t.dates)) {
			expect(format(date, pattern, { locale })).not.toBe("");
		}
		expect(t.common.weekdayInitials).toHaveLength(7);
		expect(t.hungerLevels).toHaveLength(6);
		expect(t.landing.faqs).toHaveLength(6);
		expect(t.nutritionists.benefits).toHaveLength(6);
	});
});

describe("request language", () => {
	it("parses Accept-Language by weight", () => {
		expect(parseAcceptLanguage("fr-CH, fr;q=0.9, en;q=0.8")).toBe("fr");
		expect(parseAcceptLanguage("ja, en-US;q=0.5, de;q=0.7")).toBe("de");
		expect(parseAcceptLanguage("ja, zh")).toBeNull();
		expect(parseAcceptLanguage(undefined)).toBeNull();
	});

	it("prefers the query, then the cookie, then the header", () => {
		expect(
			resolveRequestLanguage({
				query: "eu",
				cookie: "de",
				acceptLanguage: "en",
			}),
		).toBe("eu");
		expect(
			resolveRequestLanguage({
				query: "xx",
				cookie: "de",
				acceptLanguage: "en",
			}),
		).toBe("de");
		expect(resolveRequestLanguage({ acceptLanguage: "en-US,en" })).toBe("en");
		expect(resolveRequestLanguage({})).toBe("es");
	});
});
