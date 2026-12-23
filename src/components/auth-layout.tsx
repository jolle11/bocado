import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { BrandMark, Wordmark } from "#/components/brand";
import { DisplayControls } from "#/components/display-controls";

export function AuthLayout({
	title,
	tagline,
	children,
}: {
	title: string;
	tagline: string;
	children: ReactNode;
}) {
	return (
		<main className="grid min-h-dvh grid-rows-[auto_1fr] md:grid-cols-2 md:grid-rows-1">
			<div className="relative flex min-h-56 flex-col justify-between overflow-hidden rounded-b-[2rem] bg-hero p-6 text-hero-foreground md:min-h-dvh md:rounded-none md:p-10">
				<Link to="/" aria-label="Bocado" className="relative z-10 w-fit">
					<Wordmark className="text-3xl" />
				</Link>
				<BrandMark className="absolute -right-8 -bottom-14 h-52 w-auto text-plate md:right-[8%] md:-bottom-10 md:h-[52%]" />
				<p className="relative z-10 max-w-[12ch] md:max-w-[15ch] font-bold font-display text-2xl leading-[1.08] tracking-tight md:absolute md:top-28 md:left-10 md:text-4xl lg:text-5xl">
					{tagline}
				</p>
			</div>
			<div className="relative flex flex-col px-6 pt-10 pb-12 md:justify-center md:px-10">
				<div className="absolute top-[calc(env(safe-area-inset-top)+1rem)] right-4 max-md:fixed max-md:z-20">
					<DisplayControls showImageToggle={false} />
				</div>
				<div className="mx-auto w-full max-w-sm">
					<h1 className="mb-7 font-bold text-3xl md:text-4xl">{title}</h1>
					{children}
				</div>
			</div>
		</main>
	);
}
