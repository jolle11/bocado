# Bocado 🍽️

Diario de comidas (PWA) para llevar un registro de lo que comes y compartirlo con tu nutricionista.

## Funcionalidades

- Registro de comidas por tipo (desayuno, almuerzo, comida, merienda, cena,
  snack) con fotos optimizadas, además de entradas de **agua** y **extras**.
- Marcar comidas como no terminadas, con nota.
- **Contexto opcional** por entrada: hambre antes y saciedad después (1–5),
  ánimo, lugar, compañía y etiquetas libres.
- Vistas de diario, semana, calendario e historial, con estadísticas semanales
  (incluida una gráfica de horarios), objetivo diario de agua y **rachas** de
  registro y de agua.
- **Búsqueda** de texto y filtro por etiqueta en el historial.
- **Favoritos** (plantillas de comida), renombrables y ordenados por uso, y
  **repetir** cualquier entrada (o las comidas de ayer) con un toque.
- **Enlaces compartidos** para el nutricionista, con caducidad y rango de
  fechas visible, sin necesidad de cuenta. El nutricionista ve el resumen
  semanal y puede **comentar** comidas o días; el paciente recibe los
  comentarios en la app.
- **Informe imprimible / PDF** de un rango de fechas, desde la app y desde el
  enlace compartido.
- Registro **sin conexión**: las entradas sin fotos se guardan en el
  dispositivo y se envían al recuperar la conexión.
- **Exportar todos los datos** (JSON) y **borrar la cuenta** desde Ajustes.
- **Agua con un toque** desde Hoy, con la cantidad que elijas.
- **Borradores**: lo que escribes se guarda en el dispositivo hasta que lo envías.
- **Tendencias** mensuales de hambre, saciedad, ánimo y horarios.
- **Panel del nutricionista** (`/patients`) con los diarios que comparten contigo.
- **Responder** a los comentarios del nutricionista y aviso push cuando llegan.
- **Recuperar y cambiar la contraseña** (requiere SMTP en PocketBase).
- Recordatorios **Web Push** configurables por comida y zona horaria.
- PWA instalable, con caché offline de consultas y atajos de teclado.
- Landing y página `/para-nutricionistas` con SEO (canonical, Open Graph,
  JSON-LD, sitemap).

## Stack

- **Frontend**: TanStack Start + React 19, shadcn/ui, Tailwind CSS 4, TanStack Form + Zod, TanStack Query, date-fns
- **Backend**: PocketBase (auth + datos), con volumen en Railway
- **Fotos**: UploadThing
- **Calidad**: Biome, TypeScript strict, Husky + lint-staged, Vitest, Testing Library, Playwright
- **Despliegue**: Railway (app, PocketBase y push worker como servicios separados)

## Desarrollo local

```bash
pnpm install
cp .env.example .env   # y rellena UPLOADTHING_TOKEN

# Terminal 1: PocketBase (aplica migraciones de pb/pb_migrations al arrancar)
cd pb && ./pocketbase serve --hooksDir pb_hooks

# Terminal 2: la app
pnpm dev               # http://localhost:3000
```

