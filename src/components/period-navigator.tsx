import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "#/components/ui/button";
import { cn } from "#/lib/utils.ts";

/** Título del periodo entre dos flechas para cambiarlo. */
export function PeriodNavigator({
	title,
	previousLabel,
	nextLabel,
	onPrevious,
	onNext,
	canPrevious = true,
	canNext = true,
	children,
	className,
}: {
	title: string;
	previousLabel: string;
	nextLabel: string;
	onPrevious: () => void;
	onNext: () => void;
	canPrevious?: boolean;
	canNext?: boolean;
	/** Debajo del título, p. ej. para volver al periodo actual. */
	children?: ReactNode;
	className?: string;
}) {
	return (
		<div className={cn("flex items-center justify-between gap-2", className)}>
			<Button
				type="button"
				variant="ghost"
				size="icon"
				onClick={onPrevious}
				disabled={!canPrevious}
				aria-label={previousLabel}
				title={previousLabel}
			>
				<ChevronLeft className="size-5" />
			</Button>
			<div className="text-center">
				<p
					aria-live="polite"
					className="font-bold font-display text-xl first-letter:uppercase"
				>
					{title}
				</p>
				{children}
			</div>
			<Button
				type="button"
				variant="ghost"
				size="icon"
				onClick={onNext}
				disabled={!canNext}
				aria-label={nextLabel}
				title={nextLabel}
			>
				<ChevronRight className="size-5" />
			</Button>
		</div>
	);
}
