function iniciarMediaKitCompacto(): void {
  const contenedor = document.querySelector<HTMLElement>('[data-mediakit-tabs]');
  if (!contenedor) return;

  const tabs = Array.from(
    contenedor.querySelectorAll<HTMLButtonElement>('[data-mediakit-tab]')
  );
  const panels = Array.from(
    contenedor.querySelectorAll<HTMLElement>('[data-mediakit-panel]')
  );

  function activar(id: string, moverFoco = false): void {
    tabs.forEach((tab) => {
      const activo = tab.dataset.mediakitTab === id;
      tab.setAttribute('aria-selected', activo ? 'true' : 'false');
      tab.tabIndex = activo ? 0 : -1;
      if (activo && moverFoco) tab.focus();
    });

    panels.forEach((panel) => {
      const activo = panel.dataset.mediakitPanel === id;
      if (activo) panel.setAttribute('data-panel-activo', 'true');
      else panel.removeAttribute('data-panel-activo');
    });
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      activar(tab.dataset.mediakitTab ?? '');
    });

    tab.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();

      let siguiente = index;
      if (event.key === 'ArrowRight') siguiente = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') siguiente = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') siguiente = 0;
      if (event.key === 'End') siguiente = tabs.length - 1;

      const destino = tabs[siguiente];
      activar(destino.dataset.mediakitTab ?? '', true);
    });
  });

  const objetivos = contenedor.querySelectorAll<HTMLButtonElement>('[data-mediakit-objetivo]');
  function filtrarObjetivo(objetivo: string): void {
    objetivos.forEach((boton) => boton.setAttribute('aria-pressed', String(boton.dataset.mediakitObjetivo === objetivo)));
    panels.forEach((panel) => {
      const tarjetas = panel.querySelectorAll<HTMLElement>('[data-formato]');
      let cantidad = 0;
      tarjetas.forEach((tarjeta) => {
        const etapas = (tarjeta.dataset.funnel ?? '').split(' ');
        tarjeta.hidden = Boolean(objetivo && !etapas.includes(objetivo));
        if (!tarjeta.hidden) cantidad++;
      });
      const contador = Array.from(contenedor!.querySelectorAll<HTMLElement>('[data-mediakit-cantidad]'))
        .find((item) => item.dataset.mediakitCantidad === panel.dataset.mediakitPanel);
      if (contador) contador.textContent = `${cantidad} ${cantidad === 1 ? 'formato' : 'formatos'}`;
      const vacio = panel.querySelector<HTMLElement>('[data-mediakit-vacio]');
      if (vacio) vacio.hidden = cantidad > 0;
      const track = panel.querySelector<HTMLElement>('[data-carousel-track]');
      if (track) track.scrollLeft = 0;
      panel.querySelectorAll<HTMLButtonElement>('[data-carousel-prev], [data-carousel-next]').forEach((boton) => { boton.disabled = cantidad < 2; });
    });
  }
  objetivos.forEach((boton) => boton.addEventListener('click', () => filtrarObjetivo(boton.dataset.mediakitObjetivo ?? '')));

  panels.forEach((panel) => {
    const track = panel.querySelector<HTMLElement>('[data-carousel-track]');
    const prev = panel.querySelector<HTMLButtonElement>('[data-carousel-prev]');
    const next = panel.querySelector<HTMLButtonElement>('[data-carousel-next]');
    if (!track) return;

    const mover = (direccion: number) => {
      const paso = Math.max(280, Math.round(track.clientWidth * 0.82));
      track.scrollBy({ left: direccion * paso, behavior: 'smooth' });
    };

    prev?.addEventListener('click', () => mover(-1));
    next?.addEventListener('click', () => mover(1));
  });
}

try {
  iniciarMediaKitCompacto();
} catch {
  // Fallo abierto: sin JS los dos grupos quedan visibles y las fichas siguen siendo navegables.
}
