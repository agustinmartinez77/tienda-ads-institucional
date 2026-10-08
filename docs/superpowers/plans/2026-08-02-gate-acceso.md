# Gate de acceso por código — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que el sitio en `https://tiendaads.imasdev.com` no entregue contenido ni se indexe sin un código compartido, decidiéndolo en nginx antes de mandar el HTML.

**Architecture:** nginx compara una cookie contra un `map` y responde `302` a `/entrar/` cuando no coincide, así el HTML del sitio nunca sale del servidor. La página `/entrar/` guarda en la cookie lo que la persona escribió **sin compararlo con nada** — la comparación es del lado del servidor — de modo que el código nunca viaja al navegador. Todo vive dentro del container del sitio; no se toca el proxy compartido `ai-dev-proxy`.

**Tech Stack:** Astro 5 (`output: 'static'`), nginx alpine, vitest, bash + curl para la verificación de integración.

## Global Constraints

- **Código de acceso:** `BienTienda2026`, exacto, sensible a mayúsculas.
- **Nombre de la cookie:** `tienda_acceso` (en nginx se lee como `$cookie_tienda_acceso`).
- **El código NO puede aparecer** en ningún archivo servido al navegador: ni en `entrar.astro`, ni en el JS, ni en el HTML construido. Vive solo en `nginx.conf`.
- **El gate asume `BASE_PATH=/`.** Las rutas de redirección son absolutas (`/entrar/`, `/`). Si algún día el sitio se sirve bajo un subdirectorio, el bloque hay que reescribirlo.
- **`add_header` en nginx NO se hereda** si el nivel actual define cualquier `add_header`. Toda `location` que ya tenga uno debe repetir también `X-Robots-Tag`, o el header desaparece en silencio en esa ruta.
- **`add_header` necesita `always`** para aplicar a respuestas que no sean 2xx/3xx — o sea, justo a los `302` del gate.
- **Idioma:** comentarios y copy en español, como el resto del repo.
- **No tocar** `src/pages/robots.txt.ts` ni el proxy compartido.

---

### Task 1: Harness de verificación

Se escribe primero, y tiene que fallar: es el criterio de aceptación ejecutable de todo el resto.

**Files:**
- Create: `tools/verificar-gate.sh`
- Create: `.gitattributes`

**Interfaces:**
- Consumes: nada.
- Produces: `tools/verificar-gate.sh <URL_BASE>` — sale con código 0 si las 10 aserciones pasan, 1 si alguna falla. Las tareas 2 y 3 lo usan para verificarse.

- [ ] **Step 1: Crear `.gitattributes`**

El repo no tiene uno, y este es el primer `.sh`. En Windows git lo convertiría a CRLF y no correría en Linux.

```
*.sh text eol=lf
```

- [ ] **Step 2: Escribir el harness**

Crear `tools/verificar-gate.sh`:

