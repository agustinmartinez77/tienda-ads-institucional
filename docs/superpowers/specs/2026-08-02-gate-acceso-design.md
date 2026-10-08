# Gate de acceso por código para el sitio en dominio de desarrollo

Fecha: 2026-08-02
Estado: aprobado, pendiente de implementar

## Problema

El sitio está publicado en `https://tiendaads.imasdev.com`, un dominio de desarrollo, y todavía no
tiene el visto bueno del cliente. Hasta entonces no debería ser indexado por buscadores ni raspado
por scrapers.

**Por qué la solución intuitiva no sirve.** El reflejo es una página de login "trucha": un formulario
que compara el código en JavaScript y muestra u oculta el contenido. Eso no cumple el objetivo. El
sitio es estático: el HTML completo se manda a cualquiera que lo pida, y esconderlo con JS pasa
*después* de que ya viajó. Medido sobre el sitio publicado: `curl https://tiendaads.imasdev.com/`
devuelve 392.229 bytes sin ejecutar una línea de JavaScript. Un scraper con `curl` se lleva todo, y
los buscadores indexan el HTML crudo además de renderizar.

Contra los dos actores que motivan el pedido —indexadores y scrapers— un gate client-side no protege
nada. Solo frena a un humano curioso con un navegador.

La decisión tiene que tomarse en el servidor, antes de mandar el contenido.

## Objetivo

1. Que el contenido del sitio no salga del servidor sin el código.
2. Que el sitio no aparezca en buscadores.

## No objetivos

- **Seguridad.** Esto es ofuscación deliberada, no control de acceso. Ver "Límites conocidos".
- Autenticación por usuario, sesiones, roles o auditoría.
- Cambiar cómo se despliega el sitio, o tocar el proxy compartido `ai-dev-proxy`.

## Diseño

### Dónde vive

Todo dentro del container del sitio: el `nginx.conf` de este repo más una página Astro nueva. El gate
viaja con la imagen. No se toca el proxy compartido — no hay una segunda pieza de infraestructura que
mantener, y no se pone en riesgo a las otras 19 apps del droplet.

### El gate en nginx

```nginx
map $cookie_tienda_acceso $acceso_ok {
    default          0;
    "BienTienda2026" 1;
}
```

- Cualquier ruta sin cookie válida responde `302` hacia `/entrar/`. El HTML del sitio nunca sale.
- `/entrar/` y `/robots.txt` son las únicas rutas abiertas.
- `/entrar/` **con** cookie válida rebota a `/`. Esto resuelve el caso de quien entra directo a la
  página de acceso ya estando autorizado, y es lo que hace que la detección de error de la página
  (ver abajo) no dé un falso positivo.

`if` dentro de un `location` es un patrón desaconsejado en nginx en general, pero `return` es uno de
los dos usos documentados como seguros (el otro es `rewrite ... last`). Acá se usa solo para
`return 302`.

### La página `/entrar/`

Página Astro nueva: `src/pages/entrar.astro`. Con `build.format` en su default (`directory`), Astro
genera `dist/entrar/index.html`, que es la ruta que espera nginx.

Su script hace **una sola cosa**: guarda en la cookie `tienda_acceso` lo que la persona escribió, sin
compararlo con nada, y recarga. La comparación la hace nginx del lado del servidor.

La consecuencia es el punto central del diseño: **el código no está en el HTML, ni en el JS, ni en
ningún archivo que reciba el navegador.** Vive solo en el `nginx.conf` de adentro de la imagen. Un
scraper que lea el fuente de la página de acceso no obtiene nada aprovechable.

**Detección de código incorrecto sin estado extra:** si la página carga y existe una cookie
`tienda_acceso`, es necesariamente porque nginx la rechazó y devolvió acá — el caso de la cookie
válida ya fue interceptado por el rebote a `/`. Entonces la página muestra el error y borra la
cookie. Sin query params, sin sessionStorage, sin backend.

**Autocontenida:** estilos inline, isotipo en SVG inline, tipografía del sistema. Así la allowlist de
nginx es exactamente una ruta y no se filtra ningún asset. Se descartó usar las fuentes de la marca
en esta pantalla: obligaría a destrabar los `.woff2` en nginx, y no vale la pena para una pantalla
temporal.

**Cookie:** `path=/`, `max-age` de 30 días, `SameSite=Lax`, y `Secure` **condicional al protocolo**.
Lo último no es un detalle: si se pusiera `Secure` siempre, el navegador descartaría la cookie en
`http://localhost` y sería imposible probar el gate contra el container local.

