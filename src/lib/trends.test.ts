import { describe, expect, it } from "vitest";
import { getTrends } from "./trends";

const at = (month: number, day: number, hour: number, minute = 0) =>
	new Date(2026, month, day, hour, minute).toISOString();
const meal = (eaten_at: string, extra = {}) => ({
	eaten_at,
	entry_type: "meal" as const,
	meal_type: "comida" as const,
	...extra,
});

describe("getTrends", () => {
	const trends = getTrends({
		meals: [
			meal(at(10, 5, 14)),
			meal(at(11, 1, 14, 30), {
				hunger_before: 4,
				mood: "bien",
				tags: ["casa"],
			}),
			meal(at(11, 1, 15, 30), { hunger_before: 2, fullness_after: 5 }),
			meal(at(11, 3, 14, 40), { hunger_before: 0, mood: "bien" }),
			{ ...meal(at(11, 4, 10)), entry_type: "water" as const },
		],
		start: new Date(2026, 11, 1),
		end: new Date(2026, 11, 31, 23, 59, 59),
		today: new Date(2026, 11, 10),
		previousStart: new Date(2026, 10, 1),
		previousEnd: new Date(2026, 10, 30, 23, 59, 59),
	});

	it("ignora los valores sin indicar en las medias", () => {
		expect(trends.hunger).toBe(3);
		expect(trends.days[0]).toMatchObject({ hunger: 3, fullness: 5 });
		expect(trends.days[2].hunger).toBeNull();
	});

	it("compara la hora habitual con el mes anterior", () => {
		expect(trends.mealTimes).toEqual([
			expect.objectContaining({
				type: "comida",
				count: 3,
				label: "14:40",
				shift: 40,
			}),
		]);
	});

	it("cuenta días transcurridos, ánimo y etiquetas", () => {
		expect(trends.daysLogged).toBe(2);
		expect(trends.elapsedDays).toBe(10);
		expect(trends.moods).toEqual([{ mood: "bien", count: 2 }]);
		expect(trends.tags).toEqual([{ tag: "casa", count: 1 }]);
	});
});