```bash
#!/usr/bin/env bash
#
# Verifica el gate de acceso del sitio. Corre contra el container local o
# contra el sitio publicado:
#
#   tools/verificar-gate.sh http://localhost:8091
#   tools/verificar-gate.sh https://tiendaads.imasdev.com
#
# Sale con 0 si las 10 aserciones pasan, 1 si alguna falla.

set -uo pipefail

BASE="${1:-http://localhost:8091}"
CODIGO="BienTienda2026"
COOKIE_OK="tienda_acceso=${CODIGO}"
COOKIE_MAL="tienda_acceso=incorrecto"

# Una cadena del copy real del sitio. Si aparece en una respuesta sin
# cookie, el gate no esta conteniendo el contenido.
COPY_DEL_SITIO="Retail Media"

fallos=0

ok()   { printf '  \033[32mOK\033[0m   %s\n' "$1"; }
fail() { printf '  \033[31mFAIL\033[0m %s\n       esperado: %s\n       obtenido: %s\n' "$1" "$2" "$3"; fallos=$((fallos + 1)); }

igual()    { if [ "$2" = "$3" ]; then ok "$1"; else fail "$1" "$2" "$3"; fi; }
contiene() { case "$3" in *"$2"*) ok "$1";; *) fail "$1" "que contenga '$2'" "no lo contiene";; esac; }
no_tiene() { case "$3" in *"$2"*) fail "$1" "que NO contenga '$2'" "lo contiene";; *) ok "$1";; esac; }

codigo()   { curl -sk -o /dev/null -w '%{http_code}' --max-time 15 "$@"; }
destino()  { curl -sk -o /dev/null -w '%{redirect_url}' --max-time 15 "$@"; }
cuerpo()   { curl -sk --max-time 15 "$@"; }
cabezas()  { curl -skI --max-time 15 "$@"; }

printf '\nVerificando el gate en %s\n\n' "$BASE"

igual    "1.  GET / sin cookie devuelve 302" \
         "302" "$(codigo "$BASE/")"

contiene "1b. ...y redirige a /entrar/" \
         "/entrar/" "$(destino "$BASE/")"

no_tiene "2.  El cuerpo de GET / sin cookie no filtra el sitio" \
         "$COPY_DEL_SITIO" "$(cuerpo "$BASE/")"

igual    "3.  GET / con la cookie correcta devuelve 200" \
         "200" "$(codigo -H "Cookie: $COOKIE_OK" "$BASE/")"

contiene "3b. ...y sirve el sitio de verdad" \
         "$COPY_DEL_SITIO" "$(cuerpo -H "Cookie: $COOKIE_OK" "$BASE/")"

igual    "4.  GET / con cookie incorrecta devuelve 302" \
         "302" "$(codigo -H "Cookie: $COOKIE_MAL" "$BASE/")"

igual    "5.  GET /entrar/ sin cookie devuelve 200" \
         "200" "$(codigo "$BASE/entrar/")"

no_tiene "6.  La pagina de acceso no revela el codigo" \
         "$CODIGO" "$(cuerpo "$BASE/entrar/")"

igual    "7.  GET /entrar/ con cookie valida rebota" \
         "302" "$(codigo -H "Cookie: $COOKIE_OK" "$BASE/entrar/")"

igual    "8.  GET /robots.txt devuelve 200" \
         "200" "$(codigo "$BASE/robots.txt")"

contiene "8b. ...con Disallow: /" \
         "Disallow: /" "$(cuerpo "$BASE/robots.txt")"

contiene "9.  El 302 del gate lleva X-Robots-Tag" \
         "noindex" "$(cabezas "$BASE/")"

contiene "9b. La pagina de acceso lleva X-Robots-Tag" \
         "noindex" "$(cabezas "$BASE/entrar/")"

igual    "10. GET /sitemap-index.xml sin cookie devuelve 302" \
         "302" "$(codigo "$BASE/sitemap-index.xml")"

printf '\n'
if [ "$fallos" -eq 0 ]; then
  printf 'Todo verde.\n\n'
  exit 0
fi
printf '%s asercion(es) fallaron.\n\n' "$fallos"
exit 1
```

- [ ] **Step 3: Hacerlo ejecutable y correrlo contra el sitio actual, sin gate**

```bash
chmod +x tools/verificar-gate.sh
tools/verificar-gate.sh https://tiendaads.imasdev.com
```

Esperado: **falla**, con 10 aserciones en rojo — 1, 1b, 2, 4, 5, 7, 8b, 9, 9b y 10 — porque hoy el sitio sirve todo sin restricción.

Las otras cuatro pasan, y conviene saber por qué antes de confundirlas con progreso: 3, 3b y 8 pasan porque el sitio efectivamente responde 200 y sirve el contenido; la 6 pasa **vacuamente**, porque `/entrar/` todavía no existe y el 404 que devuelve tampoco contiene el código. Recién tiene valor cuando la 5 esté en verde.

- [ ] **Step 4: Commit**

