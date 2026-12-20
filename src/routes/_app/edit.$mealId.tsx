import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { EditMealEditor } from "#/components/meal-editors";
import { useT } from "#/lib/i18n";

export const Route = createFileRoute("/_app/edit/$mealId")({
	component: EditMealPage,
});

function EditMealPage() {
	const { mealId } = Route.useParams();
	const navigate = useNavigate();
	const t = useT();

	return (
		<div className="flex flex-col gap-6 lg:max-w-2xl">
			<header className="pt-2">
				<h1 className="font-semibold text-2xl">{t.meal.editEntry}</h1>
			</header>
			<EditMealEditor
				mealId={mealId}
				externalSubmitOnMobile
				onDone={() => navigate({ to: "/app" })}
			/>
		</div>
	);
}
