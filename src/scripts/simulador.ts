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
  file: File;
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

  const estados: Record<ClaveVista, EstadoArchivo[]> = {
    web: [],
    mobile: [],
  };

  const qs = <T extends Element>(selector: string): T | null =>
    raiz.querySelector<T>(selector);

  const cantidadMaxima = (vista: VistaSim | null): number =>
    vista ? Math.max(1, vista.zonas.length) : 0;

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

  const liberarArchivo = (estado: EstadoArchivo) => {
    if (estado.objectUrl) URL.revokeObjectURL(estado.objectUrl);
  };

  const limpiarEstadoArchivos = (clave: ClaveVista) => {
    estados[clave].forEach(liberarArchivo);
    estados[clave] = [];

    const input = qs<HTMLInputElement>(`[data-sim-archivo="${clave}"]`);
    const limpiar = qs<HTMLButtonElement>(`[data-sim-limpiar="${clave}"]`);
    if (input) input.value = '';
    if (limpiar) limpiar.disabled = true;
  };

  const resumenArchivo = (estado: EstadoArchivo): string => {
    const kb = Math.round(estado.file.size / 1024);
    const dimensiones = estado.natural
      ? `${estado.natural.ancho}×${estado.natural.alto}`
      : TIPOS.has(estado.file.type)
        ? 'leyendo dimensiones…'
        : 'formato no admitido';
    return `${dimensiones} · ${kb} KB`;
  };

  const renderLista = (clave: ClaveVista) => {
    const vista = actual.vistas[clave];
    const lista = qs<HTMLElement>(`[data-sim-lista="${clave}"]`);
    if (!lista) return;

    lista.innerHTML = '';
    if (!vista) return;

    const maximo = cantidadMaxima(vista);
    estados[clave].forEach((estado, indice) => {
      const item = document.createElement('div');
      item.className = 'creatividad-item';

      const posicion = document.createElement('span');
      posicion.className = 'creatividad-posicion';
      posicion.textContent = String(indice + 1);
      posicion.title = `Posición ${indice + 1}`;

      const info = document.createElement('div');
      info.className = 'creatividad-info';

      const nombre = document.createElement('strong');
      nombre.textContent = estado.file.name;

      const meta = document.createElement('span');
      meta.textContent = resumenArchivo(estado);

      info.append(nombre, meta);

      const acciones = document.createElement('div');
      acciones.className = 'creatividad-acciones';

      if (maximo > 1) {
        const antes = document.createElement('button');
        antes.type = 'button';
        antes.textContent = '←';
        antes.title = 'Mover a la posición anterior';
        antes.setAttribute('aria-label', `Mover creatividad ${indice + 1} a la posición anterior`);
        antes.dataset.simOrden = 'antes';
        antes.dataset.indice = String(indice);
        antes.disabled = indice === 0;

        const despues = document.createElement('button');
        despues.type = 'button';
        despues.textContent = '→';
        despues.title = 'Mover a la posición siguiente';
        despues.setAttribute('aria-label', `Mover creatividad ${indice + 1} a la posición siguiente`);
        despues.dataset.simOrden = 'despues';
        despues.dataset.indice = String(indice);
        despues.disabled = indice === estados[clave].length - 1;

        acciones.append(antes, despues);
      }

      const quitar = document.createElement('button');
      quitar.type = 'button';
      quitar.textContent = '×';
      quitar.title = 'Quitar creatividad';
      quitar.setAttribute('aria-label', `Quitar creatividad ${indice + 1}`);
      quitar.dataset.simOrden = 'quitar';
      quitar.dataset.indice = String(indice);
      acciones.appendChild(quitar);

      item.append(posicion, info, acciones);
      lista.appendChild(item);
    });
  };

  const dibujarZonas = (clave: ClaveVista) => {
    const vista = actual.vistas[clave];
    const contenedor = qs<HTMLElement>(`[data-sim-zonas="${clave}"]`);
    if (!contenedor) return;

    contenedor.innerHTML = '';
    if (!vista) return;

    const multiple = vista.zonas.length > 1;

    vista.zonas.forEach((zona, indice) => {
      const el = document.createElement('div');
      el.className = 'sim-zona' + (vista.pieza === 'circulo' ? ' sim-zona--circulo' : '');
      el.style.left = zona.x + '%';
      el.style.top = zona.y + '%';
      el.style.width = zona.ancho + '%';
      el.style.height = zona.alto + '%';

      const estado = estados[clave][indice];
      if (estado?.objectUrl) {
        const img = document.createElement('img');
        img.src = estado.objectUrl;
        img.alt = '';
        el.appendChild(img);
      } else {
        const ph = document.createElement('span');
        ph.className = 'sim-zona-placeholder';
        ph.textContent = multiple ? `ADS ${indice + 1}` : 'ADS';
        el.appendChild(ph);
      }

      contenedor.appendChild(el);
    });
  };

  const validar = (clave: ClaveVista) => {
    const vista = actual.vistas[clave];
    const archivos = estados[clave];
    const tipoEstado = qs<HTMLElement>(`[data-sim-validacion="${clave}"][data-regla="tipo"]`);
    const pesoEstado = qs<HTMLElement>(`[data-sim-validacion="${clave}"][data-regla="peso"]`);
    const dimEstado = qs<HTMLElement>(`[data-sim-validacion="${clave}"][data-regla="dimensiones"]`);
    const previewEstado = qs<HTMLElement>(`[data-sim-preview-estado="${clave}"]`);
    const estadoUpload = qs<HTMLElement>(`[data-sim-upload-estado="${clave}"]`);
    const limpiar = qs<HTMLButtonElement>(`[data-sim-limpiar="${clave}"]`);

    if (!vista) {
      ponerEstado(tipoEstado, 'neutral', 'No aplica');
      ponerEstado(pesoEstado, 'neutral', 'No aplica');
      ponerEstado(dimEstado, 'neutral', 'No aplica');
      if (previewEstado) previewEstado.textContent = 'No aplica';
      if (estadoUpload) estadoUpload.textContent = 'No aplica';
      if (limpiar) limpiar.disabled = true;
      return;
    }

    const maximo = cantidadMaxima(vista);
    if (estadoUpload) {
      estadoUpload.textContent = maximo > 1
        ? `${archivos.length}/${maximo} cargadas`
        : (archivos.length ? 'Cargada' : 'Disponible');
    }
    if (limpiar) limpiar.disabled = archivos.length === 0;

    if (!archivos.length) {
      ponerEstado(tipoEstado, 'neutral', maximo > 1 ? `Esperando hasta ${maximo} archivos` : 'Esperando creatividad');
      ponerEstado(pesoEstado, 'neutral', 'Máximo 300 KB por archivo');
      ponerEstado(dimEstado, 'neutral', 'Seleccioná una imagen');
      if (previewEstado) previewEstado.textContent = 'Sin pieza';
      return;
    }

    const invalidos = archivos.filter((estado) => !TIPOS.has(estado.file.type)).length;
    const pesados = archivos.filter((estado) => estado.file.size / 1024 > MAX_KB).length;

    ponerEstado(
      tipoEstado,
      invalidos ? 'error' : 'ok',
      invalidos
        ? `${invalidos} archivo${invalidos === 1 ? '' : 's'} no admitido${invalidos === 1 ? '' : 's'}`
        : `${archivos.length}/${maximo} archivo${archivos.length === 1 ? '' : 's'} válido${archivos.length === 1 ? '' : 's'}`
    );

    ponerEstado(
      pesoEstado,
      pesados ? 'error' : 'ok',
      pesados
        ? `${pesados} supera${pesados === 1 ? '' : 'n'} 300 KB`
        : `${archivos.length}/${maximo} dentro del límite`
    );

    const objetivo = parseMedida(vista.medida);
    const pendientes = archivos.filter(
      (estado) => TIPOS.has(estado.file.type) && !estado.natural
    ).length;

    let fuera = 0;
    let toleradas = 0;
    let exactas = 0;

    if (objetivo && !pendientes) {
      archivos.forEach((estado) => {
        if (!estado.natural || !TIPOS.has(estado.file.type)) return;
        const dx = Math.abs(estado.natural.ancho - objetivo.ancho);
        const dy = Math.abs(estado.natural.alto - objetivo.alto);
        if (dx === 0 && dy === 0) exactas += 1;
        else if (dx <= TOLERANCIA_PX && dy <= TOLERANCIA_PX) toleradas += 1;
        else fuera += 1;
      });

      if (fuera) {
        ponerEstado(
          dimEstado,
          'error',
          `${fuera} fuera de ${objetivo.ancho}×${objetivo.alto}`
        );
      } else if (toleradas) {
        ponerEstado(
          dimEstado,
          'warn',
          `${exactas} exacta${exactas === 1 ? '' : 's'} · ${toleradas} con tolerancia`
        );
      } else {
        ponerEstado(
          dimEstado,
          'ok',
          `${exactas}/${maximo} exacta${exactas === 1 ? '' : 's'}`
        );
      }
    } else if (!objetivo) {
      ponerEstado(dimEstado, 'neutral', 'Sin medida verificable');
    } else {
      ponerEstado(dimEstado, 'neutral', 'Leyendo dimensiones…');
    }

    if (!previewEstado) return;

    if (invalidos || pesados || fuera) {
      previewEstado.textContent = 'Revisar piezas';
    } else if (pendientes) {
      previewEstado.textContent = 'Procesando';
    } else if (archivos.length < maximo) {
      previewEstado.textContent = `${archivos.length}/${maximo} cargadas`;
    } else if (toleradas) {
      previewEstado.textContent = 'Preview permitido';
    } else {
      previewEstado.textContent = 'Listo para producción';
    }
  };

  const actualizarVista = (clave: ClaveVista) => {
    renderLista(clave);
    dibujarZonas(clave);
    validar(clave);
  };

  const renderVista = (clave: ClaveVista) => {
    const vista = actual.vistas[clave];
    const uploader = qs<HTMLElement>(`[data-sim-uploader="${clave}"]`);
    const preview = qs<HTMLElement>(`[data-sim-preview="${clave}"]`);
    const medida = qs<HTMLElement>(`[data-sim-upload-medida="${clave}"]`);
    const nota = qs<HTMLElement>(`[data-sim-upload-nota="${clave}"]`);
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
      if (dropTitulo) dropTitulo.textContent = 'No requiere archivo';
      if (dropAyuda) dropAyuda.textContent = 'Seleccioná un formato con esta versión para habilitarla.';
      if (tituloPreview) tituloPreview.textContent = actual.nombre;
      if (fondo) fondo.removeAttribute('src');
      actualizarVista(clave);
      return;
    }

    const maximo = cantidadMaxima(vista);
    if (medida) medida.textContent = vista.medida ?? 'A confirmar';
    if (nota) {
      nota.textContent = maximo > 1
        ? `${vista.nota} · ${maximo} posiciones, de izquierda a derecha.`
        : vista.nota;
    }
    if (dropTitulo) {
      dropTitulo.textContent = maximo > 1
        ? `Subir hasta ${maximo} creatividades`
        : 'Subir creatividad';
    }
    if (dropAyuda) {
      dropAyuda.textContent = maximo > 1
        ? `Podés seleccionar hasta ${maximo} archivos · PNG, JPG o WebP · máx. 300 KB c/u`
        : 'PNG, JPG o WebP · máximo recomendado 300 KB';
    }
    if (tituloPreview) tituloPreview.textContent = actual.nombre;
    if (dispositivo) dispositivo.dataset.forma = vista.forma;
    if (fondo) fondo.src = vista.archivo;

    actualizarVista(clave);
  };

  const renderFormato = () => {
    actual = items.find((item) => item.id === select.value) ?? items[0];
    ubicacion.textContent = actual.ubicacion;

    CLAVES.forEach((clave) => {
      limpiarEstadoArchivos(clave);
      renderVista(clave);
    });
  };

  const cargarEstado = (clave: ClaveVista, file: File): EstadoArchivo => {
    const estado: EstadoArchivo = {
      file,
      objectUrl: TIPOS.has(file.type) ? URL.createObjectURL(file) : null,
      natural: null,
    };

    if (!estado.objectUrl) return estado;

    const img = new Image();
    img.onload = () => {
      estado.natural = { ancho: img.naturalWidth, alto: img.naturalHeight };
      actualizarVista(clave);
    };
    img.onerror = () => {
      estado.natural = null;
      actualizarVista(clave);
    };
    img.src = estado.objectUrl;

    return estado;
  };

  const usarArchivos = (clave: ClaveVista, files: File[]) => {
    const vista = actual.vistas[clave];
    if (!vista || !files.length) return;

    const maximo = cantidadMaxima(vista);
    const disponibles = Math.max(0, maximo - estados[clave].length);
    if (!disponibles) return;

    files.slice(0, disponibles).forEach((file) => {
      estados[clave].push(cargarEstado(clave, file));
    });

    const input = qs<HTMLInputElement>(`[data-sim-archivo="${clave}"]`);
    if (input) input.value = '';

    actualizarVista(clave);
  };

  const moverArchivo = (clave: ClaveVista, indice: number, delta: -1 | 1) => {
    const destino = indice + delta;
    const lista = estados[clave];
    if (destino < 0 || destino >= lista.length) return;
    [lista[indice], lista[destino]] = [lista[destino], lista[indice]];
    actualizarVista(clave);
  };

  const quitarArchivo = (clave: ClaveVista, indice: number) => {
    const lista = estados[clave];
    const [estado] = lista.splice(indice, 1);
    if (estado) liberarArchivo(estado);
    actualizarVista(clave);
  };

  CLAVES.forEach((clave) => {
    const input = qs<HTMLInputElement>(`[data-sim-archivo="${clave}"]`);
    const drop = qs<HTMLElement>(`[data-sim-drop="${clave}"]`);
    const limpiar = qs<HTMLButtonElement>(`[data-sim-limpiar="${clave}"]`);
    const lista = qs<HTMLElement>(`[data-sim-lista="${clave}"]`);

    input?.addEventListener('change', () => {
      usarArchivos(clave, Array.from(input.files ?? []));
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
      usarArchivos(clave, Array.from(e.dataTransfer?.files ?? []));
    });

    limpiar?.addEventListener('click', () => {
      limpiarEstadoArchivos(clave);
      actualizarVista(clave);
    });

    lista?.addEventListener('click', (e) => {
      const boton = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-sim-orden]');
      if (!boton) return;

      const indice = Number(boton.dataset.indice);
      const accion = boton.dataset.simOrden;
      if (!Number.isInteger(indice)) return;

      if (accion === 'antes') moverArchivo(clave, indice, -1);
      else if (accion === 'despues') moverArchivo(clave, indice, 1);
      else if (accion === 'quitar') quitarArchivo(clave, indice);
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
