type Zona = { x: number; y: number; ancho: number; alto: number };
type ItemSim = {
  id: string;
  nombre: string;
  ubicacion: string;
  medida?: string;
  vista: string;
  forma: 'celular' | 'notebook';
  archivo: string;
  zonas: Zona[];
  pieza: 'banner' | 'circulo' | 'ninguna';
};

const MAX_KB = 300;
const TOLERANCIA_PX = 2;
const TIPOS = new Set(['image/png', 'image/jpeg', 'image/webp']);

function parseMedida(valor?: string): { ancho: number; alto: number } | null {
  if (!valor) return null;
  const match = valor.match(/(\d+)\s*[×xX]\s*(\d+)/);
  if (!match) return null;
  return { ancho: Number(match[1]), alto: Number(match[2]) };
}

function iniciarSimulador(): void {
  const raiz = document.querySelector<HTMLElement>('[data-simulador]');
  const dataNode = document.getElementById('simulador-data');
  if (!raiz || !dataNode?.textContent) return;

  const items = JSON.parse(dataNode.textContent) as ItemSim[];
  if (!items.length) return;

  const select = raiz.querySelector<HTMLSelectElement>('[data-sim-formato]');
  const input = raiz.querySelector<HTMLInputElement>('[data-sim-archivo]');
  const drop = raiz.querySelector<HTMLElement>('[data-sim-drop]');
  const limpiar = raiz.querySelector<HTMLButtonElement>('[data-sim-limpiar]');
  const vista = raiz.querySelector<HTMLElement>('[data-sim-vista]');
  const medida = raiz.querySelector<HTMLElement>('[data-sim-medida]');
  const ubicacion = raiz.querySelector<HTMLElement>('[data-sim-ubicacion]');
  const titulo = raiz.querySelector<HTMLElement>('[data-sim-preview-titulo]');
  const estado = raiz.querySelector<HTMLElement>('[data-sim-preview-estado]');
  const dispositivo = raiz.querySelector<HTMLElement>('[data-sim-dispositivo]');
  const fondo = raiz.querySelector<HTMLImageElement>('[data-sim-fondo]');
  const zonas = raiz.querySelector<HTMLElement>('[data-sim-zonas]');
  const tipoEstado = raiz.querySelector<HTMLElement>('[data-sim-tipo]');
  const pesoEstado = raiz.querySelector<HTMLElement>('[data-sim-peso]');
  const dimEstado = raiz.querySelector<HTMLElement>('[data-sim-dimensiones]');
  const dimTexto = raiz.querySelector<HTMLElement>('[data-sim-dimensiones-texto]');

  if (!select || !input || !drop || !limpiar || !vista || !medida || !ubicacion ||
      !titulo || !estado || !dispositivo || !fondo || !zonas ||
      !tipoEstado || !pesoEstado || !dimEstado || !dimTexto) return;

  let actual = items[0];
  let archivoActual: File | null = null;
  let objectUrl: string | null = null;
  let natural: { ancho: number; alto: number } | null = null;

  const ponerEstado = (nodo: HTMLElement, valor: 'neutral' | 'ok' | 'warn' | 'error', texto: string) => {
    nodo.dataset.estado = valor;
    const strong = nodo.querySelector('strong');
    if (strong) strong.textContent = texto;
  };

  const dibujarZonas = () => {
    zonas.innerHTML = '';
    actual.zonas.forEach((zona) => {
      const el = document.createElement('div');
      el.className = 'sim-zona' + (actual.pieza === 'circulo' ? ' sim-zona--circulo' : '');
      el.style.left = zona.x + '%';
      el.style.top = zona.y + '%';
      el.style.width = zona.ancho + '%';
      el.style.height = zona.alto + '%';

      if (objectUrl) {
        const img = document.createElement('img');
        img.src = objectUrl;
        img.alt = '';
        el.appendChild(img);
      } else {
        const ph = document.createElement('span');
        ph.className = 'sim-zona-placeholder';
        ph.textContent = 'ADS';
        el.appendChild(ph);
      }
      zonas.appendChild(el);
    });
  };

  const validar = () => {
    const objetivo = parseMedida(actual.medida);

    if (!archivoActual) {
      ponerEstado(tipoEstado, 'neutral', 'Esperando creatividad');
      ponerEstado(pesoEstado, 'neutral', 'Máximo 300 KB');
      ponerEstado(dimEstado, 'neutral', 'Seleccioná una imagen');
      estado.textContent = 'Sin pieza';
      return;
    }

    const tipoOk = TIPOS.has(archivoActual.type);
    ponerEstado(
      tipoEstado,
      tipoOk ? 'ok' : 'error',
      tipoOk ? (archivoActual.type.split('/')[1] ?? 'imagen').toUpperCase() : 'Formato no admitido'
    );

    const kb = archivoActual.size / 1024;
    ponerEstado(
      pesoEstado,
      kb <= MAX_KB ? 'ok' : 'error',
      Math.round(kb) + ' KB' + (kb <= MAX_KB ? ' · OK' : ' · supera 300 KB')
    );

    if (!objetivo || !natural) {
      ponerEstado(dimEstado, 'neutral', 'Sin medida verificable');
      estado.textContent = tipoOk && kb <= MAX_KB ? 'Preview' : 'Revisar pieza';
      return;
    }

    const dx = Math.abs(natural.ancho - objetivo.ancho);
    const dy = Math.abs(natural.alto - objetivo.alto);
    const exacta = dx === 0 && dy === 0;
    const tolerada = dx <= TOLERANCIA_PX && dy <= TOLERANCIA_PX;

    if (exacta) {
      ponerEstado(dimEstado, 'ok', natural.ancho + '×' + natural.alto + ' · exactas');
    } else if (tolerada) {
      ponerEstado(
        dimEstado,
        'warn',
        natural.ancho + '×' + natural.alto + ' · preview OK, ajustar para producción'
      );
    } else {
      ponerEstado(
        dimEstado,
        'error',
        natural.ancho + '×' + natural.alto + ' · requerido ' + objetivo.ancho + '×' + objetivo.alto
      );
    }

    if (tipoOk && kb <= MAX_KB && exacta) estado.textContent = 'Listo para producción';
    else if (tipoOk && kb <= MAX_KB && tolerada) estado.textContent = 'Preview permitido';
    else estado.textContent = 'Revisar pieza';
  };

  const renderFormato = () => {
    actual = items.find((item) => item.id === select.value) ?? items[0];
    vista.textContent = actual.vista;
    medida.textContent = actual.medida ?? 'A confirmar';
    ubicacion.textContent = actual.ubicacion;
    titulo.textContent = actual.nombre;
    fondo.src = actual.archivo;
    dispositivo.dataset.forma = actual.forma;
    dibujarZonas();
    validar();
  };

  const usarArchivo = (file: File) => {
    if (!TIPOS.has(file.type)) {
      archivoActual = file;
      natural = null;
      ponerEstado(tipoEstado, 'error', 'Usá PNG, JPG o WebP');
      validar();
      return;
    }

    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(file);
    archivoActual = file;
    limpiar.disabled = false;

    const img = new Image();
    img.onload = () => {
      natural = { ancho: img.naturalWidth, alto: img.naturalHeight };
      dibujarZonas();
      validar();
    };
    img.onerror = () => {
      natural = null;
      ponerEstado(tipoEstado, 'error', 'No se pudo leer la imagen');
      validar();
    };
    img.src = objectUrl;
  };

  select.addEventListener('change', renderFormato);

  input.addEventListener('change', () => {
    const file = input.files?.[0];
    if (file) usarArchivo(file);
  });

  ['dragenter', 'dragover'].forEach((evento) => {
    drop.addEventListener(evento, (e) => {
      e.preventDefault();
      drop.dataset.arrastrando = 'true';
    });
  });

  ['dragleave', 'drop'].forEach((evento) => {
    drop.addEventListener(evento, (e) => {
      e.preventDefault();
      delete drop.dataset.arrastrando;
    });
  });

  drop.addEventListener('drop', (e: DragEvent) => {
    const file = e.dataTransfer?.files?.[0];
    if (file) usarArchivo(file);
  });

  limpiar.addEventListener('click', () => {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = null;
    archivoActual = null;
    natural = null;
    input.value = '';
    limpiar.disabled = true;
    dibujarZonas();
    validar();
  });

  renderFormato();
}

try {
  iniciarSimulador();
} catch {
  // El catálogo y el resto del sitio siguen funcionando aunque falle el simulador.
}
