export const SITE_URL = (
	import.meta.env.VITE_SITE_URL ?? "https://bocado.up.railway.app"
).replace(/\/$/, "");
export const SITE_NAME = "Bocado";
export const OG_IMAGE = `${SITE_URL}/og-image.png`;

export const absoluteUrl = (path = "/") => `${SITE_URL}${path}`;

/** Canonical + Open Graph + Twitter tags for a public, indexable page. */
export function pageSeo({
	path,
	title,
	description,
}: {
	path: string;
	title: string;
	description: string;
}) {
	const url = absoluteUrl(path);
	return {
		meta: [
			{ title },
			{ name: "description", content: description },
			{ property: "og:url", content: url },
			{ property: "og:title", content: title },
			{ property: "og:description", content: description },
			{ name: "twitter:title", content: title },
			{ name: "twitter:description", content: description },
		],
		links: [{ rel: "canonical", href: url }],
	};
}

export const jsonLdScript = (data: unknown) => ({
	type: "application/ld+json",
	children: JSON.stringify(data),
});
