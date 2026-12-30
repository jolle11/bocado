import { expect, type Page, test } from "@playwright/test";
import PocketBase from "pocketbase";

// Set by playwright.config.ts; no fallback, so it never seeds another database.
const PB_URL = process.env.VITE_POCKETBASE_URL;
const password = "supersegura123";
let counter = 0;

async function seedUser(name = "Ana") {
	const pb = new PocketBase(PB_URL);
	pb.autoCancellation(false);
	const email = `n-${Date.now()}-${process.pid}-${counter++}@test.local`;
	await pb.collection("users").create({
		email,
		password,
		passwordConfirm: password,
		name,
	});
	await pb.collection("users").authWithPassword(email, password);
	const user = pb.authStore.record?.id as string;
	const addMeal = (description: string, daysAgo = 0, extra = {}) => {
		const date = new Date();
		date.setDate(date.getDate() - daysAgo);
		return pb.collection("meals").create({
			user,
			description,
			entry_type: "meal",
			meal_type: "comida",
			eaten_at: date.toISOString().replace("T", " "),
			...extra,
		});
	};
	return { pb, email, user, addMeal };
}

async function login(page: Page, email: string, pass = password) {
	await page.goto("/login");
	await page.waitForLoadState("networkidle");
	await page.getByLabel("Email").fill(email);
	await page.getByRole("textbox", { name: "Contraseña" }).fill(pass);
	await page.getByRole("button", { name: "Entrar" }).click();
	await expect(page.getByRole("list", { name: "Comidas de hoy" })).toBeVisible();
	// The development-only launcher covers part of the mobile navigation.
	await page.addStyleTag({
		content: '[aria-label="Open TanStack Devtools"]{display:none!important}',
	});
}

test("borrar una comida y deshacerlo", async ({ page }) => {
	const { pb, email, addMeal } = await seedUser();
	const meal = await addMeal("Croquetas");
	await login(page, email);
	const card = page.locator("main").getByText("Croquetas");
	await page.getByRole("button", { name: "Ver Croquetas" }).click();
	await page.getByRole("button", { name: "Borrar entrada" }).click();
	await expect(card).toHaveCount(0);
	await page.getByRole("button", { name: "Deshacer" }).click();
	await expect(card).toBeVisible();
	expect((await pb.collection("meals").getOne(meal.id)).description).toBe(
		"Croquetas",
	);
});

test("repetir una comida desde su tarjeta", async ({ page }) => {
	const { email, addMeal } = await seedUser();
	await addMeal("Paella");
	await login(page, email);
	await page.getByRole("button", { name: "Ver Paella" }).click();
	await page.getByRole("button", { name: "Repetir", exact: true }).click();
	await expect(page.getByLabel("¿Qué has comido?")).toHaveValue("Paella");
	await page.getByRole("button", { name: "Guardar comida" }).click();
	await expect(page.locator("main").getByText("Paella")).toHaveCount(2);
});

test("agua con un toque, de la cantidad elegida, y deshacer", async ({
	page,
}) => {
	const { pb, email } = await seedUser();
	await login(page, email);
	const main = page.locator("main");
	await main
		.getByRole("button", { name: "Cambiar cantidad" })
		.filter({ visible: true })
		.click();
	const amount = main.getByLabel("Otro (ml)").filter({ visible: true });
	await amount.fill("420");
	await amount.press("Enter");
	await main
		.getByRole("button", { name: "Añadir 420 ml de agua" })
		.filter({ visible: true })
		.click();
	await expect(page.getByText("+420 ml de agua")).toBeVisible();
	await expect(main.getByText("420 ml de agua", { exact: true })).toBeVisible();
	const water = await pb.collection("meals").getFullList();
	expect(water.map((item) => [item.entry_type, item.water_ml])).toEqual([
		["water", 420],
	]);
	await page.getByRole("button", { name: "Deshacer" }).click();
	await expect(main.getByText("420 ml de agua", { exact: true })).toHaveCount(
		0,
	);
	expect(await pb.collection("meals").getFullList()).toHaveLength(0);
	// La cantidad se recuerda en la cuenta.
	await expect
		.poll(async () => {
			const [record] = await pb.collection("user_preferences").getFullList();
			return record?.preferences?.quickWaterMl;
		})
		.toBe(420);
});

test("el agua sin conexión se envía al volver", async ({ page, context }) => {
	const { pb, email } = await seedUser();
	await login(page, email);
	await context.setOffline(true);
	await page
		.locator("main")
		.getByRole("button", { name: "Añadir 250 ml de agua" })
		.filter({ visible: true })
		.click();
	await expect(page.getByText("1 entrada pendiente de enviar.")).toBeVisible();
	await context.setOffline(false);
	await expect
		.poll(async () => (await pb.collection("meals").getFullList()).length)
		.toBe(1);
	await expect(page.getByText("1 entrada pendiente de enviar.")).toHaveCount(0);
});

