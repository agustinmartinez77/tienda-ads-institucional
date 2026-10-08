# Servir la versión actual y la nueva a la vez, para comparar

Fecha: 2026-08-07
Estado: pendiente de aprobación

## Problema

Se va a rehacer el contenido del sitio (ver `2026-08-07-feedback-comercial-design.md`). Durante la
revisión hace falta poder ver la versión anterior y la nueva una al lado de la otra, en el mismo
dominio publicado, para comparar diferencias.

El pedido original fue un query string: `tiendaads.imasdev.com/?v2`.

## Por qué el query string no sirve acá

**1. Los assets no llevan el query string.** El HTML de `/?v2` referencia
`/_astro/index.D51XfLbw.css` a secas. Ese pedido llega sin `?v2`, así que nginx lo resolvería contra
la raíz de la versión vieja, donde ese archivo hasheado no existe: 404, y la página sale sin CSS ni
JS. Se puede parchear haciendo que nginx busque en las dos raíces —los nombres hasheados son únicos
por build, así que no colisionan— pero eso rompe en silencio con los estáticos de `public/`, que
mantienen el mismo nombre en las dos versiones: `og-image.png`, `favicon.svg`,
`img/onsite/*.webp`. Ahí gana la primera raíz que matchee, y se verían las imágenes viejas dentro
del sitio nuevo, sin ningún error visible que lo delate.

**2. Cloudflare está delante.** Ya está medido: durante la verificación del gate, `robots.txt` salía
del borde con `cf-cache-status: HIT` y `Age: 4153`. Si las dos versiones comparten URL, quién ve qué
lo decide el cache del borde, no nosotros.

De ahí sale una conclusión que conviene dejar escrita, porque el camino equivocado es el que parece
natural en este repo: **no usar cookie**. El gate ya resuelve con cookie y sería el reflejo obvio,
pero la cookie no entra en la clave de cache de Cloudflare. Dos contenidos distintos bajo la misma
URL, con el borde decidiendo: las versiones se cruzarían de forma no determinista.

## Objetivo

Que las dos versiones estén disponibles a la vez, en URLs distintas, sin riesgo de que se crucen y
sin tocar el gate.

## No objetivos

- Subdominio propio para la versión de referencia (implicaría DNS y certificado TLS).
- Cambiar el gate de acceso.
- Dejar la comparación viva después de la aprobación. Esto es temporal por diseño.

## Diseño

### Rutas por path, no por query string

- **Raíz `/`** → versión **nueva**.
- **`/v1/`** → versión **actual**, la que ya está publicada.

`astro.config.mjs` línea 7 ya lee `BASE_PATH` del entorno. Compilando la versión de referencia con
`BASE_PATH=/v1/`, Astro prefija todas las URLs de assets, así que cada versión queda autocontenida:
su propio `_astro/`, sus propias imágenes, cero colisión de nombres. Son dos URLs distintas, o sea
que Cloudflare las cachea por separado y no se pueden cruzar.

**Por qué la nueva va en la raíz y no en `/v2/`:** al terminar la comparación se borra el paso que
compila `/v1/` y no hay que dar vuelta nada más. Con la nueva en `/v2/` habría que hacer un flip a
la raíz al aprobar, y eso sí obliga a tocar el cache de Cloudflare en la URL principal.

Si se quiere conservar la comodidad de escribir un query string, se agrega un `302` de `?v=1` a
`/v1/`. Se usa `?v=1` y no `?v1` pelado: sin el `=`, nginx lo expone como string vacío y la
condición se vuelve incómoda de escribir sin errores.

### nginx

No hace falta ruteo por query string. `/v1/` es un subdirectorio más de la misma raíz, y el gate ya
lo cubre porque cae en `location /`. No se toca el bloque del gate.

**Detalle conocido, aceptado:** `location ^~ /_astro/` matchea solo la raíz, así que los assets de
`/v1/_astro/` caen en `location /` y reciben `Cache-Control: no-cache` en vez de `immutable`. Es
peor cacheo para la versión de referencia, no un problema de correctitud. No se agrega un location
nuevo por algo que se va a borrar en pocas semanas.

### El commit de referencia se clava por SHA

`/v1/` tiene que compilarse desde un commit fijo, **no desde `main`**. Cuando el trabajo nuevo se
mergee, `main` pasa a ser la versión nueva y `/v1/` compilaría lo mismo que la raíz, en silencio.

Se clava al SHA de la versión hoy publicada (`2840e08` al momento de escribir esto) o a un tag
creado para esto.

### CI

El workflow hoy compila una vez. Pasa a compilar dos veces desde dos commits distintos en el mismo
job:

1. Checkout del commit de referencia (segundo `actions/checkout` con `ref` y `path`, o
   `git worktree`), `npm ci` y `npm run build` con `BASE_PATH=/v1/` → se guarda como `dist-v1/`.
2. El build actual, sin cambios, con `BASE_PATH=/` → `dist/`.

Los dos con `SITE_URL: https://tiendaads.imasdev.com`.

### Dockerfile y .dockerignore

- `COPY dist-v1 /usr/share/nginx/html/v1` además del `COPY dist` actual.
- El `.dockerignore` excluye todo con `*` y solo deja pasar `dist/` y `nginx.conf`. Hay que abrir
  `dist-v1/` explícitamente, o el `COPY` falla.
- El `chown`/`chmod` actual es recursivo sobre `/usr/share/nginx/html`, así que cubre el
  subdirectorio sin cambios.

## Cómo se desarma

1. Borrar el paso de compilación de `/v1/` del workflow.
2. Borrar el `COPY dist-v1` del Dockerfile y la línea de `dist-v1` del `.dockerignore`.
3. Borrar el `302` de `?v=1` si se agregó.
4. Redesplegar.

La raíz nunca cambia de contenido en este proceso, así que no hay que purgar cache de la URL
principal.

## Riesgos

- **`npm ci` dos veces** alarga el job. Aceptable para algo temporal.
- **El sitemap y los canonical de `/v1/`** apuntan a URLs `/v1/...`. Es irrelevante: el sitio entero
  está detrás del gate y `robots.txt` responde `Disallow: /`.
- **El `error_page 404` es global**, así que un 404 dentro de `/v1/` sirve el `404.html` de la
  versión nueva. Cosmético, no se corrige.
