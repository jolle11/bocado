import { expect, test } from "@playwright/test";

// Raw server HTML, before any JavaScript runs: what crawlers see and what the
// visitor sees before hydration.
async function serverHtml(
	request: import("@playwright/test").APIRequestContext,
	path: string,
	headers: Record<string, string> = {},
) {
	const response = await request.get(path, { headers });
	expect(response.ok()).toBe(true);
	return response.text();
}

test("?lang= renders the landing in that language on the server", async ({
	request,
}) => {
	const html = await serverHtml(request, "/?lang=de");
	expect(html).toContain('<html lang="de"');
	expect(html).toContain(
		"<title>Bocado | Ernährungstagebuch zum Teilen mit deiner Ernährungsberatung</title>",
	);
	expect(html).toContain(
		'rel="canonical" href="https://bocado.up.railway.app/?lang=de"',
	);
	expect(html).toMatch(/hreflang="eu"/i);
	expect(html).toMatch(/hreflang="x-default"/i);
	expect(html).toContain("/manifest-de.webmanifest");
});

test("Accept-Language picks the server language", async ({ request }) => {
	const html = await serverHtml(request, "/para-nutricionistas", {
		"accept-language": "fr-CH, fr;q=0.9, en;q=0.8",
	});
	expect(html).toContain('<html lang="fr"');
	expect(html).toContain("Bocado pour nutritionnistes");
});

test("the language cookie beats Accept-Language", async ({ request }) => {
	const html = await serverHtml(request, "/", {
		"accept-language": "fr",
		cookie: "bocado-lang=eu",
	});
	expect(html).toContain('<html lang="eu"');
});

test("changing the language in settings sticks across reloads", async ({
	page,
}, testInfo) => {
	const email = `e2e-i18n-${testInfo.project.name}-${Date.now()}@test.local`;
	await page.goto("/register");
	await page.waitForLoadState("networkidle");
	await page.getByLabel("Nombre").fill("E2E");
	await page.getByLabel("Email").fill(email);
	await page.getByRole("textbox", { name: "Contraseña" }).fill("supersegura123");
	await page.getByRole("button", { name: "Crear cuenta" }).click();
	await expect(page.getByRole("list", { name: "Comidas de hoy" })).toBeVisible();

	await page.goto("/settings");
	await page.getByLabel("Idioma").selectOption("en");
	await expect(page.locator("html")).toHaveAttribute("lang", "en");
	await expect(page.getByLabel("Language")).toHaveValue("en");

	// The server renders English straight away (cookie), with no Spanish flash.
	const html = await (await page.request.get("/settings")).text();
	expect(html).toContain('<html lang="en"');

	await page.reload();
	await expect(page.getByLabel("Language")).toHaveValue("en");
	await expect(page.getByRole("link", { name: "Settings" }).first()).toBeVisible();
});
