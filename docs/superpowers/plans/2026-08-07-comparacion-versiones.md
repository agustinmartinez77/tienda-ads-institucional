# Comparación de versiones — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Servir la versión actual del sitio y la nueva al mismo tiempo, en URLs distintas, para poder compararlas durante la revisión.

**Architecture:** Raíz `/` = versión nueva, `/v1/` = versión actual. Cada una es un build de Astro independiente: compilando la de referencia con `BASE_PATH=/v1/`, Astro prefija todas las URLs de assets y la versión queda autocontenida (su propio `_astro/`, sus propias imágenes). Son dos URLs distintas, así que Cloudflare las cachea por separado. nginx no necesita ruteo: `/v1/` es un subdirectorio más.

**Tech Stack:** Astro 5, Docker (nginx:alpine), GitHub Actions.

## Global Constraints

- **Commit de referencia clavado por SHA:** `2840e0838825559ca15460a5dcd7867d6bcc4e04`. **Nunca `main`.** Cuando el trabajo nuevo se mergee, `main` pasa a ser la versión nueva y `/v1/` compilaría lo mismo que la raíz, en silencio y sin error.
- **Nunca resolver esto con cookie.** La cookie no entra en la clave de cache de Cloudflare; dos contenidos bajo la misma URL se cruzarían de forma no determinista. El gate usa cookie, así que es el reflejo natural en este repo — por eso queda escrito.
- **`SITE_URL: https://tiendaads.imasdev.com`** en los dos builds.
- **Astro hornea `SITE_URL` y `BASE_PATH` en el HTML durante el build**, no al arrancar el container. No se cambian con `docker run -e`.
- **Esto es temporal por diseño.** Cada pieza lleva un marcador de bloque temporal, igual que el gate de acceso, y la sección "Cómo se desarma" del spec dice cómo sacarlo.
- **El gate de acceso no se toca.** `/v1/` cae en `location /`, así que ya queda cubierto.
- **En Git Bash sobre Windows, prefijar los builds con `MSYS_NO_PATHCONV=1`**, o MSYS convierte el `/` de `BASE_PATH` en una ruta de Windows y rompe el canonical.

---

### Task 1: El container acepta y sirve las dos versiones

**Files:**
- Modify: `Dockerfile`
- Modify: `.dockerignore`
- Create: `tools/verificar-versiones.sh`

**Interfaces:**
- Produces: imagen que sirve la raíz desde `dist/` y `/v1/` desde `dist-v1/`.
- Consumes (Task 2): el workflow tiene que dejar `dist/` y `dist-v1/` en el contexto de build.

- [ ] **Step 1: Escribir el harness de verificación**

Crear `tools/verificar-versiones.sh`, siguiendo el patrón de `tools/verificar-gate.sh`. El repo ya tiene `.gitattributes` con `*.sh text eol=lf`, así que se guarda con finales de línea Unix.

```bash
#!/usr/bin/env bash
# Verifica que las dos versiones se sirvan a la vez y no se pisen.
#
# Uso:  tools/verificar-versiones.sh http://localhost:8092 [CODIGO]
#
# El sitio esta detras del gate de acceso, asi que todas las peticiones van
# con la cookie. Si el gate ya se saco, el CODIGO no molesta.

set -uo pipefail

BASE="${1:?falta la URL base}"
CODIGO="${2:-BienTienda2026}"
COOKIE="tienda_acceso=${CODIGO}"

ok=0
fallos=0

verificar() {
  local descripcion="$1" esperado="$2" obtenido="$3"
  if [ "$esperado" = "$obtenido" ]; then
    echo "  OK   ${descripcion}"
    ok=$((ok + 1))
  else
    echo "  FALLA ${descripcion} — esperaba '${esperado}', obtuvo '${obtenido}'"
    fallos=$((fallos + 1))
  fi
}

codigo_http() {
  curl -s -o /dev/null -w '%{http_code}' -H "Cookie: ${COOKIE}" "$1"
}

cuerpo() {
  curl -s -H "Cookie: ${COOKIE}" "$1"
}

echo "Verificando ${BASE}"

verificar "la raiz responde 200" "200" "$(codigo_http "${BASE}/")"
verificar "/v1/ responde 200" "200" "$(codigo_http "${BASE}/v1/")"

# La prueba central: cada version referencia SUS propios assets. Si el HTML de
# /v1/ apunta a /_astro/ sin prefijo, las dos versiones comparten assets y el
# aislamiento no existe.
raiz_html="$(cuerpo "${BASE}/")"
v1_html="$(cuerpo "${BASE}/v1/")"

if echo "$v1_html" | grep -q '"/v1/_astro/'; then
  verificar "el HTML de /v1/ referencia /v1/_astro/" "si" "si"
else
  verificar "el HTML de /v1/ referencia /v1/_astro/" "si" "no"
fi

if [ "$raiz_html" = "$v1_html" ]; then
  verificar "las dos versiones sirven HTML distinto" "distinto" "identico"
else
  verificar "las dos versiones sirven HTML distinto" "distinto" "distinto"
fi

# Cada CSS referenciado por cada version tiene que existir de verdad.
for prefijo in "" "/v1"; do
  css="$(cuerpo "${BASE}${prefijo}/" | grep -o "${prefijo}/_astro/[^\"]*\.css" | head -1)"
  if [ -z "$css" ]; then
    verificar "se encontro un CSS en ${prefijo:-/}" "si" "no"
  else
    verificar "el CSS de ${prefijo:-/} existe (${css})" "200" "$(codigo_http "${BASE}${css}")"
  fi
done

# El gate tiene que seguir cubriendo /v1/.
sin_cookie="$(curl -s -o /dev/null -w '%{http_code}' "${BASE}/v1/")"
verificar "/v1/ sin cookie NO entrega contenido" "302" "$sin_cookie"

echo
echo "${ok} OK, ${fallos} fallas"
[ "$fallos" -eq 0 ]
```

