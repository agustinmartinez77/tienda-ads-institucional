// Abre y cierra el detalle de cada formato del Media Kit.
//
// Estructura que consume (la produce TarjetaFormato.astro): cada tarjeta es
// un `<li data-formato="id">` con un `<button data-abrir-detalle>` y, al
// lado, su propio `<dialog data-detalle="id">`.
//
// Lo hace el `<dialog>` nativo, no este script: trampa de foco, cierre con
// `Escape`, fondo inerte y top layer. Acá solo queda lo que la plataforma no
// da: abrir, bloquear el scroll del fondo, devolver el foco al botón de
// origen al cerrar, y el CTA.
//
// Fallo abierto (mismo patrón que nav-activa.ts y filtros.ts): las 27
// tarjetas salen del servidor visibles, legibles y filtrables, y un
// `<dialog>` sin `open` es invisible por la hoja de estilos del navegador. Si
// este script no llega a correr, si el navegador no soporta `showModal`, o si
// tira una excepción en cualquier punto, lo que se pierde es el panel de
// detalle — el catálogo sigue entero. Por eso el feature-detection de
// `showModal` corta antes de tocar el DOM, cada bloque va en su propio
// try/catch, y todo el cuerpo del módulo queda envuelto en el try/catch final
// para que un throw acá no impida correr a los scripts importados después
// desde index.astro.
//
// Contrato con la Task 13 (el formulario, ver precarga-contacto.ts): al
// hacer clic en "Consultar por este formato" se escribe el NOMBRE del
// formato en `sessionStorage` bajo la clave `formato-consultado`, se dispara
// el evento `formato-consultado` en `document`, y se navega a `#contacto`.
// `precarga-contacto.ts` lee la clave, precarga el textarea y la BORRA. Este
// script solo escribe y avisa: nunca borra la clave, y ni el nombre de la
// clave ni el del evento se cambian sin cambiar las dos puntas.
//
// El evento existe porque `window.location.hash = 'contacto'` es un no-op
// (sin `hashchange`) cuando el usuario ya está en `#contacto` — un segundo
// CTA, sobre un formato distinto, dejaría la clave escrita pero sin nada que
// la lea si solo se pudiera confiar en `hashchange` (fix ronda 1, Task 13).
//
// Se importa una sola vez desde index.astro, junto al resto de los scripts.

const CLAVE_FORMATO_CONSULTADO = 'formato-consultado';
const EVENTO_FORMATO_CONSULTADO = 'formato-consultado';
const CLASE_SIN_SCROLL = 'detalle-abierto';

// El botón que abrió el diálogo, para devolverle el foco al cerrar. Lo
// guardamos nosotros y lo devolvemos SIEMPRE desde el listener de `close`:
// ese evento es el único punto por el que pasan los tres caminos de cierre
// (`Escape` nativo, botón de cerrar, click en el backdrop), así que la lógica
// no se duplica ni depende de si el navegador dispara `close` de forma
// síncrona o en una tarea aparte.
let botonDeOrigen: HTMLElement | null = null;

// Única excepción: el CTA cierra el diálogo y salta a #contacto, y ahí el foco
// NO tiene que volver al catálogo. Se baja esta bandera antes de cerrar.
let devolverFocoAlCerrar = true;

function bloquearScrollDeFondo(bloquear: boolean): void {
  document.documentElement.classList.toggle(CLASE_SIN_SCROLL, bloquear);
}

function guardarFormatoConsultado(nombre: string): void {
  try {
    window.sessionStorage.setItem(CLAVE_FORMATO_CONSULTADO, nombre);
  } catch {
    // `sessionStorage` puede tirar (modo privado de Safari, cuota llena,
    // storage bloqueado por política). No es motivo para no navegar a
    // #contacto: el formulario simplemente arranca vacío.
  }
}

// Al pasar de ficha, el cierre de la anterior no debe devolver el foco
// ni desbloquear el fondo mientras la nueva ficha sigue abierta.
const cierresPorNavegacion = new WeakSet<HTMLDialogElement>();

function tarjetasNavegables(dialogo: HTMLDialogElement): HTMLElement[] {
  const panel = dialogo.closest<HTMLElement>('[data-mediakit-panel]');
  return Array.from(panel?.querySelectorAll<HTMLElement>('[data-formato]') ?? [])
    .filter((tarjeta) => !tarjeta.hidden && !tarjeta.classList.contains('tarjeta-formato--saliendo'));
}

