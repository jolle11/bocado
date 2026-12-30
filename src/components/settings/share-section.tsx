import { addDays, endOfDay, format } from "date-fns";
import { Check, Copy, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDelete } from "#/components/confirm-delete";
import { SettingsRow } from "#/components/settings/settings-group";
import { Loading } from "#/components/skeletons";
import { Button } from "#/components/ui/button";
import { ChoiceButtons } from "#/components/ui/choice-buttons";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { useDateLocale, useT } from "#/lib/i18n";
import {
	useCreateShareLink,
	useDeleteShareLink,
	useShareLinks,
} from "#/lib/queries";
import type { ShareLink } from "#/lib/types";

type Duration = "day" | "week" | "forever" | "custom";

export interface ShareLinkOptions {
	expiresAt: Date | null;
	visibleFrom: Date | null;
	visibleUntil: Date | null;
}

export function ShareSection() {
	const { data: links, isLoading } = useShareLinks();
	const createLink = useCreateShareLink();
	const t = useT();

	return (
		<SettingsRow
			id="compartir"
			title={t.settings.shareTitle}
			hint={t.settings.shareHint}
		>
			{isLoading && (
				<Loading>
					<div className="h-[4.75rem] rounded-xl bg-muted" />
				</Loading>
			)}
			{Boolean(links?.length) && (
				<ul className="flex flex-col gap-2">
					{links?.map((link) => (
						<ShareLinkItem key={link.id} link={link} />
					))}
				</ul>
			)}
			<ShareLinkForm
				pending={createLink.isPending}
				onCreate={(options) => createLink.mutate(options)}
			/>
		</SettingsRow>
	);
}

function ShareLinkItem({ link }: { link: ShareLink }) {
	const deleteLink = useDeleteShareLink();
	const [copied, setCopied] = useState(false);
	const [confirming, setConfirming] = useState(false);
	const t = useT();
	const locale = useDateLocale();
	const day = (value: string) =>
		format(new Date(value), t.dates.dateShort, { locale });

	async function copy() {
		await navigator.clipboard.writeText(
			`${window.location.origin}/share/${link.token}`,
		);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	}

	return (
		<li className="flex flex-col gap-2 rounded-xl bg-muted/60 p-3">
			<div className="flex items-center gap-2">
				<div className="min-w-0 flex-1">
					<p className="font-medium text-sm">
						{link.visible_from || link.visible_until
							? t.settings.visibleRange(
									link.visible_from ? day(link.visible_from) : t.common.start,
									link.visible_until ? day(link.visible_until) : t.common.today,
								)
							: t.settings.allVisible}
					</p>
					<p className="text-muted-foreground text-xs">
						{!link.expires_at
							? t.settings.neverExpires
							: new Date(link.expires_at) <= new Date()
								? t.settings.expired
								: t.settings.expires(
										format(new Date(link.expires_at), t.dates.dateTimeShort, {
											locale,
										}),
									)}
					</p>
					<p className="truncate text-muted-foreground text-xs">
						/share/{link.token}
					</p>
				</div>
				<Button
					variant="ghost"
					size="icon"
					onClick={copy}
					aria-label={t.settings.copyLink}
					title={t.settings.copyLink}
				>
					{copied ? (
						<Check className="size-4 text-primary" />
					) : (
						<Copy className="size-4" />
					)}
				</Button>
				<Button
					variant="ghost"
					size="icon"
					onClick={() => setConfirming(true)}
					aria-label={t.settings.revokeLink}
					title={t.settings.revokeLink}
				>
					<Trash2 className="size-4" />
				</Button>
			</div>
			{confirming && (
				<ConfirmDelete
					question={t.settings.revokeConfirm}
					confirmLabel={t.settings.revoke}
					onCancel={() => setConfirming(false)}
					onConfirm={() => {
						setConfirming(false);
						deleteLink.mutate(link.id);
					}}
				/>
			)}
		</li>
	);
}

/** Opciones de un enlace nuevo; también se enseña en la portada. */
export function ShareLinkForm({
	pending = false,
	onCreate,
}: {
	pending?: boolean;
	onCreate: (options: ShareLinkOptions) => void;
}) {
	const [duration, setDuration] = useState<Duration>("week");
	const [customDate, setCustomDate] = useState("");
	const [visibility, setVisibility] = useState<"all" | "custom">("all");
	const [visibleFrom, setVisibleFrom] = useState("");
	const [visibleUntil, setVisibleUntil] = useState("");
	const t = useT();

	function create() {
		let expiresAt: Date | null = null;
		if (duration === "day") expiresAt = addDays(new Date(), 1);
		if (duration === "week") expiresAt = addDays(new Date(), 7);
		if (duration === "custom")
			expiresAt = endOfDay(new Date(`${customDate}T00:00:00`));
		const custom = visibility === "custom";
		onCreate({
			expiresAt,
			visibleFrom:
				custom && visibleFrom ? new Date(`${visibleFrom}T00:00:00`) : null,
			visibleUntil:
				custom && visibleUntil ? new Date(`${visibleUntil}T00:00:00`) : null,
		});
	}

	return (
		<>
			<fieldset className="flex flex-col gap-2">
				<legend className="mb-2 font-medium text-sm">
					{t.settings.linkDuration}
				</legend>
				<ChoiceButtons
					value={duration}
					onChange={setDuration}
					options={[
						{ value: "day", label: t.settings.oneDay },
						{ value: "week", label: t.settings.oneWeek },
						{ value: "forever", label: t.settings.indefinite },
						{ value: "custom", label: t.settings.specificDate },
					]}
				/>
			</fieldset>

			{duration === "custom" && (
				<div className="flex flex-col gap-2">
					<Label htmlFor="share-expiry">{t.settings.availableUntil}</Label>
					<Input
						id="share-expiry"
						type="date"
						min={format(addDays(new Date(), 1), "yyyy-MM-dd")}
						value={customDate}
						onChange={(event) => setCustomDate(event.target.value)}
					/>
					<p className="text-muted-foreground text-xs">
						{t.settings.expiresEndOfDay}
					</p>
				</div>
			)}

			<fieldset className="flex flex-col gap-2">
				<legend className="mb-2 font-medium text-sm">
					{t.settings.visiblePeriod}
				</legend>
				<ChoiceButtons
					value={visibility}
					onChange={setVisibility}
					options={[
						{ value: "all", label: t.share.wholeDiary },
						{ value: "custom", label: t.settings.choosePeriod },
					]}
				/>
			</fieldset>

			{visibility === "custom" && (
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<div className="flex min-w-0 flex-col gap-2">
						<Label htmlFor="share-visible-from">{t.common.from}</Label>
						<Input
							id="share-visible-from"
							type="date"
							className="max-w-full"
							max={visibleUntil || undefined}
							value={visibleFrom}
							onChange={(event) => setVisibleFrom(event.target.value)}
						/>
					</div>
					<div className="flex min-w-0 flex-col gap-2">
						<Label htmlFor="share-visible-until">{t.common.to}</Label>
						<Input
							id="share-visible-until"
							type="date"
							className="max-w-full"
							min={visibleFrom || undefined}
							value={visibleUntil}
							onChange={(event) => setVisibleUntil(event.target.value)}
						/>
					</div>
				</div>
			)}

			<Button
				type="button"
				onClick={create}
				disabled={
					pending ||
					(duration === "custom" && !customDate) ||
					(visibility === "custom" && (!visibleFrom || !visibleUntil))
				}
			>
				{t.settings.createLink}
			</Button>
		</>
	);
}
