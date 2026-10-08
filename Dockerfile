# TiendaAds — imagen Docker del sitio ya construido
#
# El sitio es 100% estático (`output: 'static'` en astro.config.mjs): `dist/` son
# HTML, CSS, JS, imágenes y fuentes, y nada de eso necesita Node para funcionar.
# Así que esta imagen NO construye el sitio: solo lo sirve.
#
# El build se hace afuera, en la máquina de quien despliega:
#
#   SITE_URL=https://tudominio.com BASE_PATH=/ npm run build
#   docker build -t tiendaads .
#   docker run -d -p 8080:8080 --name tiendaads tiendaads
#
# En Git Bash sobre Windows hay que prefijar el build con MSYS_NO_PATHCONV=1,
# porque si no MSYS convierte el `/` de BASE_PATH en una ruta de Windows y rompe
# el canonical:
#
#   MSYS_NO_PATHCONV=1 SITE_URL=https://tudominio.com BASE_PATH=/ npm run build
#
# IMPORTANTE: Astro hornea SITE_URL y BASE_PATH en el HTML durante el build, no
# al arrancar el container. La imagen queda atada a UNA URL de publicación: para
# otro dominio o subdirectorio hay que volver a correr `npm run build` con esos
# valores y reconstruir la imagen. No se cambian con `docker run -e`.
#
# Lo mismo vale para PUBLIC_WEB3FORMS_KEY: se pasa como variable de entorno al
# `npm run build`, nunca se commitea ni se lee de un .env dentro de la imagen.
#
# ¿Por qué no se construye adentro del container? Se puede —multi-stage con
# node:24-alpine + `npm ci`, que era el diseño original— pero hoy `npm ci` falla
# por un peer dependency insatisfecho en el lockfile: @napi-rs/wasm-runtime, una
# dependencia OPCIONAL que arrastra sharp, exige @emnapi/runtime ^2.0.0-alpha.3 y
# el lockfile solo tiene un 1.11.3 anidado bajo @img/sharp-wasm32. No es la
# versión de Node (falla igual en 20 y en 24) ni la plataforma (todas las
# variantes de @img/sharp-* están en el lockfile, incluida linuxmusl-x64).
# Construir afuera evita el problema por completo y además deja la imagen sin
# Node y sin código fuente adentro. Si algún día se arregla el lockfile, volver
# al multi-stage es opcional, no necesario.

FROM nginx:alpine

# nginx.conf reemplaza por completo la config default de la imagen: define su
# propio `pid` y sus `*_temp_path` bajo /tmp para poder correr sin privilegios,
# gzip con los MIME types de este sitio, cache por ruta y el 404 real con su
# status 404. Ver los comentarios dentro del archivo.
COPY nginx.conf /etc/nginx/nginx.conf

# El default.conf de la imagen base no se referencia desde nuestro nginx.conf,
# pero se borra igual para no dejar config sin uso adentro de la imagen.
RUN rm -f /etc/nginx/conf.d/default.conf

# Lo único que entra a la imagen es el sitio construido. El .dockerignore excluye
# todo con `*` y solo deja pasar dist/ y nginx.conf, así que ni el código fuente
# ni los PDFs confidenciales del cliente en resources/ pueden llegar acá — no por
# una lista de exclusiones que haya que mantener, sino porque nada más está
# permitido.
COPY dist /usr/share/nginx/html

# ─── BLOQUE TEMPORAL — comparacion de versiones ──────────────────────────
# La version actual del sitio, compilada desde el commit
# 2840e0838825559ca15460a5dcd7867d6bcc4e04 con BASE_PATH=/v1/, para poder
# compararla contra la nueva durante la revision.
#
# Va por subdirectorio y no por query string ni por cookie: el HTML referencia
# sus assets sin el query string, y la cookie no entra en la clave de cache de
# Cloudflare, que esta delante. Con BASE_PATH cada version queda autocontenida.
#
# Mientras este bloque exista, `docker build` REQUIERE que dist-v1/ exista en
# el contexto: un COPY de un directorio ausente falla el build. El workflow lo
# genera; para construir a mano, ver la seccion "Como se desarma" del spec.
COPY dist-v1 /usr/share/nginx/html/v1
# ─── fin del bloque temporal ─────────────────────────────────────────────

# --- Usuario no-root ---
# nginx:alpine arranca como root para bindear el puerto 80 y recién ahí baja
# privilegios en los workers. Acá el proceso entero corre sin privilegios desde
# el arranque, así que el puerto tiene que ser > 1024 (8080) y el usuario nginx
# —ya creado en la imagen base, uid/gid 101— necesita poder leer los estáticos.
# El access.log y el error.log ya están symlinkeados a stdout/stderr por la
# imagen base, así que no hace falta tocar /var/log/nginx.
RUN chown -R nginx:nginx /usr/share/nginx/html \
    && chmod -R g+rX /usr/share/nginx/html

USER nginx

EXPOSE 8080

# Pide la home y falla si nginx no contesta 2xx/3xx. wget viene en la imagen base
# (busybox), no hace falta instalar nada.
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget --quiet --spider http://127.0.0.1:8080/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
