import { useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { trackablePath } from "#/lib/analytics";

const SCRIPT_URL = "https://umamis.up.railway.app/script.js";
const WEBSITE_ID = "2f8b3cc5-bc96-4c3f-b736-199008aca20b";

type UmamiPayload = Record<string, unknown>;
declare global {
	interface Window {
		umami?: { track: (build: (props: UmamiPayload) => UmamiPayload) => void };
	}
}

function loadScript() {
	const existing = document.querySelector<HTMLScriptElement>(
		`script[src="${SCRIPT_URL}"]`,
	);
	if (existing) return existing;
	const script = document.createElement("script");
	script.src = SCRIPT_URL;
	script.defer = true;
	script.dataset.websiteId = WEBSITE_ID;
	// Sin seguimiento automático: solo se envía lo que decide `trackablePath`.
	script.dataset.autoTrack = "false";
	document.head.append(script);
	return script;
}

/**
 * Visitas anónimas. Nunca carga ni envía nada en los enlaces compartidos ni al
 * restablecer la contraseña, y descarta ids y búsquedas de la URL.
 */
export function Analytics() {
	const path = useRouterState({
		select: (state) => trackablePath(state.location.pathname),
	});

	useEffect(() => {
		if (!path || !import.meta.env.PROD) return;
		const send = () =>
			window.umami?.track((props) => ({
				...props,
				url: path,
				title: "Bocado",
				referrer: document.referrer.startsWith(window.location.origin)
					? ""
					: document.referrer,
			}));
		if (window.umami) {
			send();
			return;
		}
		const script = loadScript();
		script.addEventListener("load", send, { once: true });
		return () => script.removeEventListener("load", send);
	}, [path]);

	return null;
}
