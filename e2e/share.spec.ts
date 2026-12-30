import { expect, type Page, test } from "@playwright/test";
import PocketBase from "pocketbase";

/**
 * Flujo del enlace compartido: el paciente crea un enlace con rango visible,
 * el nutricionista ve solo ese rango y comenta, y el paciente recibe el
 * comentario. Prepara los datos por API para ir rápido.
 */

// Set by playwright.config.ts; no fallback, so it never seeds another database.
const PB_URL = process.env.VITE_POCKETBASE_URL;
const password = "supersegura123";

function pbDate(date: Date) {
	return date.toISOString().replace("T", " ");
}

function daysAgo(days: number, hour = 13) {
	const date = new Date();
	date.setDate(date.getDate() - days);
	date.setHours(hour, 0, 0, 0);
	return date;
}

async function seedUser(projectName: string) {
	const pb = new PocketBase(PB_URL);
	pb.autoCancellation(false);
	const email = `share-${projectName}-${Date.now()}@test.local`;
	await pb.collection("users").create({
		email,
		password,
		passwordConfirm: password,
		name: "Paciente",
	});
	await pb.collection("users").authWithPassword(email, password);
	const user = pb.authStore.record?.id as string;
	const meal = (description: string, date: Date, extra = {}) =>
		pb.collection("meals").create({
			user,
			description,
			entry_type: "meal",
			meal_type: "comida",
			eaten_at: pbDate(date),
			...extra,
		});
	const visible = await meal("Lentejas visibles", daysAgo(0), {
		tags: ["casa"],
		hunger_before: 4,
		mood: "bien",
	});
	await meal("Comida antigua oculta", daysAgo(10));
	return { pb, email, user, visible };
}

async function login(page: Page, email: string) {
	await page.goto("/login");
	await page.waitForLoadState("networkidle");
	await page.getByLabel("Email").fill(email);
	await page.getByRole("textbox", { name: "Contraseña" }).fill(password);
	await page.getByRole("button", { name: /Entrar|Iniciar sesión/ }).click();
	await expect(page.getByRole("list", { name: "Comidas de hoy" })).toBeVisible();
}

test("el nutricionista ve solo el rango compartido y puede comentar", async ({
	page,
	browser,
}, testInfo) => {
	const { pb, email, user } = await seedUser(testInfo.project.name);

	const token = `e2e${Date.now()}${testInfo.project.name.length}`;
	await pb.collection("share_links").create({
		user,
		token,
		active: true,
		visible_from: pbDate(daysAgo(3, 0)),
		expires_at: pbDate(daysAgo(-7)),
	});

	// Vista pública, en un contexto sin sesión.
	const guest = await browser.newPage();
	await guest.goto(`/share/${token}`);
	await guest.waitForLoadState("networkidle");
	await expect(guest.getByText("Diario de Paciente")).toBeVisible();
	await expect(guest.getByText("Lentejas visibles")).toBeVisible();
	await expect(guest.getByText("Hambre 4/5")).toBeVisible();
	await expect(guest.getByText("Comida antigua oculta")).toHaveCount(0);
	await expect(guest.getByRole("link", { name: "Editar" })).toHaveCount(0);

	await guest.getByRole("button", { name: "Comentar esta comida" }).click();
	await guest.getByLabel("Tu nombre").fill("Dra. García");
	await guest.getByLabel("Comentario").fill("Muy buena elección de legumbre");
	await guest.getByRole("button", { name: "Enviar" }).click();
	await expect(guest.getByText("Muy buena elección de legumbre")).toBeVisible();

	// Informe imprimible.
	await guest.getByRole("button", { name: "Informe" }).click();
	await expect(
		guest.getByRole("button", { name: "Imprimir / PDF" }),
	).toBeVisible();
	await guest.close();

	// El paciente recibe el comentario.
	await login(page, email);
	await expect(page.getByText(/comentario nuevo/)).toBeVisible();
	await page.getByRole("link", { name: /comentario nuevo/ }).click();
	await expect(page.getByText("Muy buena elección de legumbre")).toBeVisible();
	await expect(page.getByText("Dra. García")).toBeVisible();
});

test("un enlace caducado o revocado no muestra datos", async ({
	page,
}, testInfo) => {
	const { pb, user } = await seedUser(`${testInfo.project.name}-exp`);

	const expired = `exp${Date.now()}${testInfo.project.name.length}`;
	await pb.collection("share_links").create({
		user,
		token: expired,
		active: true,
		expires_at: pbDate(daysAgo(1)),
	});
	await page.goto(`/share/${expired}`);
	await expect(page.getByText("Este enlace ha caducado.")).toBeVisible();
	await expect(page.getByText("Lentejas visibles")).toHaveCount(0);

	const revoked = `rev${Date.now()}${testInfo.project.name.length}`;
	const link = await pb
		.collection("share_links")
		.create({ user, token: revoked, active: true });
	await pb.collection("share_links").delete(link.id);
	await page.goto(`/share/${revoked}`);
	await expect(page.getByText("Enlace no válido")).toBeVisible();
});
