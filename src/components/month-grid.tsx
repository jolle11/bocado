import {
	eachDayOfInterval,
	endOfMonth,
	endOfWeek,
	format,
	isSameDay,
	isSameMonth,
	startOfMonth,
	startOfWeek,
} from "date-fns";
import { Plate } from "#/components/brand";
import { useDateLocale, useT } from "#/lib/i18n";
import type { Meal } from "#/lib/types";

/** Un mes en cuadrícula, con un plato mordido en los días con registros. */
export function MonthGrid({
	month,
	meals,
	selectedDay,
	onSelect,
	isAvailable = () => true,
}: {
	month: Date;
	meals: Meal[];
	selectedDay: Date;
	onSelect: (day: Date) => void;
	/** Los días fuera del periodo compartido no se pueden elegir. */
	isAvailable?: (day: Date) => boolean;
}) {
	const t = useT();
	const locale = useDateLocale();
	const days = eachDayOfInterval({
		start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
		end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
	});
	const logged = new Set(
		meals.map((meal) => format(new Date(meal.eaten_at), "yyyy-MM-dd")),
	);

	return (
		<div className="grid grid-cols-7">
			{t.common.weekdayInitials.map((day, index) => (
				<div
					// biome-ignore lint/suspicious/noArrayIndexKey: initials can repeat (e.g. M, M).
					key={index}
					className="pb-2 text-center font-medium text-muted-foreground text-xs"
				>
					{day}
				</div>
			))}
			{days.map((day) => {
				const hasEntries = logged.has(format(day, "yyyy-MM-dd"));
				const selected = isSameDay(day, selectedDay);
				const available = isAvailable(day);
				const inMonth = isSameMonth(day, month);
				return (
					<button
						key={day.toISOString()}
						type="button"
						onClick={() => onSelect(day)}
						disabled={!available}
						aria-pressed={selected}
						aria-label={format(day, t.dates.dayMonth, { locale })}
						className={`relative flex aspect-square items-center justify-center rounded-full text-sm lg:aspect-auto lg:h-14 ${
							selected
								? `text-primary-foreground ${hasEntries ? "" : "bg-primary"}`
								: !available
									? "text-muted-foreground/30"
									: inMonth
										? "hover:bg-accent"
										: "text-muted-foreground/60 hover:bg-accent"
						}`}
					>
						{hasEntries && (
							<Plate
								bitten
								className={`absolute inset-0 m-auto size-[min(100%,2.75rem)] ${
									selected ? "text-primary" : "text-brand"
								} ${inMonth ? "" : "opacity-40"}`}
							/>
						)}
						<span
							className={`relative ${hasEntries && !selected && inMonth ? "text-brand-foreground" : ""}`}
						>
							{format(day, "d")}
						</span>
					</button>
				);
			})}
		</div>
	);
}
