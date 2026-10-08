"""Cura los assets del Media Kit: recorta, neutraliza marcas de terceros y exporta WebP 1x/2x.

Uso: python tools/curar-mediakit.py

Entrada:  .tmp_extract/onsite-capturas/ y .tmp_extract/instore-fotos/ (los produce
          tools/extraer-assets.py; son scratch gitignoreado).
Salida:   public/img/onsite/*.webp y public/img/instore/*.webp (los finales, versionados).
          .tmp_extract/verif/*.png con la zona resaltada dibujada, para revisar a ojo
          que el resaltado señala el lugar correcto antes de escribir src/data/mockups.ts.

Decisión sobre marcas de terceros (confirmada por el cliente, documentada en el README):
  - Fotos in-store: se conservan tal cual, sin retoque. Las marcas que quedan visibles
    están listadas en el README.
  - Mockups onsite: la creatividad de terceros se tapa con un rectángulo azul de marca
    (#0047BA) y el sitio dibuja encima, en CSS, una pieza genérica de TiendaAds. Pintar
    el bitmap además de superponer el HTML es a propósito: si el overlay quedara corrido
    un par de píxeles, lo que asoma es azul de marca, nunca la creatividad ajena.

Las fracciones que imprime este script al final son las mismas que consume
src/data/mockups.ts para posicionar el resaltado. Si se cambia un recorte acá, hay que
copiar de nuevo las fracciones allá.
"""
import os

from PIL import Image, ImageDraw

ENTRADA_ONSITE = '.tmp_extract/onsite-capturas'
ENTRADA_INSTORE = '.tmp_extract/instore-fotos'
ENTRADA_PAGINAS_INSTORE = '.tmp_extract/instore'  # renders de página completa
SALIDA_ONSITE = 'public/img/onsite'
SALIDA_INSTORE = 'public/img/instore'
VERIF = '.tmp_extract/verif'

AZUL = (0, 71, 186)
CORAL = (246, 50, 62)

# Recortes de los marcos de dispositivo que vienen quemados en el bitmap del deck.
# El sitio dibuja su propio marco en CSS, así que del PNG solo se conserva la pantalla.
CORTE_CELULAR_860 = (48, 40, 812, 1658)   # iPhone del deck, capturas de 860x1698
CORTE_CELULAR_847 = (48, 40, 800, 1658)   # misma maqueta, capturas de 847x1698
CORTE_NOTEBOOK = (174, 24, 1874, 1130)    # MacBook del deck, capturas de 2048x1272

