const CLAVE_TEMA = 'tiendaads-theme';

type Tema = 'light' | 'dark';

function temaActual(): Tema {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function actualizarControles(tema: Tema): void {
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((boton) => {
    const oscuro = tema === 'dark';
    boton.setAttribute('aria-pressed', oscuro ? 'true' : 'false');
    boton.setAttribute('aria-label', oscuro ? 'Activar modo claro' : 'Activar modo oscuro');
    const texto = boton.querySelector<HTMLElement>('[data-theme-label]');
    if (texto) texto.textContent = oscuro ? 'Modo claro' : 'Modo oscuro';
  });
}

function aplicarTema(tema: Tema, guardar: boolean): void {
  document.documentElement.dataset.theme = tema;
  document.documentElement.style.colorScheme = tema;

  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = tema === 'dark' ? '#0A1020' : '#0047BA';

  if (guardar) {
    try {
      window.localStorage.setItem(CLAVE_TEMA, tema);
    } catch {
      // El tema visual igual cambia aunque storage no esté disponible.
    }
  }

  actualizarControles(tema);
}

function iniciarTema(): void {
  actualizarControles(temaActual());

  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((boton) => {
    boton.addEventListener('click', () => {
      aplicarTema(temaActual() === 'dark' ? 'light' : 'dark', true);
    });
  });
}

try {
  iniciarTema();
} catch {
  // Fallo abierto: la preferencia fijada antes del primer paint en Base.astro se mantiene.
}
