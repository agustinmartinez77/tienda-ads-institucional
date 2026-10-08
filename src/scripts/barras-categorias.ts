// Toggle de canal (eCommerce / In-store, o cualquier `series` de dos o más)
// de BarrasCategorias.astro: hace transicionar las barras de una serie a
// otra y mantiene sincronizados los nombres, los valores y el
// `aria-pressed` de los botones.
//
// Ya no hay que sincronizar a mano ningún texto accesible aparte. La
// gráfica dejó de ser un <svg> con `role="img"` + `aria-label` y una lista
// `visualmente-oculto` en paralelo (ver el comentario de cabecera del
// componente): ahora las etiquetas y los porcentajes son texto real y
// visible, así que actualizar `[data-nombre]` y `[data-valor]` actualiza
// de una lo que ve el ojo y lo que lee el lector de pantalla.
//
// Selector genérico multi-instancia: [data-barras-categorias]. Antes vivía
// como <script> inline dentro del propio componente; se movió acá para
// seguir el mismo patrón que el resto de los scripts del sitio (ver
// contador.ts, revelar.ts, nav-activa.ts, menu-movil.ts): reusable,
// importado una sola vez desde index.astro.
//
// Fallo abierto: sin este script, la primera serie ya viene completa y
// dibujada en el HTML (ver el frontmatter del componente) — el toggle
// simplemente no hace nada, no hay contenido roto, solo la interacción de
// más ausente. Cada instancia se inicializa dentro de su propio try/catch
// para que un fallo en una gráfica no tumbe las demás, y todo el módulo
// queda envuelto en un try/catch final para que un throw acá nunca impida
// que los scripts importados después terminen de correr.
//
// Se importa una sola vez desde index.astro, junto a revelar.ts,
// contador.ts, nav-activa.ts y menu-movil.ts.

import type { SerieCategorias } from '../lib/graficas';

function leerSeries(cont: HTMLElement): SerieCategorias[] {
  try {
    return JSON.parse(cont.dataset.series ?? '[]');
  } catch {
    return [];
  }
}

function iniciarInstancia(cont: HTMLElement): void {
  const series = leerSeries(cont);
  if (series.length < 2) return;

  const botones = cont.querySelectorAll<HTMLButtonElement>('[data-serie-boton]');
  const barras = cont.querySelectorAll<HTMLElement>('[data-barra]');
  const nombres = cont.querySelectorAll<HTMLElement>('[data-nombre]');
  const valores = cont.querySelectorAll<HTMLElement>('[data-valor]');

  function pintar(indice: number): void {
    const serie = series[indice];
    barras.forEach((barra, i) => {
      const dato = serie.datos[i];
      barra.style.transitionDelay = '0s';
      barra.style.setProperty('--pct', String(dato ? dato.valor / 100 : 0));
    });
    nombres.forEach((el, i) => {
      el.textContent = serie.datos[i]?.nombre ?? '';
    });
    valores.forEach((el, i) => {
      el.textContent = serie.datos[i] ? `${serie.datos[i].valor}%` : '';
    });
    botones.forEach((btn, i) => btn.setAttribute('aria-pressed', i === indice ? 'true' : 'false'));
  }

  botones.forEach((btn, i) => btn.addEventListener('click', () => pintar(i)));
}

function iniciarBarrasCategorias(): void {
  const contenedores = document.querySelectorAll<HTMLElement>('[data-barras-categorias]');
  contenedores.forEach((cont) => {
    try {
      iniciarInstancia(cont);
    } catch {
      // Esta instancia se queda con la primera serie ya dibujada, sin
      // toggle funcional; las demás instancias en la página siguen
      // intentando inicializarse igual.
    }
  });
}

try {
  iniciarBarrasCategorias();
} catch {
  // Última red de contención: si ni el querySelectorAll inicial llegó a
  // correr, no hacemos nada más — cada gráfica ya salió del servidor con
  // su primera serie completa y dibujada (ver el fallo abierto de
  // BarrasCategorias.astro).
}
