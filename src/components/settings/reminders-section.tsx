import { Bell } from "lucide-react";
import { useState } from "react";
import { Input } from "#/components/ui/input";
import { Switch } from "#/components/ui/switch";
import { useT } from "#/lib/i18n";
import { useReminderPreferences } from "#/lib/preferences";
import {
	disablePushNotifications,
	enablePushNotifications,
	supportsPushNotifications,
} from "#/lib/push-notifications";

export function RemindersSection({ className = "" }: { className?: string }) {
	const { reminders, setReminders } = useReminderPreferences();
	const [pushPending, setPushPending] = useState(false);
	const [pushError, setPushError] = useState("");
	const t = useT();

	async function toggleReminders() {
		setPushPending(true);
		setPushError("");
		try {
			if (reminders.enabled) {
				await disablePushNotifications();
				setReminders({ ...reminders, enabled: false });
			} else {
				await enablePushNotifications();
				setReminders({
					...reminders,
					enabled: true,
					timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
				});
			}
		} catch (error) {
			setPushError(
				error instanceof Error ? error.message : t.settings.remindersError,
			);
		} finally {
			setPushPending(false);
		}
	}

	return (
		<section
			id="recordatorios"
			className={`flex flex-col gap-3 lg:rounded-2xl lg:border lg:bg-card lg:p-5 lg:shadow-sm ${className}`}
		>
			<div className="flex items-center gap-3">
				<Bell className="size-4 shrink-0 text-muted-foreground" />
				<div className="min-w-0 flex-1">
					<h2 id="reminders-title" className="font-medium">
						{t.settings.remindersTitle}
					</h2>
					<p className="text-muted-foreground text-sm">
						{t.settings.remindersHint}
					</p>
				</div>
				<Switch
					aria-labelledby="reminders-title"
					checked={reminders.enabled}
					onCheckedChange={toggleReminders}
					disabled={
						pushPending || (!reminders.enabled && !supportsPushNotifications())
					}
				/>
			</div>
			{!supportsPushNotifications() && (
				<p className="text-muted-foreground text-xs">
					{t.settings.remindersUnsupported}
				</p>
			)}
			{pushError && <p className="text-destructive text-xs">{pushError}</p>}
			{reminders.enabled && (
				<div className="flex flex-col gap-3 rounded-xl border p-3">
					{(["desayuno", "comida", "cena"] as const).map((meal) => {
						const preference = reminders.meals[meal];
						return (
							<div key={meal} className="flex items-center gap-3">
								<span
									id={`reminder-${meal}`}
									className={`flex-1 text-sm ${preference.enabled ? "" : "text-muted-foreground"}`}
								>
									{t.mealTypes[meal]}
								</span>
								<Input
									type="time"
									aria-label={t.settings.reminderTime(t.mealTypes[meal])}
									className="w-28"
									value={preference.time}
									disabled={!preference.enabled}
									onChange={(event) =>
										setReminders({
											...reminders,
											meals: {
												...reminders.meals,
												[meal]: {
													...preference,
													time: event.target.value,
												},
											},
										})
									}
								/>
								<Switch
									aria-labelledby={`reminder-${meal}`}
									checked={preference.enabled}
									onCheckedChange={(enabled) =>
										setReminders({
											...reminders,
											meals: {
												...reminders.meals,
												[meal]: { ...preference, enabled },
											},
										})
									}
								/>
							</div>
						);
					})}
					<p className="text-muted-foreground text-xs">
						{t.settings.timeZone(reminders.timeZone)}
					</p>
				</div>
			)}
		</section>
	);
}
