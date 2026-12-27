import sharp from "sharp";
import {
	IMAGE_TARGET_SIZE,
	needsServerOptimization,
} from "./image-optimization";

export { IMAGE_TARGET_SIZE, needsServerOptimization };

const SERVER_ENCODINGS = [
	{ maxDimension: 1600, quality: 78 },
	{ maxDimension: 1600, quality: 68 },
	{ maxDimension: 1280, quality: 68 },
	{ maxDimension: 1024, quality: 62 },
	{ maxDimension: 800, quality: 58 },
] as const;

export async function optimizeImageOnServer(input: Buffer) {
	let smallest: Buffer | undefined;

	for (const encoding of SERVER_ENCODINGS) {
		const output = await sharp(input, { failOn: "error" })
			.rotate()
			.resize({
				width: encoding.maxDimension,
				height: encoding.maxDimension,
				fit: "inside",
				withoutEnlargement: true,
			})
			.webp({
				quality: encoding.quality,
				effort: 4,
			})
			.toBuffer();

		if (!smallest || output.length < smallest.length) smallest = output;
		if (output.length <= IMAGE_TARGET_SIZE) return output;
	}

	if (!smallest || smallest.length > IMAGE_TARGET_SIZE) {
		throw new Error("Image could not be optimized below the storage limit");
	}
	return smallest;
}

const THUMBNAIL_WIDTH = 800;

/** Miniatura para las tarjetas del diario. */
export function createThumbnail(input: Buffer) {
	return sharp(input, { failOn: "error" })
		.rotate()
		.resize({ width: THUMBNAIL_WIDTH, withoutEnlargement: true })
		.webp({ quality: 70, effort: 4 })
		.toBuffer();
}

/** Metadatos que pueden contener ubicación, autor o modelo de cámara. */
export async function hasPrivateMetadata(input: Buffer) {
	const metadata = await sharp(input).metadata();
	return Boolean(metadata.exif || metadata.xmp || metadata.iptc);
}