```bash
git add .gitattributes tools/verificar-gate.sh
git commit -m "test: harness de verificacion del gate de acceso"
```

---

### Task 2: Página de acceso `/entrar/`

**Files:**
- Create: `src/pages/entrar.astro`
- Create: `tests/gate.test.ts`
- Modify: `astro.config.mjs` (integración de sitemap)

**Interfaces:**
- Consumes: nada de la Task 1.
- Produces: `dist/entrar/index.html`, que es la ruta exacta que la Task 3 sirve desde nginx. La página escribe la cookie `tienda_acceso` con `path=/`.

- [ ] **Step 1: Escribir el test que falla**

El test protege la propiedad central del diseño: que el código no esté en el fuente. Crear `tests/gate.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const PAGINA = resolve(__dirname, '../src/pages/entrar.astro');
const CODIGO = 'BienTienda2026';

describe('pagina de acceso', () => {
  it('existe', () => {
    expect(existsSync(PAGINA)).toBe(true);
  });

  it('NO contiene el codigo de acceso', () => {
    // El diseño depende de esto: la pagina guarda en la cookie lo que se
    // escribio, sin compararlo, y nginx compara del otro lado. Si el codigo
    // apareciera aca, viajaria al navegador y cualquiera que mire el fuente
    // lo tendria.
    const fuente = readFileSync(PAGINA, 'utf8');
    expect(fuente).not.toContain(CODIGO);
  });

  it('escribe la cookie con el nombre que espera nginx', () => {
    const fuente = readFileSync(PAGINA, 'utf8');
    expect(fuente).toContain('tienda_acceso');
  });

  it('recorta el valor antes de guardarlo', () => {
    // Un espacio pegado al copiar el codigo desde un mail daria "codigo
    // incorrecto" sin ninguna pista de por que.
    const fuente = readFileSync(PAGINA, 'utf8');
    expect(fuente).toContain('trim()');
  });

  it('solo pone Secure cuando el protocolo es https', () => {
    // Si fuera incondicional, el navegador descartaria la cookie en
    // http://localhost y no se podria probar el gate localmente.
    const fuente = readFileSync(PAGINA, 'utf8');
    expect(fuente).toContain("location.protocol === 'https:'");
  });
});
```

- [ ] **Step 2: Correr el test y verificar que falla**

Run: `npx vitest run tests/gate.test.ts`
Expected: FAIL — los 5 casos fallan porque `src/pages/entrar.astro` no existe.

- [ ] **Step 3: Crear la página**

Crear `src/pages/entrar.astro`. Es un documento HTML completo y autocontenido: no importa el layout ni ningún componente, y los estilos van con `is:inline`. Así el build no genera ningún CSS externo para esta ruta y la allowlist de nginx puede ser exactamente una ruta.

