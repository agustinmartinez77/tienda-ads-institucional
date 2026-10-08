type Zona = { x: number; y: number; ancho: number; alto: number };
type ClaveVista = 'web' | 'mobile';
type VistaSim = {
  clave: ClaveVista;
  etiqueta: string;
  medida?: string;
  nota: string;
  forma: 'celular' | 'notebook';
  archivo: string;
  zonas: Zona[];
  pieza: 'banner' | 'circulo' | 'ninguna';
};
type ItemSim = {
  id: string;
  nombre: string;
  ubicacion: string;
  vistas: {
    web: VistaSim | null;
    mobile: VistaSim | null;
  };
};
type EstadoArchivo = {
  file: File | null;
  objectUrl: string | null;
  natural: { ancho: number; alto: number } | null;
};

const MAX_KB = 300;
const TOLERANCIA_PX = 2;
const TIPOS = new Set(['image/png', 'image/jpeg', 'image/webp']);
const CLAVES: ClaveVista[] = ['web', 'mobile'];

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
  const ubicacion = raiz.querySelector<HTMLElement>('[data-sim-ubicacion]');
  if (!select || !ubicacion) return;

  let actual = items[0];

  const estados: Record<ClaveVista, EstadoArchivo> = {
    web: { file: null, objectUrl: null, natural: null },
    mobile: { file: null, objectUrl: null, natural: null },
  };

  const qs = <T extends Element>(selector: string): T | null =>
    raiz.querySelector<T>(selector);

  const ponerEstado = (
    nodo: HTMLElement | null,
    valor: 'neutral' | 'ok' | 'warn' | 'error',
    texto: string
  ) => {
    if (!nodo) return;
    nodo.dataset.estado = valor;
    const strong = nodo.querySelector('strong');
    if (strong) strong.textContent = texto;
  };

  const limpiarEstadoArchivo = (clave: ClaveVista) => {
    const estado = estados[clave];
    if (estado.objectUrl) URL.revokeObjectURL(estado.objectUrl);
    estado.file = null;
    estado.objectUrl = null;
    estado.natural = null;

    const input = qs<HTMLInputElement>(`[data-sim-archivo="${clave}"]`);
    const limpiar = qs<HTMLButtonElement>(`[data-sim-limpiar="${clave}"]`);
    if (input) input.value = '';
    if (limpiar) limpiar.disabled = true;
  };

  const dibujarZonas = (clave: ClaveVista) => {
    const vista = actual.vistas[clave];
    const contenedor = qs<HTMLElement>(`[data-sim-zonas="${clave}"]`);
    if (!contenedor) return;

    contenedor.innerHTML = '';
    if (!vista) return;

    vista.zonas.forEach((zona) => {
      const el = document.createElement('div');
      el.className = 'sim-zona' + (vista.pieza === 'circulo' ? ' sim-zona--circulo' : '');
      el.style.left = zona.x + '%';
      el.style.top = zona.y + '%';
      el.style.width = zona.ancho + '%';
      el.style.height = zona.alto + '%';

      const estado = estados[clave];
      if (estado.objectUrl) {
        const img = document.createElement('img');
        img.src = estado.objectUrl;
        img.alt = '';
        el.appendChild(img);
      } else {
        const ph = document.createElement('span');
        ph.className = 'sim-zona-placeholder';
        ph.textContent = 'ADS';
        el.appendChild(ph);
      }

      contenedor.appendChild(el);
    });
  };

  const validar = (clave: ClaveVista) => {
    const vista = actual.vistas[clave];
    const estadoArchivo = estados[clave];
    const tipoEstado = qs<HTMLElement>(`[data-sim-validacion="${clave}"][data-regla="tipo"]`);
    const pesoEstado = qs<HTMLElement>(`[data-sim-validacion="${clave}"][data-regla="peso"]`);
    const dimEstado = qs<HTMLElement>(`[data-sim-validacion="${clave}"][data-regla="dimensiones"]`);
    const previewEstado = qs<HTMLElement>(`[data-sim-preview-estado="${clave}"]`);

    if (!vista) {
      ponerEstado(tipoEstado, 'neutral', 'No aplica');
      ponerEstado(pesoEstado, 'neutral', 'No aplica');
      ponerEstado(dimEstado, 'neutral', 'No aplica');
      if (previewEstado) previewEstado.textContent = 'No aplica';
      return;
    }

    if (!estadoArchivo.file) {
      ponerEstado(tipoEstado, 'neutral', 'Esperando creatividad');
      ponerEstado(pesoEstado, 'neutral', 'Máximo 300 KB');
      ponerEstado(dimEstado, 'neutral', 'Seleccioná una imagen');
      if (previewEstado) previewEstado.textContent = 'Sin pieza';
      return;
    }

    const file = estadoArchivo.file;
    const tipoOk = TIPOS.has(file.type);
    ponerEstado(
      tipoEstado,
      tipoOk ? 'ok' : 'error',
      tipoOk ? (file.type.split('/')[1] ?? 'imagen').toUpperCase() : 'Formato no admitido'
    );

    const kb = file.size / 1024;
    ponerEstado(
      pesoEstado,
      kb <= MAX_KB ? 'ok' : 'error',
      Math.round(kb) + ' KB' + (kb <= MAX_KB ? ' · OK' : ' · supera 300 KB')
    );

    const objetivo = parseMedida(vista.medida);
    if (!objetivo || !estadoArchivo.natural) {
      ponerEstado(dimEstado, 'neutral', 'Sin medida verificable');
      if (previewEstado) previewEstado.textContent = tipoOk && kb <= MAX_KB ? 'Preview' : 'Revisar pieza';
      return;
    }

    const dx = Math.abs(estadoArchivo.natural.ancho - objetivo.ancho);
    const dy = Math.abs(estadoArchivo.natural.alto - objetivo.alto);
    const exacta = dx === 0 && dy === 0;
    const tolerada = dx <= TOLERANCIA_PX && dy <= TOLERANCIA_PX;

    if (exacta) {
      ponerEstado(
        dimEstado,
        'ok',
        estadoArchivo.natural.ancho + '×' + estadoArchivo.natural.alto + ' · exactas'
      );
    } else if (tolerada) {
      ponerEstado(
        dimEstado,
        'warn',
        estadoArchivo.natural.ancho + '×' + estadoArchivo.natural.alto + ' · preview OK'
      );
    } else {
      ponerEstado(
        dimEstado,
        'error',
        estadoArchivo.natural.ancho + '×' + estadoArchivo.natural.alto +
          ' · requerido ' + objetivo.ancho + '×' + objetivo.alto
      );
    }

    if (!previewEstado) return;
    if (tipoOk && kb <= MAX_KB && exacta) previewEstado.textContent = 'Listo para producción';
    else if (tipoOk && kb <= MAX_KB && tolerada) previewEstado.textContent = 'Preview permitido';
    else previewEstado.textContent = 'Revisar pieza';
  };

  const renderVista = (clave: ClaveVista) => {
    const vista = actual.vistas[clave];
    const uploader = qs<HTMLElement>(`[data-sim-uploader="${clave}"]`);
    const preview = qs<HTMLElement>(`[data-sim-preview="${clave}"]`);
    const medida = qs<HTMLElement>(`[data-sim-upload-medida="${clave}"]`);
    const nota = qs<HTMLElement>(`[data-sim-upload-nota="${clave}"]`);
    const estadoUpload = qs<HTMLElement>(`[data-sim-upload-estado="${clave}"]`);
    const input = qs<HTMLInputElement>(`[data-sim-archivo="${clave}"]`);
    const dropTitulo = qs<HTMLElement>(`[data-sim-drop-titulo="${clave}"]`);
    const dropAyuda = qs<HTMLElement>(`[data-sim-drop-ayuda="${clave}"]`);
    const tituloPreview = qs<HTMLElement>(`[data-sim-preview-titulo="${clave}"]`);
    const dispositivo = qs<HTMLElement>(`[data-sim-dispositivo="${clave}"]`);
    const fondo = qs<HTMLImageElement>(`[data-sim-fondo="${clave}"]`);

    const disponible = Boolean(vista);
    if (uploader) uploader.dataset.disponible = disponible ? 'true' : 'false';
    if (preview) preview.dataset.disponible = disponible ? 'true' : 'false';
    if (input) input.disabled = !disponible;

    if (!vista) {
      if (medida) medida.textContent = 'No aplica';
      if (nota) nota.textContent = 'Este formato no requiere esta versión.';
      if (estadoUpload) estadoUpload.textContent = 'No aplica';
      if (dropTitulo) dropTitulo.textContent = 'No requiere archivo';
      if (dropAyuda) dropAyuda.textContent = 'Seleccioná un formato con esta versión para habilitarla.';
      if (tituloPreview) tituloPreview.textContent = actual.nombre;
      if (fondo) fondo.removeAttribute('src');
      dibujarZonas(clave);
      validar(clave);
      return;
    }

    if (medida) medida.textContent = vista.medida ?? 'A confirmar';
    if (nota) nota.textContent = vista.nota;
    if (estadoUpload) estadoUpload.textContent = 'Disponible';
    if (dropTitulo) dropTitulo.textContent = 'Subir creatividad';
    if (dropAyuda) dropAyuda.textContent = 'PNG, JPG o WebP · máximo recomendado 300 KB';
    if (tituloPreview) tituloPreview.textContent = actual.nombre;
    if (dispositivo) dispositivo.dataset.forma = vista.forma;
    if (fondo) fondo.src = vista.archivo;

    dibujarZonas(clave);
    validar(clave);
  };

  const renderFormato = () => {
    actual = items.find((item) => item.id === select.value) ?? items[0];
    ubicacion.textContent = actual.ubicacion;

    CLAVES.forEach((clave) => {
      limpiarEstadoArchivo(clave);
      renderVista(clave);
    });
  };

  const usarArchivo = (clave: ClaveVista, file: File) => {
    const vista = actual.vistas[clave];
    if (!vista) return;

    limpiarEstadoArchivo(clave);
    const estado = estados[clave];
    estado.file = file;

    const limpiar = qs<HTMLButtonElement>(`[data-sim-limpiar="${clave}"]`);
    if (limpiar) limpiar.disabled = false;

    if (!TIPOS.has(file.type)) {
      validar(clave);
      return;
    }

    estado.objectUrl = URL.createObjectURL(file);

    const img = new Image();
    img.onload = () => {
      estado.natural = { ancho: img.naturalWidth, alto: img.naturalHeight };
      dibujarZonas(clave);
      validar(clave);
    };
    img.onerror = () => {
      estado.natural = null;
      validar(clave);
    };
    img.src = estado.objectUrl;

    dibujarZonas(clave);
    validar(clave);
  };

  CLAVES.forEach((clave) => {
    const input = qs<HTMLInputElement>(`[data-sim-archivo="${clave}"]`);
    const drop = qs<HTMLElement>(`[data-sim-drop="${clave}"]`);
    const limpiar = qs<HTMLButtonElement>(`[data-sim-limpiar="${clave}"]`);

    input?.addEventListener('change', () => {
      const file = input.files?.[0];
      if (file) usarArchivo(clave, file);
    });

    ['dragenter', 'dragover'].forEach((evento) => {
      drop?.addEventListener(evento, (e) => {
        if (!actual.vistas[clave]) return;
        e.preventDefault();
        if (drop) drop.dataset.arrastrando = 'true';
      });
    });

    ['dragleave', 'drop'].forEach((evento) => {
      drop?.addEventListener(evento, (e) => {
        e.preventDefault();
        if (drop) delete drop.dataset.arrastrando;
      });
    });

    drop?.addEventListener('drop', (e: DragEvent) => {
      if (!actual.vistas[clave]) return;
      const file = e.dataTransfer?.files?.[0];
      if (file) usarArchivo(clave, file);
    });

    limpiar?.addEventListener('click', () => {
      limpiarEstadoArchivo(clave);
      dibujarZonas(clave);
      validar(clave);
    });
  });

  select.addEventListener('change', renderFormato);
  renderFormato();
}

try {
  iniciarSimulador();
} catch {
  // El catálogo y el resto del sitio siguen funcionando aunque falle el simulador.
}
