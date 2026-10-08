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

# La URL completa, no solo el path: nginx por default arma el Location con
# su propio esquema y puerto de escucha (http y 8080) en vez de los que ve
# el cliente, y un chequeo que solo mirara el path daria verde con un
# redirect roto. Ver `absolute_redirect off` en nginx.conf.
igual    "1b. ...y redirige a /entrar/ en el mismo origen" \
         "$BASE/entrar/" "$(destino "$BASE/")"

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
