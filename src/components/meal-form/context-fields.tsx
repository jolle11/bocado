import { Hash, X } from "lucide-react";
import { useState } from "react";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { useT } from "#/lib/i18n";
import { useKnownTags } from "#/lib/queries";
import { MAX_TAGS, MOODS, type Mood, normalizeTags } from "#/lib/types";
import { useToday } from "#/lib/use-today";

export function ScalePicker({
	label,
	value,
	onChange,
}: {
	label: string;
	value: number;
	onChange: (value: number) => void;
}) {
	const t = useT();
	return (
		<fieldset className="grid gap-2">
			<legend className="mb-2 font-medium text-sm">
				{label}
				{value > 0 && (
					<span className="ml-2 font-normal text-muted-foreground">
						{t.hungerLevels[value]}
					</span>
				)}
			</legend>
			<div className="grid grid-cols-5 gap-1.5">
				{[1, 2, 3, 4, 5].map((level) => (
					<button
						key={level}
						type="button"
						aria-pressed={value === level}
						aria-label={`${label}: ${t.hungerLevels[level]}`}
						title={t.hungerLevels[level]}
						onClick={() => onChange(value === level ? 0 : level)}
						className={`rounded-lg border py-2 font-medium text-sm ${
							value === level
								? "border-primary bg-primary text-primary-foreground"
								: "text-muted-foreground hover:bg-accent"
						}`}
					>
						{level}
					</button>
				))}
			</div>
			<div className="flex justify-between text-[11px] text-muted-foreground">
				<span>{t.form.scaleMin}</span>
				<span>{t.form.scaleMax}</span>
			</div>
		</fieldset>
	);
}

export function MoodPicker({
	value,
	onChange,
}: {
	value: Mood | "";
	onChange: (mood: Mood | "") => void;
}) {
	const t = useT();
	return (
		<fieldset>
			<legend className="mb-2 font-medium text-sm">
				{t.form.howDidYouFeel}
			</legend>
			<div className="flex flex-wrap gap-2">
				{MOODS.map((mood) => (
					<button
						key={mood}
						type="button"
						aria-pressed={value === mood}
						onClick={() => onChange(value === mood ? "" : mood)}
						className={`rounded-full border px-3 py-1.5 text-sm ${
							value === mood
								? "border-primary bg-primary text-primary-foreground"
								: "text-muted-foreground hover:bg-accent"
						}`}
					>
						{t.moods[mood]}
					</button>
				))}
			</div>
		</fieldset>
	);
}

export function TextDetail({
	id,
	label,
	value,
	placeholder,
	onChange,
}: {
	id: string;
	label: string;
	value: string;
	placeholder: string;
	onChange: (value: string) => void;
}) {
	return (
		<div className="grid gap-2">
			<Label htmlFor={id}>{label}</Label>
			<Input
				id={id}
				maxLength={100}
				value={value}
				placeholder={placeholder}
				onChange={(event) => onChange(event.target.value)}
			/>
		</div>
	);
}

export function TagsInput({
	value,
	onChange,
}: {
	value: string[];
	onChange: (tags: string[]) => void;
}) {
	const [draft, setDraft] = useState("");
	const t = useT();
	const { data: knownTags = [] } = useKnownTags(useToday());
	const suggestions = knownTags
		.filter((tag) => !value.includes(tag))
		.filter((tag) => !draft || tag.includes(draft.trim().toLowerCase()))
		.slice(0, 8);
	const full = value.length >= MAX_TAGS;

	const add = (raw: string) => {
		const next = normalizeTags([...value, ...raw.split(",")]);
		onChange(next);
		setDraft("");
	};

	return (
		<div className="grid gap-2">
			<Label htmlFor="tags-input">{t.form.tags}</Label>
			{value.length > 0 && (
				<ul className="flex flex-wrap gap-1.5">
					{value.map((tag) => (
						<li key={tag}>
							<button
								type="button"
								onClick={() => onChange(value.filter((t) => t !== tag))}
								className="flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-primary text-xs hover:bg-primary/20"
								aria-label={t.form.removeTag(tag)}
							>
								<Hash className="size-3" />
								{tag}
								<X className="size-3" />
							</button>
						</li>
					))}
				</ul>
			)}
			<Input
				id="tags-input"
				value={draft}
				disabled={full}
				maxLength={60}
				placeholder={
					full ? t.validation.maxTags(MAX_TAGS) : t.form.tagsPlaceholder
				}
				onChange={(event) => {
					const text = event.target.value;
					if (text.endsWith(",")) add(text);
					else setDraft(text);
				}}
				onKeyDown={(event) => {
					if (event.key === "Enter" && draft.trim()) {
						event.preventDefault();
						add(draft);
					} else if (event.key === "Backspace" && !draft && value.length > 0) {
						onChange(value.slice(0, -1));
					}
				}}
				onBlur={() => draft.trim() && add(draft)}
			/>
			{!full && suggestions.length > 0 && (
				<div className="flex flex-wrap gap-1.5">
					{suggestions.map((tag) => (
						<button
							key={tag}
							type="button"
							onClick={() => add(tag)}
							className="rounded-full border px-2.5 py-1 text-muted-foreground text-xs hover:bg-accent"
						>
							+ {tag}
						</button>
					))}
				</div>
			)}
		</div>
	);
}
