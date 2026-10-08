// Focus trap del menú mobile de `Nav.astro`. Requisitos: `aria-expanded`/
// `aria-controls` en el disparador, `Escape` cierra, el foco queda atrapado
// adentro del panel mientras está abierto, y al cerrar el foco vuelve al
// botón hamburguesa. También bloquea el scroll de fondo sin animar ni
// desplazar layout (solo `overflow: hidden` en <html>, que no mueve el
// scroll — al sacarlo la página queda exactamente donde estaba).
//
// Fallar siempre hacia contenido navegable: si el nav, el botón o el panel
// no están en el DOM (detección de elementos, no solo de API del
// navegador — esta pieza no depende de ninguna API opcional), no se hace
// nada más. Si el propio wiring tira una excepción, el peor caso es que el
// botón hamburguesa quede inerte, pero el desktop nav ya tiene los mismos
// links como <a href="#..."> normales, y el CSS de `Nav.astro` (selector
// `html:not(.js)`) muestra esos mismos links en línea cuando este script
// nunca llega a correr — nunca queda contenido inalcanzable.
//
// Se importa una sola vez desde index.astro, junto a nav-activa.ts.

function iniciarMenuMovil(): void {
  const nav = document.querySelector<HTMLElement>('[data-nav]');
  const boton = nav?.querySelector<HTMLButtonElement>('[data-menu-boton]');
  const panel = nav?.querySelector<HTMLElement>('[data-menu-panel]');
  if (!nav || !boton || !panel) return;

  function elementosFocables(): HTMLElement[] {
    return Array.from(
      panel!.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
    );
  }

  function alTeclado(evento: KeyboardEvent): void {
    if (evento.key === 'Escape') {
      evento.preventDefault();
      cerrar();
      return;
    }
    if (evento.key !== 'Tab') return;

    const focables = elementosFocables();
    if (focables.length === 0) return;
    const primero = focables[0];
    const ultimo = focables[focables.length - 1];

    if (evento.shiftKey && document.activeElement === primero) {
      evento.preventDefault();
      ultimo.focus();
    } else if (!evento.shiftKey && document.activeElement === ultimo) {
      evento.preventDefault();
      primero.focus();
    }
  }

  function abrir(): void {
    panel!.hidden = false;
    boton!.setAttribute('aria-expanded', 'true');
    boton!.setAttribute('aria-label', 'Cerrar menú');
    document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', alTeclado);
    elementosFocables()[0]?.focus();
  }

  function cerrar(): void {
    panel!.hidden = true;
    boton!.setAttribute('aria-expanded', 'false');
    boton!.setAttribute('aria-label', 'Abrir menú');
    document.documentElement.style.overflow = '';
    document.removeEventListener('keydown', alTeclado);
    boton!.focus();
  }

  boton.addEventListener('click', () => {
    if (boton.getAttribute('aria-expanded') === 'true') {
      cerrar();
    } else {
      abrir();
    }
  });

  panel.querySelectorAll<HTMLElement>('[data-cerrar-menu]').forEach((el) => {
    el.addEventListener('click', () => cerrar());
  });
}

try {
  iniciarMenuMovil();
} catch {
  // Última red de contención: si el wiring de arriba tira una excepción,
  // no hacemos nada más. Ver comentario de cabecera — el hamburguesa
  // quedaría inerte, pero el resto del nav (links de escritorio, CTA, y en
  // mobile sin JS los mismos links mostrados en línea vía CSS) no depende
  // de este script para nada.
}
