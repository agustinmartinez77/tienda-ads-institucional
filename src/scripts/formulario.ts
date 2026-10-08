// Formulario de contacto: validación en el cliente, envío a Web3Forms y los
// cuatro estados (normal, enviando, éxito, error). El markup vive en
// FormularioContacto.astro; acá solo la lógica.
//
// La precarga del textarea desde el Media Kit (contrato con
// detalle-formato.ts, Task 11 → Task 13) vive en su propio módulo,
// `precarga-contacto.ts` (fix ronda 1, Task 13): no comparte estado con la
// validación ni con el envío más allá de una referencia al `<form>`, así que
// separarla evita que este archivo seguiera creciendo sin necesidad. Los dos
// módulos se importan por separado desde index.astro.
//
// Fallo abierto (mismo patrón que nav-activa.ts, filtros.ts y
// detalle-formato.ts): FormularioContacto.astro renderiza el `<form>` con
// `action`/`method` apuntando directo a Web3Forms y los campos con
// `required`/`type="email"` nativos. Si este script no llega a correr —
// error de sintaxis en un navegador viejo, excepción imprevista — el
// formulario sigue siendo visible, legible, y el navegador puede llegar a
// enviarlo de forma nativa (sin la validación en español ni los cuatro
// estados, pero sin quedar roto ni invisible). Por eso el feature-detection
// de entrada y el try/catch final: un throw acá nunca puede impedir que
// corran los scripts importados después desde index.astro.
//
// Se importa una sola vez desde index.astro.

// `export {}` fuerza a TypeScript a tratar este archivo como módulo ES (no
// como script global): evita que sus declaraciones de nivel superior choquen
// con las de otros scripts sin `import`/`export` propio (p. ej.
// detalle-formato.ts), que TypeScript trataría como el mismo ámbito global.
// No cambia nada en tiempo de ejecución — Astro ya empaqueta este archivo
// como módulo por el `<script>` de index.astro.
export {};

const ENDPOINT_WEB3FORMS = 'https://api.web3forms.com/submit';
const LARGO_MINIMO_COMENTARIO = 10;
const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Estado = 'normal' | 'enviando' | 'exito' | 'error';

type CampoFormulario = HTMLInputElement | HTMLTextAreaElement;

interface ElementosFormulario {
  form: HTMLFormElement;
  resultado: HTMLElement;
  botonEnviar: HTMLButtonElement;
  botonTexto: HTMLElement;
  botonSpinner: HTMLElement;
}

// --- Validación -------------------------------------------------------------

function obtenerCampo(form: HTMLFormElement, nombre: string): CampoFormulario | null {
  const el = form.elements.namedItem(nombre);
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el : null;
}

function contenedorDeError(campo: CampoFormulario): HTMLElement | null {
  const id = campo.getAttribute('aria-describedby');
  return id ? document.getElementById(id) : null;
}

function marcarError(campo: CampoFormulario, mensaje: string): void {
  const contenedor = contenedorDeError(campo);
  if (contenedor) contenedor.textContent = mensaje;
  campo.setAttribute('aria-invalid', 'true');
}

function limpiarError(campo: CampoFormulario): void {
  const contenedor = contenedorDeError(campo);
  if (contenedor) contenedor.textContent = '';
  campo.removeAttribute('aria-invalid');
}

// Valida los cuatro campos y devuelve el primero con error (para moverle el
// foco), o `null` si todo es válido. Limpia los errores de un intento
// anterior antes de re-evaluar.
function validarFormulario(form: HTMLFormElement): CampoFormulario | null {
  const nombre = obtenerCampo(form, 'nombre');
  const marca = obtenerCampo(form, 'marca');
  const email = obtenerCampo(form, 'email');
  const comentario = obtenerCampo(form, 'comentario');
  if (!nombre || !marca || !email || !comentario) return null;

  [nombre, marca, email, comentario].forEach(limpiarError);

  let primerInvalido: CampoFormulario | null = null;
  const marcarSiEsPrimero = (campo: CampoFormulario, mensaje: string) => {
    marcarError(campo, mensaje);
    if (!primerInvalido) primerInvalido = campo;
  };

  if (nombre.value.trim().length === 0) {
    marcarSiEsPrimero(nombre, 'Contanos tu nombre.');
  }

  if (marca.value.trim().length === 0) {
    marcarSiEsPrimero(marca, 'Contanos el nombre de tu marca.');
  }

  const emailValor = email.value.trim();
  if (emailValor.length === 0) {
    marcarSiEsPrimero(email, 'Dejanos un e-mail de contacto.');
  } else if (!EMAIL_VALIDO.test(emailValor)) {
    marcarSiEsPrimero(email, 'Revisá el formato del e-mail.');
  }

  const comentarioValor = comentario.value.trim();
  if (comentarioValor.length === 0) {
    marcarSiEsPrimero(comentario, 'Contanos tu objetivo o dejanos un comentario.');
  } else if (comentarioValor.length < LARGO_MINIMO_COMENTARIO) {
    marcarSiEsPrimero(
      comentario,
      `Contanos un poco más — al menos ${LARGO_MINIMO_COMENTARIO} caracteres.`
    );
  }

  return primerInvalido;
}

