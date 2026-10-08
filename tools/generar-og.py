"""Genera public/og-image.png (1200x630): logo, patrón de marca e isotipo, sin
texto de cuerpo salvo la frase corta — no es un recorte de pantalla del sitio.

Uso: python tools/generar-og.py

Construye una pieza vectorial (fondo azul de marca, la trama `∧ > ∧ <` del
patrón de marca, el isotipo y el logotipo blanco, todos con los paths exactos
del manual de marca / de los componentes .astro) como SVG en memoria, la
rasteriza con PyMuPDF a 2x para que las curvas queden prolijas y la reduce a
1200x630 con Pillow (mismo flujo de supersampling que usan curar-mediakit.py
y curar-casos.py al exportar 1x/2x), y por último cuantiza la paleta a 64
colores (ver `cuantizar()`) para no pagar en bytes un antialiasing invisible
sobre un diseño casi plano. La única pieza que no es vectorial es la frase
corta, dibujada aparte con Pillow y una fuente sans bold del sistema (ver
`FUENTES_CANDIDATAS`, con `OG_FUENTE` como override) — no hay archivo TTF de
Bricolage Grotesque disponible en este entorno para incrustarlo en el SVG.

Geometría de la trama y paths del isotipo/logo: copiados 1:1 de
`src/components/brand/Patron.astro`, `src/components/brand/Isotipo.astro` y
`public/img/marca/logo-blanco.svg`, para que la pieza use exactamente el
mismo dibujo que el resto del sitio (nada redibujado a ojo).
"""
import io
import os

import fitz
from PIL import Image, ImageDraw, ImageFont

SALIDA = 'public/og-image.png'
LOGO_BLANCO = 'public/img/marca/logo-blanco.svg'

# Candidatas de fuente bold para la frase corta, en orden de preferencia.
# `OG_FUENTE` (variable de entorno) permite apuntar a cualquier .ttf sin tocar
# el script, para quien no tenga ninguna de las de abajo instalada. Ninguna es
# Bricolage Grotesque (no hay un .ttf de esa fuente disponible para incrustar
# acá): son sans bold genéricas, elegidas solo por estar preinstaladas en cada
# plataforma.
FUENTES_CANDIDATAS = [
    os.environ.get('OG_FUENTE'),
    'C:/Windows/Fonts/segoeuib.ttf',                              # Windows: Segoe UI Bold
    'C:/Windows/Fonts/arialbd.ttf',                               # Windows: Arial Bold
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',       # Linux (Debian/Ubuntu)
    '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',  # Linux (Fedora/RHEL)
    '/System/Library/Fonts/Supplemental/Arial Bold.ttf',          # macOS
]

ANCHO, ALTO = 1200, 630
SUPERSAMPLE = 2
# Paleta de la cuantización final (ver `cuantizar()`): 64 colores alcanzan para
# este diseño casi plano sin banding visible, y bajan el peso de ~200 KB a
# ~85 KB.
PALETA = 64

AZUL = '#0047BA'
BLANCO = '#FFFFFF'

# Chevron exacto de Patron.astro (página 6 del manual de marca).
CHEVRON = (
    'M4.24 2.5L-0.01 -6.85L-4.28 2.5L-4.79 3.59L-6.68 7.77C-6.8 8.05 -6.98 8.21 -7.26 8.21'
    'C-7.56 8.21 -7.82 7.98 -7.82 7.7C-7.82 7.61 -7.79 7.47 -7.72 7.33L-0.82 -7.63'
    'C-0.66 -7.98 -0.43 -8.21 -0.01 -8.21L0.03 -8.21C0.45 -8.21 0.68 -7.98 0.84 -7.63'
    'L7.72 7.28C7.79 7.42 7.82 7.54 7.82 7.65C7.82 7.95 7.56 8.21 7.24 8.21'
    'C6.96 8.21 6.75 8 6.64 7.75L4.74 3.59L4.24 2.5Z'
)
CELDA = 20.4
ESCALA_TRAMA = 2.6
GIROS = [[0, 90, 0, -90], [90, 0, -90, 0]]

