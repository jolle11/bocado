import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Camera, ChevronDown, Share2 } from "lucide-react";
import { ShareDemo, TodayDemo } from "#/components/landing-demo";
import {
	SITE_WIDTH,
	SiteCta,
	SiteFeature,
	SiteLayout,
} from "#/components/site-layout";
import { Button } from "#/components/ui/button";
import { messagesFor, useT } from "#/lib/i18n";
import { getInitialLanguage } from "#/lib/i18n/request";
import { pb } from "#/lib/pocketbase";
import {
	jsonLdScript,
	localizedUrl,
	OG_IMAGE,
	pageSeo,
	routeLanguage,
	SITE_NAME,
} from "#/lib/seo";

export const Route = createFileRoute("/")({
	loader: () => ({ language: getInitialLanguage() }),
	head: ({ loaderData }) => {
		const language = routeLanguage(loaderData);
		const t = messagesFor(language);
		const description = t.seo.homeDescription;
		const seo = pageSeo({
			path: "/",
			title: t.seo.homeTitle,
			description: description,
			language,
		});
		return {
			meta: seo.meta,
			links: seo.links,
			scripts: [
				jsonLdScript({
					"@context": "https://schema.org",
					"@type": "WebApplication",
					name: SITE_NAME,
					url: localizedUrl("/", language),
					description: description,
					image: OG_IMAGE,
					applicationCategory: "HealthApplication",
					operatingSystem: "Web, iOS, Android",
					inLanguage: language,
					offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
				}),
				jsonLdScript({
					"@context": "https://schema.org",
					"@type": "FAQPage",
					mainEntity: t.landing.faqs.map(({ q, a }) => ({
						"@type": "Question",
						name: q,
						acceptedAnswer: { "@type": "Answer", text: a },
					})),
				}),
			],
		};
	},
	component: LandingPage,
});

function LandingPage() {
	const isLoggedIn = typeof window !== "undefined" && pb.authStore.isValid;
	const primaryTo = isLoggedIn ? "/app" : "/register";
	const t = useT();
	const l = t.landing;
	return (
		<SiteLayout
			isLoggedIn={isLoggedIn}
			links={
				<>
					<a href="#como-funciona">{l.navHow}</a>
					<a href="#preguntas">{l.navFaq}</a>
					<Link to="/para-nutricionistas">{l.navNutritionists}</Link>
				</>
			}
		>
			<div className="overflow-hidden bg-hero text-hero-foreground">
				<section
					aria-labelledby="hero-title"
					className={`${SITE_WIDTH} grid gap-10 pt-12 md:grid-cols-[minmax(0,1fr)_21rem] md:gap-12 md:pt-16 lg:grid-cols-[minmax(0,1fr)_23rem]`}
				>
					<div className="md:pt-8 md:pb-16">
						<h1
							id="hero-title"
							className="font-bold text-4xl leading-[1.08] md:text-5xl lg:text-6xl"
						>
							{t.auth.tagline}
						</h1>
						<p className="mt-5 max-w-md text-lg leading-relaxed">
							{l.heroText}
						</p>
						<div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
							<Button asChild size="lg">
								<Link to={primaryTo}>
									{isLoggedIn ? l.goToDiary : l.startFree}
								</Link>
							</Button>
							<a
								href="#como-funciona"
								className="font-bold underline underline-offset-4"
							>
								{l.navHow}
							</a>
						</div>
					</div>
					<div className="mx-auto h-[30rem] w-full max-w-sm overflow-hidden rounded-t-[2.25rem] border-8 border-nav border-b-0 bg-background p-3 pt-4 text-foreground md:h-[36rem]">
						<TodayDemo />
					</div>
				</section>
			</div>

			<section
				id="como-funciona"
				aria-labelledby="how-title"
				className={`${SITE_WIDTH} py-14 md:py-20`}
			>
				<h2 id="how-title" className="font-bold text-3xl">
					{l.navHow}
				</h2>
				<ul className="mt-8 grid gap-8 md:grid-cols-3">
					<SiteFeature
						icon={<Camera className="size-5" />}
						title={l.step1Title}
						text={l.step1Text}
					/>
					<SiteFeature
						icon={<CalendarDays className="size-5" />}
						title={l.step2Title}
						text={l.step2Text}
					/>
					<SiteFeature
						icon={<Share2 className="size-5" />}
						title={l.step3Title}
						text={l.step3Text}
					/>
				</ul>
			</section>

			<section
				aria-labelledby="benefit-title"
				className={`${SITE_WIDTH} grid items-center gap-8 py-8 md:grid-cols-2 md:gap-12`}
			>
				<div>
					<h2 id="benefit-title" className="font-bold text-3xl">
						{l.youDecide}
					</h2>
					<p className="mt-4 text-lg text-muted-foreground leading-relaxed">
						{l.benefitText}
					</p>
				</div>
				<ShareDemo />
			</section>

			<section
				id="preguntas"
				aria-labelledby="faq-title"
				className={`${SITE_WIDTH} grid gap-6 py-14 md:grid-cols-[1fr_2fr] md:gap-12 md:py-20`}
			>
				<h2 id="faq-title" className="font-bold text-3xl">
					{l.faqLink}
				</h2>
				<div className="divide-y">
					{l.faqs.map(({ q, a }) => (
						<details key={q} className="group">
							<summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-4 font-bold hover:underline hover:underline-offset-4 [&::-webkit-details-marker]:hidden">
								{q}
								<ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
							</summary>
							<p className="pb-5 text-muted-foreground leading-relaxed">{a}</p>
						</details>
					))}
				</div>
			</section>

			<SiteCta title={l.ctaTitle} text={l.ctaText}>
				<Button asChild variant="brand" size="lg">
					<Link to={primaryTo}>
						{isLoggedIn ? l.goToDiary : l.createFreeAccount}
					</Link>
				</Button>
			</SiteCta>
		</SiteLayout>
	);
}
