import {
	createCsrfMiddleware,
	createMiddleware,
	createStart,
} from "@tanstack/react-start";
import { securityHeaders } from "./lib/security-headers";

const csrfMiddleware = createCsrfMiddleware({
	filter: (ctx) => ctx.handlerType === "serverFn",
	// Detrás del proxy la petición llega por http: se compara el host.
	origin: (origin, ctx) => {
		try {
			return new URL(origin).host === ctx.request.headers.get("host");
		} catch {
			return false;
		}
	},
});

const securityMiddleware = createMiddleware().server(
	async ({ next, request }) => {
		const nonce = crypto.randomUUID().replaceAll("-", "");
		const result = await next({ context: { nonce } });
		const headers = securityHeaders({
			pathname: new URL(request.url).pathname,
			nonce,
			pocketbaseUrl: import.meta.env.VITE_POCKETBASE_URL,
			// Vite inyecta scripts y websockets propios en desarrollo.
			withCsp: import.meta.env.PROD,
		});
		for (const [name, value] of Object.entries(headers)) {
			result.response.headers.set(name, value);
		}
		return result;
	},
);

export const startInstance = createStart(() => ({
	requestMiddleware: [securityMiddleware, csrfMiddleware],
}));
