import { format } from "date-fns";
import { useEffect, useRef, useState } from "react";
import { MOOD_ICONS } from "#/components/mood-label";
import { useDateLocale, useLanguage, useT } from "#/lib/i18n";
import type { DayTrend, MealTimeTrend, Trends } from "#/lib/trends";
import { formatMinutes } from "#/lib/weekly-stats";

const HEIGHT = 220;
const PAD = { top: 12, right: 12, bottom: 24, left: 24 };
const SERIES = [
	{ key: "hunger", color: "var(--chart-hunger)" },
	{ key: "fullness", color: "var(--chart-fullness)" },
] as const;

function useWidth() {
	const ref = useRef<HTMLDivElement>(null);
	const [width, setWidth] = useState(0);
	useEffect(() => {
		const node = ref.current;
		if (!node) return;
		const observer = new ResizeObserver(([entry]) =>
			setWidth(entry.contentRect.width),
		);
		observer.observe(node);
		return () => observer.disconnect();
	}, []);
	return [ref, width] as const;
}

function useScore() {
	const language = useLanguage();
	return (value: number | null) =>
		value === null
			? ""
			: value.toLocaleString(language, { maximumFractionDigits: 1 });
}

/** Trazo que se corta en los días sin anotar en vez de inventar el valor. */
function linePath(points: ({ x: number; y: number } | null)[]) {
	let path = "";
	let drawing = false;
	for (const point of points) {
		if (point) path += `${drawing ? "L" : "M"}${point.x} ${point.y}`;
		drawing = Boolean(point);
	}
	return path;
}

export function HungerChart({ days }: { days: DayTrend[] }) {
	const [ref, width] = useWidth();
	const [active, setActive] = useState<number | null>(null);
	const t = useT();
	const locale = useDateLocale();
	const score = useScore();
	const names = {
		hunger: t.context.hungerBefore,
		fullness: t.context.fullnessAfter,
	};
	const plotWidth = Math.max(0, width - PAD.left - PAD.right);
	const step = days.length > 1 ? plotWidth / (days.length - 1) : 0;
	const x = (index: number) => PAD.left + index * step;
	const y = (value: number) =>
		PAD.top + ((5 - value) / 4) * (HEIGHT - PAD.top - PAD.bottom);
	const current = active === null ? null : days[active];
	const labelEvery = width < 480 ? 7 : 5;

	return (
		<div>
			<ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
				{SERIES.map(({ key, color }) => (
					<li key={key} className="flex items-center gap-2">
						<span
							className="size-2.5 rounded-full"
							style={{ background: color }}
						/>
						{names[key]}
					</li>
				))}
			</ul>
			<div ref={ref} className="relative" style={{ height: HEIGHT }}>
				{width > 0 && (
					<svg
						width={width}
						height={HEIGHT}
						role="img"
						aria-label={t.trends.byDay}
						// biome-ignore lint/a11y/noNoninteractiveTabindex: las flechas recorren los días.
						tabIndex={0}
						className="touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
						onPointerMove={(event) => {
							const left = event.currentTarget.getBoundingClientRect().left;
							const index = Math.round(
								(event.clientX - left - PAD.left) / (step || 1),
							);
							setActive(Math.min(days.length - 1, Math.max(0, index)));
						}}
						onPointerLeave={() => setActive(null)}
						onBlur={() => setActive(null)}
						onKeyDown={(event) => {
							const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
							if (!move) return;
							// Fuera de la gráfica las flechas cambian de mes.
							event.preventDefault();
							event.stopPropagation();
							setActive((index) =>
								index === null
									? move > 0
										? 0
										: days.length - 1
									: Math.min(days.length - 1, Math.max(0, index + move)),
							);
						}}
					>
						{[1, 2, 3, 4, 5].map((value) => (
							<g key={value}>
								<line
									x1={PAD.left}
									x2={width - PAD.right}
									y1={y(value)}
									y2={y(value)}
									className="stroke-border"
								/>
								<text
									x={PAD.left - 10}
									y={y(value) + 4}
									textAnchor="end"
									className="fill-muted-foreground text-xs tabular-nums"
								>
									{value}
								</text>
							</g>
						))}
						{days.map((day, index) =>
							index % labelEvery === 0 ? (
								<text
									key={day.date.toISOString()}
									x={x(index)}
									y={HEIGHT - 6}
									textAnchor="middle"
									className="fill-muted-foreground text-xs tabular-nums"
								>
									{format(day.date, "d")}
								</text>
							) : null,
						)}
						{active !== null && (
							<line
								x1={x(active)}
								x2={x(active)}
								y1={PAD.top}
								y2={HEIGHT - PAD.bottom}
								className="stroke-muted-foreground"
							/>
						)}
						{SERIES.map(({ key, color }) => {
							const points = days.map((day, index) => {
								const value = day[key];
								return value === null ? null : { x: x(index), y: y(value) };
							});
							return (
								<g key={key}>
									<path
										d={linePath(points)}
										fill="none"
										stroke={color}
										strokeWidth={2}
										strokeLinejoin="round"
										strokeLinecap="round"
									/>
									{points.map(
										(point) =>
											point && (
												<circle
													key={point.x}
													cx={point.x}
													cy={point.y}
													r={4}
													fill={color}
													strokeWidth={2}
													className="stroke-card"
												/>
											),
									)}
								</g>
							);
						})}
					</svg>
				)}
				{current && active !== null && (
					<output
						className="block pointer-events-none absolute top-0 z-10 w-max rounded-xl border bg-popover px-3 py-2 text-xs shadow-lg"
						style={
							x(active) > width / 2
								? { right: width - x(active) + 10 }
								: { left: x(active) + 10 }
						}
					>
						<p className="mb-1 font-bold">
							{format(current.date, t.dates.dayMonth, { locale })}
						</p>
						{SERIES.filter(({ key }) => current[key] !== null).map(
							({ key, color }) => (
								<p key={key} className="flex items-center gap-2">
									<span
										className="size-2 rounded-full"
										style={{ background: color }}
									/>
									<span className="flex-1 text-muted-foreground">
										{names[key]}
									</span>
									<strong className="tabular-nums">
										{score(current[key])}
									</strong>
								</p>
							),
						)}
					</output>
				)}
			</div>
			<details className="mt-3 text-sm">
				<summary className="cursor-pointer text-muted-foreground">
					{t.trends.asTable}
				</summary>
				<table className="mt-2 w-full text-left tabular-nums">
					<thead className="text-muted-foreground text-xs">
						<tr>
							<th className="py-1 font-medium">{t.trends.day}</th>
							<th className="py-1 font-medium">{names.hunger}</th>
							<th className="py-1 font-medium">{names.fullness}</th>
						</tr>
					</thead>
					<tbody>
						{days
							.filter((day) => day.hunger !== null || day.fullness !== null)
							.map((day) => (
								<tr key={day.date.toISOString()} className="border-t">
									<td className="py-1">
										{format(day.date, t.dates.dayShort, { locale })}
									</td>
									<td className="py-1">{score(day.hunger)}</td>
									<td className="py-1">{score(day.fullness)}</td>
								</tr>
							))}
					</tbody>
				</table>
			</details>
		</div>
	);
}