Si no tienes el binario de PocketBase (está gitignoreado), descárgalo de
[pocketbase.io](https://pocketbase.io/docs/) y colócalo en `pb/`. Crea el
superusuario local con:

```bash
cd pb && ./pocketbase superuser upsert admin@bocado.local <password>
```

y pon esas credenciales en `.env` (`PB_SUPERUSER_*`, las usan las server
functions para los enlaces compartidos).

## Estructura

```
src/
  routes/          # TanStack Router (file-based)
    index.tsx, para-nutricionistas.tsx, privacidad.tsx, login.tsx,
    register.tsx, forgot-password.tsx, reset-password.tsx
    share.$token.tsx           # vista pública del nutricionista
    _app/                      # zona autenticada: app, week, calendar,
                               # history, trends, comments, patients, report,
                               # new, edit.$mealId, settings
    api/                       # health, uploadthing, uploadthing-files
  components/      # UI (shadcn en components/ui)
  lib/             # queries, PocketBase, preferencias, stats, SEO, push…
pb/                # Dockerfile, migraciones y hooks de PocketBase
push-worker/       # servicio Node que envía recordatorios y limpia fotos
scripts/           # plugin del service worker y generador de la imagen OG
e2e/               # tests de Playwright
```

`GET /api/health` devuelve `{ ok: true }` sin tocar PocketBase (healthcheck de
Railway). El logo, los iconos y la imagen OG de `public/` se
regeneran con `node scripts/generate-brand-assets.mjs`.

## Tests

```bash
pnpm test        # unitarios (Vitest)
pnpm test:e2e    # Playwright (requiere Docker)
pnpm check       # Biome
```

Los e2e arrancan su propia app (`:3100`) y un PocketBase temporal en Docker
(`:8190`) que se borra al terminar; no usan el de desarrollo. Los puertos se
cambian con `E2E_PORT` y `E2E_PB_PORT`.

GitHub Actions (`.github/workflows/ci.yml`) pasa tipos, Biome, unitarios, tests
del worker y build en cada push a `main` y en cada pull request.

## Modelo de datos (PocketBase)

- `users` — colección auth estándar (+ `name`).
- `meals` — `user`, `entry_type` (meal/water/extra), `description`,
  `photo_url`, `photo_key`, `photos`, `meal_type`
  (desayuno/almuerzo/comida/merienda/cena/snack), `water_ml`, `eaten_at`,
  `unfinished`, `unfinished_note`, `hunger_before`, `fullness_after` (0–5,
  0 = sin indicar), `mood`, `place`, `company`, `tags` (JSON). Reglas: cada
  usuario solo ve/edita lo suyo.
- `share_links` — `user`, `token` (único), `active`, `expires_at`,
  `visible_from`, `visible_until`. La ruta pública
  `/share/:token` lee las comidas vía server function con superusuario y solo
  devuelve los campos públicos (sin ids de usuario ni keys de fotos).
- `meal_templates` — favoritos: `user`, `name`, `entry_type`, `meal_type`,
  `description`, `water_ml`, `use_count`, `last_used_at`.
- `share_comments` — comentarios del nutricionista: `user` (dueño del diario),
  `share_link`, `meal` (opcional), `day`, `author_name`, `body`, `read`,
  `from_owner`, `parent`, `notified`. Los del nutricionista se crean desde la
  server function del enlace (con límite de peticiones y validando el rango
  visible); el dueño puede leerlos, marcarlos como leídos, borrarlos y crear
  respuestas (`from_owner`).
- `patients` — panel del nutricionista: `user`, `token` del enlace compartido,
  `alias`, `last_seen_at`.
- `user_preferences` — documento JSON con tema, fotos, objetivo de agua y
  recordatorios.
- `push_subscriptions` — suscripciones Web Push por usuario.
- `reminder_deliveries` — registro de recordatorios enviados (uno por usuario,
  día y comida).

Ninguna regla de update permite cambiar el `user` de un registro. Cada
usuario puede borrar su propia cuenta; todas sus colecciones se borran en
cascada.

Las migraciones viven en `pb/pb_migrations/` y se aplican solas al arrancar.
Los hooks de `pb/pb_hooks/` validan que las fotos de `meals` estén alojadas en
UploadThing, y envían el correo de recuperación en el idioma del usuario. La
migración `1785153000` activa límites de intentos en el acceso y el registro.

## Despliegue en Railway

Proyecto `bocado` con tres servicios:

- **App**: https://bocado.up.railway.app
- **PocketBase**: https://bocadobackend.up.railway.app (panel en `/_/`)
- **Push worker**: proceso privado que envía recordatorios Web Push

Cada push a `main` despliega solo los servicios cuyos ficheros cambian (ver
*Watch Paths* más abajo). Para redesplegar a mano desde la raíz: `railway up -s app -d`,
`railway up -s pocketbase -d` o `railway up -s push-worker -d`.

**Orden cuando cambian varios servicios:** primero PocketBase, luego el push
worker y por último la app. Un worker antiguo no conoce las miniaturas y las
trataría como fotos huérfanas. Como un único push los despliega a la vez, haz un
push por servicio y espera a que termine cada uno.

Configuración de referencia:

**1. PocketBase**
- Servicio desde la raíz del repo con Dockerfile Path `pb/Dockerfile`.
  El Dockerfile copia `pb/pb_migrations` desde ese contexto.
- Añade un **volumen** montado en `/pb_data`.
- Genera un dominio público (p. ej. `bocado-pb.up.railway.app`).
- Crea el superusuario de producción:
  `pocketbase superuser upsert <email> <password>` (una vez, desde la shell del
  servicio) o desde el panel `/_/` en el primer arranque.
- Variables para el correo de recuperación de contraseña (sin ellas no se envía):
  `SMTP_HOST`, `SMTP_PORT` (por defecto `587`), `SMTP_USER`, `SMTP_PASSWORD`,
  `SMTP_SENDER` (dirección remitente).
- `APP_PUBLIC_URL` → opcional; URL de la app para los enlaces de los correos.

**2. App (TanStack Start)**
- Servicio desde la raíz del repo con builder **Railpack**, configurado en
  `railpack.json` (Node 22 y pnpm 9.15.9).
- Railpack instala las dependencias una sola vez y mantiene su caché automática.
  La imagen final incluye Node y `.output`, con las dependencias de producción
  trazadas por Nitro, y arranca con `node .output/server/index.mjs`.
  No copia el código fuente ni el `node_modules` completo al runtime.
- Variables:
  - `VITE_POCKETBASE_URL` → URL pública de PocketBase
  - `POCKETBASE_URL` → URL interna (`http://<servicio>.railway.internal:8080`)
  - `PB_SUPERUSER_EMAIL` / `PB_SUPERUSER_PASSWORD`
  - `UPLOADTHING_TOKEN`
  - `VITE_VAPID_PUBLIC_KEY` → clave pública VAPID
  - `VITE_CONTACT_EMAIL` → opcional; contacto que se muestra en `/privacidad`

**3. Push worker**

Crea otro servicio desde el mismo repositorio con Root Directory
`push-worker/`. Railway detectará su `Dockerfile`; no necesita dominio público.
Configura estas variables:

- `POCKETBASE_URL` → URL interna de PocketBase
- `PB_SUPERUSER_EMAIL` / `PB_SUPERUSER_PASSWORD`
- `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY`
- `VAPID_SUBJECT` → por ejemplo `mailto:admin@tudominio.com`
- `WORKER_INTERVAL_MS` → opcional; por defecto `300000` (5 minutos)
- `WORKER_COMMENT_INTERVAL_MS` → opcional; cada cuánto busca comentarios nuevos
  (por defecto `60000`)
- `ORPHAN_CLEANUP_FORCE` → opcional; `1` permite una limpieza que borre más del
  30 % de las fotos (o más de 20). Sin ella se detiene por seguridad
- `UPLOADTHING_TOKEN` → opcional; activa la limpieza diaria de fotos huérfanas
  (subidas de hace más de 24 h que no están en ninguna comida)

Genera una única pareja VAPID y reutiliza su clave pública tanto en la app como
en el worker:

```bash
npx web-push generate-vapid-keys
```

El worker consulta los horarios en la zona horaria de cada usuario. Solo envía
un recordatorio por usuario, día local y comida; agua y extras no cuentan como
una comida registrada. Las suscripciones expiradas se eliminan automáticamente.

### Builds y filtros de despliegue

Los **Watch Paths** están configurados en Railway por servicio y se evalúan
respecto a la raíz del repositorio, también para el worker:

- **App**: `/src/**`, `/public/**`, `/scripts/**`, `/package.json`,
  `/pnpm-lock.yaml`, `/vite.config.*`, `/tsconfig*.json`, `/tsr.config.json`,
  `/railpack.json`, `/.railwayignore`, `/.dockerignore`.
- **PocketBase**: `/pb/**`, `/.dockerignore`, `/.railwayignore`.
- **Push worker**: `/push-worker/**`, `/.railwayignore`.

Estos filtros evitan builds cuando no cambian las entradas del servicio.
Railway también puede omitir un `railway up` sin cambios relevantes. Si añades
una entrada nueva al build, inclúyela también en los Watch Paths del servicio
correspondiente. Para forzar la reconstrucción del último despliegue, usa
`railway redeploy -s app -y`.

El worker usa `npm ci` con su lockfile y una capa de dependencias separada del
código. `.railwayignore` y los `.dockerignore` excluyen dependencias locales,
artefactos y datos de PocketBase de los contextos de despliegue.

Para comparar tiempos, revisa por separado instalación, compilación,
exportación de imagen y arranque. Compara también un segundo build con caché;
el primero tras cambiar la configuración puede tener que reconstruir capas.

## PWA

La app incluye manifest, service worker, favicons e iconos de instalación. En el
móvil: *Compartir → Añadir a pantalla de inicio*.
