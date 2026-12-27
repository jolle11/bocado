import { isIP } from "node:net";

/** Móviles y navegadores de una persona; más sería abuso. */
export const MAX_SUBSCRIPTIONS_PER_USER = 10;

/**
 * La dirección la guarda el navegador del usuario, así que podría apuntar a
 * cualquier sitio: solo se admiten servidores https públicos, por nombre.
 */
export function isAllowedEndpoint(endpoint) {
	let url;
	try {
		url = new URL(endpoint);
	} catch {
		return false;
	}
	const host = url.hostname.replace(/\.$/, "").toLowerCase();
	return (
		url.protocol === "https:" &&
		(url.port === "" || url.port === "443") &&
		!isIP(host.replace(/^\[|\]$/g, "")) &&
		host.includes(".") &&
		!/\.(internal|local|localhost)$/.test(host)
	);
}
