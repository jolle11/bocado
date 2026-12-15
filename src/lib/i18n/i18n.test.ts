import { format } from "date-fns";
import { describe, expect, it } from "vitest";
import {
	getDateLocale,
	getMessages,
	LANGUAGES,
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
