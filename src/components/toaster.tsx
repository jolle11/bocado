import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { useT } from "#/lib/i18n";
import { dismissToast, useToasts } from "#/lib/toast";

const ICONS = { error: CircleAlert, success: CircleCheck, info: Info };

export function Toaster() {
	const toasts = useToasts();
	const t = useT();
	return (
		<div
			aria-live="polite"
			className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-[60] flex flex-col items-center gap-2 px-4 md:right-6 md:bottom-6 md:left-auto md:items-end"
		>
			{toasts.map((item) => {
				const Icon = ICONS[item.kind];
				return (
					<div
						key={item.id}
						role={item.kind === "error" ? "alert" : "status"}
						className={`pointer-events-auto flex w-full max-w-sm items-start gap-2 rounded-xl border bg-card px-3 py-2.5 text-sm shadow-lg ${
							item.kind === "error" ? "border-destructive/40" : ""
						}`}
					>
						<Icon
							className={`mt-0.5 size-4 shrink-0 ${
								item.kind === "error"
									? "text-destructive"
									: item.kind === "success"
										? "text-primary"
										: "text-muted-foreground"
							}`}
						/>
						<p className="flex-1">{item.message}</p>
						{item.action && (
							<button
								type="button"
								className="shrink-0 rounded px-1 font-bold underline underline-offset-4"
								onClick={() => {
									dismissToast(item.id);
									item.action?.run();
								}}
							>
								{item.action.label}
							</button>
						)}
						<button
							type="button"
							aria-label={t.nav.closeToast}
							className="rounded p-0.5 text-muted-foreground hover:text-foreground"
							onClick={() => dismissToast(item.id)}
						>
							<X className="size-3.5" />
						</button>
					</div>
				);
			})}
		</div>
	);
}
