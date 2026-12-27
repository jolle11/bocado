import { Link } from "@tanstack/react-router";
import { UserCheck, UserPlus } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "#/components/ui/button";
import { useAuth } from "#/lib/auth";
import { useT } from "#/lib/i18n";
import { useAddPatient, usePatients, useUpdatePatient } from "#/lib/queries";

/** Guarda el diario abierto en el panel del nutricionista y anota la visita. */
export function SaveToPanel({
	token,
	ownerName,
}: {
	token: string;
	ownerName: string;
}) {
	const { isLoggedIn } = useAuth();
	const { data: patients } = usePatients(isLoggedIn);
	const addPatient = useAddPatient();
	const { mutate: updatePatient } = useUpdatePatient();
	const t = useT();
	const patientId = patients?.find((patient) => patient.token === token)?.id;

	const seen = useRef(false);
	useEffect(() => {
		if (!patientId || seen.current) return;
		seen.current = true;
		updatePatient({ id: patientId, last_seen_at: new Date().toISOString() });
	}, [patientId, updatePatient]);

	if (!isLoggedIn) {
		return (
			<Link
				to="/login"
				search={{ redirect: `/share/${token}` }}
				className="text-muted-foreground text-sm underline underline-offset-4 print:hidden"
			>
				{t.patients.loginToSave}
			</Link>
		);
	}
	if (patientId) {
		return (
			<Link
				to="/patients"
				className="flex items-center gap-1.5 text-muted-foreground text-sm underline underline-offset-4 print:hidden"
			>
				<UserCheck className="size-4" /> {t.patients.saved}
			</Link>
		);
	}
	if (!patients) return null;
	return (
		<Button
			type="button"
			variant="outline"
			size="sm"
			className="print:hidden"
			disabled={addPatient.isPending}
			onClick={() => addPatient.mutate({ token, alias: ownerName })}
		>
			<UserPlus className="size-4" /> {t.patients.save}
		</Button>
	);
}
