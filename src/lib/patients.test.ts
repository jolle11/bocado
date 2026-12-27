import { describe, expect, it } from "vitest";
import { daysLoggedLastWeek, newReplies, shareTokenFrom } from "./patients";

const token = "0123456789abcdef0123456789abcdef";

describe("panel de pacientes", () => {
	it("acepta el enlace entero o solo el token", () => {
		expect(shareTokenFrom(`https://bocado.test/share/${token}`)).toBe(token);
		expect(shareTokenFrom(` https://bocado.test/share/${token}?lang=en `)).toBe(
			token,
		);
		expect(shareTokenFrom(token)).toBe(token);
		expect(
			shareTokenFrom("https://bocado.test/para-nutricionistas"),
		).toBeNull();
		expect(shareTokenFrom("hola")).toBeNull();
	});

	it("cuenta días distintos y deja fuera los de hace más de una semana", () => {
		const recentMeals = [
			new Date(2026, 11, 20, 9),
			new Date(2026, 11, 20, 14),
			new Date(2026, 11, 18, 9),
			new Date(2026, 11, 13, 23),
		].map((date) => date.toISOString());
		expect(daysLoggedLastWeek({ recentMeals }, new Date(2026, 11, 20))).toBe(2);
	});

	it("solo son nuevas las respuestas posteriores a la última visita", () => {
		const replies = ["2026-12-20 10:00:00.000Z", "2026-12-18 10:00:00.000Z"];
		expect(newReplies({ replies }, "2026-12-19 00:00:00.000Z")).toBe(1);
		expect(newReplies({ replies }, undefined)).toBe(2);
	});
});
