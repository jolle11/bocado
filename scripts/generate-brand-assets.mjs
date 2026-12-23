/**
 * Generates every logo, icon and social image in public/ from one drawing.
 *
 * Usage: node scripts/generate-brand-assets.mjs
 * Needs Playwright's Chromium and network access (Google Fonts) for the OG image.
 */
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const SAFFRON = "#f4b93f";
const INK = "#234031";
const CREAM = "#fff8e3";
const out = (name) =>
	fileURLToPath(new URL(`../public/${name}`, import.meta.url));

/** The bitten "b", on a 100x100 canvas. */
const mark = (color) =>
	`<mask id="bite"><rect width="100" height="100" fill="#fff"/><circle cx="53" cy="60" r="10.5"/><circle cx="63.5" cy="32" r="7"/><circle cx="74.5" cy="38.5" r="8.5"/><circle cx="81.5" cy="50" r="7"/></mask><g fill="${color}" mask="url(#bite)"><path d="M24 21.5a8.5 8.5 0 0 1 17 0V60H24z"/><circle cx="52" cy="60" r="28"/></g>`;

const svg = (body) =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${body}</svg>`;

/** Mark centred on a saffron tile. */
const tile = ({ radius, scale }) =>
	svg(
		`<rect width="100" height="100" rx="${radius}" fill="${SAFFRON}"/><g transform="translate(50 50) scale(${scale}) translate(-52 -50.5)">${mark(INK)}</g>`,
	);

const png = (source, size) =>
	sharp(Buffer.from(source), { density: 72 * Math.max(1, size / 100) * 2 })
		.resize(size, size)
		.png()
		.toBuffer();

/** ICO container with embedded PNGs. */
function ico(images) {
	const header = Buffer.alloc(6 + images.length * 16);
	header.writeUInt16LE(1, 2);
	header.writeUInt16LE(images.length, 4);
	let offset = header.length;
	images.forEach(({ size, data }, index) => {
		const entry = 6 + index * 16;
		header.writeUInt8(size, entry);
		header.writeUInt8(size, entry + 1);
		header.writeUInt16LE(1, entry + 4);
		header.writeUInt16LE(32, entry + 6);
		header.writeUInt32LE(data.length, entry + 8);
		header.writeUInt32LE(offset, entry + 12);
		offset += data.length;
	});
	return Buffer.concat([header, ...images.map(({ data }) => data)]);
}

const rounded = tile({ radius: 23, scale: 0.8 });
const square = tile({ radius: 0, scale: 0.78 });
const small = tile({ radius: 20, scale: 0.98 });

await writeFile(out("logo.svg"), `${rounded}\n`);
await writeFile(out("logo192.png"), await png(rounded, 192));
await writeFile(out("logo512.png"), await png(rounded, 512));
// Full bleed: Android and iOS apply their own shape.
await writeFile(out("logo-maskable-512.png"), await png(square, 512));
await writeFile(out("apple-touch-icon.png"), await png(square, 180));
// Android only uses the alpha channel of notification badges.
await writeFile(out("badge-96.png"), await png(svg(mark("#fff")), 96));

const favicons = await Promise.all(
	[16, 32, 48].map(async (size) => ({ size, data: await png(small, size) })),
);
await writeFile(out("favicon-16.png"), favicons[0].data);
await writeFile(out("favicon-32.png"), favicons[1].data);
await writeFile(out("favicon.ico"), ico(favicons));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(
	`<!doctype html><html lang="es"><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700&family=Manrope:wght@500&display=block">
<style>
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;background:${SAFFRON};color:${INK};font-family:"Bricolage Grotesque";font-weight:700;letter-spacing:-.05em}
div,h1,p{position:absolute}
.art{width:760px;left:560px;top:-62px}
.brand{display:flex;align-items:center;gap:4px;left:60px;top:56px;font-size:54px}
.brand svg{width:92px}
h1{left:78px;top:198px;font-size:80px;line-height:1.02}
p{left:80px;bottom:62px;width:470px;font:500 30px/1.35 Manrope;letter-spacing:0}
</style>
<div class="art">${svg(mark(CREAM))}</div>
<div class="brand">${svg(mark(INK))}bocado</div>
<h1>Tu día,<br>plato a plato.</h1>
<p>El diario de comidas que compartes con tu nutricionista.</p></html>`,
	{ waitUntil: "networkidle" },
);
const fontsLoaded = await page.evaluate(async () => {
	await document.fonts.ready;
	return [...document.fonts].some(
		(font) => font.family.includes("Bricolage") && font.status === "loaded",
	);
});
if (!fontsLoaded) throw new Error("Google Fonts did not load");
const og = await page.screenshot();
await browser.close();
await sharp(og).png({ palette: true }).toFile(out("og-image.png"));
