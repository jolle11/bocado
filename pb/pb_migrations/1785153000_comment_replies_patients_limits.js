/// <reference path="../pb_data/types.d.ts" />
// Respuestas a los comentarios, aviso push de comentarios nuevos, panel del
// nutricionista y límites de intentos en el acceso.
const LOCKED = [
	"user",
	"body",
	"author_name",
	"meal",
	"day",
	"share_link",
	"from_owner",
	"parent",
	"notified",
];
const OLD_UPDATE_RULE =
	"user = @request.auth.id && @request.body.user:isset = false && @request.body.body:isset = false && @request.body.author_name:isset = false && @request.body.meal:isset = false && @request.body.day:isset = false && @request.body.share_link:isset = false";
const RATE_LIMITS = [
	{ label: "users:authWithPassword", duration: 60, maxRequests: 10 },
	{ label: "users:requestPasswordReset", duration: 300, maxRequests: 5 },
	{ label: "users:confirmPasswordReset", duration: 300, maxRequests: 10 },
	{ label: "users:create", duration: 3600, maxRequests: 20 },
	{ label: "_superusers:authWithPassword", duration: 60, maxRequests: 20 },
];

migrate(
	(app) => {
		const comments = app.findCollectionByNameOrId("share_comments");
		comments.fields.add(new BoolField({ name: "from_owner" }));
		comments.fields.add(new TextField({ name: "parent", max: 32 }));
		comments.fields.add(new BoolField({ name: "notified" }));
		app.save(comments);
		// Los que ya existen no deben generar avisos ahora.
		app.db().newQuery("UPDATE share_comments SET notified = TRUE").execute();

		// El dueño solo puede crear respuestas, y en un enlace suyo y activo.
		const saved = app.findCollectionByNameOrId("share_comments");
		saved.createRule =
			'@request.auth.id != "" && user = @request.auth.id && from_owner = true && notified = false && author_name = "" && share_link.user = @request.auth.id && share_link.active = true';
		saved.updateRule = `user = @request.auth.id && ${LOCKED.map(
			(field) => `@request.body.${field}:isset = false`,
		).join(" && ")}`;
		app.save(saved);

		const users = app.findCollectionByNameOrId("users");
		const own = "user = @request.auth.id";
		app.save(
			new Collection({
				type: "base",
				name: "patients",
				listRule: own,
				viewRule: own,
				createRule: `@request.auth.id != "" && ${own}`,
				updateRule: `${own} && (@request.body.user:isset = false || @request.body.user = @request.auth.id)`,
				deleteRule: own,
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
						name: "token",
						type: "text",
						required: true,
						min: 8,
						max: 64,
						pattern: "^[A-Za-z0-9_-]+$",
					},
					{ name: "alias", type: "text", max: 80 },
					{ name: "last_seen_at", type: "date" },
					{ name: "created", type: "autodate", onCreate: true },
					{ name: "updated", type: "autodate", onCreate: true, onUpdate: true },
				],
				indexes: [
					"CREATE UNIQUE INDEX idx_patients_user_token ON patients (user, token)",
				],
			}),
		);

		// Sin regla general: el servidor de la app hace muchas peticiones desde
		// una sola IP. Si ya había límites configurados a mano, se respetan.
		const settings = app.settings();
		if (!settings.rateLimits.enabled) {
			settings.rateLimits.rules = RATE_LIMITS;
			settings.rateLimits.enabled = true;
		}
		// Tras el proxy de Railway, la IP real llega en esta cabecera.
		if (settings.trustedProxy.headers.length === 0) {
			settings.trustedProxy.headers = ["X-Real-IP"];
		}
		app.save(settings);
	},
	(app) => {
		app.delete(app.findCollectionByNameOrId("patients"));
		const comments = app.findCollectionByNameOrId("share_comments");
		comments.createRule = null;
		comments.updateRule = OLD_UPDATE_RULE;
		for (const name of ["from_owner", "parent", "notified"]) {
			comments.fields.removeByName(name);
		}
		app.save(comments);
	},
);