```astro
---
/**
 * Pantalla de acceso al sitio mientras vive en el dominio de desarrollo.
 *
 * ESTA PAGINA NO SABE CUAL ES EL CODIGO, y es a proposito: guarda en la
 * cookie `tienda_acceso` lo que la persona escribio, sin compararlo con
 * nada, y recarga. La comparacion la hace nginx del lado del servidor
 * (ver el bloque del gate en nginx.conf). Asi el codigo no viaja nunca al
 * navegador: quien mire el fuente de esta pagina no se lleva nada.
 *
 * Como sabe que el codigo estuvo mal: si esta pagina carga y EXISTE una
 * cookie, es porque nginx la rechazo y devolvio aca — el caso de la cookie
 * valida nunca llega, nginx lo rebota a `/`. No hace falta query param ni
 * ningun otro estado.
 *
 * Es autocontenida (estilos inline, isotipo inline, tipografia del
 * sistema) para no depender de ningun asset que nginx tendria que dejar
 * pasar sin cookie.
 *
 * TEMPORAL: se borra entera cuando el sitio salga al dominio definitivo.
 * Ver la seccion "Gate de acceso" del README.
 */

// Duplicados de src/components/brand/Isotipo.astro a proposito: importar
// ese componente arrastraria sus estilos scoped a un CSS externo, que es
// justo lo que esta pagina no puede tener. Como el archivo entero es
// temporal, se prefirio la duplicacion antes que refactorizar un
// componente estable para algo que se va a borrar.
const PUNTAS = [
  'M30.24 34.87C27.94 34.87 26.08 36.73 26.08 39.03L26.08 56.21C26.08 58.51 27.94 60.37 30.24 60.37C32.54 60.37 34.4 58.51 34.4 56.21L34.4 39.03C34.4 36.73 32.54 34.87 30.24 34.87Z',
  'M30.24 20.16C27.34 20.16 24.99 22.52 24.99 25.42C24.99 28.32 27.34 30.67 30.24 30.67C33.14 30.67 35.5 28.32 35.5 25.42C35.5 22.52 33.14 20.16 30.24 20.16Z',
  'M16.63 29.58L8.98 29.58C6.68 29.58 4.82 27.72 4.82 25.42C4.82 23.12 6.68 21.26 8.98 21.26L16.63 21.26C18.93 21.26 20.79 23.12 20.79 25.42C20.79 27.72 18.93 29.58 16.63 29.58Z',
  'M30.24 15.97C27.94 15.97 26.08 14.11 26.08 11.81L26.08 4.16C26.08 1.86 27.94 0 30.24 0C32.54 0 34.4 1.86 34.4 4.16L34.4 11.81C34.4 14.11 32.54 15.97 30.24 15.97Z',
  'M11.82 48C10.75 48 9.69 47.59 8.87 46.78C7.25 45.16 7.25 42.52 8.87 40.9L17.72 32.09C19.34 30.47 21.98 30.47 23.6 32.09C25.22 33.71 25.22 36.35 23.6 37.97L14.76 46.78C13.94 47.59 12.88 48 11.82 48Z',
  'M39.8 20.02C38.73 20.02 37.67 19.61 36.86 18.8C35.23 17.18 35.23 14.54 36.86 12.92L45.7 4.11C47.32 2.49 49.96 2.49 51.58 4.11C53.21 5.73 53.21 8.37 51.58 9.99L42.74 18.8C41.92 19.61 40.86 20.02 39.8 20.02Z',
  'M24.79 15.76C24.78 16.82 24.38 17.88 23.57 18.7C21.94 20.32 19.31 20.32 17.69 18.7L8.88 9.85C7.25 8.23 7.25 5.59 8.88 3.97C10.5 2.35 13.13 2.35 14.76 3.97L23.57 12.81C24.38 13.63 24.78 14.69 24.79 15.76Z',
  'M39.58 25.47C39.58 23.18 41.44 21.31 43.74 21.31L51.39 21.31C53.69 21.31 55.55 23.18 55.55 25.47C55.55 27.77 53.69 29.63 51.39 29.63L43.74 29.63C41.44 29.63 39.58 27.77 39.58 25.47Z',
  'M35.53 35.03C35.54 33.96 35.94 32.9 36.75 32.09C38.38 30.46 41.01 30.46 42.63 32.09L51.44 40.93C53.07 42.56 53.07 45.19 51.44 46.81C49.82 48.44 47.19 48.44 45.56 46.81L36.75 37.97C35.94 37.16 35.54 36.09 35.53 35.03Z',
];
---

<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Acceso — TiendaAds</title>
    <style is:inline>
      :root {
        --azul: #0047ba;
        --azul-profundo: #003a99;
        --azul-tinte: #e8f0fc;
        --coral-boton: #dd2d38;
        --coral-boton-hover: #c52832;
        --tinta: #101828;
        --gris: #667085;
        --off-white: #fbfaf8;
      }

      * { box-sizing: border-box; }

      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        padding: 1.5rem;
        background: var(--off-white);
        color: var(--tinta);
        font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
        line-height: 1.5;
      }

      .tarjeta {
        width: 100%;
        max-width: 26rem;
        background: #fff;
        border: 1px solid var(--azul-tinte);
        border-radius: 1rem;
        padding: 2.5rem 2rem;
        box-shadow: 0 1px 2px rgb(16 24 40 / 6%), 0 12px 32px rgb(16 24 40 / 8%);
        text-align: center;
      }

      .isotipo { display: block; margin: 0 auto 1.25rem; color: var(--azul); }

      h1 { margin: 0 0 0.5rem; font-size: 1.5rem; line-height: 1.25; letter-spacing: -0.01em; }

      .bajada { margin: 0 0 1.75rem; color: var(--gris); font-size: 0.9375rem; }

      label { display: block; margin-bottom: 0.5rem; font-size: 0.875rem; font-weight: 600; text-align: left; }

      input {
        width: 100%;
        padding: 0.75rem 0.875rem;
        font: inherit;
        color: inherit;
        background: #fff;
        border: 1px solid #cdd5e0;
        border-radius: 0.5rem;
      }

      input:focus-visible { outline: 3px solid var(--azul); outline-offset: 1px; border-color: var(--azul); }

      button {
        width: 100%;
        margin-top: 1rem;
        padding: 0.8125rem 1rem;
        font: inherit;
        font-weight: 600;
        color: #fff;
        background: var(--coral-boton);
        border: 0;
        border-radius: 0.5rem;
        cursor: pointer;
      }

      button:hover { background: var(--coral-boton-hover); }
      button:focus-visible { outline: 3px solid var(--azul); outline-offset: 2px; }

      .error {
        margin: 0 0 1rem;
        padding: 0.75rem 0.875rem;
        border-radius: 0.5rem;
        background: #ffe8ea;
        color: #8c1620;
        font-size: 0.875rem;
        text-align: left;
      }

      .error[hidden] { display: none; }

      .nota { margin: 1.5rem 0 0; font-size: 0.8125rem; color: var(--gris); }
    </style>
  </head>

  <body>
    <main class="tarjeta">
      <svg class="isotipo" viewBox="0 0 60.37 60.37" width="40" height="40" fill="currentColor" aria-hidden="true" focusable="false">
        {PUNTAS.map((d) => <path d={d} />)}
      </svg>

      <h1>Sitio en revisión</h1>
      <p class="bajada">Todavía no es público. Ingresá el código de acceso para verlo.</p>

      <p class="error" id="error" hidden role="alert">
        Ese código no es correcto. Revisá que no haya quedado un espacio de más al copiarlo.
      </p>

      <form id="form-acceso" novalidate>
        <label for="codigo">Código de acceso</label>
        <input
          id="codigo"
          name="codigo"
          type="password"
          autocomplete="off"
          autocapitalize="off"
          autocorrect="off"
          spellcheck="false"
          required
        />
        <button type="submit">Entrar</button>
      </form>

      <noscript>
        <p class="nota">Esta pantalla necesita JavaScript para funcionar.</p>
      </noscript>
    </main>

    <script is:inline>
      (function () {
        var COOKIE = 'tienda_acceso';
        var form = document.getElementById('form-acceso');
        var campo = document.getElementById('codigo');
        var error = document.getElementById('error');

        function hayCookie() {
          return document.cookie.split('; ').some(function (c) {
            return c.indexOf(COOKIE + '=') === 0;
          });
        }

        // Si llegamos aca CON cookie, nginx la rechazo: el codigo estaba
        // mal. El caso de cookie valida no llega nunca (nginx rebota a /).
        if (hayCookie()) {
          error.hidden = false;
          document.cookie = COOKIE + '=; path=/; max-age=0';
        }

        campo.focus();

        form.addEventListener('submit', function (ev) {
          ev.preventDefault();

          var valor = campo.value.trim();
          if (!valor) return;

          // Secure solo bajo https: si fuera incondicional, el navegador
          // descartaria la cookie en http://localhost y no se podria
          // probar el gate contra el container local.
          var seguro = location.protocol === 'https:' ? '; Secure' : '';

          document.cookie =
            COOKIE + '=' + encodeURIComponent(valor) +
            '; path=/; max-age=2592000; SameSite=Lax' + seguro;

          location.href = '/';
        });
      })();
    </script>
  </body>
</html>
```

