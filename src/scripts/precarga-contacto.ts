// Precarga del textarea de contacto desde el Media Kit: al consultar un
// formato desde su detalle (Task 11, ver detalle-formato.ts) se guarda el
// nombre en `sessionStorage` y se navega a `#contacto`. Este módulo lee esa
// clave, precarga el textarea con "Me interesa el formato {nombre}." y la
// borra para que no reaparezca en una visita posterior.
//
// Separado de formulario.ts (fix ronda 1, Task 13) porque esta lógica no
// comparte estado con la validación ni con el envío más allá de una
// referencia al `<form>` — mismo criterio que separó CampoFormulario.astro
// de FormularioContacto.astro. Se importa una sola vez desde index.astro,
// junto al resto de los scripts.
//
// Contrato con detalle-formato.ts (Task 11 → Task 13): ese script escribe
// `sessionStorage['formato-consultado']` y dispara el evento
// `formato-consultado` en `document`; nunca borra la clave. Acá es al revés:
// se lee, se borra, y se reacciona al evento. Si el nombre de la clave o del
// evento cambia hay que cambiar las dos puntas.
//
// Por qué el evento y no alcanza con `hashchange`: el CTA de un formato
// navega con `window.location.hash = 'contacto'`. Si el usuario ya está en
// `#contacto` (llegó por el nav, o por un CTA anterior sobre otro formato)
// esa asignación es un no-op — los navegadores NO disparan `hashchange`
// cuando el hash asignado es igual al actual — así que un segundo CTA
// quedaría con la clave escrita en `sessionStorage` pero sin que nada la
// lea. El evento cubre exactamente ese caso; `hashchange` se sigue
// escuchando porque cubre la primera llegada real (hash vacío → #contacto),
// sin depender de en qué orden `index.astro` importe los scripts.
//
// Fallo abierto (mismo patrón que el resto): si este script no corre, el
// textarea del formulario simplemente arranca vacío — el formulario sigue
// siendo visible y usable, solo sin el copy precargado.

// Ver el comentario equivalente en formulario.ts: `export {}` evita que
// `CLAVE_FORMATO_CONSULTADO` choque con la constante del mismo nombre en
// detalle-formato.ts (ese archivo, sin `import`/`export` propio, vive en el
// ámbito global). No cambia nada en tiempo de ejecución.
export {};

const CLAVE_FORMATO_CONSULTADO = 'formato-consultado';
const EVENTO_FORMATO_CONSULTADO = 'formato-consultado';

// Último texto que este módulo escribió en el textarea. Sirve para
// distinguir "el usuario no tocó nada desde la última precarga" (se puede
// pisar sin culpa) de "el usuario ya escribió algo propio" (no se pisa, ver
// el comentario de diseño en `precargar()`).
let ultimoTextoPrecargado: string | null = null;

interface ElementosPrecarga {
  form: HTMLFormElement;
  resultado: HTMLElement | null;
  textarea: HTMLTextAreaElement;
}

function ubicarElementos(): ElementosPrecarga | null {
  const contenedor = document.querySelector<HTMLElement>('[data-formulario-contacto]');
  const form = contenedor?.querySelector<HTMLFormElement>('[data-form-contacto]') ?? null;
  if (!form) return null;

  const campo = form.elements.namedItem('comentario') ?? null;
  if (!(campo instanceof HTMLTextAreaElement)) return null;

  const resultado = contenedor?.querySelector<HTMLElement>('[data-resultado-envio]') ?? null;
  return { form, resultado, textarea: campo };
}

