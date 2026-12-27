const ANALYTICS_ORIGIN = "https://umamis.up.railway.app";

function originOf(url: string | undefined) {
	try {
		return url ? new URL(url).origin : "";
	} catch {
		return "";
	}
}

export function contentSecurityPolicy(nonce: string, pocketbaseUrl?: string) {
	const directives: Record<string, string[]> = {
		"default-src": ["'self'"],
		"script-src": ["'self'", `'nonce-${nonce}'`, ANALYTICS_ORIGIN],
		// React y Radix usan estilos en línea.
		"style-src": ["'self'", "'unsafe-inline'"],
		"font-src": ["'self'", "data:"],
		"img-src": [
			"'self'",
			"blob:",
			"data:",
			"https://*.ufs.sh",
			"https://utfs.io",
			"https://*.utfs.io",
		],
		"connect-src": [
			"'self'",
			originOf(pocketbaseUrl) || "http://127.0.0.1:8090",
			ANALYTICS_ORIGIN,
			"https://*.uploadthing.com",
		],
		"worker-src": ["'self'"],
		"manifest-src": ["'self'"],
		"object-src": ["'none'"],
		"base-uri": ["'self'"],
		"form-action": ["'self'"],
		"frame-ancestors": ["'none'"],
	};
	return Object.entries(directives)
		.map(([name, values]) => `${name} ${values.join(" ")}`)
		.join("; ");
}

export function securityHeaders({
	pathname,
	nonce,
	pocketbaseUrl,
	withCsp,
}: {
	pathname: string;
	nonce: string;
	pocketbaseUrl?: string;
	withCsp: boolean;
}): Record<string, string> {
	// La URL de estas páginas es secreta: ni caché compartida ni Referer.
	const secretUrl =
		pathname.startsWith("/share/") || pathname === "/reset-password";
	return {
		"X-Content-Type-Options": "nosniff",
		"X-Frame-Options": "DENY",
		"Referrer-Policy": secretUrl
			? "no-referrer"
			: "strict-origin-when-cross-origin",
		"Permissions-Policy": "geolocation=(), microphone=(), payment=()",
		"Strict-Transport-Security": "max-age=31536000",
		...(secretUrl ? { "Cache-Control": "private, no-store" } : {}),
		...(withCsp
			? {
					"Content-Security-Policy": contentSecurityPolicy(
						nonce,
						pocketbaseUrl,
					),
				}
			: {}),
	};
}