- [ ] **Step 4: Sacar `/entrar/` del sitemap**

En `astro.config.mjs`, cambiar la línea de integraciones:

```js
  integrations: [sitemap({ filter: (page) => !page.includes('/entrar') })],
```

- [ ] **Step 5: Correr los tests y verificar que pasan**

Run: `npx vitest run`
Expected: PASS — 24 tests (los 19 que ya había más los 5 nuevos).

- [ ] **Step 6: Verificar el build**

```bash
npm run typecheck
MSYS_NO_PATHCONV=1 SITE_URL=https://tiendaads.imasdev.com BASE_PATH=/ npm run build
```

Expected: `astro check` en 0/0/0, y `dist/entrar/index.html` creado.

Comprobar a mano las dos propiedades que importan:

```bash
grep -c 'rel="stylesheet"' dist/entrar/index.html
grep -c 'BienTienda2026' dist/entrar/index.html
grep -c '/entrar' dist/sitemap-0.xml
```

Expected: los tres devuelven `0`. Si el primero no da 0, la página está arrastrando un CSS externo y hay que revisar qué import se coló — la autocontención es la razón por la que la allowlist de nginx es de una sola ruta.

- [ ] **Step 7: Commit**

```bash
git add src/pages/entrar.astro tests/gate.test.ts astro.config.mjs
git commit -m "feat: pagina de acceso que no conoce el codigo"
```

