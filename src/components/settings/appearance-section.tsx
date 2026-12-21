import {
	Check,
	ChevronDown,
	Languages,
	Monitor,
	Moon,
	Palette,
	Sun,
} from "lucide-react";
import { LANGUAGES, type Language, useLanguage, useT } from "#/lib/i18n";
import { setLanguage, THEME_PALETTES, useTheme } from "#/lib/preferences";

export function AppearanceSection({ className = "" }: { className?: string }) {
	const { palette, mode, setPalette, setMode } = useTheme();
	const t = useT();

	return (
		<section
			id="apariencia"
			className={`flex flex-col gap-3 lg:rounded-2xl lg:border lg:bg-card lg:p-5 lg:shadow-sm ${className}`}
		>
			<div className="flex items-center gap-2">
				<Palette className="size-4 text-muted-foreground" />
				<h2 className="font-medium">{t.settings.appearance}</h2>
			</div>
			<div className="flex flex-col gap-1.5">
				<fieldset
					aria-label={t.settings.appearance}
					className="-m-1 flex min-w-0 items-center justify-between gap-1 border-0 p-1"
				>
					{THEME_PALETTES.map((option) => {
						const selected = palette === option.id;
						return (
							<button
								key={option.id}
								type="button"
								aria-pressed={selected}
								aria-label={t.palettes[option.id]}
								title={t.palettes[option.id]}
								onClick={() => setPalette(option.id)}
								className={`grid size-8 shrink-0 place-items-center rounded-full border border-black/10 shadow-sm transition-transform active:scale-90 ${
									selected
										? "ring-2 ring-primary ring-offset-2 ring-offset-background"
										: ""
								}`}
								style={{ backgroundColor: option.swatch }}
							>
								{selected && (
									<Check className="size-4 text-white" strokeWidth={3} />
								)}
							</button>
						);
					})}
				</fieldset>
				<p
					className="text-center text-muted-foreground text-sm"
					aria-live="polite"
				>
					{t.palettes[palette]}
				</p>
			</div>
			<div className="grid grid-cols-3 rounded-xl bg-muted p-1">
				<button
					type="button"
					onClick={() => setMode("system")}
					className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm ${
						mode === "system"
							? "bg-card font-medium text-foreground shadow-sm"
							: "text-muted-foreground"
					}`}
				>
					<Monitor className="size-4" /> {t.settings.modeSystem}
				</button>
				<button
					type="button"
					onClick={() => setMode("light")}
					className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm ${
						mode === "light"
							? "bg-card font-medium text-foreground shadow-sm"
							: "text-muted-foreground"
					}`}
				>
					<Sun className="size-4" /> {t.settings.modeLight}
				</button>
				<button
					type="button"
					onClick={() => setMode("dark")}
					className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm ${
						mode === "dark"
							? "bg-card font-medium text-foreground shadow-sm"
							: "text-muted-foreground"
					}`}
				>
					<Moon className="size-4" /> {t.settings.modeDark}
				</button>
			</div>
		</section>
	);
}

export function LanguageSection({ className = "" }: { className?: string }) {
	const t = useT();
	const language = useLanguage();

	return (
		<section
			id="idioma"
			className={`flex flex-col gap-3 lg:rounded-2xl lg:border lg:bg-card lg:p-5 lg:shadow-sm ${className}`}
		>
			<div className="flex items-center gap-2">
				<Languages className="size-4 text-muted-foreground" />
				<div>
					<h2 className="font-medium">
						<label htmlFor="language-select">{t.settings.language}</label>
					</h2>
					<p className="text-muted-foreground text-sm">
						{t.settings.languageHint}
					</p>
				</div>
			</div>
			<div className="relative">
				<select
					id="language-select"
					value={language}
					onChange={(event) => setLanguage(event.target.value as Language)}
					className="h-10 w-full appearance-none rounded-md border border-input bg-transparent pr-10 pl-3 text-sm shadow-xs dark:bg-input/30"
				>
					{LANGUAGES.map((option) => (
						<option key={option.code} value={option.code} lang={option.code}>
							{option.label}
						</option>
					))}
				</select>
				<ChevronDown className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted-foreground" />
			</div>
		</section>
	);
}
