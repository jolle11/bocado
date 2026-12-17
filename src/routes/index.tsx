import "../landing.css";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowRight,
	Camera,
	Check,
	ChevronDown,
	Clock,
	Droplets,
	Hash,
	Heart,
	ImagePlus,
	LockKeyhole,
	MapPin,
	Share2,
	Smile,
	Sparkles,
	Star,
	UtensilsCrossed,
} from "lucide-react";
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
		<div className="landing">
			<header className="landing-nav">
				<Link to="/" className="landing-brand" aria-label={l.homeLabel}>
					<span className="landing-brand-logo">
						<img src="/apple-touch-icon.png" alt="" width="40" height="40" />
					</span>
					<span className="landing-brand-name">bocado</span>
				</Link>
				<nav aria-label={t.nav.mainNavigation} className="landing-nav-links">
					<a href="#como-funciona">{l.navHow}</a>
					<a href="#para-ti">{l.navForYou}</a>
					<a href="#preguntas">{l.navFaq}</a>
					<Link to="/para-nutricionistas">{l.navNutritionists}</Link>
				</nav>
				<Link to={isLoggedIn ? "/app" : "/login"} className="landing-login">
					{isLoggedIn ? l.openDiary : l.login} <ArrowRight size={16} />
				</Link>
			</header>

			<main>
				<section className="landing-hero" aria-labelledby="hero-title">
					<div className="landing-hero-copy">
						<h1 id="hero-title">
							<span className="landing-eyebrow">
								<span className="landing-eyebrow-star">✳</span> {l.heroEyebrow}
							</span>
							{l.heroLine1}
							<br />
							<em>{l.heroLine2}</em>
							<br />
							{l.heroLine3}
						</h1>
						<p>{l.heroText}</p>
						<div className="landing-actions">
							<Link to={primaryTo} className="landing-button">
								{isLoggedIn ? l.goToDiary : l.startFree}
								<ArrowRight size={19} />
							</Link>
							<a href="#como-funciona" className="landing-text-link">
								{l.discoverHow} <span aria-hidden="true">↗</span>
							</a>
						</div>
						<div className="landing-reassurance">
							<span>
								<Check size={14} /> {l.easy}
							</span>
							<span>
								<Check size={14} /> {l.yourPace}
							</span>
							<span>
								<Check size={14} /> {l.yourData}
							</span>
						</div>
					</div>
					<div className="landing-hero-art" role="img" aria-label={l.heroArt}>
						<div className="landing-orbit landing-orbit-one" />
						<div className="landing-orbit landing-orbit-two" />
						<span className="landing-decoration landing-decoration-one">✳</span>
						<span className="landing-decoration landing-decoration-two">✴</span>
						<div className="landing-phone">
							<div className="landing-phone-top">
								<span>9:41</span>
								<span>●●●</span>
							</div>
							<div className="landing-phone-content">
								<span className="landing-phone-date">{l.phoneDate}</span>
								<h2>{t.meal.newMeal}</h2>
								<div className="landing-composer-tabs">
									<span className="is-active">
										<UtensilsCrossed size={11} /> {t.entryTypes.meal}
									</span>
									<span>
										<Droplets size={11} /> {t.entryTypes.water}
									</span>
									<span>
										<Sparkles size={11} /> {t.entryTypes.extra}
									</span>
								</div>
								<div className="landing-composer-chips">
									<span>
										{t.mealTypes.desayuno} <ChevronDown size={10} />
									</span>
									<span>
										<Clock size={10} /> {t.nav.today}, 08:30{" "}
										<ChevronDown size={10} />
									</span>
								</div>
								<div className="landing-composer-text">
									{l.phoneBreakfastTitle}
									<span className="landing-caret" />
								</div>
								<div className="landing-composer-photos">
									<span>🥑</span>
									<span>☕</span>
									<span className="is-add">
										<ImagePlus size={15} />
									</span>
								</div>
								<div className="landing-composer-bar">
									<span className="is-on">
										<Smile size={14} />
									</span>
									<span>
										<MapPin size={14} />
									</span>
									<span>
										<Hash size={14} />
									</span>
									<span>
										<Star size={14} />
									</span>
									<strong>{t.form.saveEntry.meal}</strong>
								</div>
							</div>
						</div>
						<div className="landing-floating-meal">
							<span className="landing-meal-emoji">🥗</span>
							<div>
								<small>{l.phoneLunch}</small>
								<strong>{l.phoneLunchTitle}</strong>
								<span>{l.phoneLunchNote}</span>
							</div>
						</div>
						<div className="landing-floating-note">
							<span className="landing-floating-icon">
								<Heart size={18} fill="currentColor" />
							</span>
							<span>
								{l.smallRecords}
								<br />
								<strong>{l.bigProgress}</strong>
							</span>
						</div>
					</div>
				</section>

				<section
					id="como-funciona"
					className="landing-section landing-how"
					aria-labelledby="how-title"
				>
					<div className="landing-section-intro">
						<span className="landing-eyebrow">{l.howEyebrow}</span>
						<h2 id="how-title">
							{l.howTitle} <em>{l.howTitleEm}</em>
						</h2>
						<p>{l.howText}</p>
					</div>
					<div className="landing-steps">
						<article>
							<span className="landing-step-icon">
								<Camera size={25} />
							</span>
							<span className="landing-step-number">01</span>
							<h3>{l.step1Title}</h3>
							<p>{l.step1Text}</p>
						</article>
						<article>
							<span className="landing-step-icon">
								<Sparkles size={25} />
							</span>
							<span className="landing-step-number">02</span>
							<h3>{l.step2Title}</h3>
							<p>{l.step2Text}</p>
						</article>
						<article>
							<span className="landing-step-icon">
								<Share2 size={25} />
							</span>
							<span className="landing-step-number">03</span>
							<h3>{l.step3Title}</h3>
							<p>{l.step3Text}</p>
						</article>
					</div>
				</section>

				<section
					id="para-ti"
					className="landing-benefit"
					aria-labelledby="benefit-title"
				>
					<div className="landing-benefit-art">
						<div className="landing-plate">
							<span>🍅</span>
							<span>🥬</span>
							<span>🥑</span>
							<span>🍋</span>
						</div>
						<div className="landing-benefit-sticker">
							{l.madeFor}
							<br />
							<em>{l.dayToDay}</em> ✳
						</div>
					</div>
					<div className="landing-benefit-copy">
						<span className="landing-eyebrow">{l.benefitEyebrow}</span>
						<h2 id="benefit-title">
							{l.benefitTitle} <em>{l.benefitTitleEm}</em>
						</h2>
						<p>{l.benefitText}</p>
						<div className="landing-benefit-points">
							<span>
								<LockKeyhole size={19} /> {l.youDecide}
							</span>
							<span>
								<Heart size={19} /> {l.noJudgement}
							</span>
							<span>
								<UtensilsCrossed size={19} /> {l.allInOne}
							</span>
						</div>
						<Link to={primaryTo} className="landing-inline-link">
							{isLoggedIn ? l.openMyDiary : l.createMyDiary}{" "}
							<ArrowRight size={19} />
						</Link>
					</div>
				</section>

				<section
					id="preguntas"
					className="landing-section landing-faq"
					aria-labelledby="faq-title"
				>
					<div className="landing-section-intro">
						<span className="landing-eyebrow">{l.faqEyebrow}</span>
						<h2 id="faq-title">
							{l.faqTitle} <em>{l.faqTitleEm}</em>
						</h2>
					</div>
					<div className="landing-faq-list">
						{l.faqs.map(({ q, a }) => (
							<details key={q}>
								<summary>{q}</summary>
								<p>{a}</p>
							</details>
						))}
					</div>
				</section>

				<section className="landing-cta" aria-labelledby="cta-title">
					<span className="landing-cta-spark" aria-hidden="true">
						{"\u2733\uFE0E"}
					</span>
					<span className="landing-eyebrow">{l.ctaEyebrow}</span>
					<h2 id="cta-title">
						{l.ctaTitle}
						<br />
						<em>{l.ctaTitleEm}</em>
					</h2>
					<p>{l.ctaText}</p>
					<Link to={primaryTo} className="landing-button landing-button-light">
						{isLoggedIn ? l.goToDiary : l.createFreeAccount}
						<ArrowRight size={19} />
					</Link>
				</section>
			</main>
			<footer className="landing-footer">
				<Link to="/" className="landing-brand">
					<span className="landing-brand-logo">
						<img src="/apple-touch-icon.png" alt="" width="40" height="40" />
					</span>
					<span className="landing-brand-name">bocado</span>
				</Link>
				<span>{l.footerTagline}</span>
				<nav aria-label={l.footerLinks} className="landing-footer-links">
					<Link to="/para-nutricionistas">{l.forNutritionists}</Link>
					<a href="/#preguntas">{l.faqLink}</a>
				</nav>
				<span>© {new Date().getFullYear()} Bocado</span>
			</footer>
		</div>
	);
}
