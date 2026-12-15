import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LANGUAGES, messagesFor } from "./index";

// public/manifest-<lang>.webmanifest are static copies of manifest.webmanifest;
// keep their description and lang in step with the dictionaries.
describe("web app manifests", () => {
	const base = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8"));

	it.each(LANGUAGES.map((lang) => lang.code))("%s", (code) => {
		const manifest = JSON.parse(
			readFileSync(`public/manifest-${code}.webmanifest`, "utf8"),
		);
		expect(manifest).toEqual({
			...base,
			lang: code,
			description: messagesFor(code).seo.siteDescription,
		});
	});
});
