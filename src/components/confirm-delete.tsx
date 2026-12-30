import type { ReactNode } from "react";
import { Button } from "#/components/ui/button";
import { useT } from "#/lib/i18n";

/** Pregunta en el sitio, sin otro diálogo, para lo que no se puede deshacer. */
export function ConfirmDelete({
	question,
	confirmLabel,
	onConfirm,
	onCancel,
}: {
	question: ReactNode;
	confirmLabel: string;
	onConfirm: () => void;
	onCancel: () => void;
}) {
	const t = useT();
	return (
		<div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
			<p className="min-w-40 flex-1">{question}</p>
			<Button
				type="button"
				variant="ghost"
				size="sm"
				autoFocus
				onClick={onCancel}
			>
				{t.common.cancel}
			</Button>
			<Button type="button" variant="destructive" size="sm" onClick={onConfirm}>
				{confirmLabel}
			</Button>
		</div>
	);
}
