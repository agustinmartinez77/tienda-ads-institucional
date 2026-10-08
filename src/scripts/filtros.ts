// Filtrado combinable del catálogo del Media Kit: canal + etapa de funnel,
// AND entre los dos criterios. Actúa sobre las tarjetas `[data-formato]`
// (TarjetaFormato.astro) y los botones `[data-filtro-canal]` /
// `[data-filtro-funnel]` (FiltrosMediaKit.astro).
//
// Fallo abierto (mismo patrón que nav-activa.ts y barras-categorias.ts):
// las 27 tarjetas ya salen del servidor visibles y sin `hidden` —
// TarjetaFormato.astro no oculta nada por su cuenta. Si este script no
// llega a correr, o tira una excepción en cualquier punto, el catálogo
// completo se queda visible y legible: el filtrado es una mejora
// progresiva, nunca una condición para ver el contenido. Todo el cuerpo
// del módulo queda envuelto en el try/catch final para que un throw acá
// nunca le impida correr a los scripts importados después desde
// index.astro.
//
// Estado en la URL: `?canal=` y `?funnel=` con los mismos valores que
// `data-valor` en los botones (los `Canal`/`EtapaFunnel` de tipos.ts, o
// vacío para "Todos"/"Todas"). Se lee al cargar y se escribe con
// `history.replaceState` — nunca `pushState` (filtrar no es una nueva
// entrada de historial de "atrás") ni una recarga — así que nunca hay
// salto de scroll: no se toca `location.hash` ni se navega a ningún lado,
// solo se reemplaza la URL visible.
//
// Se importa una sola vez desde index.astro, junto al resto de los
// scripts de comportamiento.

interface EstadoFiltro {
  canal: string;
  funnel: string;
}

// Bajo `prefers-reduced-motion: reduce` la duración de la transición CSS
// ya queda casi en cero (ver el `@media` de TarjetaFormato.astro), pero acá
// además se acorta la espera antes de aplicar `hidden` para no dejar una
// tarjeta "invisible pero todavía ocupando la grilla" más tiempo del que
// tarda en desaparecer visualmente.
function duracionTransicionMs(): number {
  try {
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return reducido ? 0 : 320;
  } catch {
    return 320;
  }
}

function leerEstadoInicial(): EstadoFiltro {
  const params = new URLSearchParams(window.location.search);
  return {
    canal: params.get('canal') ?? '',
    funnel: params.get('funnel') ?? '',
  };
}

function escribirEstadoEnUrl(estado: EstadoFiltro): void {
  const url = new URL(window.location.href);
  if (estado.canal) url.searchParams.set('canal', estado.canal);
  else url.searchParams.delete('canal');
  if (estado.funnel) url.searchParams.set('funnel', estado.funnel);
  else url.searchParams.delete('funnel');
  window.history.replaceState(null, '', url);
}

function actualizarBotones(botones: NodeListOf<HTMLButtonElement>, valorActivo: string): void {
  botones.forEach((boton) => {
    const activo = (boton.dataset.valor ?? '') === valorActivo;
    boton.setAttribute('aria-pressed', activo ? 'true' : 'false');
  });
}

// Handle del `setTimeout` de salida pendiente, por tarjeta. Un doble clic
// de filtro (ocultar y, antes de que termine la animación, volver a
// mostrar) es el caso normal, no uno contrived: sin este registro, el
// timeout de la primera ocultación queda huérfano, dispara igual a los
// `duracionMs` originales y termina ocultando una tarjeta que ya debería
// estar visible — con el contador (que lee el estado lógico, no el DOM)
// anunciando algo falso por `aria-live` mientras tanto. `WeakMap` porque
// las tarjetas ya viven en el DOM mientras dure la página: no hace falta
// (ni conviene) liberar la entrada a mano.
const salidasPendientes = new WeakMap<HTMLElement, number>();

function cancelarSalidaPendiente(tarjeta: HTMLElement): void {
  const timer = salidasPendientes.get(tarjeta);
  if (timer === undefined) return;
  window.clearTimeout(timer);
  salidasPendientes.delete(tarjeta);
}

function mostrarTarjeta(tarjeta: HTMLElement): void {
  // Si la tarjeta estaba a mitad de la animación de salida (todavía con
  // `hidden = false` pero ya en `--saliendo`), cancelar ese timeout es lo
  // que evita que dispare después y la oculte igual. Sacarle la clase acá
  // también la devuelve a un estado visible limpio en vez de dejarla
  // semi-transparente: sin esto quedaría con `--saliendo` y `--entrando` a
  // la vez, con la opacidad final indefinida entre las dos reglas.
  cancelarSalidaPendiente(tarjeta);
  tarjeta.classList.remove('tarjeta-formato--saliendo');
  tarjeta.hidden = false;
  tarjeta.classList.add('tarjeta-formato--entrando');
  // Fuerza el reflow para que el navegador registre el estado de partida
  // (opacidad 0, desplazado) antes de sacarle la clase en el siguiente
  // tick: sin esto, agregar y sacar la clase colapsan en una sola
  // actualización de estilos y no hay transición, solo un corte seco.
  void tarjeta.offsetWidth;
  tarjeta.classList.remove('tarjeta-formato--entrando');
}

function ocultarTarjeta(tarjeta: HTMLElement, duracionMs: number): void {
  // Cancela cualquier salida ya en curso antes de programar la nueva: sin
  // esto, dos ocultaciones seguidas (p. ej. un filtro que cambia dos veces
  // sin que la tarjeta llegue a mostrarse entremedio) dejarían dos timers
  // corriendo sobre la misma tarjeta.
  cancelarSalidaPendiente(tarjeta);
  tarjeta.classList.add('tarjeta-formato--saliendo');
  const timer = window.setTimeout(() => {
    tarjeta.hidden = true;
    tarjeta.classList.remove('tarjeta-formato--saliendo');
    salidasPendientes.delete(tarjeta);
  }, duracionMs);
  salidasPendientes.set(tarjeta, timer);
}

