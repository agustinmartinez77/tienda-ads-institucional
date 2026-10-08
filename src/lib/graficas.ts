// Tipo de serie compartido entre el frontmatter (SSR) de
// BarrasCategorias.astro y su <script> cliente: el toggle lee las series
// del `data-series` del contenedor, así que los dos lados del límite
// servidor/cliente tienen que estar de acuerdo en la forma del dato.
//
// Acá vivía además `etiquetaMixCategorias`, que armaba a mano el
// `aria-label` de un `role="img"`. Se fue junto con el SVG: la gráfica es
// HTML con texto real, así que el contenido accesible ya no se construye
// por separado ni hay que mantenerlo sincronizado desde el script.
export interface SerieCategorias {
  etiqueta: string;
  datos: { nombre: string; valor: number }[];
}
