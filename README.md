# TiendaAds — sitio web

Sitio de una sola página para TiendaAds, el ecosistema de Retail Media de Tienda Inglesa (y Tienda
Farma). Astro 5 + Tailwind 4, salida estática, sin framework de cliente ni librerías pesadas.

**Antes de publicar**, leé completa la sección [Pendientes del cliente](#pendientes-del-cliente) y,
en particular, la [pregunta abierta sobre datos de ejemplo](#dato-real-o-de-ejemplo-pregunta-abierta-sin-resolver):
no es un detalle menor, es la nota más importante de todo este documento.

## Instalación y desarrollo

```bash
npm install        # instala Astro, Tailwind y el resto de las dependencias
npm run dev         # servidor de desarrollo, con recarga en caliente
npm run build        # build de producción a dist/
npm run preview      # sirve el build de dist/ localmente, para verificar antes de deployar
npm test           # vitest — 19 tests sobre src/data/ (formatos, casos, tipos)
npm run typecheck     # astro check — TypeScript + diagnósticos de los .astro
```

Requiere Node 20+ (la misma versión que usa `.github/workflows/deploy.yml`).

### La clave de Web3Forms

El formulario de contacto (`src/components/forms/FormularioContacto.astro`) manda los leads vía
[Web3Forms](https://web3forms.com), que necesita una "Access Key":

1. Crear una cuenta gratuita en web3forms.com con el e-mail comercial que va a recibir las
   consultas (no hace falta verificar dominio para empezar a recibir envíos) y copiar el Access Key.
2. **Local:** copiar `.env.example` a `.env` (no versionado) y pegar la clave en
   `PUBLIC_WEB3FORMS_KEY=`.
3. **GitHub Actions:** en el repo de GitHub, **Settings → Secrets and variables → Actions →
   pestaña "Secrets" → "New repository secret"**, nombre `PUBLIC_WEB3FORMS_KEY`. Va como *secret*
   (`.github/workflows/deploy.yml` ya lo referencia en el paso de build), no como *variable* — esa
   pestaña es para valores no sensibles como `BASE_PATH`/`SITE_URL`.

Sin la clave, el formulario sigue funcionando en el sentido de que no rompe: muestra un aviso
visible de "modo desarrollo" y cualquier envío real termina en el mismo estado "error" que un fallo
de red. Más detalle, y el estado de la verificación (nunca se probó un envío real de punta a
punta), en [Contacto y formulario](#contacto-y-formulario--clave-de-web3forms-task-13) más abajo.

## Gate de acceso

Mientras el sitio vive en `tiendaads.imasdev.com` —un dominio de desarrollo, sin el visto bueno del
cliente— está detrás de un código compartido: `BienTienda2026`.

**Cómo funciona.** nginx compara una cookie contra un `map` y responde `302` hacia `/entrar/` cuando
no coincide, así el HTML del sitio nunca sale del servidor. La página `/entrar/` guarda en la cookie
lo que se escribió **sin compararlo con nada**; la comparación es del lado del servidor. Por eso el
código no aparece en ningún archivo que reciba el navegador: vive solo en `nginx.conf`, dentro de la
imagen.

**Esto es ofuscación, no seguridad.** El código se comparte y se filtra, la cookie *es* el secreto en
texto plano, no hay rate limiting y no se le puede revocar el acceso a nadie en particular. Sirve
para lo que fue hecho —que no entren indexadores ni scrapers— y para nada más. No colgarle nada que
importe de verdad.

**El gate empieza en el origen, y Cloudflare está delante.** Lo que el borde ya tenía cacheado de
antes del gate lo sigue sirviendo sin cookie. Medido el 2026-08-02, apenas desplegado: `/robots.txt`
devolvía el viejo `Allow: /` con `cf-cache-status: HIT`, `Age: 4153` y un `Cache-Control:
public, max-age=2678400` que pone Cloudflare (el container manda 86400); `/_astro/*.css`,
`/og-image.png` y `/favicon.svg` respondían 200 sin código. Consultado el origen por dentro del
droplet, todo eso estaba correcto: es cache del borde, no un agujero del gate.

El HTML sí queda contenido —home, sitemap y rutas internas dan 302— así que el copy, los datos y el
contenido del sitio no salen; y las URLs de `/_astro/` llevan hash, o sea que no se descubren sin el
HTML. Se decidió **dejarlo expirar** en vez de purgar. Si algún día hace falta cerrarlo del todo, o
si el `robots.txt` con `Allow: /` en el borde llegara a molestar, se resuelve con un purge del cache
de Cloudflare para el hostname.

**Verificarlo:**

    tools/verificar-gate.sh https://tiendaads.imasdev.com

Contra producción da 13/14 hasta que expire ese cache: la aserción 8b (`robots.txt` con
`Disallow: /`) falla por lo de arriba. Contra el container local da 14/14.

**Sacarlo, el día que el sitio salga al dominio definitivo:**

1. Borrar el bloque marcado `GATE DE ACCESO — BLOQUE TEMPORAL` de `nginx.conf`, más las dos
   `location` abiertas y los `if ($acceso_ok ...)` de las otras cuatro. Los `add_header
   X-Robots-Tag` se van con ellos.
2. Borrar `src/pages/entrar.astro`, `tests/gate.test.ts` y `tools/verificar-gate.sh`.
3. En `astro.config.mjs`, devolver la integración a `sitemap()` sin `filter`.
4. `src/pages/robots.txt.ts` no se toca: ya está escrito para el caso real y vuelve a mandar solo.
5. `absolute_redirect off` **no se toca**: no es parte del gate. Corrige los redirects que nginx
   genera solo (el de barra final, por ejemplo), que sin eso apuntarían al puerto interno del
   container. Está fuera de los marcadores del bloque temporal a propósito.

## Deploy

### GitHub Pages

`.github/workflows/deploy.yml` ya está armado: build en Node 20, `astro build`,
`actions/upload-pages-artifact` sobre `dist/` y `actions/deploy-pages`, disparado en cada push a
`main`. Lee dos variables del repositorio (**Settings → Secrets and variables → Actions → pestaña
"Variables"**) y un secret:

| Nombre | Tipo | Para qué |
|---|---|---|
| `SITE_URL` | Variable | El dominio final del sitio (ej. `https://tiendaads.uy`). Astro lo usa para el canonical, Open Graph y el sitemap — ver `astro.config.mjs`. |
| `BASE_PATH` | Variable | `/` si el sitio vive en la raíz del dominio, o `/subdirectorio/` si comparte dominio con otra cosa. |
| `PUBLIC_WEB3FORMS_KEY` | Secret | La clave del formulario (ver arriba). |

Si no se configuran, `astro.config.mjs` cae a los defaults de desarrollo (`site:
'https://tiendaads.uy'`, `base: '/'`) — **no publicar con esos defaults sin haber confirmado el
dominio real con el cliente** (está en la lista de pendientes).

### Servidor propio

El sitio es 100% estático (`output: 'static'`): `dist/` se puede copiar tal cual a cualquier
servidor HTTP. Buildear con las mismas dos variables de entorno:

```bash
SITE_URL=https://tudominio.com BASE_PATH=/ npm run build
# o, si el sitio va a vivir en un subdirectorio:
SITE_URL=https://tudominio.com BASE_PATH=/tiendaads/ npm run build
```

Con `BASE_PATH` distinto de `/`, todos los links y assets internos (`src/lib/base.ts` →
`normalizarBase()`, usado por `Base.astro`, `Logo.astro`, `Nav.astro` y la página 404) se generan
con ese prefijo. Verificado en la Task 14 buildeando con `BASE_PATH=/tiendaads/` y confirmando en
el navegador que el link "Volver al inicio" de la página 404 y el resto de la navegación resuelven
contra el subdirectorio, no contra la raíz.

**`robots.txt` bajo un subdirectorio — ojo acá.** `dist/robots.txt` (generado por
`src/pages/robots.txt.ts`, ver [SEO](#seo-metadatos-y-documentación-task-14) más abajo) siempre sale
en la raíz de `dist/`, sea cual sea `BASE_PATH`: solo el `Sitemap:` que declara adentro lleva el
prefijo. Eso es a propósito — un `robots.txt` sirviéndose desde `/tiendaads/robots.txt` no lo lee
ningún crawler, porque el estándar solo lo busca en la **raíz del dominio**
(`https://tudominio.com/robots.txt`). Dos consecuencias para quien deploya en un subdirectorio:

1. Si TiendaAds va a vivir bajo `/tiendaads/` de un dominio que ya tiene otra cosa en la raíz, este
   `dist/robots.txt` **no** se puede copiar tal cual a la raíz de ese dominio: pisaría el
   `robots.txt` (si existe) de todo lo demás que vive ahí, y sus reglas (`Allow: /` sobre todo el
   sitio) aplicarían al dominio entero, no solo al subpath de TiendaAds.
2. Si el dominio es exclusivo de TiendaAds (o `BASE_PATH=/`), copiar `dist/` completo a la raíz del
   servidor es correcto y no hace falta ningún ajuste manual.

### Docker (servidores propios del equipo)

Trabajo posterior al plan original de 15 tasks, agregado para poder correr el sitio en
infraestructura propia del equipo en vez de GitHub Pages.

**El sitio se buildea afuera y la imagen solo lo sirve.** `dist/` es HTML, CSS, JS, imágenes y
fuentes: nada de eso necesita Node para funcionar, así que la imagen es `nginx:alpine` más el
contenido de `dist/` y nada más — sin Node, sin `node_modules`, sin código fuente.

**El build es en dos pasos, y el orden importa:** primero `npm run build` con las variables del
deploy, después `docker build`. Astro hornea `SITE_URL` y `BASE_PATH` en el HTML durante ese primer
paso, no al arrancar el container, así que la imagen queda atada a **una** URL de publicación y **no
se cambia con `docker run -e ...`**. Para otro dominio, otro subdirectorio o para cargar la clave de
Web3Forms hay que repetir los dos pasos.

```bash
# 1. Buildear el sitio (BASE_PATH=/ si va en la raíz del dominio).
# OJO en Git Bash sobre Windows: MSYS_NO_PATHCONV=1 es obligatorio — ver la nota de abajo.
MSYS_NO_PATHCONV=1 \
  SITE_URL=https://tudominio.com \
  BASE_PATH=/ \
  PUBLIC_WEB3FORMS_KEY=tu_clave_real \
  npm run build

# 2. Armar la imagen con ese dist/
docker build -t tiendaads .

# 3. Correrla — el container escucha en 8080 (ver por qué, abajo)
docker run -d -p 8080:8080 --name tiendaads tiendaads
```

El sitio queda en `http://localhost:8080/` (o el puerto host que se elija con `-p`).

**Si no se pasan las variables, el build usa los defaults de desarrollo** de `astro.config.mjs`
(`site: 'https://tiendaads.uy'`, `base: '/'`). El build no falla, pero el canonical, el Open Graph,
el JSON-LD y el sitemap quedan apuntando a un dominio de ejemplo. La advertencia de "Pendientes del
cliente" —no publicar sin confirmar el dominio real— aplica igual acá.

**Por qué no se buildea adentro del container.** Se puede, con un multi-stage `node:24-alpine` +
`npm ci`, y era el diseño original. Pero hoy `npm ci` **falla**: `@napi-rs/wasm-runtime` — una
dependencia **opcional** que arrastra `sharp`, el optimizador de imágenes de Astro — exige
`@emnapi/runtime` en `^2.0.0-alpha.3`, y el `package-lock.json` solo tiene un `1.11.3` anidado bajo
`@img/sharp-wasm32`. `npm ci` valida el lockfile de forma estricta y se niega. **No es la versión de
Node** (falla igual en 20 y en 24) **ni la plataforma** (todas las variantes de `@img/sharp-*` están
en el lockfile, incluida `linuxmusl-x64`). Buildear afuera evita el problema por completo. Si algún
día se arregla el lockfile —`npm ci --omit=optional`, un `overrides` en `package.json`, o
regenerarlo— volver al multi-stage es opcional, no necesario.

**Gotcha de Git Bash en Windows con `BASE_PATH=/`.** Git Bash (MSYS2) reescribe automáticamente
cualquier argumento de línea de comandos que "parezca" un path POSIX absoluto — y `/` calza en esa
regla. Se comprobó en esta misma tarea: corriendo `BASE_PATH=/ npm run build` directo en Git Bash
(sin Docker de por medio), el canonical del HTML build salió
`https://tiendaads.uy/C:/Program%20Files/Git/` en vez de `https://tiendaads.uy/` — MSYS convirtió el
`/` de la variable en la ruta de instalación de Git para Windows antes de que Astro la viera.
`--build-arg BASE_PATH=/` en un `docker build` corrido desde Git Bash sufre el mismo problema,
porque el mangling pasa a nivel de shell, antes de que el comando `docker` reciba el argumento.
Con `MSYS_NO_PATHCONV=1` (como en el bloque de arriba) Git Bash no reescribe nada y `BASE_PATH=/`
llega intacto — confirmado reconstruyendo el sitio con y sin la variable y comparando el
`<link rel="canonical">` resultante.

**Por qué 8080 y no 80.** El container corre como usuario **no-root** (`USER nginx` en el
Dockerfile, no el `root` con el que arranca `nginx:alpine` por defecto) para no exponer un proceso
con privilegios de superusuario. Un proceso sin privilegios no puede bindear puertos por debajo de
1024, así que nginx escucha en 8080 adentro del container — mapear a otro puerto del host (`-p
80:8080`, por ejemplo) es una decisión de despliegue, no algo que la imagen fuerce. Correr sin
privilegios también implica que `nginx.conf` reubica el `pid` y los `*_temp_path` de nginx a `/tmp`
(las rutas default, bajo `/var/run` y `/var/cache/nginx`, son de `root` y el usuario `nginx` no
tiene permiso de escritura ahí).

**Para otro dominio:** repetir los tres pasos de arriba con otro `SITE_URL` (y otro `BASE_PATH` si el
sitio va a vivir en un subdirectorio) y taguear la imagen nueva. No hay atajo de runtime — es una
imagen por dominio.

`nginx.conf` (en la raíz del repo) configura gzip explícito con los MIME types que este sitio
realmente sirve (CSS, JS, SVG, JSON, XML, texto plano) — nginx no trae CSS/JS/SVG en su lista de
gzip por defecto, y sin esto Lighthouse pierde ~27 puntos de Performance sin ningún error visible en
los logs. WebP y woff2 quedan afuera de gzip a propósito (ya vienen comprimidos). Cache headers:
`immutable` + 1 año para todo lo que Astro sirve con hash de contenido en el nombre
(`/_astro/**` — CSS, JS y las seis fuentes), `no-cache` para los `.html` (para que un deploy nuevo
se vea de inmediato) y un `max-age` moderado para los estáticos de `public/` sin hash en el nombre
(`favicon.svg`, `og-image.png`, `public/img/**.webp`, `robots.txt`, `sitemap-*.xml`).

`.dockerignore` excluye **todo** con `*` y deja pasar solo `dist` y `nginx.conf`. Es al revés de lo
habitual a propósito: en vez de mantener una lista de exclusiones que alguien puede olvidarse de
actualizar, nada entra al build context salvo lo que se permite explícitamente. Así el material
confidencial del cliente en `resources/` —el deck de Publicis, el reporte de campaña de Avanti y el
manual de marca— no puede llegar a la imagen ni por accidente. Verificado sobre la imagen construida,
no solo sobre el archivo: un `find` por PDFs, PPTX y código fuente adentro del container da vacío, y
`/usr/share/nginx/html` es exactamente `dist/`.

## Comparación de versiones — `/v1/` (BLOQUE TEMPORAL)

Mientras dure la revisión del rediseño comercial, el sitio sirve **dos versiones a la vez**:

- **`/`** — la versión nueva.
- **`/v1/`** — la que estaba publicada, compilada desde el commit
  `2840e0838825559ca15460a5dcd7867d6bcc4e04`.

Va **por subdirectorio y no por query string**. `/?v2` no sirve acá: el HTML referencia sus assets
sin el query string, así que la página nueva se bajaría los assets viejos, y con los estáticos de
`public/` —que mantienen el mismo nombre en las dos versiones— el cruce sería invisible, sin ningún
error que lo delate. Compilar con `BASE_PATH=/v1/` hace que Astro prefije todas las URLs y cada
versión quede autocontenida.

**Y nunca por cookie**, aunque sea lo que ya hace el gate de acceso: la cookie no entra en la clave
de cache de Cloudflare, que está delante, así que las dos versiones se cruzarían de forma no
determinista.

El commit de referencia va **clavado por SHA en el workflow, no por `main`**. Cuando el trabajo
nuevo se mergee, `main` pasa a ser la versión nueva y el paso compilaría lo mismo que la raíz, sin
fallar y sin avisar.

Verificar: `tools/verificar-versiones.sh https://tiendaads.imasdev.com` (7 aserciones).

**Cómo se saca**, cuando termine la revisión: borrar el bloque temporal de `deploy-trunk.yml` (4
pasos), el `COPY dist-v1` del `Dockerfile`, la línea `!dist-v1` del `.dockerignore`, `dist-v1/` del
`.gitignore` y `tools/verificar-versiones.sh`. La raíz no cambia de contenido en el proceso, así que
no hay que purgar cache de la URL principal.

## Credenciales de GHCR en el droplet compartido

**`/opt/tiendaads/deploy.sh` exporta `DOCKER_CONFIG="$APP_DIR/.docker"`. No sacar esa línea.**

Ese archivo vive en el servidor y no en este repo, así que el arreglo es invisible desde el código
— por eso queda anotado acá.

`/root/.docker/config.json` tiene **una sola entrada por registry**, y el droplet es compartido:
varias apps (`clubtenis`, `pencachi`, `pencachi-prod`) hacen `docker login ghcr.io` como `root` en
cada deploy y se pisan la credencial entre todas. El 2026-08-07 el deploy de otra app dejó ahí un
token efímero `ghs_` del usuario `sol-cpu`; murió a los minutos y el deploy de TiendaAds falló con
`error from registry: denied` sin haber cambiado nada de su lado.

Con `DOCKER_CONFIG` propio la credencial de esta app vive en `/opt/tiendaads/.docker/config.json`
(permisos `600`): nadie la pisa y no pisa a nadie. El token que hay ahí es un PAT clásico de solo
`read:packages`.

**Al diagnosticar un `denied` en el pull, mirar primero el usuario guardado en la credencial**: si
es de otra app, ese es el bug. Un `denied` pelado no dice nada.

El aislamiento protege de que **te pisen** la credencial, no de que la **lean**: cualquier cosa que
corra como `root` en esa máquina puede leer el archivo. Por eso el scope es solo `read:packages` —
si se filtra, lo peor que se puede hacer con él es bajarse nuestras imágenes.

## Accesibilidad — contraste de color

Medido con la fórmula de luminancia relativa de WCAG 2.1 (la misma que usa el selector de color de
Chrome DevTools). El sitio usa bastantes más de tres pares — `docs/verificacion.md` (criterio 12) mide
**57 combinaciones distintas**; estos tres son los que llevaron a la decisión de este apartado, no
todo lo que se midió:

| Combinación | Ratio medido | AA texto normal (≥ 4.5:1) |
|---|---|---|
| Coral de marca `#F6323E` con texto blanco `#FFFFFF` | **3.86:1** | ❌ No pasa |
| Blanco `#FFFFFF` sobre azul `#0047BA` | **8.04:1** | ✅ Pasa |
| Gris `#667085` sobre off-white `#FBFAF8` | **4.77:1** | ✅ Pasa |

El coral de marca con texto blanco no llega al mínimo AA. Como el coral es el color del botón
primario (texto blanco encima), había que resolverlo sin tocar el token de marca.

**Decisión:** se agregó un tono de coral **exclusivo para el fondo del botón primario**,
`--color-coral-boton: #DD2D38` (con su estado hover `--color-coral-boton-hover: #C52832`), definido
en `src/styles/global.css` junto al resto de los tokens de color. Se llegó a él manteniendo el mismo
matiz y saturación del coral de marca y bajando solo el brillo, hasta que la luminancia relativa
quedó por debajo del umbral que exige 4.5:1 contra blanco (≤ 0.1833).

- `#DD2D38` con texto blanco: **4.65:1** — pasa AA con margen.
- `#C52832` (hover) con texto blanco: **5.65:1** — pasa con más margen todavía.

**El token de marca `--color-coral: #F6323E` no se tocó.** Sigue siendo el mismo hex en
`global.css`, en el `:focus-visible` global, en el logo, en el isotipo, en el patrón de marca y en
cualquier otro uso gráfico o de acento. `--color-coral-boton` es un tono nuevo, de un solo uso,
consumido únicamente por `src/components/ui/Boton.astro` en su variante `primario`.

### Anillo de foco: blanco sobre los dos azules de marca (Task 15)

El anillo de foco global (`:focus-visible` en `src/styles/global.css`) es coral (`#F6323E`), que
mide 3,70:1 sobre el off-white — pasa el 3:1 que exige WCAG 2.4.11 para indicadores de foco. Pero
sobre los dos azules de marca no llega: **2,64:1 sobre `#003A99`** (las dos CTA del Hero) y
**2,09:1 sobre `#0047BA`** (los enlaces del footer). Se agregaron dos selectores que cambian **solo
el color** del anillo (mismo grosor de 3px, mismo `outline-offset` de 3px) a blanco en esos dos
contenedores:

```css
.hero-superior :focus-visible,
footer :focus-visible {
  outline-color: #ffffff;
}
```

Blanco mide **8,04:1 sobre `#0047BA`** y **10,17:1 sobre `#003A99`**. En cualquier otro fondo del
sitio el anillo se queda coral. Detalle completo de la medición y de la verificación tabulando la
página real en `docs/verificacion.md`, criterio 12.

## Fuentes auto-hospedadas (Task 15)

Las dos familias tipográficas (Bricolage Grotesque para headings, Poppins para cuerpo) se pedían a
Google Fonts (`fonts.googleapis.com` + `fonts.gstatic.com`) desde `src/layouts/Base.astro`. Ese CSS
de un tercero es render-blocking y, con `display=swap`, producía un salto de layout real cuando el
`.woff2` llegaba (CLS 0,29 en desktop) además de empujar el LCP mobile por encima de 2,5 s por el
DNS + TLS + CSS de ese tercero antes de poder pedir la fuente. Se auto-hospedaron las variantes
que el sitio usa — el `<link>` y los dos `preconnect` a Google Fonts ya no existen.

**Dónde viven:**

- `src/fonts/` — los **seis** `.woff2`: `bricolage-grotesque-700.woff2`, `bricolage-grotesque-800.woff2`,
  `poppins-400.woff2`, `poppins-500.woff2`, `poppins-600.woff2`, `poppins-700.woff2` (este último,
  Task 15 ronda de arreglos — ver más abajo). Solo `.woff2` (todos los navegadores relevantes hoy lo
  soportan, y es más chico que `.woff`), subset **"latin"** (Google Fonts / Fontsource): cubre Latin-1
  Supplement completo, que incluye á é í ó ú ñ Ñ ü Ü ¿ ¡ — lo que necesita el español rioplatense con
  voseo. No se trajo "latin-ext" (acentos de Europa del Este, no usados).
- `src/fonts/licencias/` — `OFL-bricolage-grotesque.txt` y `OFL-poppins.txt`, el texto completo de la
  SIL Open Font License 1.1 de cada familia, tal como lo distribuye cada proyecto de origen. Las dos
  fuentes son OFL, así que auto-hospedarlas está permitido, pero la licencia **exige** que el texto
  viaje con el software redistribuido — por eso los dos archivos están en el repo, no solo linkeados.
  Un archivo de licencia cubre **toda** la familia con independencia del peso, así que `poppins-700`
  no necesita uno propio: `OFL-poppins.txt` ya lo cubre.
- `src/styles/fuentes.css` — las seis reglas `@font-face` (`font-display: swap`, sin cambios respecto
  a como se pedía antes), con `url()` relativas a los archivos de arriba. Se importa desde
  `src/styles/global.css` (`@import './fuentes.css';`, justo después de `@import 'tailwindcss';`).
- `src/layouts/Base.astro` — dos `<link rel="preload" as="font" type="font/woff2" crossorigin>` por
  página, deliberadamente solo **dos** de las seis variantes por vez, nunca las seis (precargarlas
  todas cambiaría el cuello de botella de "una fuente bloqueante" por "seis archivos compitiendo por
  ancho de banda con el CSS y el HTML", que es peor). Qué par se precarga es la prop
  `precargarFuentes` de `Base.astro` (Task 15, ronda de arreglos): por defecto Bricolage Grotesque 800
  + Poppins 400 (el `<h1>` del Hero de `index.astro`, que es el elemento LCP, y el resto del texto
  visible sin scroll). `404.astro` pasa su propio par, Bricolage Grotesque **700** + Poppins 400,
  porque su `<h1>` no fija ningún peso puntual — hereda `normal` (400) del preflight de Tailwind y el
  font-matching de CSS lo resuelve contra la variante disponible más cercana por arriba, que es 700,
  no 800 (mismo mecanismo que el resto de los encabezados sin peso explícito del sitio; ver el
  comentario de `.hero-titulo` en `Hero.astro`). Antes de esta prop, la 404 precargaba el 800 del
  Hero sin usarlo nunca (21.844 bytes en camino crítico al pedo) y no precargaba el 700 que sí
  renderiza — Chrome marcaba el archivo con la advertencia de consola "preloaded but not used". Las
  URLs se obtienen con `import fuenteBricolage800 from '../fonts/bricolage-grotesque-800.woff2?url';`
  (el sufijo `?url` de Vite/Astro devuelve la ruta final del asset, ya con hash de contenido y con
  `BASE_PATH` antepuesto) para que cada `<link rel="preload">` apunte exactamente al mismo archivo que
  sirve el `@font-face`, bajo cualquier configuración de base.

**Por qué no van en `public/`:** un archivo en `public/` se sirve con la ruta que se le da a mano, y
esa ruta absoluta se rompe apenas el sitio se buildea con `BASE_PATH=/tiendaads/` (la misma trampa
documentada más abajo para `robots.txt`, pero aplicada a fuentes). Al vivir en `src/fonts/` y
referenciarse con `url()` relativas (en CSS) o `?url` (en el layout), Vite los procesa como cualquier
otro asset del build: les agrega hash de contenido y les antepone `BASE_PATH` automáticamente.
Verificado sirviendo los dos builds y mirando la pestaña de red: las seis fuentes cargan con 200 en
la raíz (`/_astro/bricolage-grotesque-800.<hash>.woff2`) y bajo el subdirectorio
(`/tiendaads/_astro/bricolage-grotesque-800.<hash>.woff2`, mismo hash porque es el mismo archivo).

**Origen de los archivos y cómo actualizarlos.** Los `.woff2` se extrajeron de los paquetes npm
`@fontsource/bricolage-grotesque` y `@fontsource/poppins` (que ya traen los subsets de Google Fonts
recortados por peso, con su `LICENSE` correspondiente) — se instalaron **temporalmente**, se copiaron
los archivos y el `LICENSE` de cada uno, y se desinstalaron: no quedaron como dependencia de npm
(`package.json` sigue con solo `astro` y `@astrojs/sitemap` en runtime). Para agregar un peso nuevo o
cambiar el subset:

```bash
npm install @fontsource/bricolage-grotesque @fontsource/poppins
# copiar el .woff2 que haga falta de node_modules/@fontsource/<familia>/files/
# (patrón: <familia>-<subset>-<peso>-normal.woff2) a src/fonts/,
# agregar su @font-face a src/styles/fuentes.css,
npm uninstall @fontsource/bricolage-grotesque @fontsource/poppins
```

**El sexto archivo, `poppins-700.woff2` (Task 15, ronda de arreglos).** Cuatro selectores
(`LineaGiroYTD.astro`, `Funnel.astro`, `DesgloseAvanti.astro`, `CasoDestacado.astro`) pedían
`font-weight: 700` a Poppins sin que la familia registrara esa variante, así que el font-matching de
CSS resolvía contra la más pesada disponible — 600 — y esos cuatro renderizaban semibold, no bold. No
es una regresión (la request original a Google Fonts también era `wght@400;500;600`), pero
`.etiqueta-final` en `LineaGiroYTD.astro` (coral sobre off-white, 3,70:1) solo pasa AA calificando
como "texto grande" de WCAG, que exige ≥18.66px **bold** — a 20px/600 esa calificación era dudosa,
aunque el estilo computado reportara 700. Se auto-hospedó el peso que faltaba en vez de cambiar
tamaño o color, así que los cuatro selectores ahora renderizan lo que ya declaraban. Sin preload: no
está en el camino crítico de ningún LCP del sitio.

Lighthouse, con las seis fuentes auto-hospedadas: **mobile 99/100/100/100** (LCP 1,8 s, CLS 0),
**desktop 100/100/100/100** (LCP 0,4 s, CLS 0). Detalle completo, con las mediciones de antes y
después, en `docs/verificacion.md`, criterio 16.

## Marcas de terceros visibles en los mockups del Media Kit (Task 11)

Los mockups y las fotos del deck de origen traen creatividades de **marcas de terceros**. Usarlas en
un sitio público no es lo mismo que usarlas en una presentación comercial privada, así que el
tratamiento fue **decisión explícita del cliente**, no una consecuencia de haber copiado el deck:

- **Las 8 fotos in-store se conservan tal cual, sin retoque.** El valor de ese material es el soporte
  físico y no hay forma de reproducirlo con una ilustración, así que las marcas que aparecen sobre los
  soportes, las góndolas y las vidrieras quedan visibles. El cliente aceptó esto sabiendo cuáles son.
- **En los mockups onsite la creatividad de terceros se reemplaza por una pieza genérica de
  TiendaAds** (azul de marca `#0047BA`, acento coral y el isotipo). `tools/curar-mediakit.py` tapa la
  zona con azul en el propio bitmap y `ResaltadoZona.astro` dibuja la pieza encima: si el overlay
  quedara corrido un par de píxeles, lo que asoma es azul, nunca la creatividad ajena.

**Antes de publicar hay que confirmar la autorización de estas marcas** (ya figura como pendiente en
la sección 6 de `docs/anexo-claude-code.md`).

### Marcas que QUEDAN VISIBLES (las 8 fotos in-store, sin retoque)

| Formato | Archivo | Marcas de terceros visibles |
|---|---|---|
| Pantallas de numeración | `public/img/instore/pantallas-de-numeracion.webp` | Ninguna en el titular. La pantalla muestra una promo de sorteo propia de la campaña "Mundial de Premios", con **dos** menciones chicas de Nestlé, ambas ilegibles al tamaño en que se sirve la imagen: una a mitad de pantalla, junto al código QR ("ENVIÁ LOTE DE TU PRODUCTO NESTLÉ"), y otra en la letra chica del pie del anuncio. En la góndola de fondo hay envases de fiambrería sin marca legible. **Frame rechazada:** `pantallas-numeracion-3.png`, la misma pantalla con "Nestlé Mundial de Premios" y diez logos de producto a pantalla completa — descartada por tener mucha más presencia de marca que la elegida. |
| Pantallas verticales | `public/img/instore/pantallas-verticales.webp` | Ninguna en el soporte (la pantalla muestra el isotipo de TiendaAds). En las heladeras del fondo hay envases de terceros, no legibles al tamaño en que se sirve la imagen. |
| Vidrieras y fachadas | `public/img/instore/vidrieras-y-fachadas.webp` | **Colgate** (gráfica principal de la vidriera), **Abrilar** (vidriera contigua) y **Aruba Tourism Authority** (afiche de la vidriera de la izquierda, con el isotipo y el cierre de campaña "…o, You Know" legibles al ampliar). El renglón de Aruba se agregó en la Task 15: se detectó mirando la imagen renderizada a 3× y no figuraba en el relevamiento de la Task 11. Encima de ese afiche hay un cartel rojo sobre blanco del que solo se lee el final ("…es"), sin marca identificable. |
| Cubre alarmas | `public/img/instore/cubre-alarmas.webp` | **Sprite** (gráfica completa del cubre alarma). **Frame rechazada:** `cubre-alarmas-4.png`, un pasillo de shopping con dos cubre alarmas de **Colgate** y cuatro vidrieras de terceros de fondo (Farmacia San Roque, Lancôme, Antel, Edipsa/Kicks) — descartada por tener más marcas de terceros visibles que la elegida. |
| Estandartes exteriores | `public/img/instore/estandartes-exteriores.webp` | **Schweppes** (estandarte izquierdo), **Kenneth Cole** (estandarte derecho). |
| Saliente de caja | `public/img/instore/saliente-de-caja.webp` | Ninguna en el soporte: el propio deck lo entrega como una silueta azul plana. En la línea de cajas desaturada del fondo hay envases de terceros sin marca legible. |
| Carpa de bloqueo de cinta | `public/img/instore/carpa-de-bloqueo-de-cinta.webp` | Ninguna en el soporte (el deck lo entrega como un rectángulo rojo plano). Sobre la cinta se ven cajas de **Luminarc** y **Vitro**. |
| Tienda Radio | `public/img/instore/tienda-radio.webp` | Ninguna. Es la ilustración 3D de una radio que usa el propio deck. |

### Creatividades de terceros REEMPLAZADAS (mockups onsite)

| Formato | Creatividad que traía el deck | Reemplazo |
|---|---|---|
| Banner Home — Slider Exposición FULL | **AXE** | Pieza genérica TiendaAds |
| Banner Home — Doble Exposición FULL | Dos piezas propias de Tienda Inglesa ("Lo Mejor Todos los Días", "Sabores del Mundo") | Dos piezas genéricas TiendaAds |
| Category Brand Home | **MAHOU** (lata ocupando el ícono de la categoría Bebidas) | Pieza genérica TiendaAds, circular |
| Brand Shelf Home | **Scotiabank** en el carrusel superior de la captura | Tapado con azul de marca (no es la zona del formato, pero no podía quedar visible) |
| Category Brand Tree | **Canarias** (yerba mate, en el panel de marca del árbol de categorías) | Pieza genérica TiendaAds |
| Banner Categoría — Exposición Media | Campaña propia de Tienda Inglesa ("Fiesta de Alemania") con co-branding **Scotiabank** y productos de terceros (**Warsteiner**, **Brietté**) | Pieza genérica TiendaAds |
| Banner Search | Pieza propia de Tienda Inglesa ("Ofertas tuyas") | Pieza genérica TiendaAds |
| Check Out | **Scotiabank** | Pieza genérica TiendaAds |

Los cinco mockups onsite restantes (`banner-home-triple-full`, `banner-home-fijo-full`,
`first-position`, `search`, `landing-pantalla-extendida`) no tenían creatividad de terceros que
reemplazar: los dos primeros salen de capturas con el espacio publicitario vacío, y los tres últimos
muestran el listado de productos propios de Tienda Inglesa o su landing de marca propia (Tienda
Casa), que **es** el formato — reemplazarlo por un placeholder destruiría el mockup.

**`search` no usa la captura de Search que trae el deck (página 31).** Esa captura es una búsqueda de
"dolce gusto" con un banner de **Nescafé** arriba y una fila entera de cápsulas **Dolce Gusto**
abajo; tapar solo el banner dejaba igual cinco productos Nestlé visibles, así que se descartó por
completo. Se sustituyó por el listado de Aguas Tienda Inglesa (página 29, "Banner Categoría"),
producto propio del retailer y sin ninguna marca de tercero — el mismo origen que usan
`first-position` y `banner-search`. `search` y `first-position` son, de hecho, el mismo recorte pixel
a pixel (nada tapado en ninguno de los dos), así que comparten un solo archivo WebP con dos zonas de
resaltado distintas (fix ronda 1 de la revisión de Task 11: antes se exportaba el mismo bitmap dos
veces).

**Los mockups onsite conservan el catálogo real del eCommerce de Tienda Inglesa de fondo**, donde
aparecen envases de terceros como listados de producto (por ejemplo cerveza **MAHOU**, aceite
**Olitalia**, electrodomésticos **INHAUS**, **TCL** y **MIDEA**). Son productos del catálogo del
retailer, no creatividades publicitarias, y por eso no entran en el reemplazo; quedan anotados acá
igual, para que la revisión previa a publicar los tenga a la vista.

## Resultados / Casos de éxito — evidencia y datos (Task 12)

- `tools/curar-casos.py` — mismo enfoque que `tools/curar-mediakit.py` pero para el caso Avanti:
  recorta dos páginas del render de `resources/Avanti Reporte de campaña Doble Bolsa- Jun 26.pptx.pdf`
  (que deja `tools/extraer-assets.py` en `.tmp_extract/casos/evidencia-p*.png`) y exporta WebP 1x/2x a
  `public/img/casos/`. No corre en el build.
- **Marcas de terceros en la evidencia visual — mismo criterio que el Media Kit.** El reporte trae
  cuatro páginas con captura real de dónde aparece el aviso de Avanti (Brand Shelf Home, Banner Home
  Slider, Banner Home Fijo y Search). Se usan solo las **dos primeras**, `avanti-brand-shelf-home.webp`
  y `avanti-banner-home-slider.webp`: ninguna de las dos tiene, en el encuadre elegido, ningún producto
  de un tercero — la única marca visible es **Avanti**, el propio anunciante del caso, que es esperable
  y no necesita tratamiento.

  | Página descartada | Marcas de terceros visibles | Motivo del descarte |
  |---|---|---|
  | `evidencia-p10.png` (Banner Home Fijo) | **Lysoform** (cinco variantes) y **Mr. Músculo**, en la góndola de arriba del banner de Avanti | El banner de Avanti ya está cubierto por `avanti-brand-shelf-home` y `avanti-banner-home-slider`; no valía la pena sumar marcas de terceros por un tercer ángulo del mismo tipo de evidencia. |
  | `evidencia-p11.png` (Search) | **5 Estrellas**, **La Especialista**, **El Buen Gusto** (competidores de Avanti en Ravioles, listados como checkboxes del filtro de marca) | Mismo motivo: nombres de marca de la competencia visibles como texto, evitables sin perder cobertura de formato. |

  Ninguna de las dos imágenes usadas necesitó tapado (a diferencia de los mockups del Media Kit): no
  hay creatividad de un tercero en el encuadre, así que no hace falta reemplazar nada por una pieza
  genérica.
- **Giro del acumulado de Avanti (`giroAvantiYtd`)** vive en `src/data/casos.ts`, junto al array
  `casos` — no en un archivo propio como `src/data/search.ts`. Motivo: es un único par de números
  (`desde`/`hasta`) con un solo consumidor (`LineaGiroYTD` dentro de `CasoDestacado.astro`) y
  específico del caso Avanti — no hay campo equivalente que tenga sentido pedirle a los dos casos
  ilustrativos, así que no se agregó a la interfaz `Caso`.
- `src/components/casos/CasoDestacado.astro` — el caso Avanti completo: cabecera con las tres cifras
  grandes, impacto en negocio (el párrafo de `caso.resumen` con los dos porcentajes "por encima"
  resaltados vía split del propio string, sin retipear números), el giro y el desglose.
- `src/components/casos/DesgloseAvanti.astro` — la tabla real (`<th scope>` en columnas y filas) del
  desglose por formato, ordenada por impresiones descendente con `[...desglose].sort(...)` (copia, sin
  mutar el array de `casos.ts`), con la fila de First Position resaltada y el insight del 61% de los
  clicks calculado contra los totales recibidos, no tipeado.
- `src/components/casos/EvidenciaAvanti.astro` — las dos capturas curadas de arriba.
- `src/components/casos/CasoIlustrativo.astro` / `src/components/ui/BadgeIlustrativo.astro` — la
  tarjeta liviana (sin `<Cifra>` ni gráficas) para los dos casos con `ilustrativo: true`, con el badge
  de texto real "Caso ilustrativo".

## Media Kit — assets y mockups animados (Task 11)

- `tools/curar-mediakit.py` — recorta las capturas y fotos que `tools/extraer-assets.py` deja en
  `.tmp_extract/`, tapa las creatividades de terceros, exporta WebP en 1x y 2x a `public/img/` y
  escribe imágenes de verificación en `.tmp_extract/verif/` con la zona del resaltado dibujada. No
  corre en el build. **Los porcentajes que imprime son los que consume `src/data/mockups.ts`**: si se
  cambia un recorte hay que copiarlos de nuevo. Dos comentarios en el archivo registran las fotos
  in-store rechazadas por marca de tercero (`pantallas-numeracion-3.png`, `cubre-alarmas-4.png`), para
  que la elección sea revisable.
- `src/data/mockups.ts` (movido de `src/lib/`, fix ronda 1 de la revisión de Task 11: es una tabla de
  datos, no una utilidad angosta) — para cada uno de los 21 formatos con foto/captura: archivo,
  dimensiones exactas del 1x, `alt` real y las coordenadas (en % de la imagen) del soporte
  publicitario. También `ESCENAS`, las 6 escenas en SVG de los formatos `ilustracion` (antes adentro
  de `MockupIlustracion.astro`, por el mismo motivo). `search` y `first-position` comparten un solo
  `archivo`: son el mismo recorte pixel a pixel — ver la nota más arriba.
- `src/components/mediakit/ResaltadoZona.astro` — el resaltado animado. Contorno coral con anillos
  blancos por dentro y por fuera (necesarios: sobre la carpa de bloqueo de cinta, que **es** un
  rectángulo rojo, el coral solo no se distingue) más un contorno que pulsa con `transform` y
  `opacity`. Con `prefers-reduced-motion: reduce` el pulso se detiene pero el contorno queda fijo y
  visible: sin movimiento el resaltado sigue señalando la ubicación.
- `src/components/mediakit/MockupOnsite.astro` / `MockupInStore.astro` /
  `MockupIlustracion.astro` — los tres tipos de mockup (`mockup.tipo` de `formatos.ts`). Los 6
  formatos `ilustracion` se dibujan en SVG: el deck no trae foto de su soporte.
- `src/components/mediakit/DetalleFormato.astro` — `<dialog>` nativo (`showModal()`), uno por
  formato, renderizado dentro del `<li>` de su tarjeta.
- `src/scripts/detalle-formato.ts` — abre y cierra el detalle. **Contrato con el formulario
  (Task 13):** al hacer clic en "Consultar por este formato" escribe el **nombre** del formato en
  `sessionStorage` bajo la clave **`formato-consultado`** y navega a `#contacto`. `formulario.ts` la
  lee al inicializarse, precarga el textarea y **la borra**; este script solo escribe.

## Componentes de navegación (Task 5)

- `src/components/layout/SaltarAlContenido.astro` — link "Saltar al contenido", primer elemento
  enfocable de la página (se renderiza en `src/layouts/Base.astro`). Salta a
  `<main id="contenido">`, definido en `src/pages/index.astro` con `tabindex="-1"` para que el foco
  se mueva ahí de verdad al activar el link (no solo el scroll).
- `src/components/layout/Nav.astro` — nav sticky con las cuatro anclas de `src/data/navegacion.ts`,
  CTA primario a `#contacto`, y menú mobile a pantalla completa con foco atrapado (`Escape` cierra,
  `Tab`/`Shift+Tab` quedan atrapados adentro, el foco vuelve al botón hamburguesa al cerrar).
- `src/components/layout/Footer.astro` — fondo azul, logo blanco, links a las secciones, y los
  campos de contacto de `src/data/sitio.ts` (todavía sin completar por el cliente) renderizados solo
  si existen.
- `src/components/ui/Boton.astro` — variantes `primario` / `secundario` / `fantasma`, `<a>` si recibe
  `href`, `<button>` si no.
- `src/scripts/nav-activa.ts` — marca la sección activa del nav (`IntersectionObserver`) y le agrega
  fondo sólido + sombra al nav al scrollear. Falla abierto: si el script no llega a correr, el nav
  queda en su estado translúcido por defecto (siempre legible) y los links siguen siendo anclas
  normales.
- `src/lib/base.ts` — normaliza `import.meta.env.BASE_URL` para que siempre termine en `/`. La
  usan `Base.astro`, `Logo.astro` y `Nav.astro` (para el link "ir al inicio" del logo). No la usa
  `Footer.astro`: sus links son anclas (`#sección`) o URLs externas, ninguna ruta raíz-relativa que
  necesite normalizarse contra `BASE_URL`.
- `src/scripts/menu-movil.ts` — focus trap del menú mobile de `Nav.astro` (abrir/cerrar, `Escape`,
  `Tab`/`Shift+Tab` atrapados, foco de vuelta al botón hamburguesa al cerrar). Extraído del script
  inline de `Nav.astro` para no inflar el componente; falla abierto con la misma estructura que
  `nav-activa.ts` (detección de elementos, `try`/`catch` de nivel superior). Sin JS, el hamburguesa
  queda oculto por CSS (`html:not(.js)`) y las anclas del desktop nav se muestran en línea.

## Contacto y formulario — clave de Web3Forms (Task 13)

- **Cómo conseguir la clave:** entrar a [web3forms.com](https://web3forms.com), crear una cuenta
  gratuita con el e-mail comercial que va a recibir las consultas, y copiar el "Access Key" que
  genera (no hace falta verificar dominio para empezar a recibir envíos).
- **Local:** copiar `.env.example` a `.env` (no versionado) y pegar la clave en
  `PUBLIC_WEB3FORMS_KEY=`. `src/components/forms/FormularioContacto.astro` la lee en build time con
  `import.meta.env.PUBLIC_WEB3FORMS_KEY` — **nunca hardcodeada**. Si la variable falta, el campo
  oculto `access_key` sale vacío y el formulario muestra un aviso visible ("Aviso para desarrollo…")
  arriba de los campos en vez de fallar en silencio; el envío real, si se intenta, termina en el
  mismo estado "error" que cualquier otro fallo de red (`src/scripts/formulario.ts`).
- **GitHub Actions:** `.github/workflows/deploy.yml` ya referencia `secrets.PUBLIC_WEB3FORMS_KEY` en
  el paso "Compilar el sitio". Para cargarla: en el repo de GitHub, **Settings → Secrets and
  variables → Actions → pestaña "Secrets" → "New repository secret"**, nombre
  `PUBLIC_WEB3FORMS_KEY`, valor la clave de Web3Forms. Va como *secret*, no como *variable* (esa
  pestaña es para valores no sensibles como `BASE_PATH`/`SITE_URL`, que el mismo workflow lee de
  `vars.*`).
- **Archivos:** `src/components/secciones/Contacto.astro` (sección `#contacto`, fondo azul),
  `src/components/ui/Pasos.astro` (los tres pasos con la línea que se dibuja al scrollear),
  `src/components/forms/FormularioContacto.astro` (markup del formulario, sin `<script>` propio) y
  `src/scripts/formulario.ts` (validación en español, envío a Web3Forms, los cuatro estados y la
  precarga desde el Media Kit).
- **Precarga desde el Media Kit:** contrato de `sessionStorage['formato-consultado']` documentado en
  las cabeceras de `src/scripts/detalle-formato.ts` (escribe, nunca borra) y `formulario.ts` (lee y
  borra). Ojo: el CTA de un formato navega con `window.location.hash = 'contacto'`, una navegación
  dentro del mismo documento — nunca recarga la página — así que `formulario.ts` reintenta la lectura
  en cada evento `hashchange` hacia `#contacto`, no solo una vez al cargar.
- **Envío real sin verificar:** no se creó ninguna cuenta de prueba en Web3Forms (fuera del alcance
  de este trabajo) ni se cargó una clave real. Se verificó la forma exacta del `POST` — URL, el
  header `Content-Type: application/json`, y el payload completo (`access_key`, `subject`,
  `from_name`, `nombre`, `marca`, `email`, `comentario`, `botcheck`) — interceptando `fetch` en el
  navegador, y los cuatro estados (normal, enviando, éxito, error) se probaron forzando la respuesta
  simulada. **Nunca se hizo un envío real de punta a punta** porque la clave es un pendiente del
  cliente. Pasos para que el cliente lo verifique apenas tenga la clave:
  1. Cargar `PUBLIC_WEB3FORMS_KEY` (local en `.env`, o el secret de GitHub Actions si es en Pages).
  2. `npm run build && npm run preview` (o abrir el sitio ya deployado).
  3. Completar el formulario de `#contacto` con datos de prueba y enviarlo.
  4. Confirmar dos cosas: que el sitio muestra el estado "éxito" (no "error"), y que el mail llega
     de verdad a la casilla configurada en la cuenta de Web3Forms.

## El fix del defecto `Revelar`-en-`<dialog>` (Task 13)

Task 11 encontró y documentó (sin parchear, por tratarse de un componente compartido) que un
`<Revelar>` dentro de un `<dialog>` nunca se revela: un `<dialog>` sin `open` es `display:none` por
hoja de estilos del navegador, así que cualquier `[data-revelar]` de adentro no tiene caja, nunca
intersecta, y el `IntersectionObserver` de `revelar.ts` no le agrega `.visible` — quedaría invisible
para siempre, incluso después de abrir el diálogo. Hoy (Tasks 1-13) ningún `Revelar` vive dentro de
los 27 diálogos del Media Kit, así que esto no cambiaba nada visible; era una trampa para quien
agregara el primero.

**Fix, en `src/scripts/revelar.ts`:** un `MutationObserver` por cada `<dialog>` de la página que mira
el atributo `open`; apenas aparece, marca `.visible` a mano en cada `[data-revelar]` de adentro (mismo
mecanismo que ya usa el resto del archivo para "fallar abierto"). Es aditivo — no toca
`Revelar.astro` ni ningún otro `[data-revelar]` fuera de un `<dialog>` — y no reintroduce el riesgo de
CSS con scope de Astro (documentado más abajo) porque el fix es 100% JavaScript, sin ningún selector
nuevo. Verificado poniendo temporalmente un `<Revelar>` real dentro de `DetalleFormato.astro`, abriendo
ese diálogo en el navegador y confirmando que el contenido queda visible (`.visible` se agrega en el
siguiente tick tras `showModal()`); el scaffold se sacó después de confirmar.

## Dónde se edita cada dato

Todo dato de contenido del sitio vive en `src/data/`, no hardcodeado en los componentes. Un dato
que falta queda como `undefined`/`TODO cliente` explícito — nunca como cero, string vacío ni
estimación (ver [Pendientes del cliente](#pendientes-del-cliente)).

| Archivo | Qué contiene | Notas |
|---|---|---|
| `src/data/tipos.ts` | Los tipos de TypeScript compartidos (`EtapaFunnel`, `Canal`, `Nivel`, `Formato`, `DesgloseFormato`, `Caso`). | No es un dato en sí: es el contrato de forma que tienen que cumplir los demás archivos. Editar acá solo si cambia la ESTRUCTURA de un dato, no su valor. |
| `src/data/sitio.ts` | Nombre, título y descripción globales del sitio (metadatos, `<title>`, Open Graph, JSON-LD) y los datos de contacto del footer (teléfono, dirección, e-mail, URL de Tienda Inglesa, redes sociales). | El bloque `contacto` está en `undefined`/`[]`, todo `TODO cliente`. `titulo` necesita una lectura humana antes de publicar (ver [Copy propio](#copy-propio-no-transcripto-del-deck)). |
| `src/data/navegacion.ts` | Las 4 anclas del nav sticky (`etiqueta` + `ancla`). | Cambiar acá si se agrega o renombra una sección del sitio. |
| `src/data/formatos.ts` | El catálogo completo de 27 formatos publicitarios: nombre, canal, ubicación, descripción, visibilidad, performance, impresiones/mes, disponibilidad, medidas web/mobile, resultados medibles y etapa del funnel. | Fuente: `docs/prompt-sitio-tiendaads.md`. Tiene un `TODO cliente` puntual en `check-out` (medida sin distinguir web/mobile) y 13+14 strings de copia propia — ver las dos secciones de abajo. |
| `src/data/metricas.ts` | Métricas de audiencia y 1st party data: el ecosistema (clientes identificados, tickets anuales, facturación, sucursales, concentración RFM), la metodología RFM, los ejes de segmentación, segmentos de ejemplo, perfil de cliente, clientes TOP/VIP, eCommerce (sesiones, órdenes, ticket promedio, mix por sexo/edad) y el mix de categorías eCommerce vs. in-store. | Tiene dos `TODO cliente`: el ticket promedio (dos versiones del deck que no cierran) y a qué sexo corresponde cada porcentaje de las distribuciones — ver [Conflictos de datos](#conflictos-de-datos-del-deck-de-origen-sin-resolver). |
| `src/data/search.ts` | El split de búsquedas (consideración/conversión) para el gráfico de "Estrategia Search" del Media Kit: porcentajes y volúmenes. | `TODO cliente`: el deck da dos versiones incompatibles (70/30 por porcentaje vs. ~94/6 por volumen) — ver [Conflictos de datos](#conflictos-de-datos-del-deck-de-origen-sin-resolver). Los volúmenes siguen cargados acá (Task 15: no se borró nada), pero desde la ronda de arreglos de la Task 15 `MediaKit.astro` ya no se los pasa a `<BarrasSearch />` — la página muestra solo 70%/30%, para no exhibir la contradicción sin ninguna nota. |
| `src/data/mockups.ts` | Cómo se DIBUJA cada mockup del Media Kit: archivo de imagen, dimensiones exactas, zona del resaltado animado (en % de la imagen) y las 6 escenas SVG de los formatos `ilustracion`. | No es un dato del cliente — es una decisión de esta implementación. Editar solo si se recorta de nuevo una imagen en `tools/curar-mediakit.py` (hay que copiar las fracciones de vuelta). |
| `src/data/casos.ts` | Los 3 casos de éxito: Avanti (real, con desglose por formato) y dos casos ilustrativos, más el giro del acumulado YTD de Avanti. | El caso Avanti y su marcado `ilustrativo: false` están en el centro de la [pregunta abierta sobre datos de ejemplo](#dato-real-o-de-ejemplo-pregunta-abierta-sin-resolver) — leer esa sección antes de tocar este archivo. |

## SEO, metadatos y documentación (Task 14)

### Metadatos y canonical

`src/layouts/Base.astro` recibe `{ titulo, descripcion, imagenOg? }` (el tercero, opcional, default
`'og-image.png'`) y arma, todo resuelto contra `Astro.site` (la variable `SITE_URL` de build,
default de desarrollo `https://tiendaads.uy`):

- `<title>` y `<meta name="description">` propios de cada página.
- `<link rel="canonical">`, contra `Astro.site` + `Astro.url.pathname` (que ya incluye `base`).
- Open Graph completo: `og:type`, `og:title`, `og:description`, `og:image` (+ `width`/`height`),
  `og:url`, `og:locale="es_UY"`, `og:site_name`.
- Twitter Card `summary_large_image` con título, descripción e imagen.
- `<meta name="theme-color" content="#0047BA">`, el azul de marca.

Verificado en el build (`dist/index.html`) bajo las dos configuraciones de base: con `BASE_PATH=/`
el canonical y las imágenes OG resuelven contra `https://tiendaads.uy/`; con
`BASE_PATH=/tiendaads/`, contra `https://tiendaads.uy/tiendaads/` — ninguno de los dos se queda
apuntando a la raíz por error.

### JSON-LD

`Base.astro` emite un `<script type="application/ld+json">` con un `Organization` de schema.org.
**Solo datos verificables** — la regla más importante de esta tarea: si un campo no tiene un valor
real confirmado, se omite por completo, nunca se manda un string vacío ni un valor inventado.

```json
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "TiendaAds",
  "url": "https://tiendaads.uy/",
  "logo": "https://tiendaads.uy/img/marca/logo-color.svg",
  "description": "Tienda Ads es el ecosistema de Retail Media de Tienda Inglesa y Tienda Farma: medios digitales, punto de venta y 1st party data para marcas que quieren vender más.",
  "parentOrganization": { "@type": "Organization", "name": "Tienda Inglesa" }
}
```

- `name`, `description` y `url` salen de `src/data/sitio.ts` (`sitio.nombre`, `sitio.descripcion`,
  `Astro.site`) — nunca tipeados a mano en el layout. `name` sale `"TiendaAds"`, una sola palabra
  (no "Tienda Ads" con espacio, como aparece en la prosa del brief de esta tarea): es el valor real
  de `sitio.nombre` desde la Task 3, el mismo que usa el logotipo y el resto del sitio — no un dato
  nuevo tipeado acá, solo una diferencia de cómo se escribe en prosa vs. cómo está cargado el dato.
- `logo` apunta al SVG a color real del logo (`public/img/marca/logo-color.svg`), no a un recorte.
  Schema.org acepta cualquier URL para `logo`, así que esto no viola nada, pero la guía de Google
  para rich results prefiere un logo en formato raster (PNG/JPG). Si en algún momento se necesita
  elegibilidad para rich results, generar un PNG del logo (con Pillow o `tools/generar-og.py` como
  referencia) y apuntar `logo` ahí — no se hizo en esta tarea para no crecer su alcance.
- `parentOrganization` es el único dato "de contexto" que se agrega a mano: "Tienda Inglesa" es un
  hecho verificable por el propio contenido del sitio (el nombre de la empresa madre), no un dato de
  contacto.
- **Deliberadamente omitidos:** `telephone`, `address`, `email` y `sameAs` (redes sociales). El
  cliente no proveyó ninguno de los cuatro (`contacto.ts` los tiene en `undefined`/`[]`) — inventar
  cualquiera de ellos hubiera sido el peor error posible de esta tarea.
- **Validación:** se confirmó que el bloque parsea como JSON válido (`JSON.parse` sobre el HTML
  buildeado) y que las cinco propiedades usadas (`name`, `url`, `logo`, `description`,
  `parentOrganization`, más `@type`/`@context`) son propiedades reales de `Organization` en
  schema.org — no hay ningún campo inventado en la forma del dato, solo en el contenido quedan los
  cuatro campos de contacto pendientes de arriba.

### Imagen de compartir (`public/og-image.png`)

1200×630, PNG (no WebP: los consumidores de Open Graph no lo soportan de forma confiable). Es una
pieza **diseñada**, no un recorte de pantalla del sitio: fondo azul de marca, el patrón `∧ > ∧ <` de
fondo, el logo blanco, el isotipo (grande y tenue como motivo decorativo, chico y coral como viñeta
junto a la frase) y una frase corta ("Retail Media de Tienda Inglesa", tomada tal cual de
`sitio.titulo`, no un texto nuevo).

Se genera con `tools/generar-og.py` (mismo patrón que `curar-mediakit.py`/`curar-casos.py`:
reproducible, no un artefacto suelto):

```bash
python tools/generar-og.py
```

Construye un SVG en memoria con los paths **exactos** del chevron de `Patron.astro`, el isotipo de
`Isotipo.astro` y el logo blanco de `public/img/marca/logo-blanco.svg` (nada redibujado a ojo), lo
rasteriza a 2x con PyMuPDF (que no soporta `<pattern>` de SVG — se confirmó con una prueba mínima, así
que la trama se lista como repeticiones explícitas en vez de un tile) y lo reduce a 1200×630 con
Pillow para el antialiasing. La única pieza no vectorial es la frase corta, dibujada aparte con
Pillow y Segoe UI Bold (no hay un `.ttf` de Bricolage Grotesque disponible en este entorno para
incrustarlo en el SVG). Peso final: ~193 KB.

### Sitemap y `robots.txt`

`@astrojs/sitemap` agregado a `astro.config.mjs` (`integrations: [sitemap()]`). El build genera
`dist/sitemap-index.xml` (el índice) y `dist/sitemap-0.xml` (las URLs), ambos resueltos contra
`site` + `base` — bajo `BASE_PATH=/tiendaads/` las URLs salen con el prefijo
(`https://tiendaads.uy/tiendaads/`), no en la raíz.

`robots.txt` **no** es un archivo estático en `public/`: es `src/pages/robots.txt.ts`, un endpoint
de Astro. Motivo: el `Sitemap:` que tiene que declarar depende de `site` + `base`, que solo se
conocen en build time — un archivo fijo en `public/` no podría apuntar al sitemap correcto en las
dos formas de deploy sin editarlo a mano en cada build. Permite todo (`User-agent: * / Allow: /`) y
apunta al sitemap real de cada build.

### Página 404 (`src/pages/404.astro`)

Con la marca (patrón de fondo, isotipo, azul profundo), un `<h1>` propio — la única excepción al
"un solo `<h1>`" del sitio, permitida porque es una página separada de `index.astro` — un mensaje
breve en el mismo tono de voz del resto del sitio, y un botón "Volver al inicio" que resuelve con
`normalizarBase()`, igual que `Logo.astro`/`Nav.astro`.

**Verificado en el HTML buildeado (no solo en el dev server), bajo las dos configuraciones de
base:**

| Base | `href` del botón "Volver al inicio" | Comprobado |
|---|---|---|
| `BASE_PATH=/` (default) | `/` | `grep` sobre `dist/404.html` + navegación real en `astro preview` |
| `BASE_PATH=/tiendaads/` | `/tiendaads/` | ídem, sirviendo `dist/` con `astro preview` bajo esa base y navegando a `/tiendaads/nonexistent-page` para confirmar que cae en la 404 y que el botón lleva de vuelta al home real |

Consola sin errores ni warnings en ambos casos, cero requests con 404 de red.

## Dato real o de ejemplo pregunta abierta sin resolver

**Esta es la nota más importante del README. Léela antes de publicar.**

Los comentarios del propio código (`src/data/metricas.ts`: "Todas las cifras son reales y
verificables"; `src/data/casos.ts`: "El caso Avanti es real y sus cifras son verificables") asumen
que las métricas del ecosistema (600.000 clientes identificados, 12.000.000 de tickets anuales, y
el resto de `src/data/metricas.ts`) y el caso Avanti (marca real, campaña "Doble Bolsa", período
"Junio, 30 días") son datos reales, tal como los declara el deck de origen. El sitio los presenta
visualmente como afirmaciones factuales ordinarias, sin ningún tratamiento especial.

El único indicador de "esto es un ejemplo, no un dato real" que existe en todo el sitio es el badge
"Caso ilustrativo" (`BadgeIlustrativo.astro`, vía `CasoIlustrativo.astro`) sobre los dos casos
genéricos (cuidado capilar y bebidas sin alcohol). **El caso Avanti no lo lleva. Ninguna cifra de
audiencia o ecosistema lo lleva tampoco.**

Queda una pregunta de negocio sin resolver, y este trabajo no la resuelve: si en algún momento se
determina que estas cifras deberían tratarse como datos de ejemplo — no la performance real medida
de Tienda Inglesa o del caso Avanti —, publicar el sitio tal cual está hoy significaría presentar
datos de ejemplo con la misma autoridad visual que un dato validado. Esta tarea **no** agrega ningún
badge nuevo ni ningún disclaimer en la UI: esa decisión es del cliente, no de esta implementación.
El único objetivo de esta sección es que nadie apruebe la publicación sin haber visto esta pregunta
y decidido qué hacer con ella.

## Copy propio, no transcripto del deck

Estas piezas de texto **no** son transcripciones literales de una tabla o un párrafo del deck de
origen: se redactaron para completar un campo que el deck no tiene, a partir de las celdas
adyacentes de la misma fila (sin agregar ningún dato nuevo, solo prosa). Necesitan una lectura
humana antes de publicar, no porque se sospeche un error de dato, sino porque son las únicas frases
del sitio que este trabajo redactó en vez de tomar del material fuente:

- Las 13 `descripcion` de los formatos onsite y las 14 `ubicacion` compuestas en
  `src/data/formatos.ts` — el deck no tiene columnas de "descripción" ni "ubicación" para esos
  formatos; se armaron con el resto de la fila (canal, disponibilidad, medidas).
- "Parte del ecosistema Tienda Ads." — la línea de la tarjeta de Tienda Farma en
  `src/components/secciones/Nosotros.astro`.
- `sitio.titulo` (`'TiendaAds — Retail Media de Tienda Inglesa'`) en `src/data/sitio.ts`, usado en
  el `<title>`, Open Graph, Twitter Card y como frase de la imagen de compartir.

## Conflictos de datos del deck de origen, sin resolver

Cada uno de estos tres ya está marcado como `TODO cliente` en el código (con el detalle completo en
el comentario correspondiente); acá quedan juntos para que el cliente los vea de una sola pasada
antes de publicar:

1. **Ticket promedio.** El deck da `$5.000` / `$2.500` (Super/Express) en la sección de eCommerce, y
   `$4.5k` / `$2k` en la de propuesta de valor. `src/data/metricas.ts` carga el primer par porque
   está en el contexto más claro — **decisión de la spec, no del cliente. Falta confirmar cuál se
   publica.**
2. **Split de Search.** El deck dice 70% consideración / 30% conversión en un lugar, y ~75.000 /
   ~5.000 búsquedas (que da 94% / 6%, no 70/30) en otro. `src/data/search.ts` carga las dos versiones,
   sin recalcularlas para que cierren ni elegir en silencio cuál es la correcta — pero **desde la
   ronda de arreglos de la Task 15, la página solo muestra 70/30**: mostrar las dos juntas sin
   ninguna nota dejaba ver la contradicción a quien lea el sitio. Los volúmenes siguen en el dato,
   listos para volver a mostrarse el día que el cliente reconcilie las dos versiones.
3. **Medida del formato Check Out.** El deck da una única medida, `412×157`, sin decir si es web o
   mobile. `src/data/formatos.ts` la carga como `medidaWeb` hasta que el cliente confirme.

## Pendientes del cliente

Lista consolidada de la sección 6 de `docs/anexo-claude-code.md`, más lo que se sumó en tareas
posteriores. Cada ítem tiene un `TODO` visible en el código, en el archivo indicado:

- **Métricas de Tienda Farma** — el deck solo trae datos de Tienda Inglesa. Sin archivo propio
  todavía: cuando lleguen, probablemente sumen a `src/data/metricas.ts`.
- **Decisión sobre incluir REDEX** como tercer negocio del ecosistema.
- **Dos casos de éxito reales**, para reemplazar los dos ilustrativos de `src/data/casos.ts`
  (`caso-ilustrativo-cuidado-capilar`, `caso-ilustrativo-bebidas-sin-alcohol`).
- **Ticket promedio, split de Search y medida de Check Out** — ver
  [Conflictos de datos](#conflictos-de-datos-del-deck-de-origen-sin-resolver) arriba.
- **Autorización de las marcas de terceros** que aparecen en los mockups y en la evidencia de casos
  — ver [Marcas de terceros visibles](#marcas-de-terceros-visibles-en-los-mockups-del-media-kit-task-11).
- **Datos de contacto y redes sociales** para el footer — `contacto` en `src/data/sitio.ts`
  (teléfono, dirección, e-mail, URL de Tienda Inglesa, redes), todo en `undefined`/`[]`.
- **La clave de Web3Forms**, y confirmar la casilla de destino de los leads — ver
  [Contacto y formulario](#contacto-y-formulario--clave-de-web3forms-task-13).
- **Dominio final**, para `SITE_URL` — hoy el canonical, Open Graph, JSON-LD y sitemap caen al
  default de desarrollo `https://tiendaads.uy` si no se configura explícitamente. No publicar sin
  confirmarlo.
- **La pregunta sobre datos de ejemplo vs. datos reales** — ver la sección dedicada arriba,
  [Dato real o de ejemplo](#dato-real-o-de-ejemplo-pregunta-abierta-sin-resolver). Es la más
  importante de esta lista.
