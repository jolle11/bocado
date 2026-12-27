import { defineConfig, devices } from "@playwright/test";

// Dedicated ports: the tests create users, so they must never reach the
// development app (:3000) or whatever PocketBase is running on :8090.
const port = process.env.E2E_PORT ?? "3100";
const pocketbasePort = process.env.E2E_PB_PORT ?? "8190";
const baseURL = `http://localhost:${port}`;
const pocketbaseURL = `http://127.0.0.1:${pocketbasePort}`;
const image = "bocado-pocketbase-e2e";

// Only valid inside the throwaway container.
const superuser = {
	PB_SUPERUSER_EMAIL: "e2e@test.local",
	PB_SUPERUSER_PASSWORD: "supersegura123",
};

// The specs that seed data through the API read this too.
process.env.VITE_POCKETBASE_URL = pocketbaseURL;

export default defineConfig({
	testDir: "./e2e",
	globalSetup: "./e2e/global-setup.ts",
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	reporter: "html",
	use: {
		baseURL,
		// The app picks its language from the browser; the specs use Spanish texts.
		locale: "es-ES",
		trace: "on-first-retry",
	},
	projects: [
		{ name: "chromium", use: { ...devices["Desktop Chrome"] } },
		{ name: "mobile", use: { ...devices["Pixel 7"] } },
	],
	webServer: [
		{
			name: "PocketBase",
			// No volume: the data disappears with the container.
			command: `docker build -q -f pb/Dockerfile -t ${image} . && exec docker run --rm --name ${image}-${pocketbasePort} -p 127.0.0.1:${pocketbasePort}:8080 -e PB_SUPERUSER_EMAIL -e PB_SUPERUSER_PASSWORD ${image}`,
			env: superuser,
			url: `${pocketbaseURL}/api/health`,
			reuseExistingServer: false,
			timeout: 180_000,
			gracefulShutdown: { signal: "SIGTERM", timeout: 10_000 },
		},
		{
			name: "App",
			command: `pnpm exec vite dev --port ${port} --strictPort`,
			env: {
				...superuser,
				VITE_E2E: "1",
				VITE_POCKETBASE_URL: pocketbaseURL,
				POCKETBASE_URL: pocketbaseURL,
			},
			url: baseURL,
			reuseExistingServer: false,
		},
	],
});