# ─────────────────────────────────────────────────────────────────────────────
# Un registro por formato. `zonas` está en píxeles de la imagen YA RECORTADA;
# `tapar` lista los índices de `zonas` cuyo contenido hay que pintar de azul
# porque tiene creatividad de un tercero (o de Tienda Inglesa) que el sitio
# reemplaza por la pieza genérica.
# ─────────────────────────────────────────────────────────────────────────────
ONSITE = [
    dict(id='banner-home-slider-full', src='banner-home-slider-4.png', corte=CORTE_CELULAR_860,
         forma='celular', ancho1x=360, zonas=[(0, 214, 764, 548)], tapar=[0]),
    dict(id='banner-home-doble-full', src='banner-home-doble-1.png', corte=CORTE_CELULAR_860,
         forma='celular', ancho1x=360, zonas=[(17, 254, 372, 733), (383, 254, 745, 733)], tapar=[0, 1]),
    dict(id='banner-home-triple-full', src='banner-home-triple-1.png', corte=CORTE_CELULAR_847,
         forma='celular', ancho1x=360,
         zonas=[(14, 220, 244, 515), (254, 220, 484, 515), (494, 220, 724, 515)], tapar=[]),
    dict(id='banner-home-fijo-full', src='banner-home-fijo-1.png', corte=CORTE_CELULAR_860,
         forma='celular', ancho1x=360, zonas=[(17, 760, 745, 980)], tapar=[]),
    # El círculo de categoría se tapa con una elipse, no con un rectángulo: la
    # pieza genérica que va encima también es redonda y un cuadrado azul
    # asomaría por las esquinas.
    dict(id='category-brand-home', src='category-brand-home-1.png', corte=CORTE_CELULAR_860,
         forma='celular', ancho1x=360, zonas=[(388, 534, 548, 694)], tapar=[0], elipse=True),
    # `tapar_extra`: el carrusel de arriba trae una pieza de Scotiabank que no es
    # la zona de este formato, pero es creatividad de un tercero y no puede
    # quedar visible en un mockup onsite.
    dict(id='brand-shelf-home', src='brand-shelf-home-1.png', corte=None,
         forma='celular', ancho1x=360, zonas=[(14, 497, 706, 1350)], tapar=[],
         tapar_extra=[(19, 303, 712, 392)]),
    dict(id='category-brand-tree', src='category-brand-tree-4.png', corte=CORTE_NOTEBOOK,
         forma='notebook', ancho1x=560, zonas=[(1008, 176, 1403, 722)], tapar=[0]),
    dict(id='banner-categoria-exposicion-media', src='banner-categoria-10.png', corte=None,
         forma='notebook', ancho1x=560, zonas=[(512, 128, 1696, 302)], tapar=[0]),
    # Tres formatos comparten la captura del listado de Aguas Tienda Inglesa, tal
    # como la comparte el propio deck (páginas 29, 31 y 33): es la misma página,
    # con tres ubicaciones distintas. `first-position` y `search` no tapan nada
    # y son exactamente el mismo recorte pixel a pixel, así que comparten UN
    # registro (y un solo archivo exportado) con dos zonas — antes se exportaba
    # dos veces el mismo bitmap (602DE7E7… en 1x y 643B7ECC… en 2x, idénticos
    # byte a byte; fix ronda 1 de la revisión de Task 11). `banner-search` sí
    # necesita el banner superior tapado, así que se exporta aparte.
    #
    # La fuente real de las tres es el listado de Aguas Tienda Inglesa (página
    # 29 del deck, "Banner Categoría"), NO una página de resultados de
    # búsqueda: la captura de Search que trae el deck (página 31) es una
    # búsqueda de "dolce gusto" con un banner de Nescafé arriba y una fila
    # entera de cápsulas Dolce Gusto abajo, y se descartó por marca de
    # tercero — tapar solo el banner dejaba igual cinco productos Nestlé
    # visibles. Ver el README.
    dict(id='first-position', src='banner-categoria-9.png', corte=CORTE_NOTEBOOK,
         forma='notebook', ancho1x=560,
         zonas=[(450, 488, 1570, 904), (450, 488, 898, 904)], tapar=[]),
    dict(id='banner-search', src='banner-categoria-9.png', corte=CORTE_NOTEBOOK,
         forma='notebook', ancho1x=560, zonas=[(478, 210, 1566, 388)], tapar=[0]),
    dict(id='landing-pantalla-extendida', src='landing-11.png', corte=None,
         forma='notebook', ancho1x=560, zonas=[(0, 270, 1887, 966)], tapar=[]),
    dict(id='check-out', src='check-out-9.png', corte=CORTE_CELULAR_860,
         forma='celular', ancho1x=360, zonas=[(265, 240, 748, 440)], tapar=[0]),
]

INSTORE = [
    # Rechazada: pantallas-numeracion-3.png, la misma pantalla con la promo
    # "Nestlé Mundial de Premios" y diez logos de producto (Nescafé Dolce
    # Gusto, KitKat, Trix, Milo…) a pantalla completa. La elegida trae solo
    # una mención chica de Nestlé en el pie del anuncio, ilegible al tamaño
    # en que se sirve la imagen — mismo criterio que el resto de las fotos
    # in-store. Registrado acá para que la elección sea revisable (fix
    # ronda 1 de la revisión de Task 11).
    dict(id='pantallas-de-numeracion', src='pantallas-numeracion-4.png', ancho1x=420,
         zonas=[(365, 528, 1205, 1120)]),
    dict(id='pantallas-verticales', src='pantallas-verticales-4.png', ancho1x=380,
         zonas=[(468, 512, 677, 896)]),
    dict(id='vidrieras-y-fachadas', src='vidrieras-3.png', ancho1x=420,
         zonas=[(375, 428, 1089, 1250)]),
    # Rechazada: cubre-alarmas-4.png, un pasillo de shopping con DOS cubre
    # alarmas de Colgate ("Corrige tonos amarillos al instante") y cuatro
    # vidrieras de terceros de fondo (Farmacia San Roque, Lancôme, Antel,
    # Edipsa/Kicks). La elegida tiene un solo sujeto (Sprite). Registrado
    # acá por el mismo motivo que arriba.
    dict(id='cubre-alarmas', src='cubre-alarmas-3.png', ancho1x=380,
         zonas=[(177, 177, 623, 1430)]),
    dict(id='estandartes-exteriores', src='estandartes-2.png', ancho1x=380,
         zonas=[(73, 348, 835, 1062)]),
    dict(id='saliente-de-caja', src='saliente-caja-3.png', ancho1x=560,
         zonas=[(1010, 55, 1985, 740)]),
    dict(id='carpa-de-bloqueo-de-cinta', src='carpa-cinta-3.png', ancho1x=560,
         zonas=[(438, 877, 1260, 1333)]),
    # Tienda Radio no tiene foto de local en el deck: su visual es una
    # ilustración 3D de una radio. La imagen embebida llega sin su máscara de
    # transparencia (lo transparente sale negro y limpiarlo a mano deja un
    # halo dentado), así que se recorta del render de la página, donde el
    # propio PDF ya la compuso sobre el off-white del deck.
    dict(id='tienda-radio', src='tienda-radio.png', dir=ENTRADA_PAGINAS_INSTORE,
         corte=(1430, 220, 2720, 1370), ancho1x=520, zonas=[(40, 400, 1040, 1060)]),
]


