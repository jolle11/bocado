import { useEffect, useRef, useState } from "react";
import {
	hasDraftContent,
	readDraft,
	removeDraft,
	saveDraft,
} from "#/lib/drafts";
import { getMessages } from "#/lib/i18n";
import { pb } from "#/lib/pocketbase";
import { toast } from "#/lib/toast";
import type { MealForm } from "#/lib/types";

const SAVE_AFTER_MS = 400;

export interface DraftOptions {
	key: string;
	/** `updated` de la entrada que se edita; vacío al crear. */
	version?: string;
	/** Lo que se eligió al abrir el formulario manda sobre el borrador. */
	overrides?: Partial<MealForm>;
}

/** Valores con los que arranca el formulario, recuperando el borrador si lo hay. */
export function useStartValues(initial: MealForm, draft?: DraftOptions) {
	const [start] = useState(() => {
		const saved = draft && readDraft(draft.key, draft.version);
		return {
			initial,
			values: saved ? { ...initial, ...saved, ...draft.overrides } : initial,
			restored: Boolean(saved),
		};
	});
	return start;
}

/** Guarda lo que se va escribiendo. `settle` deja de hacerlo y borra el borrador. */
export function useDraftAutosave(
	values: MealForm,
	initial: MealForm,
	draft?: DraftOptions,
) {
	const settled = useRef(false);
	const persist = useRef<() => boolean>(() => false);
	persist.current = () => {
		// Al cerrar sesión se borran los borradores: no hay que recrearlos.
		if (!draft || settled.current || !pb.authStore.record) return false;
		const hasContent = hasDraftContent(values, initial);
		if (hasContent) saveDraft(draft.key, values, draft.version);
		else removeDraft(draft.key);
		return hasContent;
	};

	// biome-ignore lint/correctness/useExhaustiveDependencies: se guarda al cambiar los valores.
	useEffect(() => {
		const timer = setTimeout(() => persist.current(), SAVE_AFTER_MS);
		return () => clearTimeout(timer);
	}, [values]);

	useEffect(() => {
		const save = () => {
			persist.current();
		};
		window.addEventListener("pagehide", save);
		return () => {
			window.removeEventListener("pagehide", save);
			if (persist.current()) toast(getMessages().form.draftKept);
		};
	}, []);

	return {
		settle() {
			settled.current = true;
			if (draft) removeDraft(draft.key);
		},
		/** Falló el guardado: se vuelve a cuidar el borrador. */
		resume() {
			settled.current = false;
			persist.current();
		},
	};
}
