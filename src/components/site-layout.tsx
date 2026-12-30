import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Wordmark } from "#/components/brand";
import { Button } from "#/components/ui/button";
import { useT } from "#/lib/i18n";

export const SITE_WIDTH = "mx-auto w-full max-w-5xl px-4 md:px-7";
const linkClass = "hover:underline hover:underline-offset-4";

/** Cabecera y pie de las páginas públicas. */
export function SiteLayout({
	links,
	isLoggedIn = false,
	children,
}: {
	links: ReactNode;
	isLoggedIn?: boolean;
	children: ReactNode;
}) {
	const t = useT();
	const l = t.landing;
	return (
		<div className="flex min-h-dvh flex-col">
			<header
				className={`${SITE_WIDTH} flex items-center justify-between gap-6 py-4`}
			>
				<Link to="/" aria-label={l.homeLabel}>
					<Wordmark />
				</Link>
				<nav
					aria-label={t.nav.mainNavigation}
					className="ml-auto hidden gap-6 font-medium text-sm md:flex [&>a]:hover:underline [&>a]:hover:underline-offset-4"
				>
					{links}
				</nav>
				<Button asChild variant="outline">
					<Link to={isLoggedIn ? "/app" : "/login"}>
						{isLoggedIn ? l.openDiary : l.login}
					</Link>
				</Button>
			</header>
			<main className="flex-1">{children}</main>
			<footer
				className={`${SITE_WIDTH} flex flex-wrap items-center gap-x-6 gap-y-3 py-8 text-muted-foreground text-sm`}
			>
				<nav
					aria-label={l.footerLinks}
					className="flex flex-wrap gap-x-6 gap-y-3"
				>
					<Link to="/para-nutricionistas" className={linkClass}>
						{l.forNutritionists}
					</Link>
					<a href="/#preguntas" className={linkClass}>
						{l.faqLink}
					</a>
					<Link
						to="/privacidad"
						className={`${linkClass} inline-block first-letter:uppercase`}
					>
						{t.auth.privacyPolicy}
					</Link>
				</nav>
				<span className="md:ml-auto">© {new Date().getFullYear()} Bocado</span>
			</footer>
		</div>
	);
}

/** Icono, título y texto; se usa en las listas de las páginas públicas. */
export function SiteFeature({
	icon,
	title,
	text,
}: {
	icon: ReactNode;
	title: string;
	text: string;
}) {
	return (
		<li className="flex flex-col gap-2">
			<span className="mb-1 grid size-11 place-items-center rounded-full bg-brand text-brand-foreground">
				{icon}
			</span>
			<h3 className="font-bold text-lg">{title}</h3>
			<p className="text-muted-foreground leading-relaxed">{text}</p>
		</li>
	);
}

export function SiteCta({
	title,
	text,
	children,
}: {
	title: string;
	text: string;
	children: ReactNode;
}) {
	return (
		<div className={`${SITE_WIDTH} py-8`}>
			<section
				aria-labelledby="cta-title"
				className="flex flex-col gap-6 rounded-3xl bg-nav p-6 text-nav-foreground md:flex-row md:items-center md:justify-between md:p-10"
			>
				<div>
					<h2 id="cta-title" className="font-bold text-3xl">
						{title}
					</h2>
					<p className="mt-2 text-nav-foreground/80">{text}</p>
				</div>
				{children}
			</section>
		</div>
	);
}