- [ ] **Step 2: Abrir `dist-v1` en el `.dockerignore`**

El archivo excluye todo con `*` y deja pasar una lista blanca. Agregar `!dist-v1` después de `!dist`, con el comentario de por qué:

```
*
!dist
# BLOQUE TEMPORAL — comparacion de versiones. Se saca junto con el COPY del
# Dockerfile cuando termine la revision. Ver
# docs/superpowers/specs/2026-08-07-comparacion-versiones-design.md
!dist-v1
!nginx.conf
```

- [ ] **Step 3: Agregar el `COPY` al Dockerfile**

Después del `COPY dist /usr/share/nginx/html` existente:

```dockerfile
# ─── BLOQUE TEMPORAL — comparacion de versiones ──────────────────────────
# La version actual del sitio, compilada desde el commit
# 2840e0838825559ca15460a5dcd7867d6bcc4e04 con BASE_PATH=/v1/, para poder
# compararla contra la nueva durante la revision.
#
# Mientras este bloque exista, `docker build` REQUIERE que dist-v1/ exista en
# el contexto: un COPY de un directorio ausente falla el build. El workflow lo
# genera; para construir a mano, ver la seccion "Como se desarma" del spec.
COPY dist-v1 /usr/share/nginx/html/v1
# ─── fin del bloque temporal ─────────────────────────────────────────────
```

Va **antes** del `RUN chown -R nginx:nginx /usr/share/nginx/html`, que es recursivo y así cubre el subdirectorio sin cambios.

- [ ] **Step 4: Construir las dos versiones a mano**

```bash
git worktree add ../tiendaads-v1 2840e0838825559ca15460a5dcd7867d6bcc4e04
```

```bash
npm ci --prefix ../tiendaads-v1
```

```bash
MSYS_NO_PATHCONV=1 SITE_URL=https://tiendaads.imasdev.com BASE_PATH=/v1/ npm run build --prefix ../tiendaads-v1
```

```bash
cp -r ../tiendaads-v1/dist dist-v1
```

```bash
MSYS_NO_PATHCONV=1 SITE_URL=https://tiendaads.imasdev.com BASE_PATH=/ npm run build
```

- [ ] **Step 5: Construir la imagen y levantarla**

```bash
docker build -t tiendaads-versiones .
```

```bash
docker run -d -p 8092:8080 --name tiendaads-versiones tiendaads-versiones
```

- [ ] **Step 6: Correr el harness**

Run: `MSYS_NO_PATHCONV=1 tools/verificar-versiones.sh http://localhost:8092`
Expected: `7 OK, 0 fallas`.

Si falla "el HTML de /v1/ referencia /v1/_astro/", el build de referencia se hizo sin `BASE_PATH=/v1/` — es el modo de fallo principal y el que hace que todo el diseño no sirva.

- [ ] **Step 7: Limpiar y commitear**

```bash
docker rm -f tiendaads-versiones
```

```bash
git worktree remove ../tiendaads-v1
```

```bash
git add Dockerfile .dockerignore tools/verificar-versiones.sh
git commit -m "feat: el container sirve la version de referencia en /v1/"
```

---

### Task 2: El workflow compila las dos versiones

**Files:**
- Modify: `.github/workflows/deploy-trunk.yml`

**Interfaces:**
- Consumes: el `COPY dist-v1` del Dockerfile (Task 1).

- [ ] **Step 1: Agregar los pasos de la versión de referencia**

Insertar **después** del paso "Compilar el sitio" y **antes** de "Login en GHCR":

```yaml
      # ─── BLOQUE TEMPORAL — comparacion de versiones ────────────────────
      # Compila la version actual del sitio en /v1/ para poder compararla
      # contra la nueva. Se saca entero cuando termine la revision; ver
      # docs/superpowers/specs/2026-08-07-comparacion-versiones-design.md
      #
      # El ref va clavado al SHA y NO a `main` a proposito: cuando el trabajo
      # nuevo se mergee, `main` pasa a ser la version nueva y este paso
      # compilaria lo mismo que la raiz, sin fallar y sin avisar.
      - name: Checkout de la version de referencia
        uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4
        with:
          ref: 2840e0838825559ca15460a5dcd7867d6bcc4e04
          path: referencia

      - name: Instalar dependencias de la referencia
        run: npm ci
        working-directory: referencia

      - name: Compilar la version de referencia
        run: npm run build
        working-directory: referencia
        env:
          SITE_URL: https://tiendaads.imasdev.com
          BASE_PATH: /v1/
          PUBLIC_WEB3FORMS_KEY: ${{ secrets.PUBLIC_WEB3FORMS_KEY }}

      - name: Mover la referencia a dist-v1
        run: mv referencia/dist dist-v1
      # ─── fin del bloque temporal ───────────────────────────────────────
```

