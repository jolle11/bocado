/// <reference path="../pb_data/types.d.ts" />
// Water entries used to store "Agua" as their description, in whatever language
// the app was in. The app labels them itself, so they now store nothing.
migrate(
	(app) => {
		const meals = app.findCollectionByNameOrId("meals");
		meals.fields.getByName("description").required = false;
		app.save(meals);
		app
			.db()
			.newQuery("UPDATE meals SET description = '' WHERE entry_type = 'water'")
			.execute();
	},
	(app) => {
		app
			.db()
			.newQuery(
				"UPDATE meals SET description = 'Agua' WHERE entry_type = 'water' AND description = ''",
			)
			.execute();
		const meals = app.findCollectionByNameOrId("meals");
		meals.fields.getByName("description").required = true;
		app.save(meals);
	},
);
