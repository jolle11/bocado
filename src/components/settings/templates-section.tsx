import {
	Check,
	Droplets,
	Pencil,
	Sparkles,
	Star,
	Trash2,
	UtensilsCrossed,
	X,
} from "lucide-react";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { useT } from "#/lib/i18n";
import {
	useDeleteMealTemplate,
	useMealTemplates,
	useRenameMealTemplate,
} from "#/lib/queries";
import { normalizeEntryType } from "#/lib/types";

export function TemplatesSection({ className = "" }: { className?: string }) {
	const { data: templates, isLoading } = useMealTemplates();
	const deleteTemplate = useDeleteMealTemplate();
	const renameTemplate = useRenameMealTemplate();
	const [editingId, setEditingId] = useState<string | null>(null);
	const [draftName, setDraftName] = useState("");
	const t = useT();

	const cancelEdit = () => {
		setEditingId(null);
		setDraftName("");
	};

	const saveEdit = (id: string, currentName: string) => {
		const name = draftName.trim().slice(0, 80);
		if (!name || name === currentName) {
			cancelEdit();
			return;
		}
		renameTemplate.mutate({ id, name }, { onSuccess: cancelEdit });
	};

	return (
		<section
			id="favoritos"
			className={`flex flex-col gap-3 lg:rounded-2xl lg:border lg:bg-card lg:p-5 lg:shadow-sm ${className}`}
		>
			<div className="flex items-center gap-2">
				<Star className="size-4 text-muted-foreground" />
				<div>
					<h2 className="font-medium">{t.settings.favoritesTitle}</h2>
					<p className="text-muted-foreground text-sm">
						{t.settings.favoritesHint}
					</p>
				</div>
			</div>
			{isLoading && (
				<p className="text-muted-foreground text-sm">{t.common.loading}</p>
			)}
			{!isLoading && (templates?.length ?? 0) === 0 && (
				<p className="rounded-xl border border-dashed p-3 text-muted-foreground text-sm">
					{t.settings.noFavorites}
				</p>
			)}
			<ul className="flex flex-col gap-2">
				{templates?.map((template) => {
					const type = normalizeEntryType(template.entry_type);
					const Icon =
						type === "water"
							? Droplets
							: type === "extra"
								? Sparkles
								: UtensilsCrossed;
					return (
						<li
							key={template.id}
							className="flex items-center gap-3 rounded-xl border px-3 py-2"
						>
							<Icon className="size-4 shrink-0 text-muted-foreground" />
							<div className="min-w-0 flex-1">
								{editingId === template.id ? (
									<form
										className="flex items-center gap-1"
										onSubmit={(e) => {
											e.preventDefault();
											saveEdit(template.id, template.name);
										}}
									>
										<Input
											autoFocus
											value={draftName}
											maxLength={80}
											aria-label={t.settings.favoriteName}
											className="h-8 text-sm"
											onChange={(e) => setDraftName(e.target.value)}
											onKeyDown={(e) => {
												if (e.key === "Escape") cancelEdit();
											}}
										/>
										<Button
											type="submit"
											variant="ghost"
											size="icon"
											aria-label={t.settings.saveName}
											disabled={renameTemplate.isPending || !draftName.trim()}
										>
											<Check className="size-4" />
										</Button>
										<Button
											type="button"
											variant="ghost"
											size="icon"
											aria-label={t.common.cancel}
											onClick={cancelEdit}
										>
											<X className="size-4" />
										</Button>
									</form>
								) : (
									<p className="truncate font-medium text-sm">
										{template.name}
									</p>
								)}
								<p className="truncate text-muted-foreground text-xs">
									{type === "water"
										? `${template.water_ml} ml`
										: [
												template.meal_type
													? t.mealTypes[template.meal_type]
													: "",
												template.description,
											]
												.filter(Boolean)
												.join(" · ")}
								</p>
							</div>
							{editingId !== template.id && (
								<Button
									variant="ghost"
									size="icon"
									aria-label={t.settings.renameFavorite(template.name)}
									onClick={() => {
										setEditingId(template.id);
										setDraftName(template.name);
									}}
								>
									<Pencil className="size-4" />
								</Button>
							)}
							<Button
								variant="ghost"
								size="icon"
								aria-label={t.settings.deleteFavorite(template.name)}
								disabled={deleteTemplate.isPending}
								onClick={() => deleteTemplate.mutate(template.id)}
							>
								<Trash2 className="size-4" />
							</Button>
						</li>
					);
				})}
			</ul>
		</section>
	);
}
