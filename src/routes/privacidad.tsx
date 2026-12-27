import { createFileRoute, Link } from "@tanstack/react-router";
import { Wordmark } from "#/components/brand";
import { DisplayControls } from "#/components/display-controls";
import { useLanguage } from "#/lib/i18n";
import { PRIVACY } from "#/lib/i18n/privacy";
import { getInitialLanguage } from "#/lib/i18n/request";
import { pageSeo, routeLanguage, SITE_NAME } from "#/lib/seo";

const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL as string | undefined;

export const Route = createFileRoute("/privacidad")({
	loader: () => ({ language: getInitialLanguage() }),
	head: ({ loaderData }) => {
		const language = routeLanguage(loaderData);
		const copy = PRIVACY[language];
		return pageSeo({
			path: "/privacidad",
			title: `${copy.title} · ${SITE_NAME}`,
			description: copy.intro,
			language,
		});
	},
	component: PrivacyPage,
});

function PrivacyPage() {
	const copy = PRIVACY[useLanguage()];
	return (
		<main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-8 px-4 py-5 md:py-8">
			<div className="flex items-center justify-between">
				<Link to="/" aria-label="Bocado">
					<Wordmark />
				</Link>
				<DisplayControls showImageToggle={false} />
			</div>
			<header>
				<h1 className="font-bold text-4xl">{copy.title}</h1>
				<p className="mt-2 text-lg text-muted-foreground">{copy.intro}</p>
			</header>
			{copy.sections.map(({ title, text }) => (
				<section key={title}>
					<h2 className="mb-1 font-bold text-xl">{title}</h2>
					<p className="leading-relaxed">{text}</p>
				</section>
			))}
			{CONTACT_EMAIL && (
				<section>
					<h2 className="mb-1 font-bold text-xl">{copy.contact}</h2>
					<a href={`mailto:${CONTACT_EMAIL}`} className="underline">
						{CONTACT_EMAIL}
					</a>
				</section>
			)}
			<Link to="/" className="underline">
				{copy.back}
			</Link>
		</main>
	);
}
