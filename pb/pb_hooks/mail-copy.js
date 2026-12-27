// asunto, texto, botón, aviso
const COPY = {
	es: ["Elige una contraseña nueva en Bocado", "Has pedido cambiar tu contraseña de Bocado.", "Elegir contraseña", "Si no has sido tú, ignora este correo: tu contraseña no cambiará."],
	en: ["Choose a new Bocado password", "You asked to change your Bocado password.", "Choose password", "If it wasn’t you, ignore this email: your password won’t change."],
	fr: ["Choisissez un nouveau mot de passe Bocado", "Vous avez demandé à changer votre mot de passe Bocado.", "Choisir un mot de passe", "Si ce n’était pas vous, ignorez cet e-mail : votre mot de passe ne changera pas."],
	de: ["Wähle ein neues Passwort für Bocado", "Du möchtest dein Bocado-Passwort ändern.", "Passwort wählen", "Wenn du das nicht warst, ignoriere diese E-Mail: Dein Passwort bleibt unverändert."],
	pt: ["Escolhe uma palavra-passe nova no Bocado", "Pediste para alterar a tua palavra-passe do Bocado.", "Escolher palavra-passe", "Se não foste tu, ignora este email: a tua palavra-passe não muda."],
	nl: ["Kies een nieuw wachtwoord voor Bocado", "Je hebt gevraagd om je Bocado-wachtwoord te wijzigen.", "Wachtwoord kiezen", "Was jij dit niet? Negeer deze e-mail: je wachtwoord verandert niet."],
	it: ["Scegli una nuova password per Bocado", "Hai chiesto di cambiare la password di Bocado.", "Scegli password", "Se non sei stato tu, ignora questa email: la password non cambierà."],
	ca: ["Tria una contrasenya nova a Bocado", "Has demanat canviar la contrasenya de Bocado.", "Tria la contrasenya", "Si no has estat tu, ignora aquest correu: la contrasenya no canviarà."],
	gl: ["Escolle un contrasinal novo en Bocado", "Pediches cambiar o teu contrasinal de Bocado.", "Escoller contrasinal", "Se non fuches ti, ignora este correo: o teu contrasinal non cambiará."],
	eu: ["Aukeratu pasahitz berria Bocadon", "Bocadoko pasahitza aldatzeko eskatu duzu.", "Aukeratu pasahitza", "Ez bazara zu izan, ez egin jaramonik: pasahitza ez da aldatuko."],
};

module.exports = {
	resetMail(language, url) {
		const [subject, intro, button, ignore] = COPY[language] || COPY.es;
		return {
			subject,
			text: `${intro}\n\n${button}: ${url}\n\n${ignore}`,
			html: `<div style="font-family:sans-serif;max-width:480px;color:#1d3428"><p>${intro}</p><p><a href="${url}" style="display:inline-block;background:#234031;color:#fff8e3;padding:12px 20px;border-radius:999px;text-decoration:none">${button}</a></p><p style="color:#5d6a58">${ignore}</p></div>`,
		};
	},
};
