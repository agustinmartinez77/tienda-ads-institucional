"""Extrae los logos del ecosistema de la lamina 7 del deck de Publicis.

Los logos no existen como archivo suelto en ningun lado: viven incrustados
en el PPTX exportado a PDF. Este script los saca una vez y los deja como
WebP en public/img/marca/ecosistema/.

Ojo con las resoluciones: solo Tienda Farma esta en tamano comodo
(1375x1375 con alfa). El resto son JPEG chicos con fondo blanco, asi que
SOLO se pueden usar sobre tarjetas blancas — sobre el off-white del sitio
se ve el recuadro. Ver la Task 6 del plan.

Antes de escalar, cada imagen se recorta al contenido real (bbox_contenido):
las cinco vienen con margen blanco/transparente alrededor del isologo —
Tienda Farma en particular es un cuadro 1375x1375 con el logo ocupando solo
la franja central (~534px de alto), el resto es aire. Si no se recorta ese
margen antes de bajar a 96px de alto, el isologo queda encogido dentro del
lienzo y sale mas borroso de lo que la fuente permite. Recortar primero deja
que el logo use los 96px enteros.
"""

import io
from pathlib import Path

import pypdf
from PIL import Image, ImageChops

DECK = Path('resources/Publicis - Tienda Ads Jul 26.pptx.pdf')
SALIDA = Path('public/img/marca/ecosistema')

# indice de imagen dentro de la lamina 7 -> nombre de archivo
LOGOS = {
    1: 'tienda-inglesa-smart',
    2: 'tienda-farma',
    3: 'tienda-inglesa',
    4: 'click-and-go',
    5: 'tienda-express',
}

ALTO_OBJETIVO = 96  # 2x sobre un render de 48px de alto
MARGEN = 6  # px de aire que se deja alrededor del contenido recortado
UMBRAL_BLANCO = 18  # diferencia minima contra blanco puro para contar como contenido


def bbox_contenido(img: Image.Image) -> tuple[int, int, int, int] | None:
    """Bbox del logo real, sin el margen blanco/transparente de la imagen incrustada."""
    bbox_alfa = img.getbbox()
    if bbox_alfa is not None and bbox_alfa != (0, 0, img.width, img.height):
        return bbox_alfa  # tiene alfa real (ej. Tienda Farma): confiar en el canal alfa
    # imagen opaca de punta a punta (fondo blanco horneado en el JPEG): buscar por color
    fondo = Image.new('RGB', img.size, (255, 255, 255))
    diff = ImageChops.difference(img.convert('RGB'), fondo)
    return diff.point(lambda p: 255 if p > UMBRAL_BLANCO else 0).getbbox()


def main() -> None:
    SALIDA.mkdir(parents=True, exist_ok=True)
    lamina = pypdf.PdfReader(DECK).pages[6]
    imagenes = list(lamina.images)

    for indice, nombre in LOGOS.items():
        img = Image.open(io.BytesIO(imagenes[indice].data)).convert('RGBA')

        caja = bbox_contenido(img)
        if caja is not None:
            x0, y0, x1, y1 = caja
            x0 = max(0, x0 - MARGEN)
            y0 = max(0, y0 - MARGEN)
            x1 = min(img.width, x1 + MARGEN)
            y1 = min(img.height, y1 + MARGEN)
            img = img.crop((x0, y0, x1, y1))

        fondo = Image.new('RGBA', img.size, (255, 255, 255, 255))
        plano = Image.alpha_composite(fondo, img).convert('RGB')

        ancho = round(plano.width * ALTO_OBJETIVO / plano.height)
        plano = plano.resize((ancho, ALTO_OBJETIVO), Image.LANCZOS)

        destino = SALIDA / f'{nombre}.webp'
        plano.save(destino, 'WEBP', quality=90, method=6)
        print(f'{destino}  {plano.width}x{plano.height}  {destino.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
