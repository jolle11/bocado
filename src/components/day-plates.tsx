import { format } from "date-fns";
import { Plus } from "lucide-react";
import { Plate } from "#/components/brand";
import { useDateLocale, useT } from "#/lib/i18n";
import {
	MEAL_TYPES,
	type Meal,
	type MealType,
	normalizeEntryType,
} from "#/lib/types";

/** The day at a glance: one plate per meal, bitten once it is logged. */
export function DayPlates({
	today,
	meals,
	onAdd,
	as: Title = "h1",
}: {
	today: Date;
	meals: Meal[];
	onAdd: (type: MealType) => void;
	/** En la portada ya hay otro título principal. */
	as?: "h1" | "p";
}) {
	const t = useT();
	const locale = useDateLocale();
	const loggedAt = new Map(
		meals
			.filter((meal) => normalizeEntryType(meal.entry_type) === "meal")
			.sort((a, b) => b.eaten_at.localeCompare(a.eaten_at))
			.map((meal) => [
				meal.meal_type,
				format(new Date(meal.eaten_at), "HH:mm"),
			]),
	);

	return (
		<header className="@container rounded-3xl bg-hero text-hero-foreground">
			<div className="p-5 @2xl:p-8">
				<Title className="font-bold font-display text-3xl leading-tight tracking-tight first-letter:uppercase @2xl:text-4xl">
					{format(today, t.dates.dayLong, { locale })}
				</Title>
				<ul
					className="mt-5 grid grid-cols-3 gap-x-2 gap-y-5 @xl:mt-7 @xl:grid-cols-6"
					aria-label={t.today.mealsOfToday}
				>
					{MEAL_TYPES.map((type) => {
						const time = loggedAt.get(type);
						return (
							<li key={type}>
								<button
									type="button"
									disabled={Boolean(time)}
									onClick={() => onAdd(type)}
									className="group flex w-full flex-col items-center gap-2 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-hero-foreground"
								>
									<span className="relative grid size-18 place-items-center @2xl:size-22">
										<Plate
											bitten={Boolean(time)}
											className={`absolute inset-0 size-full ${time ? "text-plate-done" : "text-plate"}`}
										/>
										{time ? (
											<span className="relative font-bold font-display text-plate-done-foreground">
												{time}
											</span>
										) : (
											<Plus className="relative size-6 transition-transform group-hover:scale-125" />
										)}
									</span>
									<span className="font-bold text-sm">{t.mealTypes[type]}</span>
								</button>
							</li>
						);
					})}
				</ul>
			</div>
		</header>
	);
}
