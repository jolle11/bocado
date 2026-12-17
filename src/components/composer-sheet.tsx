import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { EditMealEditor, NewMealEditor } from "#/components/meal-editors";
import type { ComposerSearch } from "#/lib/composer";
import { useT } from "#/lib/i18n";

/** Panel lateral de escritorio para crear o editar sin salir de la vista. */
export function ComposerSheet({
	search,
	onClose,
}: {
	search: ComposerSearch;
	onClose: () => void;
}) {
	const t = useT();
	const open = search.compose === "new" || Boolean(search.edit);
	const title = search.edit
		? t.meal.editEntry
		: search.composeRepeat
			? t.meal.repeatEntry
			: t.meal.newMeal;

	return (
		<Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
			<Dialog.Portal>
				<Dialog.Overlay className="fixed inset-0 z-50 bg-black/25 backdrop-blur-[3px] data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
				<Dialog.Content
					className="glass-strong composer-sheet fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col border sm:inset-y-3 sm:right-3 sm:rounded-[1.75rem] outline-none data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right"
					aria-describedby={undefined}
					onInteractOutside={(event) => {
						if (!window.confirm(t.form.closeWithoutSaving))
							event.preventDefault();
					}}
				>
					<div className="flex items-center justify-between border-b px-6 py-4">
						<Dialog.Title className="font-semibold text-lg">
							{title}
						</Dialog.Title>
						<Dialog.Close
							className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
							aria-label={t.common.close}
						>
							<X className="size-4" />
						</Dialog.Close>
					</div>
					<div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 pt-5">
						{search.edit ? (
							<EditMealEditor
								key={search.edit}
								mealId={search.edit}
								onDone={onClose}
							/>
						) : (
							open && (
								<NewMealEditor
									key={`${search.composeDate}-${search.composeType}-${search.composeRepeat}`}
									date={search.composeDate}
									mealType={search.composeType}
									repeatOf={search.composeRepeat}
									onDone={onClose}
								/>
							)
						)}
					</div>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
