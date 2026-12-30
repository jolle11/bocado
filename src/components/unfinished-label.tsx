import { CircleAlert } from "lucide-react";
import { useT } from "#/lib/i18n";
import { cn } from "#/lib/utils.ts";

/** "No terminada", igual en la tarjeta, el detalle y el informe. */
export function UnfinishedLabel({ className }: { className?: string }) {
	const t = useT();
	return (
		<span
			className={cn(
				"inline-flex w-fit items-center gap-1 font-medium text-orange-700 text-xs dark:text-orange-300",
				className,
			)}
		>
			<CircleAlert className="size-3.5" />
			{t.common.notFinished}
		</span>
	);
}
