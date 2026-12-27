// @vitest-environment node
import sharp from "sharp";
import { expect, it } from "vitest";
import {
	createThumbnail,
	hasPrivateMetadata,
	optimizeImageOnServer,
} from "./optimize-image.server";

it("quita los metadatos de la foto y de la miniatura", async () => {
	const original = await sharp({
		create: { width: 2000, height: 1500, channels: 3, background: "#d9730d" },
	})
		.withExif({ IFD3: { GPSLatitude: "41/1 23/1 0/1" } })
		.jpeg()
		.toBuffer();
	expect(await hasPrivateMetadata(original)).toBe(true);

	const photo = await optimizeImageOnServer(original);
	const thumb = await createThumbnail(original);
	expect(await hasPrivateMetadata(photo)).toBe(false);
	expect(await hasPrivateMetadata(thumb)).toBe(false);
	expect((await sharp(thumb).metadata()).width).toBe(800);
});
