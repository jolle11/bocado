import { Bell, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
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

export function RemindersSection({ className = "" }: { className?: string }) {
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
		<section
			id="recordatorios"
			className={`flex flex-col gap-3 rounded-3xl border bg-card p-5 ${className}`}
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
			<div className="flex items-center gap-3 border-t pt-3">
				<MessageCircle className="size-4 shrink-0 text-muted-foreground" />
				<div className="min-w-0 flex-1">
					<h2 id="comment-alerts-title" className="font-medium">
						{t.settings.commentAlertsTitle}
					</h2>
					<p className="text-muted-foreground text-sm">
						{t.settings.commentAlertsHint}
					</p>
				</div>
				<Switch
					aria-labelledby="comment-alerts-title"
					checked={commentAlerts}
					onCheckedChange={toggleCommentAlerts}
					disabled={
						pushPending || (!commentAlerts && !supportsPushNotifications())
					}
				/>
			</div>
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
		</section>
	);
}