---

### Task 3: El gate en nginx

**Files:**
- Modify: `nginx.conf`

**Interfaces:**
- Consumes: `dist/entrar/index.html` de la Task 2; `tools/verificar-gate.sh` de la Task 1.
- Produces: el gate completo. Después de esta tarea el harness pasa en verde.

- [ ] **Step 1: Agregar el `map` dentro del bloque `http`**

En `nginx.conf`, justo después del bloque de `gzip_types` y sus comentarios, y **antes** de `server {`:

```nginx
    # ─── GATE DE ACCESO — BLOQUE TEMPORAL ────────────────────────────────
    # El sitio vive en un dominio de desarrollo y no tiene todavia el visto
    # bueno del cliente, asi que no debe entregar contenido ni indexarse sin
    # el codigo compartido.
    #
    # La decision se toma ACA, no en el navegador: una pagina de login que
    # comparara el codigo en JavaScript no serviria de nada, porque el HTML
    # completo ya habria viajado. Medido sobre el sitio publicado, un `curl`
    # devolvia 392.229 bytes sin ejecutar una linea de JS.
    #
    # El codigo vive solo aca adentro. /entrar/ guarda en la cookie lo que
    # se escribio, sin compararlo, y este `map` compara del otro lado.
    #
    # Se borra entero el dia que el sitio salga al dominio definitivo.
    # Ver la seccion "Gate de acceso" del README.
    map $cookie_tienda_acceso $acceso_ok {
        default          0;
        "BienTienda2026" 1;
    }
    # ─── fin del gate ────────────────────────────────────────────────────
```

- [ ] **Step 2: Agregar las dos rutas abiertas al principio del bloque `server`**

Justo después de `error_page 404 /404.html;` y **antes** de `location / {`:

