import { expect, type Page, test } from "@playwright/test";

const password = "supersegura123";

/** Desde Ajustes, que es donde está en el móvil y en el escritorio. */
async function chooseAppearance(page: Page, mode: "Claro" | "Oscuro") {
	await page
		.getByRole("group", { name: "Tema claro u oscuro" })
		.getByRole("button", { name: mode })
		.click();
}

/** El botón del menú en el escritorio y el + de la barra en el móvil. */
function addMealControl(page: Page) {
	return page
		.getByRole("button", { name: "Añadir comida" })
		.or(page.getByRole("link", { name: "Añadir comida" }))
		.first();
}

test("registro, añadir comida y compartir", async ({ page }, testInfo) => {
	const email = `e2e-${testInfo.project.name}-${Date.now()}@test.local`;
	await page.goto("/register");
	await page.waitForLoadState("networkidle");
	await page.getByLabel("Nombre").fill("E2E");
	await page.getByLabel("Email").fill(email);
	await page.getByRole("textbox", { name: "Contraseña" }).fill(password);
	await page.getByRole("button", { name: "Crear cuenta" }).click();

	await expect(page.getByRole("list", { name: "Comidas de hoy" })).toBeVisible();
	await page.reload();
	await expect(page).toHaveURL("/app");
	await expect(page.getByRole("list", { name: "Comidas de hoy" })).toBeVisible();
	await page.getByRole("link", { name: "Ajustes" }).click();
	await chooseAppearance(page, "Oscuro");
	await expect(page.locator("html")).toHaveClass(/dark/);
	await chooseAppearance(page, "Claro");
	await expect(page.locator("html")).not.toHaveClass(/dark/);
	await page.goto("/app");
	const addMealLink = addMealControl(page);
	await expect
		.poll(async () => {
			const colors = await addMealLink.evaluate((control) => {
				const element = control.querySelector(".bg-brand") ?? control;
				const expected = document.createElement("span");
				expected.style.color = "var(--brand-foreground)";
				element.append(expected);
				const values = {
					actual: getComputedStyle(element).color,
					expected: getComputedStyle(expected).color,
				};
				expected.remove();
				return values;
			});
			return colors.actual === colors.expected;
		})
		.toBe(true);

	await addMealLink.click();
	await page.getByLabel("¿Qué has comido?").fill("Tostada con aguacate");
	await page.getByRole("button", { name: "Guardar comida" }).click();

	await expect(page.locator("main").getByText("Tostada con aguacate")).toBeVisible();

	await page.getByRole("button", { name: "Ver Tostada con aguacate" }).click();
	await page.getByRole("link", { name: "Editar", exact: true }).click();
	await page
		.getByLabel("¿Qué has comido?")
		.fill("Tostada con aguacate y tomate");
	await page.getByRole("button", { name: "Guardar cambios" }).click();
	await expect(page.locator("main").getByText("Tostada con aguacate y tomate")).toBeVisible();

	await page.getByRole("link", { name: "Diario" }).click();
	await page.getByRole("link", { name: "Semana" }).click();
	await expect(page.locator("main").getByText("Tostada con aguacate y tomate")).toBeVisible();
	await page.getByRole("link", { name: "Calendario" }).click();
	await expect(page.locator("main").getByText("Tostada con aguacate y tomate")).toBeVisible();

	await page.getByRole("link", { name: "Ajustes" }).click();
	const themeButtons = page.getByRole("group", { name: "Apariencia" }).getByRole("button");
	await expect(themeButtons).toHaveCount(8);
	await expect(page.getByRole("button", { name: "Predeterminado" })).toHaveAttribute("aria-pressed", "true");
	await page.getByRole("button", { name: "Lavanda" }).click();
	await expect(page.locator("html")).toHaveClass(/theme-lavender/);
	await chooseAppearance(page, "Oscuro");
	await expect(page.locator("html")).toHaveClass(/theme-lavender/);
	await expect(page.locator("html")).toHaveClass(/dark/);
	await chooseAppearance(page, "Claro");
	await expect(page.locator("html")).toHaveClass(/theme-lavender/);
	await expect(page.locator("html")).not.toHaveClass(/dark/);
	const photosSwitch = page.getByRole("switch", { name: "Fotos en el diario" });
	await expect(photosSwitch).toHaveAttribute("aria-checked", "true");
	await photosSwitch.click();
	await expect(photosSwitch).toHaveAttribute("aria-checked", "false");
	await page.getByRole("button", { name: "Elegir periodo" }).click();
	const visibleDateInputs = page.locator(
		"#share-visible-from, #share-visible-until",
	);
	await expect(visibleDateInputs).toHaveCount(2);
	await expect
		.poll(() =>
			visibleDateInputs.evaluateAll((inputs) =>
				inputs.every((input) => {
					const bounds = input.getBoundingClientRect();
					const container = input.parentElement?.getBoundingClientRect();
					return (
						container !== undefined &&
						bounds.left >= container.left &&
						bounds.right <= container.right
					);
				}),
			),
		)
		.toBe(true);
	await page.getByRole("button", { name: "Todo el diario" }).click();
	await page
		.getByRole("button", { name: "Crear enlace para compartir" })
		.click();
	const shareCode = page.getByText(/^\/share\//);
	await expect(shareCode).toBeVisible();
	const token = (await shareCode.innerText())
		.replace("/share/", "")
		.trim();

	await page.goto(`/share/${token}`);
	await expect(page.getByText("Diario de E2E")).toBeVisible();
	await expect(page.getByText("Tostada con aguacate y tomate")).toBeVisible();
	await page.getByRole("button", { name: "Semanal", exact: true }).click();
	await expect(page.locator("main").getByText("Tostada con aguacate y tomate")).toBeVisible();
	await page.getByRole("button", { name: "Mensual", exact: true }).click();
	await expect(page.locator("main").getByText("Tostada con aguacate y tomate")).toBeVisible();
	await page.getByRole("button", { name: "Diario", exact: true }).click();
	await expect(page.locator("main").getByText("Tostada con aguacate y tomate")).toBeVisible();
});

test("la navegación inferior queda por encima de los registros", async ({
	page,
}, testInfo) => {
	// The bottom navigation only exists below the lg breakpoint.
	test.skip(testInfo.project.name !== "mobile", "mobile layout only");
	const email = `e2e-nav-${testInfo.project.name}-${Date.now()}@test.local`;
	await page.goto("/register");
	await page.waitForLoadState("networkidle");
	await page.getByLabel("Nombre").fill("E2E navegación");
	await page.getByLabel("Email").fill(email);
	await page.getByRole("textbox", { name: "Contraseña" }).fill(password);
	await page.getByRole("button", { name: "Crear cuenta" }).click();

	await addMealControl(page).click();
	await page.getByLabel("¿Qué has comido?").fill("Comida bajo la navegación");
	await page.getByRole("button", { name: "Guardar comida" }).click();
	await expect(
		page.locator("main").getByText("Comida bajo la navegación"),
	).toBeVisible();

	// The development-only TanStack launcher overlaps "Ajustes" on mobile.
	await page
		.getByRole("button", { name: "Open TanStack Devtools" })
		.evaluateAll((buttons) => buttons.forEach((button) => button.remove()));
	const bottomNavigation = page.locator("nav").last();
	const bottomNavigationLinks = bottomNavigation.getByRole("link");
	await expect
		.poll(() =>
			bottomNavigationLinks.evaluateAll((links) =>
				links.every((link) => {
					const bounds = link.getBoundingClientRect();
					const hit = document.elementFromPoint(
						bounds.left + bounds.width / 2,
						bounds.top + bounds.height / 2,
					);
					return hit !== null && link.contains(hit);
				}),
			),
		)
		.toBe(true);

	await page.getByRole("link", { name: "Ajustes" }).click();
	const main = page.locator("main");
	const navigation = bottomNavigation;
	const initialNavigationBottom = await navigation.evaluate(
		(element) => element.getBoundingClientRect().bottom,
	);
	await expect
		.poll(() =>
			main.evaluate((element) => {
				element.scrollTop = element.scrollHeight;
				return element.scrollTop;
			}),
		)
		.toBeGreaterThan(0);
	await expect
		.poll(() =>
			navigation.evaluate((element) => element.getBoundingClientRect().bottom),
		)
		.toBeCloseTo(initialNavigationBottom, 0);
});
