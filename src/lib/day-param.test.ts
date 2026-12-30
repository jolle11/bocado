import { describe, expect, it } from "vitest";
import { parseDayParam, toDayParam, validDayParam } from "./day-param";

describe("day-param", () => {
	it("acepta solo días que existen", () => {
		expect(validDayParam("2026-02-28")).toBe("2026-02-28");
		expect(validDayParam("2026-02-30")).toBeUndefined();
		expect(validDayParam("2026-2-3")).toBeUndefined();
		expect(validDayParam(20260228)).toBeUndefined();
	});

	it("va y vuelve sin cambiar de día", () => {
		expect(toDayParam(parseDayParam("2026-12-29"))).toBe("2026-12-29");
		expect(parseDayParam("2026-12-29").getHours()).toBe(0);
	});
});
