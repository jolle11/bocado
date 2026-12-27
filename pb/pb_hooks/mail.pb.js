/// <reference path="../pb_data/types.d.ts" />
// Correo de "he olvidado mi contraseña" en el idioma del usuario, con enlace a
// la app, y configuración SMTP desde variables de entorno.

onBootstrap((e) => {
	e.next();
	const host = $os.getenv("SMTP_HOST");
	if (!host) return;
	const settings = e.app.settings();
	const port = parseInt($os.getenv("SMTP_PORT") || "587", 10);
	settings.smtp.enabled = true;
	settings.smtp.host = host;
	settings.smtp.port = port;
	settings.smtp.username = $os.getenv("SMTP_USER");
	settings.smtp.password = $os.getenv("SMTP_PASSWORD");
	settings.smtp.tls = port === 465;
	settings.meta.appName = "Bocado";
	const sender = $os.getenv("SMTP_SENDER");
	if (sender) {
		settings.meta.senderAddress = sender;
		settings.meta.senderName = "Bocado";
	}
	e.app.save(settings);
});

onMailerRecordPasswordResetSend((e) => {
	const { resetMail } = require(`${__hooks}/mail-copy.js`);
	let language = "es";
	try {
		const record = e.app.findFirstRecordByFilter(
			"user_preferences",
			"user = {:user}",
			{ user: e.record.id },
		);
		language =
			JSON.parse(record.getString("preferences")).language || language;
	} catch {
		// Sin preferencias guardadas: en español.
	}
	const base = (
		$os.getenv("APP_PUBLIC_URL") || "https://bocado.up.railway.app"
	).replace(/\/+$/, "");
	// Tras "#" el token no llega a los registros del servidor.
	const mail = resetMail(language, `${base}/reset-password#${e.meta.token}`);
	e.message.subject = mail.subject;
	e.message.html = mail.html;
	e.message.text = mail.text;
	e.next();
}, "users");
