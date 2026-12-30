import type { LucideIcon } from "lucide-react";
import { cn } from "#/lib/utils.ts";

export const segmentedTrack = "flex rounded-full bg-muted p-1";

/** El mismo grosor activo o no, para que al cambiar no se mueva nada. */
export function segmentClass(active: boolean) {
	return cn(
		"flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-1.5 py-2 text-center sm:px-4 font-medium text-sm",
		"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
		active
			? "bg-card text-foreground shadow-sm"
			: "text-muted-foreground hover:text-foreground",
	);
}

/** Vistas o modos excluyentes: uno siempre está elegido. */
export function SegmentedControl<T extends string>({
	legend,
	value,
	options,
	onChange,
	className,
}: {
	legend: string;
	value: T;
	options: { value: T; label: string; icon?: LucideIcon }[];
	onChange: (value: T) => void;
	className?: string;
}) {
	return (
		<fieldset className={cn(segmentedTrack, "min-w-0", className)}>
			<legend className="sr-only">{legend}</legend>
			{options.map(({ value: option, label, icon: Icon }) => (
				<button
					key={option}
					type="button"
					aria-pressed={option === value}
					onClick={() => onChange(option)}
					className={segmentClass(option === value)}
				>
					{Icon && <Icon className="size-4 shrink-0" />}
					{label}
				</button>
			))}
		</fieldset>
	);
}
