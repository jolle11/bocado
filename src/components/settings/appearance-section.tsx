import { Languages, Monitor, Moon, Palette, Sun } from "lucide-react";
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
			<div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
				{THEME_PALETTES.map((option) => (
					<button
						key={option.id}
						type="button"
						onClick={() => setPalette(option.id)}
						className={`flex min-w-0 flex-col items-center gap-2 rounded-xl border p-2 text-xs ${
							palette === option.id
								? "border-primary bg-primary/10 text-primary"
								: "border-border text-muted-foreground"
						}`}
					>
						<span
							className="size-7 rounded-full border border-black/10 shadow-sm"
							style={{ backgroundColor: option.swatch }}
						/>
						<span className="w-full min-w-0 whitespace-nowrap text-center leading-tight">
							{t.palettes[option.id]}
						</span>
					</button>
				))}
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
			<select
				id="language-select"
				value={language}
				onChange={(event) => setLanguage(event.target.value as Language)}
				className="h-10 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs dark:bg-input/30"
			>
				{LANGUAGES.map((option) => (
					<option key={option.code} value={option.code} lang={option.code}>
						{option.label}
					</option>
				))}
			</select>
		</section>
	);
}