# Isotipo exacto de Isotipo.astro (página 7 del manual de marca), viewBox 0 0 60.37 60.37.
PUNTAS = [
    'M30.24 34.87C27.94 34.87 26.08 36.73 26.08 39.03L26.08 56.21C26.08 58.51 27.94 60.37 30.24 60.37C32.54 60.37 34.4 58.51 34.4 56.21L34.4 39.03C34.4 36.73 32.54 34.87 30.24 34.87Z',
    'M30.24 20.16C27.34 20.16 24.99 22.52 24.99 25.42C24.99 28.32 27.34 30.67 30.24 30.67C33.14 30.67 35.5 28.32 35.5 25.42C35.5 22.52 33.14 20.16 30.24 20.16Z',
    'M16.63 29.58L8.98 29.58C6.68 29.58 4.82 27.72 4.82 25.42C4.82 23.12 6.68 21.26 8.98 21.26L16.63 21.26C18.93 21.26 20.79 23.12 20.79 25.42C20.79 27.72 18.93 29.58 16.63 29.58Z',
    'M30.24 15.97C27.94 15.97 26.08 14.11 26.08 11.81L26.08 4.16C26.08 1.86 27.94 0 30.24 0C32.54 0 34.4 1.86 34.4 4.16L34.4 11.81C34.4 14.11 32.54 15.97 30.24 15.97Z',
    'M11.82 48C10.75 48 9.69 47.59 8.87 46.78C7.25 45.16 7.25 42.52 8.87 40.9L17.72 32.09C19.34 30.47 21.98 30.47 23.6 32.09C25.22 33.71 25.22 36.35 23.6 37.97L14.76 46.78C13.94 47.59 12.88 48 11.82 48Z',
    'M39.8 20.02C38.73 20.02 37.67 19.61 36.86 18.8C35.23 17.18 35.23 14.54 36.86 12.92L45.7 4.11C47.32 2.49 49.96 2.49 51.58 4.11C53.21 5.73 53.21 8.37 51.58 9.99L42.74 18.8C41.92 19.61 40.86 20.02 39.8 20.02Z',
    'M24.79 15.76C24.78 16.82 24.38 17.88 23.57 18.7C21.94 20.32 19.31 20.32 17.69 18.7L8.88 9.85C7.25 8.23 7.25 5.59 8.88 3.97C10.5 2.35 13.13 2.35 14.76 3.97L23.57 12.81C24.38 13.63 24.78 14.69 24.79 15.76Z',
    'M39.58 25.47C39.58 23.18 41.44 21.31 43.74 21.31L51.39 21.31C53.69 21.31 55.55 23.18 55.55 25.47C55.55 27.77 53.69 29.63 51.39 29.63L43.74 29.63C41.44 29.63 39.58 27.77 39.58 25.47Z',
    'M35.53 35.03C35.54 33.96 35.94 32.9 36.75 32.09C38.38 30.46 41.01 30.46 42.63 32.09L51.44 40.93C53.07 42.56 53.07 45.19 51.44 46.81C49.82 48.44 47.19 48.44 45.56 46.81L36.75 37.97C35.94 37.16 35.54 36.09 35.53 35.03Z',
]


def trama_svg():
    """Repite el chevron a mano sobre todo el lienzo. PyMuPDF no soporta
    `<pattern>` (lo confirma un SVG mínimo de prueba: la zona con fill de un
    pattern sale transparente), así que en vez de un tile con `<pattern>`
    —como hace `Patron.astro` en el navegador— se listan las repeticiones
    explícitas, mismo resultado visual."""
    paso_x = CELDA * ESCALA_TRAMA
    paso_y = CELDA * ESCALA_TRAMA
    cols = int(ANCHO / paso_x) + 3
    filas = int(ALTO / paso_y) + 3
    partes = []
    for fila in range(filas):
        giros = GIROS[fila % 2]
        for col in range(cols):
            giro = giros[col % 4]
            x = (col + 0.5) * paso_x
            y = (fila + 0.5) * paso_y
            partes.append(
                f'<path d="{CHEVRON}" transform="translate({x} {y}) '
                f'scale({ESCALA_TRAMA}) rotate({giro})"/>'
            )
    return ''.join(partes)


def isotipo_paths():
    return ''.join(f'<path d="{d}"/>' for d in PUNTAS)


def logo_blanco_paths():
    """Extrae los <path> del SVG del logo blanco tal cual está en public/."""
    import re

    with open(LOGO_BLANCO, encoding='utf-8') as fh:
        contenido = fh.read()
    return ''.join(re.findall(r'<path[^>]*/>', contenido))


