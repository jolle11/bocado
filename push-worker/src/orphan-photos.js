// Borra de UploadThing las fotos que no están en ninguna comida (p. ej. el
// usuario cerró la app a mitad de guardar). Solo toca ficheros con más de un
// día de antigüedad para no pisar subidas en curso.

export const ORPHAN_MIN_AGE_MS = 24 * 60 * 60 * 1000;

export function findOrphanKeys(files, referencedKeys, now = Date.now()) {
	return files
		.filter(
			(file) =>
				file.status === "Uploaded" &&
				now - file.uploadedAt > ORPHAN_MIN_AGE_MS &&
				!referencedKeys.has(file.key),
		)
		.map((file) => file.key);
}

export function referencedPhotoKeys(meals) {
	const keys = new Set();
	for (const meal of meals) {
		if (meal.photo_key) keys.add(meal.photo_key);
		for (const photo of Array.isArray(meal.photos) ? meal.photos : []) {
			if (photo?.key) keys.add(photo.key);
			if (photo?.thumb_key) keys.add(photo.thumb_key);
		}
	}
	return keys;
}

/**
 * Freno de emergencia: si de golpe parecen sobrar muchas fotos, lo más probable
 * es que falle la lectura de las comidas, no que las fotos sobren de verdad.
 */
export function assertSafeToDelete({ files, orphans, referenced }) {
	if (orphans === 0) return;
	const limit = Math.max(20, Math.floor(files * 0.3));
	if (referenced === 0 || orphans > limit) {
		throw new Error(
			`Refusing to delete ${orphans} of ${files} files (${referenced} referenced). Set ORPHAN_CLEANUP_FORCE=1 if this is expected`,
		);
	}
}

export async function cleanOrphanPhotos({
	pb,
	utapi,
	now = Date.now(),
	force = false,
}) {
	const files = [];
	for (let offset = 0; ; offset += 500) {
		const page = await utapi.listFiles({ limit: 500, offset });
		files.push(...page.files);
		if (!page.hasMore) break;
	}
	if (files.length === 0) return 0;

	const meals = await pb.collection("meals").getFullList({
		filter: 'photo_key != "" || photos != null',
		fields: "photo_key,photos",
		batch: 1000,
	});
	const referenced = referencedPhotoKeys(meals);
	const orphans = findOrphanKeys(files, referenced, now);
	if (!force) {
		assertSafeToDelete({
			files: files.length,
			orphans: orphans.length,
			referenced: referenced.size,
		});
	}
	for (let i = 0; i < orphans.length; i += 100) {
		await utapi.deleteFiles(orphans.slice(i, i + 100));
	}
	return orphans.length;
}