OFF_WHITE = (251, 250, 248)


def abrir(ruta, corte):
    im = Image.open(ruta)
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA')
        fondo = Image.new('RGB', im.size, OFF_WHITE)
        fondo.paste(im, mask=im.split()[-1])
        im = fondo
    else:
        im = im.convert('RGB')
    return im.crop(corte) if corte else im


def tapar_zonas(im, zonas, indices, extra=(), elipse=False):
    rects = [zonas[i] for i in indices] + list(extra)
    if not rects:
        return
    dibujo = ImageDraw.Draw(im)
    for r in rects:
        if elipse:
            dibujo.ellipse(r, fill=AZUL)
        else:
            dibujo.rectangle(r, fill=AZUL)


def exportar(im, destino, nombre, ancho1x):
    os.makedirs(destino, exist_ok=True)
    w, h = im.size
    salidas = []
    for sufijo, ancho in (('', ancho1x), ('@2x', ancho1x * 2)):
        alto = round(h * ancho / w)
        chico = im.resize((ancho, alto), Image.LANCZOS)
        ruta = f'{destino}/{nombre}{sufijo}.webp'
        chico.save(ruta, 'WEBP', quality=64, method=6)
        salidas.append((ruta, ancho, alto, os.path.getsize(ruta)))
    return salidas


def verificar(im, zonas, nombre):
    os.makedirs(VERIF, exist_ok=True)
    copia = im.copy()
    dibujo = ImageDraw.Draw(copia)
    grosor = max(4, im.size[0] // 150)
    for z in zonas:
        dibujo.rectangle(z, outline=CORAL, width=grosor)
    w, h = copia.size
    e = 620 / max(w, h * 0.62)
    copia.resize((int(w * e), int(h * e)), Image.LANCZOS).save(f'{VERIF}/{nombre}.png')


def procesar(registros, entrada, salida):
    lineas = []
    for r in registros:
        im = abrir(os.path.join(r.get('dir', entrada), r['src']), r.get('corte'))
        tapar_zonas(im, r['zonas'], r.get('tapar', []), r.get('tapar_extra', ()), r.get('elipse', False))
        verificar(im, r['zonas'], r['id'])
        salidas = exportar(im, salida, r['id'], r['ancho1x'])
        w, h = im.size
        fracs = [
            (round(100 * x0 / w, 2), round(100 * y0 / h, 2),
             round(100 * (x1 - x0) / w, 2), round(100 * (y1 - y0) / h, 2))
            for (x0, y0, x1, y1) in r['zonas']
        ]
        lineas.append((r['id'], (w, h), salidas[0][1:3], fracs, sum(s[3] for s in salidas)))
    return lineas


if __name__ == '__main__':
    todas = procesar(ONSITE, ENTRADA_ONSITE, SALIDA_ONSITE)
    todas += procesar(INSTORE, ENTRADA_INSTORE, SALIDA_INSTORE)
    total = 0
    for id_, origen, tam1x, fracs, peso in todas:
        total += peso
        print(f'{id_:36s} recorte={origen} 1x={tam1x} peso={peso / 1024:.0f}KB')
        for f in fracs:
            print(f'    zona x={f[0]}% y={f[1]}% ancho={f[2]}% alto={f[3]}%')
    print(f'\nPeso total (1x + 2x): {total / 1024:.0f} KB')
    print(f'Verificación visual en {VERIF}/')
