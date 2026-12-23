import { Link } from "@tanstack/react-router";
import { useT } from "#/lib/i18n";

export function DiaryTabs() {
	const t = useT();
	const tabs = [
		{ to: "/history", label: t.diary.tabList },
		{ to: "/week", label: t.diary.tabWeek },
		{ to: "/calendar", label: t.diary.tabCalendar },
	] as const;

	return (
		<div className="grid grid-cols-3 rounded-full bg-muted p-1 md:w-80">
			{tabs.map((tab) => (
				<Link
					key={tab.to}
					to={tab.to}
					className="rounded-full px-2 py-2 text-center text-muted-foreground text-sm [&.active]:bg-primary [&.active]:font-bold [&.active]:text-primary-foreground"
					activeProps={{ className: "active" }}
				>
					{tab.label}
				</Link>
			))}
		</div>
	);
}

export function DiaryHeader() {
	const t = useT();
	return (
		<div className="flex flex-col gap-5 pt-2 md:flex-row md:items-center md:justify-between">
			<h1 className="font-bold text-3xl lg:text-4xl">{t.diary.title}</h1>
			<DiaryTabs />
		</div>
	);
}
