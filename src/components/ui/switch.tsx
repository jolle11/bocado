import type { ComponentProps } from "react";

type SwitchProps = Omit<ComponentProps<"button">, "onChange"> & {
	checked: boolean;
	onCheckedChange: (checked: boolean) => void;
};

export function Switch({
	checked,
	onCheckedChange,
	className = "",
	...props
}: SwitchProps) {
	return (
		<button
			type="button"
			role="switch"
			aria-checked={checked}
			onClick={() => onCheckedChange(!checked)}
			className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border border-black/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 ${
				checked ? "bg-primary" : "bg-muted-foreground/25"
			} ${className}`}
			{...props}
		>
			<span
				className={`pointer-events-none block size-6 rounded-full bg-white shadow-md transition-transform ${
					checked ? "translate-x-[1.375rem]" : "translate-x-0.5"
				}`}
			/>
		</button>
	);
}