**`path: referencia` es obligatorio.** Sin él, el segundo checkout pisa el working directory y borra el `dist/` recién compilado del paso anterior.

**El `mv` a `dist-v1` también.** El `.dockerignore` deja pasar `dist-v1` y nada más; `referencia/dist` no entraría al contexto de build.

- [ ] **Step 2: Verificar la sintaxis del workflow**

Run: `gh workflow view "Deploy Trunk" --repo imasdev-org/TiendaAds`
Expected: el workflow se lista sin error de parseo. Si no está `gh` disponible, revisar la indentación a ojo: los `- name:` van a 6 espacios, como los demás pasos del job.

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/deploy-trunk.yml
git commit -m "ci: compilar tambien la version de referencia en /v1/"
```

---

### Task 3: Verificar en producción

**Files:** ninguno.

- [ ] **Step 1: Desplegar**

Mergear a `main` (o correr el workflow con `workflow_dispatch`). El deploy tarda ~50s cuando está sano; ahora va a tardar más por el segundo `npm ci`.

- [ ] **Step 2: Confirmar que el workflow terminó verde**

Run: `gh run list --workflow "Deploy Trunk" --limit 1`
Expected: `completed  success`.

- [ ] **Step 3: Correr el harness contra producción**

Run: `MSYS_NO_PATHCONV=1 tools/verificar-versiones.sh https://tiendaads.imasdev.com`

Expected: `7 OK, 0 fallas`.

**Si algún assert de assets falla, sospechar de Cloudflare antes que del container.** Ya pasó con el gate: el borde servía el `robots.txt` viejo con `cf-cache-status: HIT` y `Age: 4153`. Distinguirlo así:

```bash
curl -sI https://tiendaads.imasdev.com/v1/ | grep -i 'cf-cache-status\|age'
```

Como `/v1/` es una URL nueva que nunca existió, no puede haber nada cacheado de antes. Un `HIT` con `Age` alto en la primera consulta sería la señal de otra cosa.

- [ ] **Step 4: Verificación visual**

Abrir `https://tiendaads.imasdev.com/` y `https://tiendaads.imasdev.com/v1/` en dos pestañas, con el código de acceso cargado.
Verificar: las dos cargan con estilos completos, cada una con su contenido, y las imágenes de cada una son las suyas. Ninguna se ve sin CSS — ese es el síntoma de que los assets se cruzaron.

---

### Task 4 (opcional): Atajo `?v=1`

Solo si se quiere poder escribir un query string en vez de la ruta. **Recomendación: saltearlo.** Agrega un `if` a un `nginx.conf` que está cuidadosamente documentado, para pura comodidad, y `/v1/` ya se escribe igual de fácil.

**Files:**
- Modify: `nginx.conf`

- [ ] **Step 1: Agregar el redirect**

Dentro de `location /`, **después** del `if ($acceso_ok = 0)` para que el gate siga ganando:

```nginx
            # BLOQUE TEMPORAL — atajo de la comparacion de versiones.
            # Coincidencia exacta sobre $request_uri (que incluye la query)
            # para no tocar ninguna otra ruta. Se usa ?v=1 y no ?v1 pelado:
            # sin el `=`, nginx expone el argumento como string vacio y la
            # condicion se vuelve incomoda de escribir sin errores.
            if ($request_uri = "/?v=1") {
                return 302 /v1/;
            }
```

- [ ] **Step 2: Verificar**

```bash
docker build -t tiendaads-versiones . && docker run -d -p 8092:8080 --name tiendaads-versiones tiendaads-versiones
```

```bash
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' -H "Cookie: tienda_acceso=BienTienda2026" "http://localhost:8092/?v=1"
```

Expected: `302 /v1/`. Relativo, no absoluto — `absolute_redirect off` ya está puesto en el `server`.

- [ ] **Step 3: Commit**

```bash
git add nginx.conf
git commit -m "feat: atajo ?v=1 hacia la version de referencia"
```

---

## Cómo se desarma

Cuando termine la revisión, en un solo commit:

1. Borrar el bloque temporal de `.github/workflows/deploy-trunk.yml` (4 pasos).
2. Borrar el `COPY dist-v1` del `Dockerfile` y la línea `!dist-v1` del `.dockerignore`.
3. Borrar `tools/verificar-versiones.sh`.
4. Si se hizo la Task 4, borrar el `if` de `nginx.conf`.
5. Redesplegar.

La raíz nunca cambia de contenido en este proceso, así que no hay que purgar cache de la URL principal.
