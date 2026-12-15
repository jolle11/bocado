import assert from "node:assert/strict";
import test from "node:test";
import {
	isDuplicateDeliveryError,
	isReminderDue,
	localDateTime,
	mealWasRegistered,
	notificationFor,
} from "./reminders.js";

test("uses the user's time zone", () => {
	assert.deepEqual(
		localDateTime(new Date("2026-08-15T07:30:00Z"), "Europe/Madrid"),
		{
			day: "2026-08-15",
			time: "09:30",
		},
	);
});

test("only becomes due between the configured time and window end", () => {
	const preference = { enabled: true, time: "09:30", windowEnd: "10:00" };
	assert.equal(isReminderDue(preference, "09:29"), false);
	assert.equal(isReminderDue(preference, "09:30"), true);
	assert.equal(isReminderDue(preference, "10:31"), false);
});

test("extends the window when the chosen time is past the default end", () => {
	const preference = { enabled: true, time: "10:30", windowEnd: "10:00" };
	assert.equal(isReminderDue(preference, "10:30"), true);
	assert.equal(isReminderDue(preference, "11:30"), true);
	assert.equal(isReminderDue(preference, "11:31"), false);
	const late = { enabled: true, time: "23:30", windowEnd: "23:00" };
	assert.equal(isReminderDue(late, "23:59"), true);
	assert.equal(isReminderDue({ ...late, enabled: false }, "23:45"), false);
});

test("only a meal of the matching type suppresses the reminder", () => {
	const meals = [
		{
			entry_type: "water",
			meal_type: "desayuno",
			eaten_at: "2026-08-15 07:00:00.000Z",
		},
		{
			entry_type: "meal",
			meal_type: "comida",
			eaten_at: "2026-08-15 12:00:00.000Z",
		},
	];
	assert.equal(
		mealWasRegistered(meals, "desayuno", "2026-08-15", "Europe/Madrid"),
		false,
	);
	assert.equal(
		mealWasRegistered(meals, "comida", "2026-08-15", "Europe/Madrid"),
		true,
	);
});

test("only treats unique-index violations as duplicate deliveries", () => {
	assert.equal(
		isDuplicateDeliveryError({
			status: 400,
			response: { data: { user: { code: "validation_not_unique" } } },
		}),
		true,
	);
	assert.equal(
		isDuplicateDeliveryError({
			status: 400,
			response: { data: { user: { code: "validation_required" } } },
		}),
		false,
	);
	assert.equal(isDuplicateDeliveryError({ status: 500 }), false);
});

test("notificationFor uses the user language, falling back to Spanish", () => {
	assert.equal(
		notificationFor("cena", "2026-01-01", "en").title,
		"Had dinner yet?",
	);
	assert.equal(
		notificationFor("cena", "2026-01-01", "xx").title,
		"¿Ya has cenado?",
	);
	assert.equal(notificationFor("cena", "2026-01-01").title, "¿Ya has cenado?");
});