No lleva `HttpOnly`, porque la escribe JavaScript.

El valor se recorta con `trim()` antes de guardarlo: el `map` de nginx compara la cadena exacta, y un
espacio pegado al pegar el código desde un mail daría "código incorrecto" sin ninguna pista de por
qué.

### Que no aparezca en buscadores

- Header `X-Robots-Tag: noindex, nofollow` en todas las respuestas. Va con el parámetro `always`, sin
  el cual nginx lo omite en silencio en respuestas que no sean 2xx/3xx — el mismo detalle que ya está
  documentado en `nginx.conf` para el `Cache-Control` del 404.
- `robots.txt` con `Disallow: /`, servido **directamente por nginx** con un `return`. Se elige esto en
  vez de tocar `src/pages/robots.txt.ts` porque ese endpoint tiene la lógica del deploy definitivo
  (resuelve el sitemap contra `site` + `base`) y no conviene ensuciarlo con algo temporal.
- `/entrar/` se excluye del sitemap con el `filter` de `@astrojs/sitemap`.

En la práctica el header es redundante —los bots reciben un 302, no contenido— pero cubre a `/entrar/`
y al propio `robots.txt`, que sí son alcanzables.

## Límites conocidos

Dicho explícitamente para que nadie confunde esto con seguridad:

- El código se comparte por mail y se filtra. Es su propósito.
- La cookie **es** el secreto, en texto plano. Quien la tenga entra, y puede pasársela a otro.
- No hay rate limiting: se puede probar códigos sin límite.
- No se le puede revocar el acceso a una persona en particular; solo cambiar el código para todos, lo
  que implica reconstruir la imagen y redesplegar.
- El código queda commiteado en git. Aceptado: el repo es privado, el código está pensado para
  compartirse con el cliente, y lo que protege es un dominio de desarrollo, no datos sensibles.

Contra indexadores y scrapers —el objetivo real— funciona. Contra alguien que quiera entrar, no.

## Criterios de aceptación

Verificables con `curl`, contra el container local y contra el sitio publicado:

| # | Comprobación | Esperado |
|---|---|---|
| 1 | `GET /` sin cookie | `302` hacia `/entrar/` |
| 2 | Cuerpo de `GET /` sin cookie | No contiene copy del sitio |
| 3 | `GET /` con `Cookie: tienda_acceso=BienTienda2026` | `200` con el sitio |
| 4 | `GET /` con cookie incorrecta | `302` hacia `/entrar/` |
| 5 | `GET /entrar/` sin cookie | `200` |
| 6 | Cuerpo de `GET /entrar/` | **No** contiene la cadena `BienTienda2026` |
| 7 | `GET /entrar/` con cookie válida | `302` hacia `/` |
| 8 | `GET /robots.txt` | `200` con `Disallow: /` |
| 9 | Cualquier respuesta | Header `X-Robots-Tag: noindex, nofollow` |
| 10 | `GET /sitemap-index.xml` sin cookie | `302` (queda detrás del gate) |

Se implementan en `tools/verificar-gate.sh`, parametrizado por URL base.

Además, el gate no debe romper lo que ya funciona: 19/19 tests, `astro check` en 0/0/0, build limpio,
y con la cookie puesta el sitio se comporta igual que hoy (404 con status 404 real, cache headers,
gzip).

## Archivos

| Archivo | Cambio |
|---|---|
| `nginx.conf` | `map` del código, gate en los `location`, `/entrar/`, `robots.txt`, `X-Robots-Tag` |
| `src/pages/entrar.astro` | Nueva. Página de acceso autocontenida |
| `astro.config.mjs` | `filter` en la integración de sitemap para excluir `/entrar/` |
| `tools/verificar-gate.sh` | Nuevo. Las 10 aserciones de arriba |
| `README.md` | Sección explicando el gate, cómo se saca y por qué existe |

## Cómo se saca el día que el sitio salga al dominio real

El bloque en `nginx.conf` va marcado con comentarios de apertura y cierre para que se borre de una
pieza. Sacarlo implica: borrar ese bloque, borrar `src/pages/entrar.astro`, revertir el `filter` del
sitemap, y dejar que `src/pages/robots.txt.ts` vuelva a mandar (ya está escrito para el caso real, no
hay que tocarlo). `tools/verificar-gate.sh` se borra también.

Queda anotado en el README para que no sobreviva por olvido a la salida a producción.
