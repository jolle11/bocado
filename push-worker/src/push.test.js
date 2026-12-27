import assert from "node:assert/strict";
import test from "node:test";
import { commentNotification, notifyComments } from "./comments.js";
import { isAllowedEndpoint } from "./push.js";
import { ensureSession } from "./session.js";

test("only public https push services", () => {
	for (const good of [
		"https://fcm.googleapis.com/fcm/send/x",
		"https://web.push.apple.com/x",
		"https://updates.push.services.mozilla.com/wpush/v2/x",
	])
		assert.equal(isAllowedEndpoint(good), true, good);
	for (const bad of [
		"http://fcm.googleapis.com/x",
		"https://127.0.0.1/x",
		"https://[::1]/x",
		"https://2130706433/x",
		"https://localhost/x",
		"https://pocketbase.railway.internal/x",
		"https://example.com:8080/x",
		"nope",
	])
		assert.equal(isAllowedEndpoint(bad), false, bad);
});

test("logs in again when the server rejects the stored token", async () => {
	const calls = [];
	const pb = {
		authStore: { isValid: true, clear: () => calls.push("clear") },
		collection: () => ({
			authRefresh: async () => {
				throw new Error("401");
			},
			authWithPassword: async () => calls.push("login"),
		}),
	};
	await ensureSession(pb, "a", "b");
	assert.deepEqual(calls, ["clear", "login"]);
});

function commentsPb(comments, preferences) {
	const notified = [];
	return {
		notified,
		pb: {
			filter: (_, { user }) => user,
			collection: (name) =>
				name === "share_comments"
					? {
							getList: async () => ({ items: comments }),
							update: async (id) => notified.push(id),
						}
					: {
							getFullList: async ({ filter }) =>
								preferences[filter]
									? [{ preferences: preferences[filter] }]
									: [],
						},
		},
	};
}

test("one push per person, only to those who asked for it", async () => {
	const created = "2026-12-20 10:00:00.000Z";
	const { pb, notified } = commentsPb(
		[
			{ id: "1", user: "yes", created },
			{ id: "2", user: "yes", created },
			{ id: "3", user: "no", created },
			{ id: "4", user: "yes", created, read: true },
		],
		{ yes: { commentAlerts: true, language: "en" }, no: {} },
	);
	const sent = [];
	const total = await notifyComments({
		pb,
		now: Date.parse("2026-12-20T10:01:00Z"),
		subscriptionsFor: async (users) => new Map(users.map((u) => [u, [u]])),
		send: async (devices, payload) => sent.push([devices, payload]),
	});
	assert.equal(total, 1);
	assert.deepEqual(sent, [[["yes"], commentNotification(2, "en")]]);
	assert.deepEqual(notified, ["1", "2", "4", "3"]);
});
