import { SettingsRow } from "#/components/settings/settings-group";
import { Switch } from "#/components/ui/switch";
import { useT } from "#/lib/i18n";
import { useImagePreference } from "#/lib/preferences";

export function PhotosSection() {
	const { showImages, setShowImages } = useImagePreference();
	const t = useT();

	return (
		<SettingsRow
			id="fotos"
			title={t.settings.photosTitle}
			titleId="photos-title"
			hint={t.settings.photosHint}
			action={
				<Switch
					aria-labelledby="photos-title"
					checked={showImages}
					onCheckedChange={setShowImages}
				/>
			}
		/>
	);
}
