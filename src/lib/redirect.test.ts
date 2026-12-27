import { expect, it } from "vitest";
import { safeRedirect } from "./redirect";

it("solo acepta rutas de la propia app", () => {
	expect(safeRedirect("/share/abc")).toBe("/share/abc");
	for (const bad of [
		"//evil.com",
		"/\\evil.com",
		"https://evil.com",
		"javascript:alert(1)",
		undefined,
	]) {
		expect(safeRedirect(bad)).toBeUndefined();
	}
});