```nginx
        # ─── GATE: rutas abiertas (parte del bloque temporal) ─────────────

        # La pantalla de acceso. Con cookie valida rebota a la home: eso
        # ademas es lo que hace que la deteccion de error de la pagina no de
        # un falso positivo — si /entrar/ carga y hay cookie, es porque el
        # codigo estaba mal.
        location = /entrar/ {
            if ($acceso_ok = 1) {
                return 302 /;
            }
            try_files /entrar/index.html =404;
            add_header Cache-Control "no-cache" always;
            add_header X-Robots-Tag "noindex, nofollow" always;
        }

        # robots.txt se sirve desde aca y no desde dist/: el endpoint
        # src/pages/robots.txt.ts tiene la logica del deploy definitivo
        # (resuelve el sitemap contra site + base) y no se ensucia con algo
        # temporal. Tiene que quedar abierto para que los buscadores puedan
        # leerlo. Gana sobre la `location` regex de .txt por ser exacta.
        location = /robots.txt {
            default_type text/plain;
            add_header X-Robots-Tag "noindex, nofollow" always;
            return 200 "User-agent: *\nDisallow: /\n";
        }
        # ─── fin de las rutas abiertas ───────────────────────────────────
```

- [ ] **Step 3: Poner el gate y el header en las cuatro `location` que ya existían**

Cada una arranca con el `return 302` y **repite** `X-Robots-Tag`. Repetirlo no es redundancia: `add_header` no se hereda si el nivel actual define cualquier `add_header`, así que sin esto el header desaparecería en silencio justo en las rutas que ya traen `Cache-Control`.

`location / {` queda:

```nginx
        location / {
            if ($acceso_ok = 0) {
                return 302 /entrar/;
            }

            try_files $uri $uri/ =404;

            add_header Cache-Control "no-cache" always;
            add_header X-Robots-Tag "noindex, nofollow" always;
        }
```

`location ^~ /_astro/ {` queda:

```nginx
        location ^~ /_astro/ {
            if ($acceso_ok = 0) {
                return 302 /entrar/;
            }

            add_header Cache-Control "public, max-age=31536000, immutable" always;
            add_header X-Robots-Tag "noindex, nofollow" always;
        }
```

`location ~* \.(?:svg|png|webp|ico|xml|txt)$ {` queda:

```nginx
        location ~* \.(?:svg|png|webp|ico|xml|txt)$ {
            if ($acceso_ok = 0) {
                return 302 /entrar/;
            }

            add_header Cache-Control "public, max-age=86400" always;
            add_header X-Robots-Tag "noindex, nofollow" always;
        }
```

`location = /404.html {` queda (sigue siendo `internal`, solo se alcanza con cookie válida, pero lleva el header por consistencia):

```nginx
        location = /404.html {
            internal;
            add_header Cache-Control "no-cache" always;
            add_header X-Robots-Tag "noindex, nofollow" always;
        }
```

- [ ] **Step 4: Construir la imagen y levantarla**

```bash
MSYS_NO_PATHCONV=1 docker build -t tiendaads-gate .
docker rm -f tiendaads-gate 2>/dev/null
MSYS_NO_PATHCONV=1 docker run -d -p 8091:8080 --name tiendaads-gate tiendaads-gate
```

- [ ] **Step 5: Correr el harness**

Run: `tools/verificar-gate.sh http://localhost:8091`
Expected: **las 14 líneas en verde, salida "Todo verde."** y código de salida 0.

Si falla la 9 o la 9b, es el problema de herencia de `add_header`: falta repetirlo en alguna `location`.

- [ ] **Step 6: Probar el recorrido humano en el navegador**

Abrir `http://localhost:8091/`. Comprobar, en orden:

1. Redirige a `/entrar/`, sin error visible.
2. Un código incorrecto recarga la pantalla y **ahora sí** muestra el mensaje de error.
3. El código correcto lleva a la home y el sitio se ve completo.
4. Recargar la home no vuelve a pedir el código.
5. Ir a mano a `/entrar/` con la sesión válida rebota a la home.

- [ ] **Step 7: Limpiar y commitear**

```bash
docker rm -f tiendaads-gate
docker rmi tiendaads-gate
git add nginx.conf
git commit -m "feat: gate de acceso en nginx, antes de servir contenido"
```

---

### Task 4: Documentación y publicación

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: todo lo anterior.
- Produces: el sitio publicado con el gate activo.