test("recupera el borrador y permite empezar de cero", async ({ page }) => {
	const { email } = await seedUser();
	await login(page, email);
	const open = () =>
		page
			.getByRole("button", { name: "Añadir comida" })
			.or(page.getByRole("link", { name: "Añadir comida" }))
			.filter({ visible: true })
			.first()
			.click();
	const field = page.getByLabel("¿Qué has comido?");
	await open();
	await field.fill("Media tortilla");
	await page.waitForTimeout(700);
	await page.reload();
	await page.goto("/app");
	await open();
	await expect(field).toHaveValue("Media tortilla");
	await page.getByRole("button", { name: "Empezar de cero" }).click();
	await expect(field).toHaveValue("");
	await field.fill("Gazpacho");
	await page.getByRole("button", { name: "Guardar comida" }).click();
	await expect(page.locator("main").getByText("Gazpacho")).toBeVisible();
	await open();
	await expect(field).toHaveValue("");
});

test("no pisa los cambios hechos en otro dispositivo", async ({ page }) => {
	const { pb, email, addMeal } = await seedUser();
	const meal = await addMeal("Sopa");
	await login(page, email);
	await page.getByRole("button", { name: "Ver Sopa" }).click();
	await page.getByRole("link", { name: "Editar", exact: true }).click();
	const field = page.getByLabel("¿Qué has comido?");
	await expect(field).toHaveValue("Sopa");
	await pb.collection("meals").update(meal.id, { description: "Sopa de ajo" });
	await field.fill("Sopa fría");
	await page.getByRole("button", { name: "Guardar cambios" }).click();
	await expect(
		page.getByText("Esta entrada se ha cambiado en otro dispositivo"),
	).toBeVisible();
	expect((await pb.collection("meals").getOne(meal.id)).description).toBe(
		"Sopa de ajo",
	);
});

test("tendencias del mes", async ({ page }) => {
	const { email, addMeal } = await seedUser();
	await addMeal("Arroz", 0, {
		hunger_before: 4,
		fullness_after: 3,
		mood: "genial",
		tags: ["casa"],
	});
	await login(page, email);
	await page.goto("/trends");
	const main = page.locator("main");
	await expect(main.getByText("Hambre media")).toBeVisible();
	await expect(
		main.getByRole("img", { name: "Hambre y saciedad por día" }),
	).toBeVisible();
	await main.getByText("Ver como tabla").click();
	await expect(main.getByRole("cell", { name: "4" }).last()).toBeVisible();
	await expect(main.getByText("Genial")).toBeVisible();
	await main.getByRole("button", { name: "Mes anterior" }).click();
	await expect(main.getByText(/No hay suficientes datos/)).toBeVisible();
});

test("comentario, respuesta y panel del nutricionista", async ({
	page,
	browser,
}) => {
	const patient = await seedUser("Paciente");
	const nutritionist = await seedUser("Nutri");
	const meal = await patient.addMeal("Garbanzos");
	const token = `panel${Date.now()}${counter++}abcdefgh`;
	await patient.pb
		.collection("share_links")
		.create({ user: patient.user, token, active: true });

	// Sin sesión: al entrar vuelve al diario y lo guarda en el panel.
	const context = await browser.newContext({ locale: "es-ES" });
	const nutri = await context.newPage();
	await nutri.goto(`/share/${token}`);
	await nutri.getByRole("link", { name: "Entra para guardarlo" }).click();
	await nutri.waitForLoadState("networkidle");
	await nutri.getByLabel("Email").fill(nutritionist.email);
	await nutri.getByRole("textbox", { name: "Contraseña" }).fill(password);
	await nutri.getByRole("button", { name: "Entrar" }).click();
	await expect(nutri).toHaveURL(`/share/${token}`);
	await nutri.getByRole("button", { name: "Guardar en mi panel" }).click();
	await expect(nutri.getByText("Guardado en tu panel")).toBeVisible();
	await nutri.getByRole("button", { name: "Comentar esta comida" }).click();
	await nutri.getByLabel("Comentario").fill("¿Con verdura?");
	await nutri.getByRole("button", { name: "Enviar" }).click();
	await expect(nutri.getByText("¿Con verdura?")).toBeVisible();

	await login(page, patient.email);
	await page.goto("/comments");
	await page.getByRole("button", { name: "Responder" }).click();
	await page
		.getByRole("textbox", { name: "Responder" })
		.fill("Sí, con espinacas");
	await page.getByRole("button", { name: "Enviar" }).click();
	await expect(page.getByText("Sí, con espinacas")).toBeVisible();
	const replies = await patient.pb
		.collection("share_comments")
		.getFullList({ filter: "from_owner = true" });
	expect(replies.map((reply) => reply.meal)).toEqual([meal.id]);

	await nutri.goto("/patients");
	await expect(nutri.getByText("1 de 7 días con comidas")).toBeVisible();
	await expect(nutri.getByText("1 respuesta nueva")).toBeVisible();
	await nutri.getByRole("link", { name: "Abrir diario" }).click();
	await expect(nutri.getByText("Sí, con espinacas")).toBeVisible();
	await context.close();
});

