import { StartClient } from "@tanstack/react-start/client";
import { StrictMode, startTransition } from "react";
import { hydrateRoot } from "react-dom/client";
import { DEFAULT_LANGUAGE, isLanguage, loadLanguage } from "./lib/i18n";

// Solo se descarga el idioma en el que el servidor pintó la página, y tiene que
// estar listo antes de hidratar.
const rendered = document.documentElement.lang;
const language = isLanguage(rendered) ? rendered : DEFAULT_LANGUAGE;

loadLanguage(language).then(() =>
	startTransition(() => {
		hydrateRoot(
			document,
			<StrictMode>
				<StartClient />
			</StrictMode>,
		);
	}),
);
