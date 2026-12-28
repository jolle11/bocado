import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { format } from "date-fns";
import {
	ChevronRight,
	MessageCircle,
	Pencil,
	Trash2,
	Users,
} from "lucide-react";
import { useState } from "react";
import { QueryError } from "#/components/query-error";
import { Loading, PatientSkeleton } from "#/components/skeletons";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { useDateLocale, useT } from "#/lib/i18n";
import { daysLoggedLastWeek, newReplies, shareTokenFrom } from "#/lib/patients";
import {
	useAddPatient,
	useDeletePatient,
	usePatients,
	useUpdatePatient,
} from "#/lib/queries";
import { getPatientsOverview, type PatientOverview } from "#/lib/share-fn";
import type { Patient } from "#/lib/types";
import { useToday } from "#/lib/use-today";

export const Route = createFileRoute("/_app/patients")({
	component: PatientsPage,
});

function PatientsPage() {
	const { data: patients, isLoading, isError, refetch } = usePatients();
	const tokens = (patients ?? []).map((patient) => patient.token).sort();
	const overview = useQuery({
		queryKey: ["patients_overview", tokens],
		queryFn: () => getPatientsOverview({ data: { tokens } }),
		enabled: tokens.length > 0,
		staleTime: 60_000,
	});
	const byToken = new Map(overview.data?.map((item) => [item.token, item]));
	const t = useT();

	return (
		<div className="flex flex-col gap-6 lg:mx-auto lg:w-full lg:max-w-4xl">
			<header className="pt-2">
				<h1 className="font-bold text-3xl lg:text-4xl">{t.patients.title}</h1>
			</header>

			<AddPatientForm patients={patients ?? []} />

			{isLoading && (
				<Loading className="grid gap-4 md:grid-cols-2">
					<PatientSkeleton />
					<PatientSkeleton />
				</Loading>
			)}
			{isError && !patients && <QueryError onRetry={() => refetch()} />}
			{overview.isError && !overview.data && (
				<QueryError onRetry={() => overview.refetch()} />
			)}
			{patients?.length === 0 && (
				<div className="flex flex-col items-center gap-2 rounded-3xl border border-input border-dashed px-6 py-14 text-center">
					<Users className="size-6 text-muted-foreground" />
					<p className="text-muted-foreground text-sm">{t.patients.empty}</p>
				</div>
			)}
			<ul className="grid gap-4 md:grid-cols-2">
				{patients?.map((patient) => (
					<PatientCard
						key={patient.id}
						patient={patient}
						overview={byToken.get(patient.token)}
						isLoading={overview.isLoading}
					/>
				))}
			</ul>
		</div>
	);
}

function AddPatientForm({ patients }: { patients: Patient[] }) {
	const addPatient = useAddPatient();
	const [link, setLink] = useState("");
	const [alias, setAlias] = useState("");
	const [error, setError] = useState(false);
	const t = useT();

	return (
		<form
			className="grid gap-3 rounded-3xl border bg-card p-5 md:grid-cols-[2fr_1fr_auto] md:items-end"
			onSubmit={(event) => {
				event.preventDefault();
				const token = shareTokenFrom(link);
				setError(!token);
				if (!token) return;
				const done = () => {
					setLink("");
					setAlias("");
				};
				if (patients.some((patient) => patient.token === token)) {
					done();
					return;
				}
				addPatient.mutate({ token, alias }, { onSuccess: done });
			}}
		>
			<div className="grid gap-1.5">
				<Label htmlFor="patient-link">{t.patients.link}</Label>
				<Input
					id="patient-link"
					required
					autoComplete="off"
					placeholder="https://…/share/…"
					value={link}
					aria-invalid={error}
					onChange={(event) => {
						setLink(event.target.value);
						setError(false);
					}}
				/>
			</div>
			<div className="grid gap-1.5">
				<Label htmlFor="patient-alias">{t.patients.alias}</Label>
				<Input
					id="patient-alias"
					maxLength={80}
					autoComplete="off"
					value={alias}
					onChange={(event) => setAlias(event.target.value)}
				/>
			</div>
			<Button type="submit" disabled={addPatient.isPending}>
				{t.patients.add}
			</Button>
			{error && (
				<p role="alert" className="text-destructive text-sm md:col-span-3">
					{t.patients.badLink}
				</p>
			)}
		</form>
	);
}

