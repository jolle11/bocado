import "../landing.css";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowRight,
	CalendarRange,
	Camera,
	Link2,
	LockKeyhole,
	MessageCircle,
	UserX,
} from "lucide-react";
import { BrandMark } from "#/components/brand";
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
		<div className="landing">
			<header className="landing-nav">
				<Link to="/" className="landing-brand" aria-label={l.homeLabel}>
					<span className="landing-brand-logo">
						<BrandMark />
					</span>
					<span className="landing-brand-name">bocado</span>
				</Link>
				<nav aria-label={t.nav.mainNavigation} className="landing-nav-links">
					<Link to="/">{n.forPatients}</Link>
					<a href="/#preguntas">{l.navFaq}</a>
				</nav>
				<Link to="/login" className="landing-login">
					{l.login} <ArrowRight size={16} />
				</Link>
			</header>
			<main>
				<div className="landing-page-hero-field">
					<section className="landing-page-hero" aria-labelledby="hero-title">
						<span className="landing-eyebrow">{n.heroEyebrow}</span>
						<h1 id="hero-title">
							{n.heroTitle} <em>{n.heroTitleEm}</em>
						</h1>
						<p>{n.heroText}</p>
						<div className="landing-actions">
							<Link to="/register" className="landing-button">
								{n.tryFree} <ArrowRight size={19} />
							</Link>
							<Link to="/" className="landing-text-link">
								{n.seePatients} <span aria-hidden="true">↗</span>
							</Link>
						</div>
					</section>
				</div>

				<section
					className="landing-section landing-how"
					aria-labelledby="benefits-title"
				>
					<div className="landing-section-intro">
						<span className="landing-eyebrow">{n.whyEyebrow}</span>
						<h2 id="benefits-title">
							{n.whyTitle} <em>{n.whyTitleEm}</em>
						</h2>
						<p>{n.whyText}</p>
					</div>
					<div className="landing-steps">
						{n.benefits.map(({ title, text }, index) => {
							const Icon = BENEFIT_ICONS[index];
							return (
								<article key={title}>
									<span className="landing-step-icon">
										<Icon size={25} />
									</span>
									<h3>{title}</h3>
									<p>{text}</p>
								</article>
							);
						})}
					</div>
				</section>

				<section className="landing-cta" aria-labelledby="cta-title">
					<BrandMark className="landing-cta-mark" />
					<span className="landing-eyebrow">{n.ctaEyebrow}</span>
					<h2 id="cta-title">
						{n.ctaTitle}
						<br />
						<em>{n.ctaTitleEm}</em>
					</h2>
					<p>{n.ctaText}</p>
					<Link to="/register" className="landing-button landing-button-light">
						{l.createFreeAccount} <ArrowRight size={19} />
					</Link>
				</section>
			</main>
			<footer className="landing-footer">
				<Link to="/" className="landing-brand">
					<span className="landing-brand-logo">
						<BrandMark />
					</span>
					<span className="landing-brand-name">bocado</span>
				</Link>
				<span>{l.footerTagline}</span>
				<nav aria-label={l.footerLinks} className="landing-footer-links">
					<Link to="/privacidad">{t.auth.privacyPolicy}</Link>
				</nav>
				<span>© {new Date().getFullYear()} Bocado</span>
			</footer>
		</div>
	);
}
