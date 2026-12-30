import { createFileRoute, Link } from "@tanstack/react-router";
import {
	CalendarRange,
	Camera,
	Link2,
	LockKeyhole,
	MessageCircle,
	UserX,
} from "lucide-react";
import {
	SITE_WIDTH,
	SiteCta,
	SiteFeature,
	SiteLayout,
} from "#/components/site-layout";
import { Button } from "#/components/ui/button";
import { messagesFor, useT } from "#/lib/i18n";
import { getInitialLanguage } from "#/lib/i18n/request";
import { jsonLdScript, localizedUrl, pageSeo, routeLanguage } from "#/lib/seo";

export const Route = createFileRoute("/para-nutricionistas")({
	loader: () => ({ language: getInitialLanguage() }),
	head: ({ loaderData }) => {
		const language = routeLanguage(loaderData);
		const { seo: copy } = messagesFor(language);
		const seo = pageSeo({
			path: "/para-nutricionistas",
			title: copy.nutritionistsTitle,
			description: copy.nutritionistsDescription,
			language,
		});
		return {
			meta: seo.meta,
			links: seo.links,
			scripts: [
				jsonLdScript({
					"@context": "https://schema.org",
					"@type": "BreadcrumbList",
					itemListElement: [
						{
							"@type": "ListItem",
							position: 1,
							name: "Bocado",
							item: localizedUrl("/", language),
						},
						{
							"@type": "ListItem",
							position: 2,
							name: copy.nutritionistsBreadcrumb,
							item: localizedUrl("/para-nutricionistas", language),
						},
					],
				}),
			],
		};
	},
	component: NutritionistsPage,
});

const BENEFIT_ICONS = [
	Camera,
	CalendarRange,
	UserX,
	LockKeyhole,
	MessageCircle,
	Link2,
];

function NutritionistsPage() {
	const t = useT();
	const l = t.landing;
	const n = t.nutritionists;
	return (
		<SiteLayout
			links={
				<>
					<Link to="/">{n.forPatients}</Link>
					<a href="/#preguntas">{l.navFaq}</a>
				</>
			}
		>
			<div className="bg-hero text-hero-foreground">
				<section
					aria-labelledby="hero-title"
					className={`${SITE_WIDTH} py-16 md:py-24`}
				>
					<h1
						id="hero-title"
						className="max-w-3xl font-bold text-4xl leading-[1.08] md:text-5xl lg:text-6xl"
					>
						{n.heroTitle} {n.heroTitleEm}
					</h1>
					<p className="mt-5 max-w-xl text-lg leading-relaxed">{n.heroText}</p>
					<div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
						<Button asChild size="lg">
							<Link to="/register">{n.tryFree}</Link>
						</Button>
						<Link to="/" className="font-bold underline underline-offset-4">
							{n.seePatients}
						</Link>
					</div>
				</section>
			</div>

			<section
				aria-labelledby="benefits-title"
				className={`${SITE_WIDTH} py-14 md:py-20`}
			>
				<h2 id="benefits-title" className="font-bold text-3xl">
					{n.whyTitle}
				</h2>
				<ul className="mt-8 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
					{n.benefits.map(({ title, text }, index) => {
						const Icon = BENEFIT_ICONS[index];
						return (
							<SiteFeature
								key={title}
								icon={<Icon className="size-5" />}
								title={title}
								text={text}
							/>
						);
					})}
				</ul>
			</section>

			<SiteCta title={`${n.ctaTitle} ${n.ctaTitleEm}`} text={n.ctaText}>
				<Button asChild variant="brand" size="lg">
					<Link to="/register">{l.createFreeAccount}</Link>
				</Button>
			</SiteCta>
		</SiteLayout>
	);
}