// `animar = false` se usa una sola vez, en la aplicación inicial del
// estado leído de la URL al cargar la página: ahí no hay "antes" que
// mostrar en transición, así que se fija el estado final de una sola vez.
function aplicarFiltro(
  tarjetas: HTMLElement[],
  estado: EstadoFiltro,
  contador: HTMLElement | null,
  mensajeVacio: HTMLElement | null,
  animar: boolean,
  duracionMs: number
): number {
  let visibles = 0;

  tarjetas.forEach((tarjeta) => {
    const canalTarjeta = tarjeta.dataset.canal ?? '';
    const etapas = (tarjeta.dataset.funnel ?? '').split(' ').filter(Boolean);
    const coincideCanal = estado.canal === '' || canalTarjeta === estado.canal;
    const coincideFunnel = estado.funnel === '' || etapas.includes(estado.funnel);
    const debeMostrarse = coincideCanal && coincideFunnel;

    if (debeMostrarse) visibles += 1;

    if (!animar) {
      cancelarSalidaPendiente(tarjeta);
      tarjeta.hidden = !debeMostrarse;
      tarjeta.classList.remove('tarjeta-formato--saliendo', 'tarjeta-formato--entrando');
      return;
    }

    // `tarjeta.hidden` solo pasa a `true` cuando termina el timeout de
    // `ocultarTarjeta` — mientras esa animación está en vuelo sigue en
    // `false`. Por eso el criterio real de "está a mitad de salida" es
    // `salidasPendientes.has(tarjeta)`, no `tarjeta.hidden`: si se mirara
    // solo `hidden`, una tarjeta que vuelve a coincidir con el filtro
    // mientras todavía se está yendo nunca dispararía `mostrarTarjeta`, y
    // el timeout viejo la ocultaría igual unos instantes después aunque
    // ya debiera estar visible.
    const enSalida = salidasPendientes.has(tarjeta);
    if (debeMostrarse && (tarjeta.hidden || enSalida)) mostrarTarjeta(tarjeta);
    else if (!debeMostrarse && !tarjeta.hidden && !enSalida) ocultarTarjeta(tarjeta, duracionMs);
  });

  if (contador) {
    contador.textContent =
      visibles === 1 ? '1 formato disponible' : `${visibles} formatos disponibles`;
  }

  if (mensajeVacio) mensajeVacio.hidden = visibles > 0;

  return visibles;
}

function iniciarFiltrosMediaKit(): void {
  const contenedorFiltros = document.querySelector<HTMLElement>('[data-filtros-mediakit]');
  const grilla = document.querySelector<HTMLElement>('[data-grilla-formatos]');
  if (!contenedorFiltros || !grilla) return;

  const tarjetas = Array.from(grilla.querySelectorAll<HTMLElement>('[data-formato]'));
  if (tarjetas.length === 0) return;

  const botonesCanal = contenedorFiltros.querySelectorAll<HTMLButtonElement>('[data-filtro-canal]');
  const botonesFunnel = contenedorFiltros.querySelectorAll<HTMLButtonElement>('[data-filtro-funnel]');
  const contador = contenedorFiltros.querySelector<HTMLElement>('[data-contador-formatos]');
  const mensajeVacio = document.querySelector<HTMLElement>('[data-mensaje-vacio]');
  const botonLimpiar = mensajeVacio?.querySelector<HTMLButtonElement>('[data-limpiar-filtros]') ?? null;
  const duracionMs = duracionTransicionMs();

  const estado = leerEstadoInicial();

  // Si la URL trae un valor que no corresponde a ningún botón conocido
  // (un query param inventado o de una versión vieja), se ignora ese
  // criterio (vuelve a "Todos"/"Todas") en vez de dejar el catálogo sin
  // ningún botón marcado como activo.
  const valoresCanal = new Set(Array.from(botonesCanal).map((b) => b.dataset.valor ?? ''));
  const valoresFunnel = new Set(Array.from(botonesFunnel).map((b) => b.dataset.valor ?? ''));
  if (!valoresCanal.has(estado.canal)) estado.canal = '';
  if (!valoresFunnel.has(estado.funnel)) estado.funnel = '';

  actualizarBotones(botonesCanal, estado.canal);
  actualizarBotones(botonesFunnel, estado.funnel);
  aplicarFiltro(tarjetas, estado, contador, mensajeVacio, false, duracionMs);

  function refiltrar(): void {
    actualizarBotones(botonesCanal, estado.canal);
    actualizarBotones(botonesFunnel, estado.funnel);
    aplicarFiltro(tarjetas, estado, contador, mensajeVacio, true, duracionMs);
    escribirEstadoEnUrl(estado);
  }

  botonesCanal.forEach((boton) => {
    boton.addEventListener('click', () => {
      estado.canal = boton.dataset.valor ?? '';
      refiltrar();
    });
  });

  botonesFunnel.forEach((boton) => {
    boton.addEventListener('click', () => {
      estado.funnel = boton.dataset.valor ?? '';
      refiltrar();
    });
  });

  botonLimpiar?.addEventListener('click', () => {
    estado.canal = '';
    estado.funnel = '';
    refiltrar();
  });
}

try {
  iniciarFiltrosMediaKit();
} catch {
  // Última red de contención: si algo de lo anterior tira una excepción,
  // el catálogo se queda tal como salió del servidor — las 27 tarjetas
  // visibles, contador en 27, sin filtro aplicado. Ver el comentario de
  // cabecera.
}