function actualizarNavegacion(dialogo: HTMLDialogElement): void {
  const tarjetas = tarjetasNavegables(dialogo);
  const indice = tarjetas.findIndex((tarjeta) => tarjeta.contains(dialogo));
  const anterior = dialogo.querySelector<HTMLButtonElement>('[data-detalle-anterior]');
  const siguiente = dialogo.querySelector<HTMLButtonElement>('[data-detalle-siguiente]');
  if (anterior) anterior.disabled = indice <= 0;
  if (siguiente) siguiente.disabled = indice < 0 || indice >= tarjetas.length - 1;
  const posicion = dialogo.querySelector<HTMLElement>('[data-detalle-posicion]');
  if (posicion) posicion.textContent = `${indice + 1} / ${tarjetas.length}`;
}

let navegacionEnCurso = false;

async function cambiarFormato(dialogo: HTMLDialogElement, direccion: -1 | 1): Promise<void> {
  if (navegacionEnCurso || !dialogo.open) return;
  const tarjetas = tarjetasNavegables(dialogo);
  const indice = tarjetas.findIndex((tarjeta) => tarjeta.contains(dialogo));
  const tarjeta = tarjetas[indice + direccion];
  const destino = tarjeta?.querySelector<HTMLDialogElement>('[data-detalle]');
  const boton = tarjeta?.querySelector<HTMLElement>('[data-abrir-detalle]');
  if (!destino || !boton || !tarjeta) return;
  const salida = dialogo.querySelector<HTMLElement>('.detalle-caja');
  const entrada = destino.querySelector<HTMLElement>('.detalle-caja');
  const animar = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  navegacionEnCurso = true;
  try {
    if (animar && salida) {
      await salida.animate([
        { transform: 'translateX(0) scale(1)', opacity: 1 },
        { transform: `translateX(${-direccion * 64}px) scale(.985)`, opacity: 0 },
      ], { duration: 200, easing: 'cubic-bezier(.4, 0, 1, 1)' }).finished;
    }
    // Escape o cerrar durante la salida cancela el cambio pendiente.
    if (!dialogo.open) return;
    cierresPorNavegacion.add(dialogo);
    dialogo.close();
    abrir(destino, boton, tarjeta);
    destino.querySelector<HTMLElement>('.detalle-scroll')?.scrollTo({ top: 0 });
    const flecha = destino.querySelector<HTMLButtonElement>(direccion === 1 ? '[data-detalle-siguiente]' : '[data-detalle-anterior]');
    if (flecha && !flecha.disabled) flecha.focus({ preventScroll: true });
    if (animar && entrada) {
      await entrada.animate([
        { transform: `translateX(${direccion * 64}px) scale(.985)`, opacity: 0 },
        { transform: 'translateX(0) scale(1)', opacity: 1 },
      ], { duration: 300, easing: 'cubic-bezier(.16, 1, .3, 1)' }).finished;
    }
  } catch {
    // Cancelar una animación al cerrar no impide volver a usar el catálogo.
  } finally {
    navegacionEnCurso = false;
  }
}

function abrir(dialogo: HTMLDialogElement, boton: HTMLElement, tarjeta: HTMLElement): void {
  // Guardia belt-and-braces (fix ronda 1, Task 11): `pointer-events: none`
  // en la tarjeta saliente (TarjetaFormato.astro) ya debería hacer esto
  // inalcanzable con mouse/touch reales, pero esta comprobación no depende
  // de ese CSS. Sin ella: `filtros.ts` programa `tarjeta.hidden = true` en
  // un `setTimeout` de 320ms cuando la tarjeta deja de matchear el filtro; si
  // ese timeout todavía está en vuelo y este botón se llega a clickear,
  // `showModal()` abre el diálogo y el timeout pendiente igual le pone
  // `hidden` al `<li>` un instante después — `display: none` en un ancestro
  // saca al `<dialog>` modal del top layer SIN cerrarlo (sigue `:modal`, el
  // documento sigue inerte), y la página queda congelada, recuperable solo
  // con `Escape`. Fail-closed. Reproducido con clicks reales antes y
  // después de este guard.
  if (tarjeta.hidden || tarjeta.classList.contains('tarjeta-formato--saliendo')) return;
  botonDeOrigen = boton;
  devolverFocoAlCerrar = true;
  actualizarNavegacion(dialogo);
  dialogo.showModal();
  bloquearScrollDeFondo(true);
}

