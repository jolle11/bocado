import { useEffect, useState } from "react";
import { SettingsRow } from "#/components/settings/settings-group";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Switch } from "#/components/ui/switch";
import { useT } from "#/lib/i18n";
import { useCommentAlerts, useReminderPreferences } from "#/lib/preferences";
import {
	disablePushNotifications,
	enablePushNotifications,
	hasPushSubscription,
	supportsPushNotifications,
} from "#/lib/push-notifications";

export function RemindersSection() {
	const { reminders, setReminders } = useReminderPreferences();
	const [commentAlerts, setCommentAlerts] = useCommentAlerts();
	// null mientras se comprueba.
	const [subscribed, setSubscribed] = useState<boolean | null>(null);
	const wantsPush = reminders.enabled || commentAlerts;
	// biome-ignore lint/correctness/useExhaustiveDependencies: al activar o quitar avisos cambia la suscripción.
	useEffect(() => {
		hasPushSubscription()
			.then(setSubscribed)
			.catch(() => setSubscribed(null));
	}, [wantsPush]);
	const [pushPending, setPushPending] = useState(false);
	const [pushError, setPushError] = useState("");
	const t = useT();

	async function changePush(change: () => Promise<void>) {
		setPushPending(true);
		setPushError("");
		try {
			await change();
			setSubscribed(await hasPushSubscription());
		} catch (error) {
			setPushError(
				error instanceof Error ? error.message : t.settings.remindersError,
			);
		} finally {
			setPushPending(false);
		}
	}

	const toggleReminders = () =>
		changePush(async () => {
			if (reminders.enabled) {
				if (!commentAlerts) await disablePushNotifications();
				setReminders({ ...reminders, enabled: false });
				return;
			}
			await enablePushNotifications();
			setReminders({
				...reminders,
				enabled: true,
				timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
			});
		});

	const toggleCommentAlerts = () =>
		changePush(async () => {
			if (commentAlerts) {
				if (!reminders.enabled) await disablePushNotifications();
			} else {
				await enablePushNotifications();
			}
			setCommentAlerts(!commentAlerts);
		});

	return (
		<>
			<SettingsRow
				id="recordatorios"
				title={t.settings.remindersTitle}
				titleId="reminders-title"
				hint={t.settings.remindersHint}
				action={
					<Switch
						aria-labelledby="reminders-title"
						checked={reminders.enabled}
						onCheckedChange={toggleReminders}
						disabled={
							pushPending ||
							(!reminders.enabled && !supportsPushNotifications())
						}
					/>
				}
			>
				{!supportsPushNotifications() && (
					<p className="text-muted-foreground text-xs">
						{t.settings.remindersUnsupported}
					</p>
				)}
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
			</SettingsRow>
			<SettingsRow
				id="avisos-comentarios"
				title={t.settings.commentAlertsTitle}
				titleId="comment-alerts-title"
				hint={t.settings.commentAlertsHint}
				action={
					<Switch
						aria-labelledby="comment-alerts-title"
						checked={commentAlerts}
						onCheckedChange={toggleCommentAlerts}
						disabled={
							pushPending || (!commentAlerts && !supportsPushNotifications())
						}
					/>
				}
			>
				{wantsPush && subscribed === false && supportsPushNotifications() && (
					<div className="flex flex-wrap items-center gap-3 rounded-xl bg-secondary p-3 text-secondary-foreground text-sm">
						<p className="flex-1">{t.settings.deviceInactive}</p>
						<Button
							type="button"
							size="sm"
							disabled={pushPending}
							onClick={() => changePush(enablePushNotifications)}
						>
							{t.settings.activateHere}
						</Button>
					</div>
				)}
				{pushError && <p className="text-destructive text-xs">{pushError}</p>}
			</SettingsRow>
		</>
	);
}
