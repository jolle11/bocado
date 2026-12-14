/// <reference path="../pb_data/types.d.ts" />
// Contexto de cada comida (hambre, saciedad, ánimo, lugar, compañía, etiquetas),
// uso de favoritos y comentarios del nutricionista desde el enlace compartido.
migrate(
	(app) => {
		const meals = app.findCollectionByNameOrId("meals");
		meals.fields.add(new NumberField({ name: "hunger_before", min: 0, max: 5, onlyInt: true }));
		meals.fields.add(new NumberField({ name: "fullness_after", min: 0, max: 5, onlyInt: true }));
		meals.fields.add(
			new SelectField({
				name: "mood",
				maxSelect: 1,
				values: ["genial", "bien", "normal", "cansado", "estresado", "triste", "ansioso"],
			}),
		);
		meals.fields.add(new TextField({ name: "place", max: 100 }));
		meals.fields.add(new TextField({ name: "company", max: 100 }));
		meals.fields.add(new JSONField({ name: "tags", maxSize: 2000 }));
		app.save(meals);

		const templates = app.findCollectionByNameOrId("meal_templates");
		templates.fields.add(new NumberField({ name: "use_count", min: 0, onlyInt: true }));
		templates.fields.add(new DateField({ name: "last_used_at" }));
		app.save(templates);

		const users = app.findCollectionByNameOrId("users");
		const shareLinks = app.findCollectionByNameOrId("share_links");
		const comments = new Collection({
			type: "base",
			name: "share_comments",
			// Solo el dueño del diario los lee y marca como leídos; se crean desde
			// el servidor (superusuario) a través del enlace compartido.
			listRule: "user = @request.auth.id",
			viewRule: "user = @request.auth.id",
			createRule: null,
			updateRule:
				"user = @request.auth.id && @request.body.user:isset = false && @request.body.body:isset = false && @request.body.author_name:isset = false && @request.body.meal:isset = false && @request.body.day:isset = false && @request.body.share_link:isset = false",
			deleteRule: "user = @request.auth.id",
			fields: [
				{
					name: "user",
					type: "relation",
					required: true,
					collectionId: users.id,
					cascadeDelete: true,
					maxSelect: 1,
				},
				{
					name: "share_link",
					type: "relation",
					collectionId: shareLinks.id,
					cascadeDelete: false,
					maxSelect: 1,
				},
				{ name: "meal", type: "text", max: 32 },
				{ name: "day", type: "text", max: 10 },
				{ name: "author_name", type: "text", max: 80 },
				{ name: "body", type: "text", required: true, max: 2000 },
				{ name: "read", type: "bool" },
				{ name: "created", type: "autodate", onCreate: true },
				{ name: "updated", type: "autodate", onCreate: true, onUpdate: true },
			],
			indexes: [
				"CREATE INDEX idx_share_comments_user ON share_comments (user, created)",
			],
		});
		app.save(comments);

		// Permite al usuario borrar su propia cuenta (RGPD).
		users.deleteRule = "id = @request.auth.id";
		app.save(users);
	},
	(app) => {
		app.delete(app.findCollectionByNameOrId("share_comments"));
		const templates = app.findCollectionByNameOrId("meal_templates");
		templates.fields.removeByName("use_count");
		templates.fields.removeByName("last_used_at");
		app.save(templates);
		const meals = app.findCollectionByNameOrId("meals");
		for (const name of ["hunger_before", "fullness_after", "mood", "place", "company", "tags"]) {
			meals.fields.removeByName(name);
		}
		app.save(meals);
	},
);