// Decisión de diseño (fix ronda 1, Task 13): ¿qué hacer si la precarga
// dispara con el usuario a mitad de escribir su propio mensaje?
//
// Se eligió PISAR el textarea solo cuando está vacío o cuando su valor es
// exactamente el último texto que precargó este mismo módulo (nada cambió
// desde la última precarga), y SALTEAR la precarga —dejando el textarea
// intacto— en cualquier otro caso.
//
// Se descartó "agregar" (append) el nuevo texto al final: no hay una
// posición de inserción correcta (¿antes o después del cursor? ¿en su
// propia línea?, ¿con qué separador?) y el resultado sería una oración
// ajena pegada a la mitad de lo que el usuario venía escribiendo — más
// confuso que útil, y con el mismo riesgo de interrumpir una idea a medio
// terminar. Se descartó pisar siempre porque destruiría en silencio texto
// real del usuario, el peor resultado posible en un formulario de contacto.
// Salteando: en el peor caso el usuario no ve el nombre del segundo formato
// reflejado en el textarea (no hay pérdida de datos ni mezcla de dos
// intenciones en una sola frase); lo que sí llegó a escribir se conserva
// siempre, y la clave se borra igual, así que un CTA posterior sobre el
// mismo formato la vuelve a ofrecer de cero.
function precargar(): void {
  const el = ubicarElementos();
  if (!el) return;

  try {
    const nombreFormato = window.sessionStorage.getItem(CLAVE_FORMATO_CONSULTADO);
    if (!nombreFormato) return;

    // Recuperación de un envío exitoso previo (Task 15, Important 3):
    // `mostrarExito()` en formulario.ts pone `form.hidden = true` al
    // terminar un envío con éxito y nunca lo vuelve a mostrar — es
    // deliberado, para que el usuario vea la confirmación en vez del
    // formulario recién enviado. Pero si esa misma persona sigue navegando
    // el Media Kit y dispara una segunda precarga, `ubicarElementos()`
    // igual encuentra el `<form>` (está oculto, no desmontado) y sin este
    // bloque el textarea se escribiría por debajo de `hidden`: la consulta
    // quedaría precargada pero invisible, un callejón sin salida silencioso
    // — contradice "fallar abierto, nunca cerrado" (constraint global del
    // proyecto). Se restaura el formulario, se limpia el resultado de
    // éxito anterior (mismo criterio que `mostrarExito` al reemplazar su
    // contenido) y se trata el textarea como recién llegado: no hay texto
    // propio del usuario que proteger ahí, es la respuesta de la consulta
    // ya enviada, así que no aplica la regla de "no pisar" de más abajo.
    if (el.form.hidden) {
      el.form.hidden = false;
      el.resultado?.replaceChildren();
      el.textarea.value = '';
      ultimoTextoPrecargado = null;
    }

    const valorActual = el.textarea.value;
    const sinCambiosDelUsuario =
      valorActual.trim().length === 0 || valorActual === ultimoTextoPrecargado;

    if (sinCambiosDelUsuario) {
      const nuevoTexto = `Me interesa el formato ${nombreFormato}.`;
      el.textarea.value = nuevoTexto;
      ultimoTextoPrecargado = nuevoTexto;
    }

    // Se borra en los dos casos, se haya aplicado o no la precarga: una vez
    // leída, la clave ya cumplió su propósito (mismo criterio que la
    // versión original de formulario.ts) — así una recarga no la vuelve a
    // ofrecer, y un CTA posterior (sobre el mismo formato u otro) escribe
    // una clave nueva de cero.
    window.sessionStorage.removeItem(CLAVE_FORMATO_CONSULTADO);
  } catch {
    // sessionStorage puede tirar (modo privado de Safari, cuota llena,
    // storage bloqueado por política). El formulario arranca sin precarga —
    // no es motivo para romper nada más.
  }
}

function iniciarPrecargaContacto(): void {
  precargar();

  // Primera llegada real a #contacto en la vida de la página (hash vacío →
  // #contacto): cubre el caso en que este módulo se inicializó ANTES de que
  // exista la clave en sessionStorage (el usuario todavía no abrió ningún
  // detalle) pero el hash sí cambia.
  window.addEventListener('hashchange', () => {
    if (window.location.hash === '#contacto') precargar();
  });

  // Segunda consulta en la misma sesión con el hash ya en #contacto: acá
  // `hashchange` no dispara (ver el comentario de cabecera), así que
  // detalle-formato.ts avisa con este evento en el momento en que escribe
  // la clave, sin esperar a la navegación de hash.
  document.addEventListener(EVENTO_FORMATO_CONSULTADO, precargar);
}

try {
  iniciarPrecargaContacto();
} catch {
  // Última red de contención: el textarea queda tal como salió del
  // servidor — vacío, pero el formulario entero sigue siendo usable. Ver el
  // comentario de cabecera.
}
