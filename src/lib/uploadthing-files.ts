import { pb } from "./pocketbase";

/** Máximo de ficheros por petición que acepta /api/uploadthing-files. */
export const MAX_KEYS_PER_REQUEST = 50;

export async function deleteUploadthingFiles(keys: string[]) {
	const uniqueKeys = [...new Set(keys.filter(Boolean))];
	let failed = false;
	for (let i = 0; i < uniqueKeys.length; i += MAX_KEYS_PER_REQUEST) {
		const response = await fetch("/api/uploadthing-files", {
			method: "POST",
			headers: {
				Authorization: `Bearer ${pb.authStore.token}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				keys: uniqueKeys.slice(i, i + MAX_KEYS_PER_REQUEST),
			}),
		});
		// Una tanda fallida no impide borrar las demás.
		if (!response.ok) failed = true;
	}
	if (failed) throw new Error("Could not delete UploadThing files");
}
