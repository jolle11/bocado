import { Check, Eye, EyeOff, Monitor, Moon, Sun } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useT } from "#/lib/i18n";
import {
	type ThemeMode,
	useImagePreference,
	useTheme,
} from "#/lib/preferences";

export function DisplayControls({
	showImageToggle = true,
	vertical = false,
}: {
	showImageToggle?: boolean;
	vertical?: boolean;
}) {
	const { showImages, setShowImages } = useImagePreference();
	const { mode, resolvedMode, setMode } = useTheme();
	const t = useT();
	const modeOptions: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
		{ id: "system", label: t.settings.modeSystem, icon: Monitor },
		{ id: "light", label: t.settings.modeLight, icon: Sun },
		{ id: "dark", label: t.settings.modeDark, icon: Moon },
	];
	const TriggerIcon =
		mode === "system" ? Monitor : resolvedMode === "dark" ? Moon : Sun;
	const currentLabel =
		modeOptions.find((option) => option.id === mode)?.label ?? "";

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
			<DropdownMenu.Root modal={false}>
				<DropdownMenu.Trigger
					className="flex size-9 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-accent data-[state=open]:text-foreground"
					aria-label={`${t.settings.appearance}: ${currentLabel}`}
					title={`${t.settings.appearance}: ${currentLabel}`}
				>
					<TriggerIcon className="size-4" />
				</DropdownMenu.Trigger>
				<DropdownMenu.Portal>
					<DropdownMenu.Content
						side={vertical ? "right" : "bottom"}
						align="end"
						sideOffset={8}
						collisionPadding={8}
						className="z-50 min-w-40 rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg"
					>
						<DropdownMenu.RadioGroup
							value={mode}
							onValueChange={(value) => setMode(value as ThemeMode)}
						>
							{modeOptions.map(({ id, label, icon: Icon }) => (
								<DropdownMenu.RadioItem
									key={id}
									value={id}
									className="flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-accent data-[state=checked]:font-medium"
								>
									<Icon className="size-4 text-muted-foreground" />
									<span className="flex-1">{label}</span>
									<DropdownMenu.ItemIndicator>
										<Check className="size-4 text-primary" />
									</DropdownMenu.ItemIndicator>
								</DropdownMenu.RadioItem>
							))}
						</DropdownMenu.RadioGroup>
					</DropdownMenu.Content>
				</DropdownMenu.Portal>
			</DropdownMenu.Root>
		</fieldset>
	);
}
