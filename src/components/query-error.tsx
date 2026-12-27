import { CircleAlert } from "lucide-react";
import { Button } from "#/components/ui/button";
import { useT } from "#/lib/i18n";

/** Aviso cuando no hay datos que enseñar porque ha fallado la carga. */
export function QueryError({ onRetry }: { onRetry: () => void }) {
	const t = useT();
	return (
		<div
			role="alert"
			className="flex flex-wrap items-center gap-3 rounded-3xl border border-destructive/40 bg-card p-4 text-sm"
		>
			<CircleAlert className="size-5 shrink-0 text-destructive" />
			<p className="flex-1">{t.common.loadError}</p>
			<Button type="button" variant="outline" size="sm" onClick={onRetry}>
				{t.common.retry}
			</Button>
		</div>
	);
}
