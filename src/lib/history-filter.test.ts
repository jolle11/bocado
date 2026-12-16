import { describe, expect, it } from "vitest";
import { historyFilter, matchesWaterLabel } from "./queries";

describe("history search", () => {
	it("matches the water label in any language", () => {
		expect(matchesWaterLabel("agua")).toBe(true);
		expect(matchesWaterLabel("Water")).toBe(true);
		expect(matchesWaterLabel("wass")).toBe(true);
		expect(matchesWaterLabel("tostada")).toBe(false);
		expect(matchesWaterLabel("ag")).toBe(false);
	});

	it("adds water entries to the filter only for water searches", () => {
		expect(historyFilter({ search: "water" })).toContain(
			"entry_type = 'water'",
		);
		expect(historyFilter({ search: "pan" })).not.toContain("entry_type");
	});
});