- [ ] **Step 1: Documentar en el README**

Agregar una sección `## Gate de acceso` antes de `## Deploy`:

```markdown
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

**Verificarlo:**

    tools/verificar-gate.sh https://tiendaads.imasdev.com

**Sacarlo, el día que el sitio salga al dominio definitivo:**

1. Borrar el bloque marcado `GATE DE ACCESO — BLOQUE TEMPORAL` de `nginx.conf`, más las dos
   `location` abiertas y los `if ($acceso_ok ...)` de las otras cuatro. Los `add_header
   X-Robots-Tag` se van con ellos.
2. Borrar `src/pages/entrar.astro`, `tests/gate.test.ts` y `tools/verificar-gate.sh`.
3. En `astro.config.mjs`, devolver la integración a `sitemap()` sin `filter`.
4. `src/pages/robots.txt.ts` no se toca: ya está escrito para el caso real y vuelve a mandar solo.
```

- [ ] **Step 2: Gate completo del repo**

```bash
npx vitest run
npm run typecheck
MSYS_NO_PATHCONV=1 SITE_URL=https://tiendaads.imasdev.com BASE_PATH=/ npm run build
```

Expected: 24/24 tests, `astro check` 0/0/0, build limpio.

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: explicar el gate de acceso y como se saca"
```

- [ ] **Step 4: Publicar**

```bash
git push origin feat/sitio-web
git checkout main
git merge --ff-only feat/sitio-web
git push origin main
```

Esperar a que el workflow `Deploy Trunk` termine:

```bash
gh run list --repo imasdev-org/TiendaAds --limit 1
gh run watch <run-id> --repo imasdev-org/TiendaAds --exit-status
git checkout feat/sitio-web
```

- [ ] **Step 5: Verificar en producción**

```bash
tools/verificar-gate.sh https://tiendaads.imasdev.com
```

Expected: las 14 en verde.

Y comprobar que no se rompió nada del vecindario en el droplet:

```bash
for h in agent-hub-trunk clubtenis amy-h ludocracia; do
  printf '%-20s %s\n' "$h" "$(curl -sk -o /dev/null -w '%{http_code}' https://$h.imasdev.com)"
done
```

Expected: 200 o 307 en todos. El gate vive dentro del container de TiendaAds y no toca el proxy
compartido, así que un cambio acá no debería poder afectarlos — este chequeo confirma esa premisa.

---

## Notas de implementación

**`if` en nginx.** Está desaconsejado en general, pero `return` es uno de los dos usos documentados
como seguros (el otro es `rewrite ... last`). Acá se usa solo para `return 302`, nunca envolviendo
`try_files`.

**Precedencia de `location`.** `= /robots.txt` gana sobre la regex `~* \.(...|txt)$` por ser exacta,
y `= /entrar/` gana sobre `location /`. Ese orden es lo que hace que las dos rutas abiertas queden
realmente abiertas.

**`/entrar` sin barra final.** No matchea la `location` exacta, cae en `location /`, y el gate lo
manda a `/entrar/`. Termina en el lugar correcto con un salto de más. No hace falta cubrirlo: el
único link a esa ruta lo genera el propio gate, ya con la barra.

**Archivos fuera de la tabla del spec.** El plan agrega dos que el spec no listaba: `.gitattributes`
(el repo no tenía, y `tools/verificar-gate.sh` es el primer `.sh` — sin `eol=lf` git lo guardaría con
CRLF y no correría en Linux) y `tests/gate.test.ts` (el test que protege la propiedad central del
diseño: que el código no esté en el fuente de la página).

**Qué NO queda expuesto.** La allowlist es exactamente `/entrar/` y `/robots.txt`. Todo lo demás
—HTML, CSS, JS, imágenes, fuentes, sitemap— queda detrás del gate. Por eso la página de acceso tiene
que ser autocontenida: si dependiera de un CSS de `/_astro/`, ese CSS habría que dejarlo pasar.
