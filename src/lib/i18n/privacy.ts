import type { Language } from "./index";

interface PrivacyCopy {
	title: string;
	intro: string;
	sections: { title: string; text: string }[];
	contact: string;
	back: string;
}

/** Fuera de los mensajes generales: solo lo carga la página /privacidad. */
export const PRIVACY: Record<Language, PrivacyCopy> = {
	es: {
		title: "Política de privacidad",
		intro:
			"Qué datos guarda Bocado, para qué y cómo puedes llevártelos o borrarlos.",
		sections: [
			{
				title: "Qué guardamos",
				text: "Tu nombre y tu email, para tu cuenta. Lo que apuntas en el diario: comidas, agua, fotos, hambre, saciedad, ánimo, lugar, compañía y etiquetas. Algunos de estos datos pueden hablar de tu salud: anota solo lo que quieras.",
			},
			{
				title: "Para qué lo usamos",
				text: "Solo para que la aplicación funcione: mostrarte tu diario, enviarte los avisos que actives y enseñárselo a quien tú decidas. No vendemos tus datos ni los usamos para publicidad.",
			},
			{
				title: "Quién puede verlo",
				text: "Tú y quien tenga un enlace que hayas creado. Tú eliges cuánto dura el enlace y qué días enseña, y puedes revocarlo cuando quieras. Quien lo abra puede dejarte comentarios. Los archivos de las fotos tienen una dirección difícil de adivinar, pero quien la conozca puede abrirla mientras la foto exista.",
			},
			{
				title: "Servicios que intervienen",
				text: "Railway aloja la aplicación y la base de datos. UploadThing aloja las fotos. Si activas los avisos, los entrega el servicio de tu navegador o de tu móvil. Pueden tratar datos fuera de tu país.",
			},
			{
				title: "Fotos",
				text: "Al subirlas quitamos los datos ocultos que añade la cámara, como la ubicación. Las que subiste antes de este cambio podrían conservarlos.",
			},
			{
				title: "Estadísticas de uso",
				text: "Contamos visitas de forma anónima con una herramienta propia, sin cookies. Nunca enviamos el contenido del diario ni la dirección de los enlaces compartidos.",
			},
			{
				title: "En tu dispositivo",
				text: "Guardamos en tu navegador la sesión, tus preferencias, una copia reciente del diario y los borradores, para que funcione rápido y sin conexión. Se borran al cerrar sesión, salvo las preferencias y las entradas pendientes de enviar.",
			},
			{
				title: "Tus derechos",
				text: "Desde Ajustes puedes descargar todos tus datos y borrar tu cuenta con todo su contenido. También puedes pedir que corrijamos datos, oponerte a su uso o reclamar ante la autoridad de protección de datos de tu país.",
			},
		],
		contact: "Contacto",
		back: "Volver al inicio",
	},
	en: {
		title: "Privacy policy",
		intro:
			"What data Bocado stores, why, and how you can take it with you or delete it.",
		sections: [
			{
				title: "What we store",
				text: "Your name and email, for your account. What you write in your diary: meals, water, photos, hunger, fullness, mood, place, company and tags. Some of this may say something about your health: only note what you want to.",
			},
			{
				title: "What we use it for",
				text: "Only to make the app work: to show you your diary, send the notifications you turn on and show it to the people you choose. We don’t sell your data or use it for advertising.",
			},
			{
				title: "Who can see it",
				text: "You, and anyone with a link you created. You choose how long the link lasts and which days it shows, and you can revoke it at any time. Anyone who opens it can leave you comments. Photo files have an address that is hard to guess, but anyone who knows it can open it while the photo exists.",
			},
			{
				title: "Services involved",
				text: "Railway hosts the app and the database. UploadThing hosts the photos. If you turn on notifications, your browser’s or phone’s service delivers them. They may process data outside your country.",
			},
			{
				title: "Photos",
				text: "When you upload them we remove the hidden data added by the camera, such as location. Photos uploaded before this change may still contain it.",
			},
			{
				title: "Usage statistics",
				text: "We count visits anonymously with our own tool, without cookies. We never send your diary’s content or the address of shared links.",
			},
			{
				title: "On your device",
				text: "We keep your session, your preferences, a recent copy of the diary and your drafts in your browser, so the app is fast and works offline. They are deleted when you log out, except preferences and entries waiting to be sent.",
			},
			{
				title: "Your rights",
				text: "In Settings you can download all your data and delete your account with everything in it. You can also ask us to correct data, object to its use or complain to your country’s data protection authority.",
			},
		],
		contact: "Contact",
		back: "Back to home",
	},
	fr: {
		title: "Politique de confidentialité",
		intro:
			"Quelles données Bocado conserve, pourquoi, et comment les récupérer ou les supprimer.",
		sections: [
			{
				title: "Ce que nous conservons",
				text: "Votre nom et votre e-mail, pour votre compte. Ce que vous notez dans le journal : repas, eau, photos, faim, satiété, humeur, lieu, compagnie et étiquettes. Certaines de ces données peuvent concerner votre santé : ne notez que ce que vous souhaitez.",
			},
			{
				title: "À quoi cela sert",
				text: "Uniquement à faire fonctionner l’application : afficher votre journal, envoyer les notifications que vous activez et le montrer à qui vous décidez. Nous ne vendons pas vos données et ne les utilisons pas pour la publicité.",
			},
			{
				title: "Qui peut le voir",
				text: "Vous et toute personne disposant d’un lien que vous avez créé. Vous choisissez la durée du lien et les jours visibles, et vous pouvez le révoquer à tout moment. La personne qui l’ouvre peut vous laisser des commentaires. Les fichiers des photos ont une adresse difficile à deviner, mais qui la connaît peut l’ouvrir tant que la photo existe.",
			},
			{
				title: "Services utilisés",
				text: "Railway héberge l’application et la base de données. UploadThing héberge les photos. Si vous activez les notifications, le service de votre navigateur ou de votre téléphone les transmet. Des données peuvent être traitées hors de votre pays.",
			},
			{
				title: "Photos",
				text: "À l’envoi, nous supprimons les données cachées ajoutées par l’appareil, comme la position. Les photos envoyées avant ce changement peuvent encore en contenir.",
			},
			{
				title: "Statistiques d’utilisation",
				text: "Nous comptons les visites de façon anonyme avec notre propre outil, sans cookies. Nous n’envoyons jamais le contenu du journal ni l’adresse des liens partagés.",
			},
			{
				title: "Sur votre appareil",
				text: "Nous gardons dans votre navigateur la session, vos préférences, une copie récente du journal et les brouillons, pour un usage rapide et hors connexion. Ils sont supprimés à la déconnexion, sauf les préférences et les entrées en attente d’envoi.",
			},
			{
				title: "Vos droits",
				text: "Dans les Réglages, vous pouvez télécharger toutes vos données et supprimer votre compte avec tout son contenu. Vous pouvez aussi demander une correction, vous opposer à leur utilisation ou saisir l’autorité de protection des données de votre pays.",
			},
		],
		contact: "Contact",
		back: "Retour à l’accueil",
	},
	de: {
		title: "Datenschutzerklärung",
		intro:
			"Welche Daten Bocado speichert, wofür, und wie du sie mitnehmen oder löschen kannst.",
		sections: [
			{
				title: "Was wir speichern",
				text: "Deinen Namen und deine E-Mail für dein Konto. Was du im Tagebuch notierst: Mahlzeiten, Wasser, Fotos, Hunger, Sättigung, Stimmung, Ort, Begleitung und Tags. Manches davon kann etwas über deine Gesundheit aussagen: Notiere nur, was du möchtest.",
			},
			{
				title: "Wofür wir es nutzen",
				text: "Nur damit die App funktioniert: um dir dein Tagebuch zu zeigen, aktivierte Mitteilungen zu senden und es den Personen zu zeigen, die du auswählst. Wir verkaufen deine Daten nicht und nutzen sie nicht für Werbung.",
			},
			{
				title: "Wer es sehen kann",
				text: "Du und alle, die einen von dir erstellten Link haben. Du bestimmst, wie lange der Link gilt und welche Tage er zeigt, und kannst ihn jederzeit widerrufen. Wer ihn öffnet, kann dir Kommentare hinterlassen. Fotodateien haben eine schwer zu erratende Adresse, aber wer sie kennt, kann sie öffnen, solange das Foto existiert.",
			},
			{
				title: "Beteiligte Dienste",
				text: "Railway hostet die App und die Datenbank. UploadThing hostet die Fotos. Aktivierte Mitteilungen stellt der Dienst deines Browsers oder Handys zu. Dabei können Daten außerhalb deines Landes verarbeitet werden.",
			},
			{
				title: "Fotos",
				text: "Beim Hochladen entfernen wir versteckte Kameradaten wie den Standort. Fotos, die vor dieser Änderung hochgeladen wurden, können sie noch enthalten.",
			},
			{
				title: "Nutzungsstatistik",
				text: "Wir zählen Besuche anonym mit einem eigenen Werkzeug, ohne Cookies. Tagebuchinhalte oder Adressen geteilter Links senden wir nie.",
			},
			{
				title: "Auf deinem Gerät",
				text: "Wir speichern in deinem Browser die Sitzung, deine Einstellungen, eine aktuelle Kopie des Tagebuchs und Entwürfe, damit die App schnell und offline funktioniert. Beim Abmelden werden sie gelöscht, außer Einstellungen und noch nicht gesendeten Einträgen.",
			},
			{
				title: "Deine Rechte",
				text: "In den Einstellungen kannst du alle deine Daten herunterladen und dein Konto mit allen Inhalten löschen. Du kannst auch eine Berichtigung verlangen, der Nutzung widersprechen oder dich bei der Datenschutzbehörde deines Landes beschweren.",
			},
		],
		contact: "Kontakt",
		back: "Zurück zur Startseite",
	},
	pt: {
		title: "Política de privacidade",
		intro:
			"Que dados o Bocado guarda, para quê, e como podes levá-los ou apagá-los.",
		sections: [
			{
				title: "O que guardamos",
				text: "O teu nome e email, para a tua conta. O que anotas no diário: refeições, água, fotos, fome, saciedade, ânimo, lugar, companhia e etiquetas. Alguns destes dados podem dizer algo sobre a tua saúde: anota só o que quiseres.",
			},
			{
				title: "Para que usamos",
				text: "Só para a aplicação funcionar: mostrar-te o diário, enviar os avisos que ativares e mostrá-lo a quem decidires. Não vendemos os teus dados nem os usamos para publicidade.",
			},
			{
				title: "Quem pode ver",
				text: "Tu e quem tiver um link que tenhas criado. Escolhes quanto dura o link e que dias mostra, e podes revogá-lo quando quiseres. Quem o abrir pode deixar-te comentários. Os ficheiros das fotos têm um endereço difícil de adivinhar, mas quem o conhecer pode abri-lo enquanto a foto existir.",
			},
			{
				title: "Serviços envolvidos",
				text: "A Railway aloja a aplicação e a base de dados. A UploadThing aloja as fotos. Se ativares os avisos, são entregues pelo serviço do teu navegador ou telemóvel. Podem tratar dados fora do teu país.",
			},
			{
				title: "Fotos",
				text: "Ao enviá-las, retiramos os dados ocultos que a câmara acrescenta, como a localização. As que enviaste antes desta alteração podem ainda tê-los.",
			},
			{
				title: "Estatísticas de utilização",
				text: "Contamos visitas de forma anónima com uma ferramenta própria, sem cookies. Nunca enviamos o conteúdo do diário nem o endereço dos links partilhados.",
			},
			{
				title: "No teu dispositivo",
				text: "Guardamos no navegador a sessão, as preferências, uma cópia recente do diário e os rascunhos, para funcionar depressa e sem ligação. São apagados ao terminar sessão, exceto as preferências e os registos por enviar.",
			},
			{
				title: "Os teus direitos",
				text: "Nas Definições podes descarregar todos os teus dados e apagar a conta com todo o conteúdo. Também podes pedir correções, opor-te ao uso dos dados ou reclamar junto da autoridade de proteção de dados do teu país.",
			},
		],
		contact: "Contacto",
		back: "Voltar ao início",
	},
	nl: {
		title: "Privacybeleid",
		intro:
			"Welke gegevens Bocado bewaart, waarom, en hoe je ze kunt meenemen of verwijderen.",
		sections: [
			{
				title: "Wat we bewaren",
				text: "Je naam en e-mailadres, voor je account. Wat je in je dagboek noteert: maaltijden, water, foto’s, honger, verzadiging, stemming, plaats, gezelschap en labels. Sommige gegevens kunnen iets over je gezondheid zeggen: noteer alleen wat je wilt.",
			},
			{
				title: "Waarvoor we het gebruiken",
				text: "Alleen om de app te laten werken: je dagboek tonen, de meldingen sturen die je inschakelt en het laten zien aan wie jij kiest. We verkopen je gegevens niet en gebruiken ze niet voor reclame.",
			},
			{
				title: "Wie het kan zien",
				text: "Jij en iedereen met een link die jij hebt gemaakt. Jij kiest hoe lang de link geldig is en welke dagen hij toont, en je kunt hem altijd intrekken. Wie de link opent, kan reacties achterlaten. Fotobestanden hebben een moeilijk te raden adres, maar wie het kent, kan het openen zolang de foto bestaat.",
			},
			{
				title: "Betrokken diensten",
				text: "Railway host de app en de database. UploadThing host de foto’s. Meldingen worden bezorgd door de dienst van je browser of telefoon. Zij kunnen gegevens buiten je land verwerken.",
			},
			{
				title: "Foto’s",
				text: "Bij het uploaden verwijderen we verborgen gegevens van de camera, zoals de locatie. Foto’s van vóór deze wijziging kunnen die nog bevatten.",
			},
			{
				title: "Gebruiksstatistieken",
				text: "We tellen bezoeken anoniem met een eigen hulpmiddel, zonder cookies. We versturen nooit de inhoud van je dagboek of het adres van gedeelde links.",
			},
			{
				title: "Op je apparaat",
				text: "We bewaren in je browser je sessie, voorkeuren, een recente kopie van het dagboek en concepten, zodat de app snel en offline werkt. Ze worden gewist als je uitlogt, behalve voorkeuren en items die nog verzonden moeten worden.",
			},
			{
				title: "Je rechten",
				text: "Bij Instellingen kun je al je gegevens downloaden en je account met alle inhoud verwijderen. Je kunt ook om correctie vragen, bezwaar maken tegen het gebruik of een klacht indienen bij de privacytoezichthouder van je land.",
			},
		],
		contact: "Contact",
		back: "Terug naar de startpagina",
	},
	it: {
		title: "Informativa sulla privacy",
		intro:
			"Quali dati conserva Bocado, perché, e come puoi portarli con te o eliminarli.",
		sections: [
			{
				title: "Cosa conserviamo",
				text: "Il tuo nome e la tua email, per l’account. Ciò che annoti nel diario: pasti, acqua, foto, fame, sazietà, umore, luogo, compagnia ed etichette. Alcuni di questi dati possono riguardare la tua salute: annota solo ciò che vuoi.",
			},
			{
				title: "Perché li usiamo",
				text: "Solo per far funzionare l’app: mostrarti il diario, inviarti gli avvisi che attivi e mostrarlo a chi decidi tu. Non vendiamo i tuoi dati e non li usiamo per la pubblicità.",
			},
			{
				title: "Chi può vederli",
				text: "Tu e chi ha un link creato da te. Scegli quanto dura il link e quali giorni mostra, e puoi revocarlo quando vuoi. Chi lo apre può lasciarti commenti. I file delle foto hanno un indirizzo difficile da indovinare, ma chi lo conosce può aprirlo finché la foto esiste.",
			},
			{
				title: "Servizi coinvolti",
				text: "Railway ospita l’app e il database. UploadThing ospita le foto. Se attivi gli avvisi, li consegna il servizio del tuo browser o del telefono. Possono trattare dati fuori dal tuo Paese.",
			},
			{
				title: "Foto",
				text: "Al caricamento togliamo i dati nascosti aggiunti dalla fotocamera, come la posizione. Le foto caricate prima di questa modifica potrebbero ancora contenerli.",
			},
			{
				title: "Statistiche d’uso",
				text: "Contiamo le visite in modo anonimo con uno strumento nostro, senza cookie. Non inviamo mai il contenuto del diario né l’indirizzo dei link condivisi.",
			},
			{
				title: "Sul tuo dispositivo",
				text: "Conserviamo nel browser la sessione, le preferenze, una copia recente del diario e le bozze, perché l’app sia veloce e funzioni offline. Vengono eliminate quando esci, tranne le preferenze e le voci ancora da inviare.",
			},
			{
				title: "I tuoi diritti",
				text: "Dalle Impostazioni puoi scaricare tutti i tuoi dati ed eliminare l’account con tutto il contenuto. Puoi anche chiedere correzioni, opporti all’uso dei dati o presentare reclamo all’autorità per la protezione dei dati del tuo Paese.",
			},
		],
		contact: "Contatto",
		back: "Torna alla pagina iniziale",
	},
	ca: {
		title: "Política de privacitat",
		intro:
			"Quines dades desa Bocado, per a què, i com te les pots endur o esborrar.",
		sections: [
			{
				title: "Què desem",
				text: "El teu nom i correu, per al compte. El que apuntes al diari: àpats, aigua, fotos, gana, sacietat, ànim, lloc, companyia i etiquetes. Algunes d’aquestes dades poden parlar de la teva salut: apunta només el que vulguis.",
			},
			{
				title: "Per a què ho fem servir",
				text: "Només perquè l’aplicació funcioni: mostrar-te el diari, enviar-te els avisos que activis i ensenyar-lo a qui tu decideixis. No venem les teves dades ni les fem servir per a publicitat.",
			},
			{
				title: "Qui ho pot veure",
				text: "Tu i qui tingui un enllaç que hagis creat. Tries quant dura l’enllaç i quins dies mostra, i el pots revocar quan vulguis. Qui l’obri et pot deixar comentaris. Els fitxers de les fotos tenen una adreça difícil d’endevinar, però qui la conegui la pot obrir mentre la foto existeixi.",
			},
			{
				title: "Serveis que hi intervenen",
				text: "Railway allotja l’aplicació i la base de dades. UploadThing allotja les fotos. Si actives els avisos, els lliura el servei del teu navegador o mòbil. Poden tractar dades fora del teu país.",
			},
			{
				title: "Fotos",
				text: "En pujar-les traiem les dades ocultes que hi afegeix la càmera, com la ubicació. Les que vas pujar abans d’aquest canvi encara les podrien tenir.",
			},
			{
				title: "Estadístiques d’ús",
				text: "Comptem les visites de manera anònima amb una eina pròpia, sense galetes. No enviem mai el contingut del diari ni l’adreça dels enllaços compartits.",
			},
			{
				title: "Al teu dispositiu",
				text: "Desem al navegador la sessió, les preferències, una còpia recent del diari i els esborranys, perquè vagi ràpid i sense connexió. S’esborren en tancar la sessió, excepte les preferències i les entrades pendents d’enviar.",
			},
			{
				title: "Els teus drets",
				text: "Des de Configuració pots descarregar totes les teves dades i esborrar el compte amb tot el contingut. També pots demanar correccions, oposar-te a l’ús de les dades o reclamar davant l’autoritat de protecció de dades del teu país.",
			},
		],
		contact: "Contacte",
		back: "Torna a l’inici",
	},
	gl: {
		title: "Política de privacidade",
		intro:
			"Que datos garda Bocado, para que, e como podes levalos ou borralos.",
		sections: [
			{
				title: "Que gardamos",
				text: "O teu nome e email, para a túa conta. O que anotas no diario: comidas, auga, fotos, fame, saciedade, ánimo, lugar, compañía e etiquetas. Algúns destes datos poden falar da túa saúde: anota só o que queiras.",
			},
			{
				title: "Para que o usamos",
				text: "Só para que a aplicación funcione: amosarche o diario, enviarche os avisos que actives e ensinarllo a quen ti decidas. Non vendemos os teus datos nin os usamos para publicidade.",
			},
			{
				title: "Quen pode velo",
				text: "Ti e quen teña unha ligazón que creases. Escolles canto dura a ligazón e que días amosa, e podes revogala cando queiras. Quen a abra pode deixarche comentarios. Os ficheiros das fotos teñen un enderezo difícil de adiviñar, pero quen o coñeza pode abrilo mentres a foto exista.",
			},
			{
				title: "Servizos que interveñen",
				text: "Railway aloxa a aplicación e a base de datos. UploadThing aloxa as fotos. Se activas os avisos, entrégaos o servizo do teu navegador ou móbil. Poden tratar datos fóra do teu país.",
			},
			{
				title: "Fotos",
				text: "Ao subilas quitamos os datos ocultos que engade a cámara, como a localización. As que subiches antes deste cambio poderían conservalos.",
			},
			{
				title: "Estatísticas de uso",
				text: "Contamos visitas de forma anónima cunha ferramenta propia, sen cookies. Nunca enviamos o contido do diario nin o enderezo das ligazóns compartidas.",
			},
			{
				title: "No teu dispositivo",
				text: "Gardamos no navegador a sesión, as preferencias, unha copia recente do diario e os borradores, para que vaia rápido e sen conexión. Bórranse ao pechar sesión, agás as preferencias e as entradas pendentes de enviar.",
			},
			{
				title: "Os teus dereitos",
				text: "Desde Axustes podes descargar todos os teus datos e borrar a conta con todo o seu contido. Tamén podes pedir correccións, opoñerte ao uso dos datos ou reclamar ante a autoridade de protección de datos do teu país.",
			},
		],
		contact: "Contacto",
		back: "Volver ao inicio",
	},
	eu: {
		title: "Pribatutasun-politika",
		intro:
			"Bocadok zer datu gordetzen dituen, zertarako, eta nola eraman edo ezaba ditzakezun.",
		sections: [
			{
				title: "Zer gordetzen dugun",
				text: "Zure izena eta emaila, konturako. Egunerokoan idazten duzuna: otorduak, ura, argazkiak, gosea, asetasuna, aldartea, lekua, konpainia eta etiketak. Datu horietako batzuk zure osasunari buruzkoak izan daitezke: idatzi nahi duzuna bakarrik.",
			},
			{
				title: "Zertarako erabiltzen dugun",
				text: "Aplikazioak funtziona dezan soilik: egunerokoa erakusteko, aktibatzen dituzun abisuak bidaltzeko eta zuk erabakitakoari erakusteko. Ez ditugu zure datuak saltzen, ezta publizitaterako erabiltzen ere.",
			},
			{
				title: "Nork ikus dezakeen",
				text: "Zuk eta zuk sortutako esteka duen edonork. Zuk aukeratzen duzu estekak zenbat irauten duen eta zer egun erakusten dituen, eta nahi duzunean bertan behera utz dezakezu. Irekitzen duenak iruzkinak utz diezazkizuke. Argazkien fitxategiek asmatzen zaila den helbidea dute, baina ezagutzen duenak ireki dezake argazkia existitzen den bitartean.",
			},
			{
				title: "Parte hartzen duten zerbitzuak",
				text: "Railwayk aplikazioa eta datu-basea ostatatzen ditu. UploadThingek argazkiak ostatatzen ditu. Abisuak aktibatzen badituzu, zure nabigatzailearen edo mugikorraren zerbitzuak entregatzen ditu. Datuak zure herrialdetik kanpo trata ditzakete.",
			},
			{
				title: "Argazkiak",
				text: "Igotzean, kamerak gehitzen dituen datu ezkutuak kentzen ditugu, kokapena adibidez. Aldaketa hau baino lehen igotakoek oraindik izan ditzakete.",
			},
			{
				title: "Erabilera-estatistikak",
				text: "Bisitak modu anonimoan zenbatzen ditugu tresna propio batekin, cookierik gabe. Ez dugu inoiz egunerokoaren edukia edo partekatutako esteken helbidea bidaltzen.",
			},
			{
				title: "Zure gailuan",
				text: "Nabigatzailean saioa, hobespenak, egunerokoaren kopia berri bat eta zirriborroak gordetzen ditugu, azkar eta konexiorik gabe funtziona dezan. Saioa ixtean ezabatzen dira, hobespenak eta bidaltzeke dauden sarrerak izan ezik.",
			},
			{
				title: "Zure eskubideak",
				text: "Ezarpenetan zure datu guztiak deskarga ditzakezu eta kontua eduki guztiarekin ezaba dezakezu. Zuzenketak eska ditzakezu, datuen erabileraren aurka egin edo zure herrialdeko datuak babesteko agintaritzan erreklamazioa jarri.",
			},
		],
		contact: "Kontaktua",
		back: "Itzuli hasierara",
	},
};