// --- Estados ------------------------------------------------------------

function textoBotonEnviar(estado: Estado): string {
  return estado === 'enviando' ? 'Enviando…' : 'Enviar consulta';
}

function mostrarExito(el: ElementosFormulario): void {
  el.form.hidden = true;
  el.resultado.replaceChildren();

  const titulo = document.createElement('p');
  titulo.className = 'resultado-titulo font-display';
  titulo.textContent = '¡Gracias! Ya recibimos tu consulta.';
  titulo.tabIndex = -1;

  const cuerpo = document.createElement('p');
  cuerpo.textContent =
    'En breve te vamos a contactar desde Tienda Ads para armar tu propuesta a medida.';

  el.resultado.append(titulo, cuerpo);
  // `aria-live="polite"` en el contenedor ya debería anunciar el cambio,
  // pero mover el foco al título es más robusto (mismo criterio
  // belt-and-braces que el resto del sitio, ver ResaltadoZona.astro) y
  // además dispara el `focus-visible` de global.css.
  titulo.focus();
}

function ponerEstado(el: ElementosFormulario, estado: Estado, mensajeError?: string): void {
  el.form.setAttribute('aria-busy', estado === 'enviando' ? 'true' : 'false');
  el.botonEnviar.disabled = estado === 'enviando';
  el.botonSpinner.hidden = estado !== 'enviando';
  el.botonTexto.textContent = textoBotonEnviar(estado);

  if (estado === 'exito') {
    mostrarExito(el);
    return;
  }

  // Los otros tres estados dejan el `<form>` visible con lo que el usuario
  // escribió — nunca se llama `form.reset()` en este módulo.
  el.form.hidden = false;

  if (estado === 'error') {
    el.resultado.textContent =
      mensajeError ??
      'No pudimos enviar tu consulta. Revisá tu conexión y volvé a intentarlo: no perdiste lo que escribiste.';
  } else if (estado === 'enviando') {
    el.resultado.textContent = 'Enviando tu consulta…';
  } else {
    el.resultado.textContent = '';
  }
}

// --- Envío ----------------------------------------------------------------

function armarPayload(form: HTMLFormElement): Record<string, string> {
  const payload: Record<string, string> = {};
  new FormData(form).forEach((valor, clave) => {
    if (typeof valor === 'string') payload[clave] = valor;
  });
  return payload;
}

async function enviarFormulario(el: ElementosFormulario): Promise<void> {
  ponerEstado(el, 'enviando');

  try {
    const respuesta = await fetch(ENDPOINT_WEB3FORMS, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(armarPayload(el.form)),
    });

    const json: unknown = await respuesta.json().catch(() => null);
    const exito =
      respuesta.ok &&
      typeof json === 'object' &&
      json !== null &&
      (json as { success?: unknown }).success === true;

    ponerEstado(el, exito ? 'exito' : 'error');
  } catch {
    // Error de red (offline, DNS, CORS, servidor caído): mismo estado de
    // error, sin perder lo que el usuario escribió.
    ponerEstado(el, 'error');
  }
}

// --- Arranque ---------------------------------------------------------------

function ubicarElementos(): ElementosFormulario | null {
  const contenedor = document.querySelector<HTMLElement>('[data-formulario-contacto]');
  const form = contenedor?.querySelector<HTMLFormElement>('[data-form-contacto]') ?? null;
  const resultado = contenedor?.querySelector<HTMLElement>('[data-resultado-envio]') ?? null;
  const botonEnviar = form?.querySelector<HTMLButtonElement>('button[type="submit"]') ?? null;
  const botonTexto = form?.querySelector<HTMLElement>('[data-boton-texto]') ?? null;
  const botonSpinner = form?.querySelector<HTMLElement>('[data-boton-spinner]') ?? null;

  if (!form || !resultado || !botonEnviar || !botonTexto || !botonSpinner) return null;
  return { form, resultado, botonEnviar, botonTexto, botonSpinner };
}

function iniciarFormulario(): void {
  const el = ubicarElementos();
  if (!el) return;

  el.form.addEventListener('submit', (evento) => {
    evento.preventDefault();

    const primerInvalido = validarFormulario(el.form);
    if (primerInvalido) {
      primerInvalido.focus();
      return;
    }

    enviarFormulario(el).catch(() => ponerEstado(el, 'error'));
  });
}

try {
  iniciarFormulario();
} catch {
  // Última red de contención: el formulario se queda tal como salió del
  // servidor — visible, legible, con `action`/`method` propios hacia
  // Web3Forms. Ver el comentario de cabecera.
}
