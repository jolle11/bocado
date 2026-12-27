import { describe, expect, it } from "vitest";
import { trackablePath } from "./analytics";

describe("trackablePath", () => {
	it("solo deja pasar rutas sin datos personales", () => {
		expect(trackablePath("/")).toBe("/");
		expect(trackablePath("/week/")).toBe("/week");
		expect(trackablePath("/share/abc123")).toBeNull();
		expect(trackablePath("/edit/abc123")).toBeNull();
		expect(trackablePath("/reset-password")).toBeNull();
	});
});
