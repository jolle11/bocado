import assert from "node:assert/strict";
import test from "node:test";
import {
	cleanOrphanPhotos,
	findOrphanKeys,
	ORPHAN_MIN_AGE_MS,
	referencedPhotoKeys,
} from "./orphan-photos.js";

test("collects keys from legacy and multi-photo meals", () => {
	const keys = referencedPhotoKeys([
		{ photo_key: "a", photos: null },
		{ photo_key: "", photos: [{ key: "b" }, { key: "" }] },
	]);
	assert.deepEqual([...keys].sort(), ["a", "b"]);
});

test("only deletes old, uploaded, unreferenced files", () => {
	const now = 10 * ORPHAN_MIN_AGE_MS;
	const old = now - ORPHAN_MIN_AGE_MS - 1;
	const files = [
		{ key: "kept", status: "Uploaded", uploadedAt: old },
		{ key: "orphan", status: "Uploaded", uploadedAt: old },
		{ key: "recent", status: "Uploaded", uploadedAt: now - 1000 },
		{ key: "pending", status: "Uploading", uploadedAt: old },
	];
	assert.deepEqual(findOrphanKeys(files, new Set(["kept"]), now), ["orphan"]);
});

function fakes(files, meals) {
	const deleted = [];
	return {
		deleted,
		pb: { collection: () => ({ getFullList: async () => meals }) },
		utapi: {
			listFiles: async () => ({ files, hasMore: false }),
			deleteFiles: async (keys) => deleted.push(...keys),
		},
	};
}
const oldFile = (key) => ({ key, status: "Uploaded", uploadedAt: 0 });
const now = 10 * ORPHAN_MIN_AGE_MS;

test("keeps thumbnails of existing meals", async () => {
	const { pb, utapi, deleted } = fakes(
		["photo", "thumb", "orphan"].map(oldFile),
		[{ photos: [{ key: "photo", thumb_key: "thumb" }] }],
	);
	assert.equal(await cleanOrphanPhotos({ pb, utapi, now }), 1);
	assert.deepEqual(deleted, ["orphan"]);
});

test("never deletes everything when the meals come back empty", async () => {
	const { pb, utapi, deleted } = fakes(["a", "b"].map(oldFile), []);
	await assert.rejects(cleanOrphanPhotos({ pb, utapi, now }), /Refusing/);
	assert.deepEqual(deleted, []);
	assert.equal(await cleanOrphanPhotos({ pb, utapi, now, force: true }), 2);
});

test("stops when too many files look orphaned", async () => {
	const files = Array.from({ length: 60 }, (_, i) => oldFile(`f${i}`));
	const { pb, utapi, deleted } = fakes(files, [{ photo_key: "f0" }]);
	await assert.rejects(cleanOrphanPhotos({ pb, utapi, now }), /59 of 60/);
	assert.deepEqual(deleted, []);
});
