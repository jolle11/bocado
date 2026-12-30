import { Link } from "@tanstack/react-router";
import { segmentClass, segmentedTrack } from "#/components/ui/segmented";
import { useT } from "#/lib/i18n";

export function DiaryTabs() {
	const t = useT();
	const tabs = [
		{ to: "/history", label: t.diary.tabList },
		{ to: "/week", label: t.diary.tabWeek },
		{ to: "/calendar", label: t.diary.tabCalendar },
		{ to: "/trends", label: t.diary.tabTrends },
	] as const;

	return (
		<div className={segmentedTrack}>
			{tabs.map((tab) => (
				<Link
					key={tab.to}
					to={tab.to}
					activeProps={{ className: segmentClass(true) }}
					inactiveProps={{ className: segmentClass(false) }}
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
