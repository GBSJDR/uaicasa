"""Gera a medalha do Campeonato Interno UaiCasa para impressão 3D.

Uso:  python3 gerar_medalha.py
Dependências:  pip install trimesh shapely numpy matplotlib mapbox-earcut manifold3d pillow

Saídas (nesta pasta):
  medalha-1-lugar.stl, medalha-2-lugar.stl, medalha-3-lugar.stl, medalha-lisa.stl
  medalha-preview.png

Todas as medidas em milímetros. Ajuste os parâmetros abaixo e rode de novo.
"""
from pathlib import Path

import numpy as np
import trimesh
from matplotlib.font_manager import FontProperties
from matplotlib.ft2font import FT2Font
from matplotlib.textpath import TextPath
from PIL import Image, ImageDraw
from shapely import affinity
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

# ───────────── parâmetros ─────────────
TEXTO_TOPO = "CAMPEONATO INTERNO"
TEXTO_BASE = "UAICASA"
FONTE = "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf"

RAIO = 35.0          # medalha de 70 mm
BASE = 3.0           # espessura do disco
ARO = 2.4            # largura do aro externo
R_CAMPO = 23.6       # raio do campo central (símbolo)
ALT_LETRA = 4.6      # altura das maiúsculas no arco
FENDA = (26.0, 4.0)  # passagem da fita (serve fita de até 25 mm)
GRAVACAO = 0.6       # profundidade da gravação do verso

# alturas do relevo acima do disco
H_MORROS, H_ARVORES, H_ONDA, H_CASA, H_TEXTO, H_TELHADO, H_ARO = 0.4, 0.8, 1.0, 1.2, 1.2, 1.6, 1.6

SAIDA = Path(__file__).parent


# ───────────── texto → polígonos ─────────────
_ft = FT2Font(FONTE)
_ft.set_size(100, 72)
_fp = FontProperties(fname=FONTE)


def glifo(ch, tamanho):
    """Polígono do caractere com a origem no início da linha de base, e o avanço."""
    esc = tamanho / 100
    avanco = _ft.load_char(ord(ch)).linearHoriAdvance / 65536 * esc
    forma = Polygon()
    if ch.isspace():
        return forma, avanco
    for anel in TextPath((0, 0), ch, size=100, prop=_fp).to_polygons():
        if len(anel) >= 3:
            forma = forma.symmetric_difference(Polygon(anel).buffer(0))
    return affinity.scale(forma, esc, esc, origin=(0, 0)), avanco


def texto_reto(txt, tamanho, espaco=0.0):
    partes, x = [], 0.0
    for ch in txt:
        g, av = glifo(ch, tamanho)
        partes.append(affinity.translate(g, x, 0))
        x += av + espaco
    forma = unary_union(partes)
    x0, y0, x1, y1 = forma.bounds
    return affinity.translate(forma, -(x0 + x1) / 2, -(y0 + y1) / 2)


def texto_arco(txt, alt_maiuscula, raio_meio, em_cima=True, espaco=0.0):
    """Texto curvado; em_cima=True lê no arco superior, False no inferior."""
    tamanho = alt_maiuscula / 0.727  # Inter: altura de maiúscula = 0,727 em
    glifos = [glifo(ch, tamanho) for ch in txt]
    total = sum(av for _, av in glifos) + espaco * (len(txt) - 1)
    partes, x = [], -total / 2
    for g, av in glifos:
        meio = x + av / 2
        g = affinity.translate(g, -av / 2, 0)
        if em_cima:
            r = raio_meio - alt_maiuscula / 2
            g = affinity.translate(g, 0, r)
            ang = -meio / raio_meio
        else:
            r = raio_meio + alt_maiuscula / 2
            g = affinity.translate(g, 0, -r)
            ang = meio / raio_meio
        partes.append(affinity.rotate(g, ang, origin=(0, 0), use_radians=True))
        x += av + espaco
    return unary_union(partes), total / raio_meio  # forma, abertura angular


def estrela(cx, cy, r, giro=0.0):
    pts = []
    for i in range(10):
        a = np.pi / 2 + i * np.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        pts.append((rr * np.cos(a), rr * np.sin(a)))
    s = affinity.rotate(Polygon(pts), giro, origin=(0, 0), use_radians=True)
    return affinity.translate(s, cx, cy)


def polar(r, ang_do_topo):
    """Ponto a `ang_do_topo` radianos do topo, sentido horário."""
    return r * np.sin(ang_do_topo), r * np.cos(ang_do_topo)


# ───────────── símbolo UaiCasa (public/brand/uaicasa-simbolo.svg) ─────────────
ESC = 0.106
CX, CY = 256, 296


def svg(pts):
    return [((x - CX) * ESC, (CY - y) * ESC) for x, y in pts]