def construir_svg():
    # Logo: viewBox 0 0 414.18 64.54. Ancho objetivo 440 en el lienzo 1200x630.
    logo_ancho = 440
    logo_alto = logo_ancho * 64.54 / 414.18
    logo_escala = logo_ancho / 414.18
    logo_x, logo_y = 90, 128

    # Isotipo grande decorativo, blanco muy tenue, sangrando fuera del lienzo
    # abajo a la derecha (por debajo de la franja del logo/frase).
    iso_grande = 520
    iso_escala_grande = iso_grande / 60.37
    iso_x, iso_y = 760, 300

    # Isotipo chico blanco como viñeta junto a la frase (mismo uso
    # documentado en el README: "favicon, bullets, loader, separadores").
    # Blanco, no coral: ambos isotipos de esta pieza van sobre el fondo azul,
    # y la variante correcta de marca sobre azul es blanca — coral acá era
    # el mismo error de bicromía que Isotipo.astro tenía en el sitio.
    iso_chico = 34
    iso_escala_chica = iso_chico / 60.37
    bullet_x, bullet_y = 90, 250

    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{ANCHO}" height="{ALTO}"
        viewBox="0 0 {ANCHO} {ALTO}">
      <rect width="{ANCHO}" height="{ALTO}" fill="{AZUL}"/>
      <g fill="{BLANCO}" opacity="0.08">{trama_svg()}</g>
      <g transform="translate({iso_x} {iso_y}) scale({iso_escala_grande})" fill="{BLANCO}" opacity="0.10">
        {isotipo_paths()}
      </g>
      <g transform="translate({logo_x} {logo_y}) scale({logo_escala})" fill="{BLANCO}">
        {logo_blanco_paths()}
      </g>
      <g transform="translate({bullet_x} {bullet_y}) scale({iso_escala_chica})" fill="{BLANCO}">
        {isotipo_paths()}
      </g>
    </svg>'''


def rasterizar(svg: str, factor: int) -> Image.Image:
    doc = fitz.open('svg', svg.encode('utf-8'))
    page = doc[0]
    pix = page.get_pixmap(matrix=fitz.Matrix(factor, factor), alpha=False)
    return Image.open(io.BytesIO(pix.tobytes('png'))).convert('RGB')


def cargar_fuente(tamano: int) -> ImageFont.FreeTypeFont:
    """Prueba las candidatas de FUENTES_CANDIDATAS en orden y devuelve la
    primera que exista en disco. Si ninguna existe (por ejemplo, corriendo
    esto fuera de Windows/Linux/macOS, o en una instalación mínima sin las
    fuentes de sistema esperadas), falla con un mensaje accionable en vez de
    un `OSError` de Pillow sin contexto — nombra exactamente qué se buscó y
    cómo apuntar a otra fuente."""
    candidatas = [c for c in FUENTES_CANDIDATAS if c]
    for ruta in candidatas:
        if os.path.isfile(ruta):
            return ImageFont.truetype(ruta, tamano)
    lista = '\n  - '.join(candidatas)
    raise SystemExit(
        'No se encontró ninguna fuente bold para la frase del OG image. Se probó:\n  - '
        f'{lista}\n'
        'Instalá alguna de las anteriores, o definí OG_FUENTE apuntando a un .ttf bold '
        'propio, por ejemplo:\n'
        '  OG_FUENTE=/ruta/a/una/Fuente-Bold.ttf python tools/generar-og.py'
    )


def agregar_frase(im: Image.Image, factor: int) -> Image.Image:
    """Frase corta, dibujada aparte porque no hay TTF de Bricolage Grotesque
    disponible en este entorno para incrustarlo en el SVG."""
    draw = ImageDraw.Draw(im)
    tamano = 50 * factor
    fuente = cargar_fuente(tamano)
    x = (90 + 34 + 18) * factor
    y = (250 + 17) * factor  # centrado con la viñeta del isotipo chico
    draw.text((x, y), 'Retail Media de Tienda Inglesa', font=fuente, fill=BLANCO, anchor='lm')
    return im


def cuantizar(im: Image.Image, colores: int = PALETA) -> Image.Image:
    """El diseño es casi plano (fondo azul sólido, trama/isotipo/logo blancos
    o coral, sin foto ni degradé real): guardarlo en 24 bits truecolor gasta
    bytes en un ruido de antialiasing que no aporta nada visible. Reducir la
    paleta a `colores` tonos (MEDIANCUT, sin dither — con este arte no hay
    diferencia visible entre ditherear o no, y sin dither el PNG comprime
    mejor) baja el peso a una fracción sin introducir banding perceptible;
    revisado a ojo en 32 y 64 colores antes de fijar `PALETA`."""
    return im.quantize(colors=colores, method=Image.MEDIANCUT, dither=Image.NONE)


if __name__ == '__main__':
    os.makedirs(os.path.dirname(SALIDA), exist_ok=True)
    svg = construir_svg()
    grande = rasterizar(svg, SUPERSAMPLE)
    grande = agregar_frase(grande, SUPERSAMPLE)
    final = grande.resize((ANCHO, ALTO), Image.LANCZOS)
    final = cuantizar(final)
    final.save(SALIDA, 'PNG', optimize=True)
    print(f'{SALIDA}: {final.width}x{final.height}, {os.path.getsize(SALIDA) / 1024:.0f} KB')
