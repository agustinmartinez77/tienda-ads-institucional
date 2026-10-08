"""Cura la evidencia visual del caso Avanti: recorta las capturas del reporte real y
exporta WebP 1x/2x a public/img/casos/.

Uso: python tools/curar-casos.py

Entrada:  .tmp_extract/casos/evidencia-p*.png (las produce tools/extraer-assets.py,
          renderizando resources/Avanti Reporte de campaña Doble Bolsa- Jun 26.pptx.pdf;
          es scratch gitignoreado).
Salida:   public/img/casos/*.webp (los finales, versionados).

Selección de páginas: el reporte trae una captura de pantalla real por formato (nav +
banner con la creatividad de Avanti resaltada en un recuadro rojo). Se usan las dos que
mejor muestran "el aviso de Avanti en su ubicación real" sin ningún producto de un
tercero en el encuadre — a diferencia de, por ejemplo, la página de Banner Home Fijo
(evidencia-p10.png), que trae Lysoform y Mr. Músculo en la góndola de arriba del banner,
o la de Search (evidencia-p11.png), que trae competidores de Avanti (5 Estrellas, La
Especialista, El Buen Gusto) en la lista de marcas del filtro. Ninguna de las dos
elegidas necesita tapado: la marca que aparece siempre es Avanti, el propio anunciante
del caso.

El recorte le saca a cada render de página completa (3000x1688, con el margen azul de
marca del reporte alrededor) la zona de la captura de pantalla real, nav incluida.
"""
import os

from PIL import Image

ENTRADA = '.tmp_extract/casos'
SALIDA = 'public/img/casos'

# (id, archivo fuente, caja de recorte, ancho del 1x, alt)
CASOS = [
    dict(
        id='avanti-brand-shelf-home',
        src='evidencia-p8.png',
        caja=(1000, 350, 2930, 1440),
        ancho1x=640,
        alt='Captura del sitio de Tienda Inglesa: el Brand Shelf Home de Avanti Ravioles, '
            'resaltado, con la fila de productos Avanti debajo.',
    ),
    dict(
        id='avanti-banner-home-slider',
        src='evidencia-p9.png',
        caja=(1005, 385, 2925, 1055),
        ancho1x=640,
        alt='Captura del sitio de Tienda Inglesa: el Banner Home Slider de Avanti Ravioles, '
            'resaltado, en el carrusel superior del Home.',
    ),
]


def exportar(im, destino, nombre, ancho1x):
    os.makedirs(destino, exist_ok=True)
    w, h = im.size
    salidas = []
    for sufijo, ancho in (('', ancho1x), ('@2x', ancho1x * 2)):
        alto = round(h * ancho / w)
        chico = im.resize((ancho, alto), Image.LANCZOS)
        ruta = f'{destino}/{nombre}{sufijo}.webp'
        chico.save(ruta, 'WEBP', quality=68, method=6)
        salidas.append((ruta, ancho, alto, os.path.getsize(ruta)))
    return salidas


if __name__ == '__main__':
    total = 0
    for c in CASOS:
        im = Image.open(os.path.join(ENTRADA, c['src'])).convert('RGB').crop(c['caja'])
        salidas = exportar(im, SALIDA, c['id'], c['ancho1x'])
        peso = sum(s[3] for s in salidas)
        total += peso
        print(f"{c['id']:28s} 1x={salidas[0][1]}x{salidas[0][2]} peso={peso / 1024:.0f}KB")
    print(f'\nPeso total (1x + 2x): {total / 1024:.0f} KB')
