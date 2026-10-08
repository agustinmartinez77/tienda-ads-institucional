// Tres responsabilidades chicas sobre el <header data-nav> sticky:
//
// 1) Marcar con `aria-current="true"` el link (`[data-nav-link]`) de la
//    sección visible en viewport, vía IntersectionObserver.
// 2) Agregar `.nav--con-fondo` una vez que se scrollea más allá del tope
//    de la página (scrollY > 8), para sumar un `box-shadow` sutil —
//    realce decorativo, no una condición de legibilidad.
// 3) Agregar `.nav--sobre-hero` mientras el nav está en el tope de la
//    página (scrollY <= 8) Y el bloque azul profundo del Hero
//    (`.hero-superior`) está EFECTIVAMENTE detrás de la franja del nav
//    (ver `heroDetrasDelNav`, guarda agregada en la Task 15; con el layout
//    actual, nav sticky en flujo, esa condición nunca se cumple y el nav se
//    queda siempre en su estado sólido, que es el legible):
//    esa clase vuelve el fondo del nav transparente y cambia el logo a la
//    variante blanca (dos <span> en Nav.astro con las dos variantes de
//    `Logo`, nunca un recoloreo). Se agrega y se saca con el mismo umbral
//    y el mismo listener que `.nav--con-fondo` — son complementarios: el
//    nav está transparente en el tope y sólido con sombra apenas se
//    scrollea, nunca las dos cosas a la vez.
//
//    Ojo con la alternativa "obvia" de medir el alto real del Hero
//    (`.hero-superior`) y mantener la transparencia mientras el nav siga
//    superpuesto a ese bloque: se probó y se descartó — en anchos angostos
//    el titular envuelve a más líneas y el Hero se vuelve más alto que la
//    pantalla, así que sus propios botones (CTA) terminan scrolleando
//    justo por debajo del nav mientras todavía "sigue sobre el Hero", y
//    con el nav transparente esos botones quedan mezclados visualmente
//    con los enlaces del nav. El umbral fijo de scroll evita el problema
//    de raíz: la transparencia dura unos pocos píxeles de scroll, nunca
//    lo suficiente para que otro contenido del Hero llegue a la altura
//    del nav.
//
// El nav es sólido (off-white, logo a color) por default en el CSS de
// Nav.astro, SIN depender de ninguna clase — ese es el estado seguro.
// `.nav--sobre-hero` es un opt-in que este script agrega recién después
// de confirmar, leyendo el DOM, que el nav está realmente en el tope de
// una página con Hero. Si este script no llega a correr, tira una
// excepción, o la página no tiene un `.hero-superior` (otra estructura),
// esa clase nunca se agrega y el nav se queda sólido con el logo a color
// — legible sobre cualquier sección, nunca transparente con el logo
// blanco "colgado" por un fallo de JS. Hacer "transparente + logo blanco"
// el estado por defecto y que JS lo corrija recién al scrollear sería
// fallar cerrado; acá es al revés, el default ya es el seguro y JS solo
// puede sumar el estado transitorio sobre el Hero, nunca sacar el nav de
// su estado legible. Y sin marcado de sección activa los links siguen
// siendo <a href="#..."> que funcionan igual.
//
// Se importa una sola vez desde index.astro, junto a revelar.ts y
// contador.ts.

