import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { type ReactNode, useId } from "react";

/** Bloque de ajustes: un título y sus filas dentro de una sola tarjeta. */
export function SettingsGroup({
	title,
	children,
}: {
	title: string;
	children: ReactNode;
}) {
	const id = useId();
	return (
		<section aria-labelledby={id} className="flex flex-col gap-2">
			<h2 id={id} className="px-1 font-bold text-xl">
				{title}
			</h2>
			<div className="divide-y overflow-hidden rounded-3xl border bg-card">
				{children}
			</div>
		</section>
	);
}

export function SettingsRow({
	id,
	title,
	titleId,
	hint,
	action,
	children,
}: {
	id?: string;
	title: ReactNode;
	titleId?: string;
	hint?: string;
	action?: ReactNode;
	children?: ReactNode;
}) {
	return (
		<div id={id} className="flex flex-col gap-3 p-5">
			<div className="flex items-center gap-4">
				<div className="min-w-0 flex-1">
					<h3 id={titleId} className="font-medium">
						{title}
					</h3>
					{hint && <p className="text-muted-foreground text-sm">{hint}</p>}
				</div>
				{action}
			</div>
			{children}
		</div>
	);
}

/** Fila que lleva a otra pantalla: se pulsa entera. */
export function SettingsLink({
	to,
	title,
	hint,
}: {
	to: "/report" | "/comments" | "/patients";
	title: string;
	hint?: string;
}) {
	return (
		<Link
			to={to}
			className="flex items-center gap-4 p-5 transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
		>
			<span className="min-w-0 flex-1">
				<span className="block font-medium">{title}</span>
				{hint && (
					<span className="block text-muted-foreground text-sm">{hint}</span>
				)}
			</span>
			<ChevronRight className="size-4 shrink-0 text-muted-foreground" />
		</Link>
	);
}
