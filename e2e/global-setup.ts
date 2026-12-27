import PocketBase from "pocketbase";

/**
 * Los tests crean muchas cuentas desde la misma IP: se quitan los límites de
 * intentos del PocketBase temporal (el servidor ya está arrancado aquí).
 */
export default async function globalSetup() {
	const pb = new PocketBase(process.env.VITE_POCKETBASE_URL);
	await pb
		.collection("_superusers")
		.authWithPassword("e2e@test.local", "supersegura123");
	await pb.settings.update({ rateLimits: { enabled: false } });
}
