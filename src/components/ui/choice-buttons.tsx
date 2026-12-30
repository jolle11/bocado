import type { LucideIcon } from "lucide-react";
import { cn } from "#/lib/utils.ts";

export interface Choice<T extends string | number> {
	value: T;
	label: string;
	icon?: LucideIcon;
	/** Nombre completo si la etiqueta se queda corta (p. ej. "3"). */
	name?: string;
}

/** Opciones de un campo del formulario; el diseño lo pone `className`. */
export function ChoiceButtons<T extends string | number>({
	value,
	options,
	onChange,
	className = "grid grid-cols-2 gap-2",
}: {
	value: T | "";
	options: Choice<T>[];
	onChange: (value: T) => void;
	className?: string;
}) {
	return (
		<div className={className}>
			{options.map(({ value: option, label, icon: Icon, name }) => (
				<button
					key={option}
					type="button"
					aria-pressed={option === value}
					aria-label={name}
					title={name}
					onClick={() => onChange(option)}
					className={cn(
						"flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm",
						option === value
							? "border-primary bg-primary/10 text-primary"
							: "text-muted-foreground hover:bg-accent hover:text-foreground",
					)}
				>
					{Icon && <Icon className="size-4 shrink-0" />}
					{label}
				</button>
			))}
		</div>
	);
}
