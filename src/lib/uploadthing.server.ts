import {
	createRouteHandler,
	createUploadthing,
	type FileRouter,
	UploadThingError,
	UTApi,
	UTFile,
} from "uploadthing/server";
import {
	createThumbnail,
	hasPrivateMetadata,
	needsServerOptimization,
	optimizeImageOnServer,
} from "./optimize-image.server";
import { authenticateRequest } from "./pocketbase.server";
import type { MealPhoto } from "./types";

const f = createUploadthing();
const utapi = new UTApi();

async function uploadWebp(name: string, content: Buffer) {
	const result = await utapi.uploadFiles(
		new UTFile([new Uint8Array(content)], `${name}.webp`, {
			type: "image/webp",
		}),
	);
	if (result.error) throw new Error(result.error.message);
	return { url: result.data.ufsUrl, key: result.data.key };
}

/**
 * Garantiza que lo publicado pesa poco y no lleva metadatos (el navegador ya
 * lo intenta, pero no se puede confiar en él), y crea la miniatura.
 */
async function processUploadedFile(file: {
	key: string;
	name: string;
	size: number;
	ufsUrl: string;
}): Promise<MealPhoto> {
	const uploaded = [file.key];
	try {
		const response = await fetch(file.ufsUrl);
		if (!response.ok) throw new Error("Uploaded image could not be downloaded");
		const input = Buffer.from(await response.arrayBuffer());
		const baseName = file.name.replace(/\.[^.]+$/, "");

		let photo: MealPhoto = { url: file.ufsUrl, key: file.key };
		if (
			needsServerOptimization(file.size) ||
			(await hasPrivateMetadata(input))
		) {
			photo = await uploadWebp(baseName, await optimizeImageOnServer(input));
			uploaded.push(photo.key);
			const deletion = await utapi.deleteFiles(file.key);
			if (!deletion.success) {
				throw new Error("Original image could not be deleted");
			}
		}

		// Sin miniatura la app usa la foto completa: no merece fallar la subida.
		try {
			const thumb = await uploadWebp(
				`${baseName}-thumb`,
				await createThumbnail(input),
			);
			photo = { ...photo, thumb_url: thumb.url, thumb_key: thumb.key };
		} catch (error) {
			console.error("Could not create thumbnail", error);
		}
		return photo;
	} catch (error) {
		try {
			await utapi.deleteFiles(uploaded);
		} catch (cleanupError) {
			console.error(
				"Could not clean up failed image optimization",
				cleanupError,
			);
		}
		throw new UploadThingError({
			code: "UPLOAD_FAILED",
			message: "No se pudo optimizar la imagen",
			cause: error,
		});
	}
}

export const uploadRouter = {
	mealImage: f(
		{
			image: { maxFileSize: "8MB", maxFileCount: 5 },
		},
		{ awaitServerData: true },
	)
		.middleware(async ({ req }) => {
			try {
				const user = await authenticateRequest(req);
				if (!user) throw new Error("Unauthenticated");
				return { userId: user.id };
			} catch {
				throw new UploadThingError({
					code: "FORBIDDEN",
					message: "Inicia sesión para subir imágenes",
				});
			}
		})
		.onUploadComplete(({ file }) => processUploadedFile(file)),
} satisfies FileRouter;

export type UploadRouter = typeof uploadRouter;

export const uploadthingHandler = createRouteHandler({
	router: uploadRouter,
});
