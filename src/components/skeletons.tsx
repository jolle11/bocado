import type { ReactNode } from "react";
import { useT } from "#/lib/i18n";

function Bar({ className }: { className: string }) {
	return <div className={`rounded-full bg-muted ${className}`} />;
}

/** Avisa a los lectores de pantalla y anima los huecos de carga. */
export function Loading({
	children,
	className = "block",
}: {
	children: ReactNode;
	className?: string;
}) {
	const t = useT();
	return (
		<output className={`animate-pulse ${className}`}>
			<span className="sr-only">{t.common.loading}</span>
			{children}
		</output>
	);
}

/** Mismas medidas que una MealCard sin foto. */
export function MealCardSkeleton() {
	return (
		<div className="rounded-3xl border bg-card p-4">
			<div className="flex h-5 items-center gap-2">
				<div className="size-5 rounded-full bg-muted" />
				<Bar className="h-3 w-28" />
			</div>
			<div className="mt-1.5 flex h-[1.375rem] items-center">
				<Bar className="h-3.5 w-3/5" />
			</div>
		</div>
	);
}

export function MealListSkeleton({
	count = 3,
	className = "flex flex-col gap-3",
}: {
	count?: number;
	className?: string;
}) {
	return (
		<Loading className={className}>
			{Array.from({ length: count }, (_, index) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: huecos idénticos y fijos.
				<MealCardSkeleton key={index} />
			))}
		</Loading>
	);
}

export function ExtraSummarySkeleton() {
	return (
		<Loading className="block rounded-3xl border bg-card p-5">
			<div className="flex items-center gap-3">
				<div className="size-11 rounded-full bg-muted" />
				<div className="grid gap-2">
					<Bar className="h-4 w-24" />
					<Bar className="h-3 w-20" />
				</div>
			</div>
			<div className="mt-4 grid h-[4.75rem] grid-cols-2 gap-3 border-border border-t pt-4">
				<Bar className="h-3 w-3/4" />
				<Bar className="h-3 w-3/4 justify-self-end" />
			</div>
		</Loading>
	);
}

export function WeeklyStatsSkeleton() {
	return (
		<Loading className="flex flex-col gap-4 rounded-3xl border bg-card p-5">
			<div className="flex items-center gap-3">
				<div className="size-11 rounded-full bg-muted" />
				<div className="grid gap-2">
					<Bar className="h-4 w-44" />
					<Bar className="h-3 w-20" />
				</div>
			</div>
			<div className="h-[8.75rem] rounded-2xl bg-muted/60" />
			<div className="h-[14rem] rounded-2xl bg-muted/60" />
			<div className="h-[3.75rem] rounded-2xl bg-muted/60" />
			<Bar className="h-4 w-2/3" />
		</Loading>
	);
}

export function CommentSkeleton() {
	return (
		<div className="flex items-start gap-3 rounded-3xl border bg-card p-5">
			<div className="size-9 shrink-0 rounded-full bg-muted" />
			<div className="grid flex-1 gap-2 pt-1">
				<Bar className="h-3 w-40" />
				<Bar className="h-3 w-28" />
				<Bar className="mt-2 h-3.5 w-4/5" />
			</div>
		</div>
	);
}

export function PatientSkeleton() {
	return (
		<div className="rounded-3xl border bg-card p-5">
			<div className="flex h-9 items-center">
				<Bar className="h-4 w-32" />
			</div>
			<div className="mt-2 grid h-10 content-around">
				<Bar className="h-3 w-44" />
				<Bar className="h-3 w-52" />
			</div>
		</div>
	);
}

export function TrendsSkeleton() {
	return (
		<Loading className="flex flex-col gap-5 lg:gap-6">
			<div className="grid grid-cols-3 gap-3">
				{["days", "hunger", "fullness"].map((tile) => (
					<div
						key={tile}
						className="h-[6.625rem] rounded-3xl border bg-card lg:h-[5.625rem]"
					/>
				))}
			</div>
			<div className="h-[23rem] rounded-3xl border bg-card" />
		</Loading>
	);
}
