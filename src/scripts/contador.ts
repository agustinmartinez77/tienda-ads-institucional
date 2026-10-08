// Cuenta de 0 al valor final los elementos marcados con [data-contador],
// una sola vez, al entrar en pantalla.
//
// El HTML ya trae el valor final formateado (ver Cifra.astro): este script
// solo reescribe el número cuando arranca la animación, así que sin
// JavaScript el valor correcto queda visible igual y no hay salto de layout.
//
// Con `prefers-reduced-motion: reduce` no anima: escribe el valor final
// directo y sale.
//
// Se importa una sola vez desde index.astro.

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

// Duración entre 1200 y 1800 ms según la magnitud del valor: los números
// grandes cuentan un poco más despacio para que se lean los dígitos.
function calcularDuracion(valor: number): number {
  const magnitud = Math.abs(valor);
  if (magnitud >= 10_000_000) return 1800;
  if (magnitud >= 1_000_000) return 1600;
  if (magnitud >= 10_000) return 1400;
  return 1200;
}

function leerDatos(el: HTMLElement): { valor: number; decimales: number } {
  const valor = Number(el.dataset.valor ?? '0');
  const decimales = Number(el.dataset.decimales ?? '0');
  return { valor, decimales };
}

function crearFormateador(decimales: number): Intl.NumberFormat {
  return new Intl.NumberFormat('es-UY', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });
}

function animarContador(el: HTMLElement): void {
  const { valor, decimales } = leerDatos(el);
  const formateador = crearFormateador(decimales);
  const duracion = calcularDuracion(valor);
  const inicio = performance.now();

  function paso(ahora: number): void {
    const progreso = Math.min((ahora - inicio) / duracion, 1);
    const actual = valor * easeOutCubic(progreso);
    el.textContent = formateador.format(actual);
    if (progreso < 1) {
      requestAnimationFrame(paso);
    }
  }

  requestAnimationFrame(paso);
}

// Fallar siempre hacia el valor final: si este script no llega a correr
// bien (navegador sin IntersectionObserver, error inesperado), no hay red
// de contención aparte de esta — el span ya trae el valor final en el HTML
// (ver Cifra.astro), así que el fallback es simplemente no tocarlo o, si ya
// se llegó a resetear a "0" a mitad de un intento fallido, reescribirlo.
function escribirValoresFinales(elementos: NodeListOf<HTMLElement>): void {
  elementos.forEach((el) => {
    const { valor, decimales } = leerDatos(el);
    el.textContent = crearFormateador(decimales).format(valor);
  });
}

function iniciarContador(): void {
  const elementos = document.querySelectorAll<HTMLElement>('[data-contador]');
  if (elementos.length === 0) return;

  const prefiereReducido = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  if (prefiereReducido || !('IntersectionObserver' in window)) {
    escribirValoresFinales(elementos);
    return;
  }

  try {
    const observer = new IntersectionObserver(
      (entradas, obs) => {
        entradas.forEach((entrada) => {
          if (!entrada.isIntersecting) return;
          animarContador(entrada.target as HTMLElement);
          obs.unobserve(entrada.target);
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -10% 0px' }
    );

    elementos.forEach((el) => observer.observe(el));
  } catch {
    // El navegador dijo soportar IntersectionObserver pero construirlo
    // falló igual: escribimos el valor final en vez de dejar algo a medio
    // contar (o en 0).
    escribirValoresFinales(elementos);
  }
}

try {
  iniciarContador();
} catch {
  // Última red de contención ante cualquier error imprevisto. Este script
  // no depende de revelar.ts para nada, así que corre igual aunque el otro
  // haya fallado (y viceversa: revelar.ts ya no propaga throws hacia
  // afuera, así que tampoco tumba la evaluación de este módulo).
  escribirValoresFinales(document.querySelectorAll<HTMLElement>('[data-contador]'));
}
