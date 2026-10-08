// Anima al scroll los elementos marcados con [data-revelar].
//
// Usa un IntersectionObserver: cuando un elemento entra en pantalla se le
// agrega la clase `.visible` (que dispara la transición definida en
// Revelar.astro) y se deja de observar — la animación corre una sola vez,
// scrollear para arriba y para abajo no la reinicia.
//
// Con `prefers-reduced-motion: reduce` no se crea observer: todos los
// elementos se marcan `.visible` de entrada, sin animación.
//
// Fallar siempre hacia "visible": el marcador `html.js` de Base.astro se
// pone de forma incondicional en <head>, así que si este script no llega a
// correr bien (navegador sin IntersectionObserver, error inesperado), no
// hay red de contención en el CSS — quedaría todo con opacity:0 para
// siempre, peor que el caso sin JavaScript que el marcador existe para
// resolver. Por eso el feature-detection y el try/catch de acá abajo
// terminan siempre en "mostrar todo", nunca en "dejar oculto".
//
// Se importa una sola vez desde index.astro.

function marcarTodoVisible(elementos: NodeListOf<HTMLElement>): void {
  elementos.forEach((el) => el.classList.add('visible'));
}

// Fix del defecto documentado por la Task 11 (no parcheado ahí a propósito,
// por ser un componente compartido) y cerrado acá por la Task 13: un
// `<dialog>` sin `open` es `display:none` por hoja de estilos del
// navegador, así que cualquier `[data-revelar]` adentro nunca tiene caja,
// nunca intersecta, y el IntersectionObserver de `iniciarRevelar()` jamás le
// agrega `.visible` — quedaría invisible (o en su estado oculto de
// `Revelar.astro`) para siempre, incluso después de abrir el diálogo.
//
// La solución vive acá, no en el CSS de `Revelar.astro`: un
// `MutationObserver` por `<dialog>` que mira el atributo `open` y, apenas
// aparece, marca `.visible` a mano en cada `[data-revelar]` de adentro —
// mismo mecanismo de "marcar visible" que ya usa `marcarTodoVisible()`, sin
// depender de que el IntersectionObserver vuelva a evaluar la intersección
// en el momento exacto en que cambia el `display`. Es aditivo: no toca
// `Revelar.astro`, no cambia el comportamiento de ningún `[data-revelar]`
// que no esté dentro de un `<dialog>`, y hoy (Tasks 1-13) ningún `Revelar`
// vive dentro de los 27 diálogos del Media Kit, así que esto no cambia nada
// visible todavía — es una trampa resuelta para quien agregue el primero.
function marcarVisiblesEnDialogo(dialogo: HTMLElement): void {
  marcarTodoVisible(dialogo.querySelectorAll<HTMLElement>('[data-revelar]'));
}

function iniciarRevelarEnDialogos(): void {
  if (!('MutationObserver' in window)) return;

  const dialogos = document.querySelectorAll<HTMLElement>('dialog');
  dialogos.forEach((dialogo) => {
    try {
      // Si el diálogo ya nace abierto (poco común, pero posible), no hace
      // falta esperar ninguna mutación.
      if ((dialogo as HTMLDialogElement).open) marcarVisiblesEnDialogo(dialogo);

      const observer = new MutationObserver(() => {
        if ((dialogo as HTMLDialogElement).open) marcarVisiblesEnDialogo(dialogo);
      });
      observer.observe(dialogo, { attributes: true, attributeFilter: ['open'] });
    } catch {
      // Un diálogo que no se pudo observar se queda con el comportamiento
      // de antes de este fix (el IntersectionObserver de más abajo lo
      // sigue intentando igual); el resto de los diálogos no se ve afectado.
    }
  });
}

function iniciarRevelar(): void {
  const elementos = document.querySelectorAll<HTMLElement>('[data-revelar]');
  if (elementos.length === 0) return;

  const prefiereReducido = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  if (prefiereReducido || !('IntersectionObserver' in window)) {
    marcarTodoVisible(elementos);
    return;
  }

  try {
    const observer = new IntersectionObserver(
      (entradas, obs) => {
        entradas.forEach((entrada) => {
          if (!entrada.isIntersecting) return;
          entrada.target.classList.add('visible');
          obs.unobserve(entrada.target);
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -10% 0px' }
    );

    elementos.forEach((el) => observer.observe(el));
  } catch {
    // El navegador dijo soportar IntersectionObserver pero construirlo
    // falló igual: mostramos todo en vez de dejarlo oculto.
    marcarTodoVisible(elementos);
  }

  try {
    iniciarRevelarEnDialogos();
  } catch {
    // Sin el fix de diálogos, un `Revelar` dentro de un `<dialog>` vuelve al
    // defecto documentado (invisible hasta que algo más lo marque visible);
    // el resto de la página no se ve afectado.
  }
}

try {
  iniciarRevelar();
} catch {
  // Última red de contención ante cualquier error imprevisto (por ejemplo
  // si matchMedia también fallara). Nunca deja [data-revelar] oculto, y de
  // paso evita que un throw acá impida que contador.ts llegue a correr.
  marcarTodoVisible(document.querySelectorAll<HTMLElement>('[data-revelar]'));
}
