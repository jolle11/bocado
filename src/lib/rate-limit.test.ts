import { describe, expect, it } from "vitest";
import { clientIp, createRateLimiter } from "./rate-limit";

describe("createRateLimiter", () => {
	it("bloquea al superar el límite y se reinicia tras la ventana", () => {
		const isAllowed = createRateLimiter({ limit: 2, windowMs: 1000 });
		expect(isAllowed("ip", 0)).toBe(true);
		expect(isAllowed("ip", 10)).toBe(true);
		expect(isAllowed("ip", 20)).toBe(false);
		expect(isAllowed("otra", 20)).toBe(true);
		expect(isAllowed("ip", 1001)).toBe(true);
	});

	it("no se fía de la IP que pueda inventar el cliente", () => {
		const request = new Request("https://bocado.test", {
			headers: { "x-real-ip": "1.2.3.4", "x-forwarded-for": "9.9.9.9" },
		});
		expect(clientIp(request)).toBe("1.2.3.4");
	});
});
