import { beforeEach, describe, expect, it, vi } from "vitest";

const authRefresh = vi.fn();
const authStore = {
	token: "t",
	clear: vi.fn(() => {
		authStore.token = "";
	}),
};
vi.mock("./pocketbase", () => ({
	pb: { authStore, collection: () => ({ authRefresh }) },
}));
const { refreshSession } = await import("./session");

describe("refreshSession", () => {
	beforeEach(() => {
		authStore.token = "t";
		authStore.clear.mockClear();
		authRefresh.mockReset();
	});

	it("mantiene la sesión si falla la red", async () => {
		authRefresh.mockRejectedValue({ status: 0 });
		expect(await refreshSession({ force: true })).toBe("unknown");
		expect(authStore.clear).not.toHaveBeenCalled();
	});

	it("la cierra si el servidor rechaza el token", async () => {
		authRefresh.mockRejectedValue({ status: 401 });
		expect(await refreshSession({ force: true })).toBe("expired");
		expect(authStore.clear).toHaveBeenCalled();
	});

	it("no repite la renovación si es reciente", async () => {
		authRefresh.mockResolvedValue({});
		await refreshSession({ force: true });
		await refreshSession();
		expect(authRefresh).toHaveBeenCalledTimes(1);
	});
});
