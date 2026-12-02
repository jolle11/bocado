import "../landing.css";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowRight,
	CalendarRange,
	Camera,
	Link2,
	LockKeyhole,
	MessageCircle,
	UserX,
} from "lucide-react";
import { absoluteUrl, jsonLdScript, pageSeo } from "#/lib/seo";

const TITLE =
	"Diario de alimentación para pacientes | Bocado para nutricionistas";
const DESCRIPTION =
	"Recibe el diario de comidas de tus pacientes con fotos y horarios en un enlace privado. Sin registrarte ni instalar nada. Gratis para ti y para tus pacientes.";

export const Route = createFileRoute("/para-nutricionistas")({
	head: () => {
		const seo = pageSeo({
			path: "/para-nutricionistas",
			title: TITLE,
			description: DESCRIPTION,
		});
		return {
			meta: seo.meta,
			links: seo.links,
			scripts: [
				jsonLdScript({
					"@context": "https://schema.org",
					"@type": "BreadcrumbList",
					itemListElement: [
						{
							"@type": "ListItem",
							position: 1,
							name: "Bocado",
							item: absoluteUrl("/"),
						},
						{
							"@type": "ListItem",
							position: 2,
							name: "Para nutricionistas",
							item: absoluteUrl("/para-nutricionistas"),
						},
					],
				}),
			],
		};
	},
	component: NutritionistsPage,
});

const BENEFITS = [
	{
		icon: Camera,
		title: "Comidas con foto y hora",
		text: "Ves qué ha comido tu paciente, cuándo y cómo, en lugar de depender de lo que recuerda en consulta.",
	},
	{
		icon: CalendarRange,
		title: "Vista por día, semana o mes",
		text: "Revisa las semanas entre consultas de un vistazo y detecta patrones y horarios.",
	},
	{
		icon: UserX,
		title: "Sin registrarte",
		text: "El paciente te comparte un enlace y lo abres en el navegador. No necesitas cuenta ni instalar nada.",
	},
	{
		icon: LockKeyhole,
		title: "Privado por diseño",
		text: "El enlace es de solo lectura, caduca cuando el paciente decide y puede revocarlo en cualquier momento.",
	},
	{
		icon: MessageCircle,
		title: "Consultas con más contexto",
		text: "Llegas a la consulta sabiendo cómo han ido las semanas y dedicas el tiempo a lo importante.",
	},
	{
		icon: Link2,
		title: "Gratis para todos",
		text: "Recomiéndalo a tus pacientes sin coste: solo tienen que crear su diario y compartirte el enlace.",
	},
];

function NutritionistsPage() {
	return (
		<div className="landing">
			<header className="landing-nav">
				<Link to="/" className="landing-brand" aria-label="Bocado, inicio">
					<span className="landing-brand-logo">
						<img src="/apple-touch-icon.png" alt="" width="40" height="40" />
					</span>
					<span className="landing-brand-name">bocado</span>
				</Link>
				<nav aria-label="Navegación principal" className="landing-nav-links">
					<Link to="/">Para pacientes</Link>
					<a href="/#preguntas">Preguntas</a>
				</nav>
				<Link to="/login" className="landing-login">
					Iniciar sesión <ArrowRight size={16} />
				</Link>
			</header>
			<main>
				<section className="landing-page-hero" aria-labelledby="hero-title">
					<span className="landing-eyebrow">
						<span className="landing-eyebrow-star">✳</span> PARA NUTRICIONISTAS
						Y DIETISTAS
					</span>
					<h1 id="hero-title">
						El diario de alimentación de tus pacientes, <em>en un enlace.</em>
					</h1>
					<p>
						Tus pacientes registran sus comidas con una foto o una nota y te
						comparten su diario antes de la consulta. Tú lo abres en el
						navegador, sin cuentas ni instalaciones.
					</p>
					<div className="landing-actions">
						<Link to="/register" className="landing-button">
							Probar Bocado gratis <ArrowRight size={19} />
						</Link>
						<Link to="/" className="landing-text-link">
							Ver cómo lo usan los pacientes <span aria-hidden="true">↗</span>
						</Link>
					</div>
				</section>

				<section
					className="landing-section landing-how"
					aria-labelledby="benefits-title"
				>
					<div className="landing-section-intro">
						<span className="landing-eyebrow">POR QUÉ BOCADO</span>
						<h2 id="benefits-title">
							Menos memoria, <em>más contexto.</em>
						</h2>
						<p>
							Un registro de comidas sencillo hace que tus pacientes lo
							mantengan, y a ti te da la información que necesitas.
						</p>
					</div>
					<div className="landing-steps">
						{BENEFITS.map(({ icon: Icon, title, text }) => (
							<article key={title}>
								<span className="landing-step-icon">
									<Icon size={25} />
								</span>
								<h3>{title}</h3>
								<p>{text}</p>
							</article>
						))}
					</div>
				</section>

				<section className="landing-cta" aria-labelledby="cta-title">
					<span className="landing-eyebrow">RECOMIÉNDALO</span>
					<h2 id="cta-title">
						Comparte Bocado
						<br />
						<em>con tus pacientes.</em>
					</h2>
					<p>Es gratis y empiezan en menos de un minuto.</p>
					<Link to="/register" className="landing-button landing-button-light">
						Crear cuenta gratis <ArrowRight size={19} />
					</Link>
				</section>
			</main>
			<footer className="landing-footer">
				<Link to="/" className="landing-brand">
					<span className="landing-brand-logo">
						<img src="/apple-touch-icon.png" alt="" width="40" height="40" />
					</span>
					<span className="landing-brand-name">bocado</span>
				</Link>
				<span>Tu diario de comidas, a tu manera.</span>
				<span>© {new Date().getFullYear()} Bocado</span>
			</footer>
		</div>
	);
}