test("añadir pacientes pegando el enlace", async ({ page }) => {
	const patient = await seedUser("Luis");
	const nutritionist = await seedUser("Nutri");
	const token = `pegado${Date.now()}${counter++}abcdefgh`;
	await patient.pb
		.collection("share_links")
		.create({ user: patient.user, token, active: true });
	await login(page, nutritionist.email);
	await page.goto("/patients");
	await page.getByLabel("Enlace del diario").fill("https://example.com/x");
	await page.getByRole("button", { name: "Añadir paciente" }).click();
	await expect(page.getByText(/no parece de un diario/)).toBeVisible();
	await page
		.getByLabel("Enlace del diario")
		.fill(`https://bocado.test/share/${token}`);
	await page.getByRole("button", { name: "Añadir paciente" }).click();
	await expect(page.getByText("Sin comidas registradas")).toBeVisible();
	// Cambiar el nombre no abre el diario.
	await page.getByRole("button", { name: "Editar: Luis" }).click();
	const alias = page.getByRole("textbox", { name: "Nombre (opcional)" }).last();
	await alias.fill("Luis G.");
	await alias.press("Enter");
	await expect(page.getByRole("heading", { name: "Luis G." })).toBeVisible();
	await page.getByRole("button", { name: /^Quitar paciente/ }).click();
	await expect(page.getByText(/Aún no hay pacientes/)).toBeVisible();
	await page.getByRole("button", { name: "Deshacer" }).click();
	await expect(page.getByRole("heading", { name: "Luis G." })).toBeVisible();
});

test("cambiar la contraseña", async ({ page }) => {
	const { pb, email } = await seedUser();
	await login(page, email);
	await page.goto("/settings");
	await page.getByRole("button", { name: "Cambiar contraseña" }).click();
	const current = page.getByRole("textbox", { name: "Contraseña actual" });
	const next = page.getByRole("textbox", { name: "Contraseña nueva" });
	await current.fill("equivocada");
	await next.fill("otraclave123");
	await page.getByRole("button", { name: "Guardar", exact: true }).click();
	await expect(page.getByText(/Revisa tu contraseña actual/)).toBeVisible();
	await current.fill(password);
	await page.getByRole("button", { name: "Guardar", exact: true }).click();
	await expect(page.getByText("Contraseña cambiada")).toBeVisible();
	await pb.collection("users").authWithPassword(email, "otraclave123");
	// La sesión de este dispositivo sigue abierta.
	await page.goto("/app");
	await expect(page.getByRole("list", { name: "Comidas de hoy" })).toBeVisible();
});

test("recuperar la contraseña y privacidad", async ({ page }) => {
	const { email } = await seedUser();
	// El PocketBase temporal no tiene servidor de correo.
	await page.route("**/request-password-reset", (route) =>
		route.fulfill({
			status: 204,
			headers: {
				"Access-Control-Allow-Origin": "*",
				"Access-Control-Allow-Headers": "*",
			},
		}),
	);
	await page.goto("/login");
	await page.waitForLoadState("networkidle");
	await page.getByRole("link", { name: /olvidado/ }).click();
	await expect(
		page.getByRole("heading", { name: "Recuperar contraseña" }),
	).toBeVisible();
	await page.getByLabel("Email").fill(email);
	await page.getByRole("button", { name: "Enviar enlace" }).click();
	await expect(page.getByText(/recibirás un enlace/)).toBeVisible();

	await page.goto("/reset-password");
	await expect(page.getByText(/no es válido o ha caducado/)).toBeVisible();

	await page.goto("/privacidad?lang=en");
	await expect(
		page.getByRole("heading", { name: "Privacy policy" }),
	).toBeVisible();
});

test("el periodo elegido se guarda en la URL", async ({ page }) => {
	const { email, addMeal } = await seedUser();
	await addMeal("Migas", 7);
	await login(page, email);
	await page.goto("/week");
	const main = page.locator("main");
	await main.getByRole("button", { name: "Semana anterior" }).click();
	await expect(page).toHaveURL(/date=\d{4}-\d{2}-\d{2}/);
	await page.reload();
	await expect(main.getByText("Migas")).toBeVisible();
	await main.getByRole("button", { name: "Volver a esta semana" }).click();
	await expect(page).not.toHaveURL(/date=/);
	await page.goto("/calendar?date=2026-02-30");
	await expect(
		main.getByRole("button", { name: "Mes anterior" }),
	).toBeVisible();
});

test("revocar un enlace pide confirmación", async ({ page }) => {
	const { pb, email, user } = await seedUser();
	const token = `revocar${Date.now()}${counter++}abcdefgh`;
	await pb.collection("share_links").create({ user, token, active: true });
	await login(page, email);
	await page.goto("/settings");
	await page.getByRole("button", { name: "Revocar enlace" }).click();
	await page.getByRole("button", { name: "Cancelar" }).click();
	expect(await pb.collection("share_links").getFullList()).toHaveLength(1);
	await page.getByRole("button", { name: "Revocar enlace" }).click();
	await page.getByRole("button", { name: "Revocar", exact: true }).click();
	await expect(page.getByText(`/share/${token}`)).toHaveCount(0);
	expect(await pb.collection("share_links").getFullList()).toHaveLength(0);
});
