import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useT } from "#/lib/i18n";
import { cn } from "#/lib/utils.ts";

export function Kbd({
	children,
	className = "",
}: {
	children: React.ReactNode;
	className?: string;
}) {
	return (
		<kbd
			className={cn(
				"inline-flex h-5 min-w-5 items-center justify-center rounded border border-border px-1.5 font-mono text-muted-foreground text-xs",
				className,
			)}
		>
			{children}
		</kbd>
	);
}

export function ShortcutsDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const t = useT();
	const shortcuts = [
		{ keys: ["N"], label: t.shortcuts.addMeal },
		{ keys: ["←", "→"], label: t.shortcuts.previousNext },
		{ keys: ["["], label: t.shortcuts.toggleMenu },
		{ keys: ["Esc"], label: t.shortcuts.closePanel },
		{ keys: ["?"], label: t.shortcuts.help },
	];

	return (
		<Dialog.Root open={open} onOpenChange={onOpenChange}>
			<Dialog.Portal>
				<Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
				<Dialog.Content
					className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 bg-popover rounded-3xl border p-5 text-card-foreground shadow-2xl outline-none data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
					aria-describedby={undefined}
				>
					<div className="mb-4 flex items-center justify-between">
						<Dialog.Title className="font-semibold">
							{t.shortcuts.title}
						</Dialog.Title>
						<Dialog.Close
							className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
							aria-label={t.common.close}
						>
							<X className="size-4" />
						</Dialog.Close>
					</div>
					<ul className="flex flex-col gap-2.5">
						{shortcuts.map((shortcut) => (
							<li
								key={shortcut.label}
								className="flex items-center justify-between gap-4 text-sm"
							>
								<span className="text-muted-foreground">{shortcut.label}</span>
								<span className="flex gap-1">
									{shortcut.keys.map((key) => (
										<Kbd key={key}>{key}</Kbd>
									))}
								</span>
							</li>
						))}
					</ul>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
