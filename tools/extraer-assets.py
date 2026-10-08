"""Extrae assets de los PDFs de resources/ a .tmp_extract/ para curado manual.
Uso: python tools/extraer-assets.py
No corre en el build. Los assets finales se curan a mano y van a public/img/.
"""
import os
import fitz

SALIDA = '.tmp_extract'
MARCA = 'resources/TI_Tienda_Ads_Logo_ManualDeMarca.pdf'
DECK = 'resources/Publicis - Tienda Ads Jul 26.pptx.pdf'
REPORTE = 'resources/Avanti Reporte de campaña Doble Bolsa- Jun 26.pptx.pdf'

# Página del deck -> nombre de archivo. Mapeo verificado en docs/anexo-claude-code.md
ONSITE = {
    22: 'banner-home-slider', 23: 'banner-home-doble', 24: 'banner-home-triple',
    25: 'banner-home-fijo', 26: 'category-brand-home', 27: 'brand-shelf-home',
    28: 'category-brand-tree', 29: 'banner-categoria', 30: 'first-position',
    31: 'search', 33: 'banner-search', 34: 'landing', 35: 'check-out',
    36: 'push-notification', 37: 'email-marketing', 38: 'flyers',
    39: 'sampling', 40: 'bolsas-brandeadas', 41: 'plataforma-data',
}
INSTORE = {
    51: 'pantallas-numeracion', 52: 'pantallas-verticales', 53: 'vidrieras',
    54: 'cubre-alarmas', 55: 'estandartes', 56: 'saliente-caja',
    57: 'carpa-cinta', 58: 'tienda-radio',
}


def renderizar(pdf, paginas, destino, dpi=150):
    os.makedirs(destino, exist_ok=True)
    doc = fitz.open(pdf)
    for numero, nombre in paginas.items():
        doc[numero - 1].get_pixmap(dpi=dpi).save(f'{destino}/{nombre}.png')
    doc.close()


def extraer_embebidas(pdf, paginas, destino, ancho_min=500, alto_min=500):
    """Saca las imágenes embebidas grandes: fotos y capturas en resolución original."""
    os.makedirs(destino, exist_ok=True)
    doc = fitz.open(pdf)
    for numero, nombre in paginas.items():
        pagina = doc[numero - 1]
        for i, info in enumerate(pagina.get_images(full=True)):
            pix = fitz.Pixmap(doc, info[0])
            if pix.width < ancho_min or pix.height < alto_min:
                continue
            if pix.n > 4:
                pix = fitz.Pixmap(fitz.csRGB, pix)
            pix.save(f'{destino}/{nombre}-{i}.png')
    doc.close()


if __name__ == '__main__':
    renderizar(MARCA, {n: f'marca-p{n}' for n in range(1, 8)}, f'{SALIDA}/marca', dpi=300)
    renderizar(DECK, ONSITE, f'{SALIDA}/onsite')
    renderizar(DECK, INSTORE, f'{SALIDA}/instore')
    extraer_embebidas(DECK, INSTORE, f'{SALIDA}/instore-fotos')
    extraer_embebidas(DECK, ONSITE, f'{SALIDA}/onsite-capturas', 600, 900)
    renderizar(REPORTE, {n: f'evidencia-p{n}' for n in range(3, 12)}, f'{SALIDA}/casos')
    print('Listo. Curar a mano desde', SALIDA)