function conectarSelectorMockup(dialogo: HTMLDialogElement): void {
  const selector = dialogo.querySelector<HTMLElement>('[data-mockup-selector]');
  const versiones = dialogo.querySelector<HTMLElement>('[data-mockup-versiones]');
  if (!selector || !versiones) return;

  const botones = selector.querySelectorAll<HTMLButtonElement>('[data-mockup-vista]');
  const paneles = versiones.querySelectorAll<HTMLElement>('[data-mockup-panel]');

  const aplicarVista = (vista: 'web' | 'mobile') => {
    botones.forEach((boton) => {
      boton.setAttribute('aria-pressed', boton.dataset.mockupVista === vista ? 'true' : 'false');
    });

    paneles.forEach((panel) => {
      panel.hidden = panel.dataset.mockupPanel !== vista;
    });
  };

  // Desktop abre en versión web; mobile abre en versión mobile.
  aplicarVista(window.matchMedia('(min-width: 860px)').matches ? 'web' : 'mobile');

  botones.forEach((boton) => {
    boton.addEventListener('click', () => {
      const vista = boton.dataset.mockupVista;
      if (vista === 'web' || vista === 'mobile') aplicarVista(vista);
    });
  });
}

function conectarGestoCierre(dialogo: HTMLDialogElement): void {
  const caja = dialogo.querySelector<HTMLElement>('.detalle-scroll');
  if (!caja) return;

  let inicioX = 0;
  let inicioY = 0;
  let desdeArriba = false;
  let desdeAbajo = false;

  caja.addEventListener('touchstart', (evento) => {
    if (evento.touches.length !== 1) return;
    const toque = evento.touches[0];
    inicioX = toque.clientX;
    inicioY = toque.clientY;

    const maxScroll = Math.max(0, caja.scrollHeight - caja.clientHeight);
    desdeArriba = caja.scrollTop <= 2;
    desdeAbajo = caja.scrollTop >= maxScroll - 2;
  }, { passive: true });

  caja.addEventListener('touchend', (evento) => {
    if (!window.matchMedia('(max-width: 859px) and (pointer: coarse)').matches) return;
    const toque = evento.changedTouches[0];
    if (!toque) return;

    const deltaX = toque.clientX - inicioX;
    const deltaY = toque.clientY - inicioY;

    // Solo cuenta como gesto de cierre si fue claramente vertical.
    if (Math.abs(deltaY) < 120 || Math.abs(deltaY) <= Math.abs(deltaX) * 1.25) return;

    // En el borde superior: arrastrar hacia abajo cierra.
    if (desdeArriba && deltaY > 0) {
      dialogo.close();
      return;
    }

    // En el borde inferior: arrastrar hacia arriba cierra.
    if (desdeAbajo && deltaY < 0) {
      dialogo.close();
    }
  }, { passive: true });
}

