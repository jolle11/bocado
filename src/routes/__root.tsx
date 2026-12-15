import type { QueryClient } from "@tanstack/react-query";
import {
	createRootRouteWithContext,
	HeadContent,
	Scripts,
} from "@tanstack/react-router";
import { lazy, Suspense, useEffect } from "react";
import { Toaster } from "#/components/toaster";
import { useLanguage } from "#/lib/i18n";
import {
	applySavedLanguage,
	applyTheme,
	readThemePreference,
} from "#/lib/preferences";
import { OG_IMAGE, SITE_NAME } from "#/lib/seo";

import appCss from "../styles.css?url";

// Devtools only in development and loaded lazily, so they never reach the
// production bundle.
const Devtools =
	import.meta.env.DEV && !import.meta.env.VITE_E2E
		? lazy(async () => {
				const [{ TanStackDevtools }, { TanStackRouterDevtoolsPanel }] =
					await Promise.all([
						import("@tanstack/react-devtools"),
						import("@tanstack/react-router-devtools"),
					]);
				return {
					default: () => (
						<TanStackDevtools
							config={{ position: "bottom-right" }}
							plugins={[
								{
									name: "Tanstack Router",
									render: <TanStackRouterDevtoolsPanel />,
								},
							]}
						/>
					),
				};
			})
		: null;

export const Route = createRootRouteWithContext<{
	queryClient: QueryClient;
}>()({
	head: () => ({
		meta: [
			{
				charSet: "utf-8",
			},
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1, viewport-fit=cover",
			},
			{
				title: "Bocado",
			},
			{
				name: "description",
				content: "Diario de comidas para compartir con tu nutricionista",
			},
			{
				name: "theme-color",
				content: "#e7f3ec",
			},
			{
				name: "apple-mobile-web-app-capable",
				content: "yes",
			},
			{
				name: "apple-mobile-web-app-status-bar-style",
				content: "default",
			},
			{
				name: "application-name",
				content: "Bocado",
			},
			{
				name: "mobile-web-app-capable",
				content: "yes",
			},
			{ property: "og:type", content: "website" },
			{ property: "og:site_name", content: SITE_NAME },
			{ property: "og:locale", content: "es_ES" },
			{ property: "og:title", content: "Bocado" },
			{
				property: "og:description",
				content: "Diario de comidas para compartir con tu nutricionista",
			},
			{ property: "og:image", content: OG_IMAGE },
			{ property: "og:image:width", content: "1200" },
			{ property: "og:image:height", content: "630" },
			{
				property: "og:image:alt",
				content:
					"Bocado, tu diario de comidas para compartir con tu nutricionista",
			},
			{ name: "twitter:card", content: "summary_large_image" },
			{ name: "twitter:image", content: OG_IMAGE },
		],
		links: [
			{ rel: "preconnect", href: "https://fonts.googleapis.com" },
			{
				rel: "preconnect",
				href: "https://fonts.gstatic.com",
				crossOrigin: "anonymous",
			},
			{
				rel: "stylesheet",
				href: "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=Manrope:wght@400;500;600;700;800&display=swap",
			},
			{
				rel: "stylesheet",
				href: appCss,
			},
			{
				rel: "manifest",
				href: "/manifest.webmanifest",
			},
			{
				rel: "apple-touch-icon",
				sizes: "180x180",
				href: "/apple-touch-icon.png",
			},
			{
				rel: "icon",
				type: "image/png",
				sizes: "32x32",
				href: "/favicon-32.png",
			},
			{
				rel: "icon",
				type: "image/png",
				sizes: "16x16",
				href: "/favicon-16.png",
			},
			{
				rel: "icon",
				type: "image/x-icon",
				href: "/favicon.ico",
			},
		],
	}),
	shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
	useEffect(() => {
		const syncTheme = () => applyTheme(readThemePreference());
		const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
		syncTheme();
		applySavedLanguage();
		systemTheme.addEventListener("change", syncTheme);
		if ("serviceWorker" in navigator && import.meta.env.PROD) {
			navigator.serviceWorker.register("/sw.js");
		}
		return () => systemTheme.removeEventListener("change", syncTheme);
	}, []);

	const language = useLanguage();

	return (
		<html lang={language} suppressHydrationWarning>
			<head>
				<HeadContent />
				<link rel="preconnect" href="https://umamis.up.railway.app" />
				<script
					defer
					src="https://umamis.up.railway.app/script.js"
					data-website-id="2f8b3cc5-bc96-4c3f-b736-199008aca20b"
				/>
			</head>
			<body>
				{children}
				<Toaster />
				{Devtools && (
					<Suspense>
						<Devtools />
					</Suspense>
				)}
				<Scripts />
			</body>
		</html>
	);
}
