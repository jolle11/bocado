import {
	Annoyed,
	BedDouble,
	Frown,
	HeartPulse,
	Laugh,
	type LucideIcon,
	Meh,
	Smile,
} from "lucide-react";
import { useT } from "#/lib/i18n";
import type { Mood } from "#/lib/types";

export const MOOD_ICONS: Record<Mood, LucideIcon> = {
	genial: Laugh,
	bien: Smile,
	normal: Meh,
	cansado: BedDouble,
	estresado: Annoyed,
	triste: Frown,
	ansioso: HeartPulse,
};

export function MoodLabel({ mood }: { mood: Mood }) {
	const t = useT();
	const Icon = MOOD_ICONS[mood];
	return (
		<span className="inline-flex items-center gap-1">
			<Icon className="size-3.5 shrink-0" />
			{t.moods[mood]}
		</span>
	);
}