function conectarTarjeta(tarjeta: HTMLElement): void {
  const id = tarjeta.dataset.formato;
  const boton = tarjeta.querySelector<HTMLElement>('[data-abrir-detalle]');
  const dialogo = tarjeta.querySelector<HTMLDialogElement>(`[data-detalle="${id}"]`);
  if (!boton || !dialogo) return;

  conectarSelectorMockup(dialogo);
  conectarGestoCierre(dialogo);
  dialogo.querySelector<HTMLButtonElement>('[data-detalle-anterior]')?.addEventListener('click', () => cambiarFormato(dialogo, -1));
  dialogo.querySelector<HTMLButtonElement>('[data-detalle-siguiente]')?.addEventListener('click', () => cambiarFormato(dialogo, 1));
  boton.addEventListener('click', () => abrir(dialogo, boton, tarjeta));

  // `close` cubre los tres caminos, incluido el `Escape` nativo, que no pasa
  // por ningún listener nuestro: acá se destapa el scroll del fondo una sola
  // vez y sin duplicar lógica.
  dialogo.addEventListener('close', () => {
    dialogo.querySelector<HTMLElement>('.detalle-caja')?.getAnimations().forEach((animacion) => animacion.cancel());
    if (cierresPorNavegacion.has(dialogo)) {
      cierresPorNavegacion.delete(dialogo);
      return;
    }
    bloquearScrollDeFondo(false);
    if (devolverFocoAlCerrar) botonDeOrigen?.focus();
    botonDeOrigen = null;
    devolverFocoAlCerrar = true;
  });

  dialogo.querySelector<HTMLElement>('[data-cerrar-detalle]')?.addEventListener('click', () => {
    dialogo.close();
  });

  dialogo.addEventListener('click', (evento) => {
    // Click en el backdrop: el evento llega con `target === dialogo` porque el
    // contenido vive en un `<div>` interno, así que un click sobre el panel
    // nunca matchea esta condición.
    if (evento.target === dialogo) {
      dialogo.close();
      return;
    }

    // CTA. El `data-` vive en un `<span>` que envuelve al `<Boton>` (ver el
    // comentario de DetalleFormato.astro), así que se resuelve con `closest`.
    const objetivo = evento.target as Element | null;
    const disparador = objetivo?.closest<HTMLElement>('[data-consultar-formato]');
    if (!disparador) return;

    const nombre = disparador.dataset.consultarFormato ?? '';
    if (nombre) {
      guardarFormatoConsultado(nombre);
      try {
        // Sincrónico, antes del salto de hash: cubre el caso en que el hash
        // ya es `#contacto` y por lo tanto no va a disparar `hashchange` más
        // abajo (ver el comentario de cabecera).
        //
        // Va en su propio try/catch por la misma razón que `sessionStorage`
        // acá arriba (Task 15): esta línea era la única del handler sin red,
        // y lo que sigue —`dialogo.close()`, destapar el scroll y el salto a
        // #contacto— es justamente lo que el usuario pidió al hacer clic. Un
        // throw acá dejaría el diálogo abierto y sin navegar: fallo cerrado,
        // peor que no haber tenido el aviso.
        //
        // Precisión medida, para no dejar el comentario mintiendo: una
        // excepción DENTRO de un listener no llega hasta acá. El DOM manda
        // reportarla al manejador global de errores, no relanzarla, así que
        // `dispatchEvent` no tira por culpa de un listener roto (verificado
        // en Chrome contra `document` y contra un `EventTarget` pelado). Lo
        // que este catch cubre es el propio `new CustomEvent(...)` — soporte
        // universal, riesgo remotísimo — y cualquier cosa que un polyfill o
        // un parche de terceros meta en el medio. Defensa en profundidad y
        // consistencia con el resto del archivo, no un bug reproducible.
        //
        // De todas formas nada crítico depende del aviso: la clave ya quedó
        // escrita en `sessionStorage` y `hashchange` la levanta igual en el
        // camino normal (el evento solo hace falta cuando el hash YA es
        // `#contacto`).
        document.dispatchEvent(new CustomEvent(EVENTO_FORMATO_CONSULTADO));
      } catch {
        // Ver arriba: cerrar y navegar importa más que el aviso.
      }
    }

    // El foco no vuelve al catálogo: el usuario está yendo al formulario.
    devolverFocoAlCerrar = false;
    dialogo.close();
    // Destapar el scroll acá y no solo en el listener de `close` es
    // deliberado: ese evento puede llegar en una tarea posterior, y con
    // `<html>` todavía en `overflow: hidden` el salto a #contacto no
    // scrollearía a ningún lado.
    bloquearScrollDeFondo(false);
    window.location.hash = 'contacto';
  });
}

function iniciarDetalleFormato(): void {
  // Feature-detection antes de tocar nada: sin `showModal` no hay trampa de
  // foco ni fondo inerte, y un diálogo abierto a mano sería peor que no
  // tenerlo. Mejor dejar el catálogo tal como salió del servidor.
  if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;

  const tarjetas = document.querySelectorAll<HTMLElement>('[data-mediakit-tabs] [data-formato]');
  tarjetas.forEach((tarjeta) => {
    try {
      conectarTarjeta(tarjeta);
    } catch {
      // Una tarjeta que no se pudo conectar deja de abrir su detalle; las
      // otras 26 siguen funcionando.
    }
  });
}

try {
  iniciarDetalleFormato();
} catch {
  // Última red de contención: el catálogo se queda tal como salió del
  // servidor — 27 tarjetas visibles y filtrables, sin panel de detalle. Ver
  // el comentario de cabecera.
}