def bezier(p0, p1, p2, p3, n=24):
    t = np.linspace(0, 1, n)[:, None]
    p0, p1, p2, p3 = map(np.array, (p0, p1, p2, p3))
    return ((1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3).tolist()


def arvore(x, topo, dx, dx_base):
    base = 396
    dir_ = bezier((x, topo), (x + dx, 270), (x + dx, 336), (x + dx_base, base))
    esq = bezier((x - dx_base, base), (x - dx, 336), (x - dx, 270), (x, topo))
    return Polygon(svg(dir_ + esq))


def simbolo():
    campo = Point(0, 0).buffer(R_CAMPO, 128)
    morros = Polygon(svg([(-300, 372), (-120, 300), (-20, 372), (110, 262), (182, 316), (292, 206),
                          (404, 312), (452, 276), (560, 350), (700, 290), (820, 360), (820, 800), (-300, 800)]))
    morros = morros.intersection(campo)
    arvores = unary_union([arvore(118, 200, 27.28, 18.48), arvore(394, 170, 31.0, 21.0)])
    ang = np.linspace(np.pi, 0, 24)
    porta = Polygon(svg([(226, 396)] + [(256 + 30 * np.cos(a), 338 - 30 * np.sin(a)) for a in ang] + [(286, 396)]))
    casa = Polygon(svg([(168, 396), (168, 262), (256, 188), (344, 262), (344, 396)])).difference(porta)
    telhado = LineString(svg([(140, 270), (256, 172), (372, 270)])).buffer(17 * ESC, join_style=1)
    janela = Point(svg([(256, 264)])[0]).buffer(15 * ESC, 32)
    xs = np.linspace(96, 416, 200)
    onda = LineString(svg([(x, 428 - 7 * np.sin((x - 96) / 40 * np.pi)) for x in xs])).buffer(7 * ESC)
    return {
        "morros": morros, "arvores": arvores, "casa": casa,
        "telhado": unary_union([telhado, janela]), "onda": onda,
    }


# ───────────── frente ─────────────
def frente():
    r_meio = (RAIO - ARO + R_CAMPO + 1.0) / 2
    topo, ab_topo = texto_arco(TEXTO_TOPO, ALT_LETRA, r_meio, True, 0.25)
    base, ab_base = texto_arco(TEXTO_BASE, ALT_LETRA, r_meio, False, 0.9)
    # estrelas ao lado do texto de baixo e pontos preenchendo o vão até o de cima
    a_estrela = np.pi - ab_base / 2 - 0.20
    a_fim_topo = ab_topo / 2
    enfeites = []
    for lado in (1, -1):
        x, y = polar(r_meio, lado * a_estrela)
        enfeites.append(estrela(x, y, 2.3, -lado * a_estrela))
        livres = np.linspace(a_fim_topo, a_estrela, 5)[1:-1]
        for a in livres:
            enfeites.append(Point(polar(r_meio, lado * a)).buffer(0.9, 24))
    s = simbolo()
    aro = Point(0, 0).buffer(RAIO, 256).difference(Point(0, 0).buffer(RAIO - ARO, 256))
    filete = Point(0, 0).buffer(R_CAMPO + 1.0, 256).difference(Point(0, 0).buffer(R_CAMPO, 256))
    # (nome, forma, altura acima do disco)
    return [
        ("morros", s["morros"], H_MORROS),
        ("arvores", s["arvores"], H_ARVORES),
        ("onda", s["onda"], H_ONDA),
        ("filete", filete, H_ONDA),
        ("casa", s["casa"], H_CASA),
        ("texto", unary_union([topo, base] + enfeites), H_TEXTO),
        ("telhado", s["telhado"], H_TELHADO),
        ("aro", aro, H_ARO),
    ]


def contorno():
    disco = Point(0, 0).buffer(RAIO, 256)
    alca = box(-18, RAIO - 6, 18, RAIO + 8.5).buffer(-4).buffer(4, 32)
    lw, lh = FENDA
    fenda = box(-lw / 2, RAIO + 1.4, lw / 2, RAIO + 1.4 + lh).buffer(-1.5).buffer(1.5, 16)
    return unary_union([disco, alca]).difference(fenda)


# ───────────── verso (gravado, espelhado) ─────────────
def verso(lugar):
    if lugar is None:
        return None
    numero = texto_reto(f"{lugar}º", 30)
    numero = affinity.translate(numero, 0, 5)
    palavra = affinity.translate(texto_reto("LUGAR", 8.5, 0.8), 0, -15)
    anel = Point(0, 0).buffer(RAIO - 4, 256).difference(Point(0, 0).buffer(RAIO - 5, 256))
    forma = unary_union([numero, palavra, anel])
    return affinity.scale(forma, -1, 1, origin=(0, 0))  # espelha: visto por trás fica legível


# ───────────── malha ─────────────
def partes(geom):
    if geom.is_empty:
        return []
    if geom.geom_type == "Polygon":
        return [geom]
    return [g for g in geom.geoms if g.geom_type == "Polygon" and g.area > 1e-4]


def extrudar(geom, z0, z1):
    malhas = []
    for p in partes(geom.buffer(0)):
        m = trimesh.creation.extrude_polygon(p, z1 - z0)
        m.apply_translation((0, 0, z0))
        malhas.append(m)
    return malhas


def montar(lugar):
    corpo = extrudar(contorno(), 0, BASE)
    for _, forma, h in frente():
        corpo += extrudar(forma, BASE - 0.2, BASE + h)  # 0,2 de sobreposição para fundir
    solido = trimesh.boolean.union(corpo, engine="manifold")
    gravado = verso(lugar)
    if gravado is not None:
        corte = trimesh.boolean.union(extrudar(gravado, -1, GRAVACAO), engine="manifold")
        solido = trimesh.boolean.difference([solido, corte], engine="manifold")
    assert solido.is_watertight, "malha aberta"
    return solido


# ───────────── prévia (mapa de alturas iluminado) ─────────────
PX = 14  # pixels por mm


def mascara(geom, lado):
    """Rasteriza a forma (furos respeitados) numa máscara booleana."""
    img = Image.new("L", (lado, lado), 0)
    d = ImageDraw.Draw(img)
    px = lambda cs: [(lado / 2 + x * PX, lado / 2 - (y - 2.5) * PX) for x, y in cs]
    for p in partes(geom.buffer(0)):
        tmp = Image.new("L", (lado, lado), 0)
        dt = ImageDraw.Draw(tmp)
        dt.polygon(px(p.exterior.coords), fill=255)
        for furo in p.interiors:
            dt.polygon(px(furo.coords), fill=0)
        img.paste(255, mask=tmp)
    return np.array(img) > 0


def mapa_alturas(camadas, fundo, lado):
    h = np.where(mascara(fundo, lado), BASE, 0.0)
    for _, forma, alt in camadas:
        h = np.where(mascara(forma, lado), np.maximum(h, BASE + alt), h)
    return h


def iluminar(h, cor):
    from scipy.ndimage import gaussian_filter
    hs = gaussian_filter(h, 1.3)
    gy, gx = np.gradient(hs * PX * 0.9)
    n = np.dstack([-gx, -gy, np.ones_like(hs)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    luz = np.array([-0.45, -0.55, 0.70]); luz /= np.linalg.norm(luz)
    dif = np.clip(n @ luz, 0, 1)
    meio = luz + np.array([0, 0, 1.0]); meio /= np.linalg.norm(meio)
    brilho = np.clip(n @ meio, 0, 1) ** 40
    tom = 0.30 + 0.75 * dif + 0.05 * (hs - BASE)
    rgb = np.clip(tom[..., None] * np.array(cor) / 255 + 0.35 * brilho[..., None], 0, 1)
    return rgb, gaussian_filter((h > 0).astype(float), 0.7)


def previa():
    lado = int(90 * PX)
    fundo_cor = np.array([0.965, 0.945, 0.910])
    cores = {"1": (226, 178, 62), "2": (188, 192, 198), "3": (190, 122, 72)}
    quadros = []
    molde = contorno()
    for lugar, cor in cores.items():
        h = mapa_alturas(frente(), molde, lado)
        rgb, a = iluminar(h, cor)
        quadros.append(rgb * a[..., None] + fundo_cor * (1 - a[..., None]))
    # verso do 1º lugar (como se vê ao virar a medalha)
    visto = affinity.scale(verso(1), -1, 1, origin=(0, 0))
    hv = np.where(mascara(molde, lado), BASE, 0.0)
    hv = np.where(mascara(visto, lado), BASE - GRAVACAO, hv)
    rgb, a = iluminar(hv, cores["1"])
    quadros.append(rgb * a[..., None] + fundo_cor * (1 - a[..., None]))
    folha = np.vstack([np.hstack(quadros[:2]), np.hstack(quadros[2:])])
    Image.fromarray((folha * 255).astype(np.uint8)).save(SAIDA / "medalha-preview.png")


if __name__ == "__main__":
    for lugar, nome in [(1, "medalha-1-lugar"), (2, "medalha-2-lugar"), (3, "medalha-3-lugar"), (None, "medalha-lisa")]:
        m = montar(lugar)
        m.export(SAIDA / f"{nome}.stl")
        print(nome, "ok —", m.extents.round(2), "mm,", round(m.volume / 1000, 2), "cm³")
    previa()