export function MoodBars({ moods }: { moods: Trends["moods"] }) {
	const t = useT();
	const max = Math.max(1, ...moods.map(({ count }) => count));
	return (
		<ul className="grid gap-2.5">
			{moods.map(({ mood, count }) => {
				const Icon = MOOD_ICONS[mood];
				return (
					<li
						key={mood}
						title={`${t.moods[mood]}: ${t.trends.times(count)}`}
						className="grid grid-cols-[8.5rem_1fr] items-center gap-3 text-sm"
					>
						<span className="flex min-w-0 items-center gap-2">
							<Icon className="size-4 shrink-0 text-muted-foreground" />
							<span className="truncate">{t.moods[mood]}</span>
						</span>
						<span className="flex items-center gap-2">
							<span
								className="h-4 rounded-r-[4px]"
								style={{
									width: `calc((100% - 2.5rem) * ${count / max})`,
									background: "var(--primary)",
								}}
							/>
							<span className="tabular-nums">{count}</span>
						</span>
					</li>
				);
			})}
		</ul>
	);
}

/** De la hora más temprana a la más tardía de cada comida, con la habitual. */
export function MealTimeRanges({ times }: { times: MealTimeTrend[] }) {
	const t = useT();
	const from = Math.floor(Math.min(...times.map((time) => time.earliest)) / 60);
	const to = Math.max(
		from + 1,
		Math.ceil(Math.max(...times.map((time) => time.latest)) / 60),
	);
	const position = (minutes: number) =>
		((minutes / 60 - from) / (to - from)) * 100;
	return (
		<div className="grid gap-4">
			<ul className="grid gap-4">
				{times.map((time) => (
					<li key={time.type} className="grid gap-1.5 text-sm">
						<div className="flex flex-wrap items-baseline justify-between gap-x-3">
							<span className="font-medium">
								{t.mealTypes[time.type]} <strong>{time.label}</strong>
							</span>
							<span className="text-muted-foreground text-xs">
								{time.shift === null
									? t.trends.times(time.count)
									: time.shift === 0
										? t.trends.same
										: time.shift > 0
											? t.trends.later(time.shift)
											: t.trends.earlier(-time.shift)}
							</span>
						</div>
						<div
							className="relative mx-1.5 h-4"
							title={`${formatMinutes(time.earliest)} – ${formatMinutes(time.latest)}`}
						>
							<span className="absolute inset-x-0 top-1/2 h-px bg-border" />
							<span
								className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full opacity-35"
								style={{
									left: `${position(time.earliest)}%`,
									width: `${position(time.latest) - position(time.earliest)}%`,
									background: "var(--primary)",
								}}
							/>
							<span
								className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card"
								style={{
									left: `${position(time.median)}%`,
									background: "var(--primary)",
								}}
							/>
						</div>
					</li>
				))}
			</ul>
			<div className="flex justify-between text-xs text-muted-foreground tabular-nums">
				<span>{formatMinutes(from * 60)}</span>
				<span>{formatMinutes(to * 60)}</span>
			</div>
		</div>
	);
}