function iniciarEstadoDeScroll(nav: HTMLElement): void {
  const hero = document.querySelector<HTMLElement>('.hero-superior');

  // Guarda geométrica (hallazgo de la Task 15). `.nav--sobre-hero` vuelve el
  // nav transparente y pinta el logo y los enlaces de BLANCO: solo es legible
  // si el bloque azul profundo del Hero está realmente detrás de la franja
  // del nav. Comprobar que la página tiene un `.hero-superior` no alcanza —
  // hoy el nav es `position: sticky` y va EN FLUJO, así que ocupa sus propios
  // ~68px por ENCIMA del Hero y lo que queda detrás es el off-white del
  // <body>: blanco sobre #FBFAF8 mide 1.02:1, o sea el nav entero
  // (logo, cuatro enlaces y las líneas del hamburguesa) invisible en el
  // primer paint, en todos los anchos. Medido a 360 y a 1440.
  //
  // Esto NO es la geometría que el comentario de cabecera descarta: aquella
  // media hasta dónde llegaba el Hero para sostener la transparencia MIENTRAS
  // se scrollea. Acá el umbral fijo de 8px sigue mandando; esto solo agrega
  // la condición que faltaba — que el Hero efectivamente cubra la franja del
  // nav. Con el layout actual da falso siempre y el nav se queda en su estado
  // sólido, que es el legible. Si alguna vez el nav pasa a superponerse al
  // Hero (por ejemplo `position: fixed`, con el `pt-32/40/48` del Hero que ya
  // deja lugar para eso), esta guarda da verdadero sola y el efecto pedido en
  // la consigna original aparece sin tocar nada más.
  function heroDetrasDelNav(): boolean {
    if (!hero) return false;
    const franja = nav.getBoundingClientRect();
    const bloque = hero.getBoundingClientRect();
    return bloque.top <= franja.top + 1 && bloque.bottom >= franja.bottom - 1;
  }

  function actualizar(): void {
    const scrolleado = window.scrollY > 8;
    nav.classList.toggle('nav--con-fondo', scrolleado);
    nav.classList.toggle('nav--sobre-hero', !scrolleado && heroDetrasDelNav());
  }

  actualizar();
  window.addEventListener('scroll', actualizar, { passive: true });
}

function iniciarSeccionActiva(nav: HTMLElement): void {
  const enlaces = Array.from(
    nav.querySelectorAll<HTMLAnchorElement>('[data-nav-link]')
  );
  if (enlaces.length === 0 || !('IntersectionObserver' in window)) return;

  const pares = enlaces
    .map((enlace) => {
      const id = enlace.getAttribute('href')?.slice(1);
      const seccion = id ? document.getElementById(id) : null;
      return seccion ? { enlace, seccion } : null;
    })
    .filter((par): par is { enlace: HTMLAnchorElement; seccion: HTMLElement } => par !== null);

  if (pares.length === 0) return;

  // `rootMargin` reduce el viewport observado a una franja angosta cerca
  // del centro (entre 40% y 55% de la altura de la ventana). `threshold: 0`
  // dispara con que un solo píxel de la sección entre en esa franja — con
  // un threshold más alto (p. ej. 0.3) las secciones más altas que la
  // franja jamás llegan a acumular esa proporción de intersección y el
  // marcado de sección activa no dispara nunca. Es el patrón estándar de
  // scroll-spy: franja angosta + threshold 0, no franja + threshold alto.
  const observer = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        const par = pares.find((p) => p.seccion === entrada.target);
        if (!par) return;
        enlaces.forEach((enlace) => enlace.removeAttribute('aria-current'));
        par.enlace.setAttribute('aria-current', 'true');
      });
    },
    { threshold: 0, rootMargin: '-40% 0px -55% 0px' }
  );

  pares.forEach(({ seccion }) => observer.observe(seccion));
}

function iniciarNavActiva(): void {
  const nav = document.querySelector<HTMLElement>('[data-nav]');
  if (!nav) return;

  try {
    iniciarEstadoDeScroll(nav);
  } catch {
    // Deja el nav en su estado sólido por defecto (logo a color, sin
    // sombra extra): nunca queda transparente con el logo blanco sin que
    // este script haya confirmado que corresponde. Ver comentario de
    // cabecera.
  }

  try {
    iniciarSeccionActiva(nav);
  } catch {
    // Sin sección activa marcada: los links del nav siguen funcionando
    // como anclas normales, así que no hace falta ningún fallback más.
  }
}

try {
  iniciarNavActiva();
} catch {
  // Última red de contención: si ni el querySelector inicial llegó a
  // correr, no hacemos nada más — el nav salió del servidor como HTML
  // con links normales y su fondo sólido por defecto (logo a color), así
  // que sigue siendo 100% usable y legible.
}