function PatientCard({
	patient,
	overview,
	isLoading,
}: {
	patient: Patient;
	overview: PatientOverview | undefined;
	isLoading: boolean;
}) {
	const updatePatient = useUpdatePatient();
	const deletePatient = useDeletePatient();
	const [renaming, setRenaming] = useState(false);
	const today = useToday();
	const t = useT();
	const locale = useDateLocale();
	const replies = overview ? newReplies(overview, patient.last_seen_at) : 0;
	const name = patient.alias || overview?.ownerName || t.patients.open;

	const active = overview?.status === "active";

	return (
		<li
			className={`relative rounded-3xl border bg-card p-5 ${
				active && !renaming ? "transition-colors hover:bg-accent/40" : ""
			}`}
		>
			{active && !renaming && (
				<Link
					to="/share/$token"
					params={{ token: patient.token }}
					aria-label={`${t.patients.open}: ${name}`}
					className="absolute inset-0 z-10 rounded-[inherit] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
				/>
			)}
			<div className="flex min-h-9 items-center gap-1">
				{renaming ? (
					<Input
						autoFocus
						aria-label={t.patients.alias}
						maxLength={80}
						defaultValue={name}
						onKeyDown={(event) => {
							if (event.key === "Enter") event.currentTarget.blur();
							if (event.key === "Escape") {
								event.currentTarget.value = name;
								event.currentTarget.blur();
							}
						}}
						onBlur={(event) => {
							const alias = event.target.value.trim();
							if (alias !== name)
								updatePatient.mutate({ id: patient.id, alias });
							setRenaming(false);
						}}
					/>
				) : (
					<>
						<h2 className="min-w-0 flex-1 truncate font-bold text-lg">
							{name}
						</h2>
						<Button
							variant="ghost"
							size="icon"
							className="relative z-20"
							aria-label={`${t.common.edit}: ${name}`}
							title={t.common.edit}
							onClick={() => setRenaming(true)}
						>
							<Pencil className="size-4" />
						</Button>
						<Button
							variant="ghost"
							size="icon"
							className="relative z-20"
							aria-label={`${t.patients.remove}: ${name}`}
							title={t.patients.remove}
							onClick={() => deletePatient.mutate(patient.id)}
						>
							<Trash2 className="size-4" />
						</Button>
					</>
				)}
			</div>
			<div className="mt-2 flex items-end gap-3">
				<div className="min-h-10 min-w-0 flex-1 text-muted-foreground text-sm">
					{isLoading && (
						<Loading className="grid h-10 content-around">
							<div className="h-3 w-44 rounded-full bg-muted" />
							<div className="h-3 w-52 max-w-full rounded-full bg-muted" />
						</Loading>
					)}
					{overview?.status === "expired" && <p>{t.patients.expired}</p>}
					{overview?.status === "invalid" && <p>{t.patients.invalid}</p>}
					{overview?.status === "active" && (
						<>
							<p>{t.patients.weekDays(daysLoggedLastWeek(overview, today))}</p>
							<p>
								{overview.lastEntry
									? t.patients.lastEntry(
											format(
												new Date(overview.lastEntry),
												t.dates.dayMonthTime,
												{ locale },
											),
										)
									: t.patients.noEntries}
							</p>
							{replies > 0 && (
								<p className="mt-1 flex items-center gap-1.5 font-bold text-primary">
									<MessageCircle className="size-4" />
									{t.patients.newReplies(replies)}
								</p>
							)}
						</>
					)}
				</div>
				{active && (
					<ChevronRight className="mr-2.5 mb-0.5 size-4 shrink-0 text-muted-foreground" />
				)}
			</div>
		</li>
	);
}
