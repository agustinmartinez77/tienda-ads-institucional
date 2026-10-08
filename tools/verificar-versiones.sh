#!/usr/bin/env bash
# Verifica que las dos versiones se sirvan a la vez y no se pisen.
#
# Uso:  tools/verificar-versiones.sh http://localhost:8092 [CODIGO]
#
# El sitio esta detras del gate de acceso, asi que todas las peticiones van
# con la cookie. Si el gate ya se saco, el CODIGO no molesta.
#
# BLOQUE TEMPORAL: este harness se borra junto con el resto de la comparacion
# de versiones. Ver docs/superpowers/specs/2026-08-07-comparacion-versiones-design.md

set -uo pipefail

BASE="${1:?falta la URL base}"
CODIGO="${2:-BienTienda2026}"
COOKIE="tienda_acceso=${CODIGO}"

ok=0
fallos=0

verificar() {
  local descripcion="$1" esperado="$2" obtenido="$3"
  if [ "$esperado" = "$obtenido" ]; then
    echo "  OK    ${descripcion}"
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
# aislamiento no existe — que es todo el punto del diseño.
raiz_html="$(cuerpo "${BASE}/")"
v1_html="$(cuerpo "${BASE}/v1/")"

# Matcheo nativo de bash y NO `echo ... | grep -q`: grep -q corta apenas
# encuentra la primera coincidencia, eso cierra el pipe, echo se come un
# SIGPIPE y con `set -o pipefail` el estado del pipeline pasa a ser el fallo
# del echo aunque grep haya matcheado. Da un falso negativo — verificado en
# vivo contra un container donde el CSS de /v1/ SI se servia bien.
if [[ "$v1_html" == */v1/_astro/* ]]; then
  verificar "el HTML de /v1/ referencia /v1/_astro/" "si" "si"
else
  verificar "el HTML de /v1/ referencia /v1/_astro/" "si" "no"
fi

if [ "$raiz_html" = "$v1_html" ]; then
  verificar "las dos versiones sirven HTML distinto" "distinto" "identico"
else
  verificar "las dos versiones sirven HTML distinto" "distinto" "distinto"
fi

# Cada CSS referenciado por cada version tiene que existir de verdad. Este es
# el assert que atrapa el modo de fallo silencioso: si los assets se cruzan,
# el nombre hasheado no existe en la otra raiz y la pagina sale sin estilos.
for prefijo in "" "/v1"; do
  etiqueta="${prefijo:-/}"
  css="$(cuerpo "${BASE}${prefijo}/" | grep -o "${prefijo}/_astro/[^\"]*\.css" | head -1)"
  if [ -z "$css" ]; then
    verificar "se encontro un CSS enlazado en ${etiqueta}" "si" "no"
  else
    verificar "el CSS de ${etiqueta} existe (${css})" "200" "$(codigo_http "${BASE}${css}")"
  fi
done

# El gate tiene que seguir cubriendo /v1/: es una ruta nueva y no puede ser un
# agujero por el que salga el contenido sin codigo.
sin_cookie="$(curl -s -o /dev/null -w '%{http_code}' "${BASE}/v1/")"
verificar "/v1/ sin cookie NO entrega contenido" "302" "$sin_cookie"

echo
echo "${ok} OK, ${fallos} fallas"
[ "$fallos" -eq 0 ]
