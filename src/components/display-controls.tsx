import { Eye, EyeOff, Moon, Sun } from "lucide-react";
import { useT } from "#/lib/i18n";
import { useImagePreference, useTheme } from "#/lib/preferences";

export function DisplayControls({
	showImageToggle = true,
	vertical = false,
}: {
	showImageToggle?: boolean;
	vertical?: boolean;
}) {
	const { showImages, setShowImages } = useImagePreference();
	const { resolvedMode, setMode } = useTheme();
	const isDark = resolvedMode === "dark";
	const t = useT();

	return (
		<fieldset
			className={`flex w-fit items-center gap-1 rounded-full border border-border bg-card/90 p-1 shadow-sm backdrop-blur ${vertical ? "flex-col" : ""}`}
		>
			<legend className="sr-only">{t.nav.displayControls}</legend>
			{showImageToggle && (
				<button
					type="button"
					onClick={() => setShowImages(!showImages)}
					className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
					aria-label={showImages ? t.nav.hideImages : t.nav.showImages}
					title={showImages ? t.nav.hideImages : t.nav.showImages}
				>
					{showImages ? (
						<Eye className="size-4" />
					) : (
						<EyeOff className="size-4" />
					)}
				</button>
			)}
			<button
				type="button"
				onClick={() => setMode(isDark ? "light" : "dark")}
				className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
				aria-label={isDark ? t.nav.lightTheme : t.nav.darkTheme}
				title={isDark ? t.nav.lightTheme : t.nav.darkTheme}
			>
				{isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
			</button>
		</fieldset>
	);
}
