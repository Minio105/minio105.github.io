"""
FRONT 1943 — generator modeli WWII w prawdziwym Blenderze.

Blender nie jest wymagany do gry (modele są wbudowane w models.js),
ale jeśli go zainstalujesz, ten skrypt wygeneruje pełne modele 3D:

    blender --background --python generate_ww2.py -- --kind spitfire
    blender --background --python generate_ww2.py -- --kind all

Wyniki trafiają do tools/blender/output/:
    <kind>.glb          — model glTF 2.0
    <kind>_game.js      — tablica BLENDER_MODEL_<KIND> do silnika gry
    <kind>_texture.png  — proceduralna tekstura

Układ: X w prawo, Y do góry, Z do przodu (w grze).
"""

import json
import math
import os
import sys

try:
    import bpy
except ImportError:
    print("BLENDER NIE JEST DOSTĘPNY — uruchom ten skrypt przez: blender --background --python generate_ww2.py")
    sys.exit(1)

KINDS = ["spitfire", "bf109", "mustang", "stuka", "sherman", "tiger"]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "output")
os.makedirs(OUT, exist_ok=True)


class Builder:
    """Buduje ściany w współrzędnych gry: X prawo, Y góra, Z przód."""

    def __init__(self):
        self.faces = []

    def add(self, pts, color):
        self.faces.append({"pts": [list(p) for p in pts], "c": list(color)})

    def box(self, x, y, z, w, h, d, c):
        x0, x1 = x - w / 2, x + w / 2
        y0, y1 = y - h / 2, y + h / 2
        z0, z1 = z - d / 2, z + d / 2
        self.add([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]], c)
        self.add([[x1,y0,z1],[x0,y0,z1],[x0,y1,z1],[x1,y1,z1]], c)
        self.add([[x0,y0,z1],[x0,y0,z0],[x0,y1,z0],[x0,y1,z1]], c)
        self.add([[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]], c)
        self.add([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]], c)
        self.add([[x0,y0,z1],[x1,y0,z1],[x1,y0,z0],[x0,y0,z0]], c)

    def prism(self, cx, cy, cz, r, h, n, c, phase=0.0):
        top, bot = [], []
        for i in range(n):
            a = phase + i * math.pi * 2 / n
            x, z = cx + math.cos(a) * r, cz + math.sin(a) * r
            bot.append([x, cy - h/2, z]); top.append([x, cy + h/2, z])
        for i in range(n):
            j = (i + 1) % n
            self.add([bot[i], bot[j], top[j], top[i]], c)
        self.add(top, c); self.add(list(reversed(bot)), c)


OLIVE=(74,92,58); OLIVE2=(58,74,48); SAND=(150,137,96); SAND2=(118,108,76)
GREY=(92,98,104); GREY2=(66,72,78); RAF=(86,104,74); RAF2=(118,105,72)
LUFT=(104,108,96); LUFT2=(70,76,68); YELLOW=(202,166,72); US=(96,110,84); US2=(122,132,108)
STEEL=(132,140,148); DARK=(38,44,52); GLASS=(30,58,86); GLASSLT=(92,142,176)
RED=(186,52,48); BLUE=(52,102,176); WHITE=(222,226,222); RUBBER=(30,32,34)


def wing_pair(b, root, tip, c, lower_c=None):
    for s in (-1, 1):
        upper = [[s*x, y, z] for x, y, z in root + tip]
        b.add(upper, c)
        b.add([[p[0], p[1]-0.20, p[2]] for p in upper], lower_c or c)


def build_spitfire():
    b = Builder()
    b.box(0,0,0,1.45,1.15,9.0,RAF)
    b.add([[0,0,5.8],[-.72,-.5,4.5],[-.72,.5,4.5]],RAF2)
    b.add([[0,0,5.8],[.72,.5,4.5],[.72,-.5,4.5]],RAF2)
    for s in (-1,1):
        w=[[s*.7,.25,2.6],[s*2.4,.34,2.3],[s*5,.55,1.4],[s*7.6,.72,.15],
           [s*8.6,.78,-1],[s*8,.75,-2.4],[s*5.6,.62,-3.2],[s*2.4,.42,-3.4],[s*.7,.22,-3.2]]
        b.add(w,RAF); b.add([[p[0],p[1]-.22,p[2]] for p in w],RAF2)
        b.add([[s*4.4,.665,-.55],[s*6,.71,-.55],[s*6,.71,-1.3],[s*4.4,.665,-1.3]],WHITE)
        b.add([[s*4.7,.672,-.72],[s*5.7,.70,-.72],[s*5.7,.70,-1.12],[s*4.7,.672,-1.12]],BLUE)
        b.add([[s*.6,.5,-3.7],[s*3.5,.62,-4.5],[s*3.3,.6,-5.5],[s*.6,.48,-5.2]],RAF)
    b.add([[0,.5,-3.6],[0,2.8,-5.1],[0,2.6,-5.5],[0,.5,-5.2]],RAF2)
    b.add([[-.58,.55,1.4],[-.5,1.45,.6],[.5,1.45,.6],[.58,.55,1.4]],GLASS)
    b.add([[-.5,1.45,.6],[-.42,1.35,-1.2],[.42,1.35,-1.2],[.5,1.45,.6]],GLASSLT)
    b.add([[-.12,-2.9,6.05],[.12,-2.9,6.05],[.12,0,6.05],[-.12,0,6.05]],STEEL)
    b.add([[-.12,0,6.05],[.12,0,6.05],[.12,2.9,6.05],[-.12,2.9,6.05]],STEEL)
    return b.faces


def build_bf109():
    b = Builder()
    b.box(0,0,-.2,1.35,1.1,8.6,LUFT)
    b.add([[0,0,4.6],[-.65,-.45,3.7],[-.65,.45,3.7]],YELLOW)
    b.add([[0,0,4.6],[.65,.45,3.7],[.65,-.45,3.7]],YELLOW)
    for s in (-1,1):
        w=[[s*.66,.28,1.9],[s*3.4,.36,1.1],[s*6.8,.46,-.5],[s*7.4,.44,-1.4],
           [s*6.6,.42,-2.3],[s*3.2,.32,-2.5],[s*.66,.24,-2.3]]
        b.add(w,LUFT); b.add([[p[0],p[1]-.2,p[2]] for p in w],LUFT2)
        b.add([[s*.6,.5,-3.4],[s*3.1,.58,-4.2],[s*3,.56,-5.1],[s*.6,.48,-4.9]],LUFT)
        b.add([[s*.9,-.5,.4],[s*2.1,-2.1,.1],[s*2.25,-2.05,.1],[s*1.05,-.48,.55]],DARK)
        b.add([[s*2,-2.4,-.25],[s*2.4,-2.4,-.25],[s*2.4,-2.05,-.25],[s*2,-2.05,-.25]],RUBBER)
    b.add([[0,.5,-3.4],[0,2.5,-4.7],[0,2.3,-5.1],[0,.5,-4.9]],LUFT2)
    b.add([[-.5,.55,1],[-.45,1.35,.25],[.45,1.35,.25],[.5,.55,1]],GLASS)
    b.add([[-.1,-2.5,4.9],[.1,-2.5,4.9],[.1,0,4.9],[-.1,0,4.9]],STEEL)
    b.add([[-.1,0,4.9],[.1,0,4.9],[.1,2.5,4.9],[-.1,2.5,4.9]],STEEL)
    return b.faces


def build_mustang():
    b = Builder()
    b.box(0,0,-.4,1.5,1.2,10.4,US)
    b.add([[0,0,5.4],[-.75,-.5,4.4],[-.75,.5,4.4]],STEEL)
    b.add([[0,0,5.4],[.75,.5,4.4],[.75,-.5,4.4]],STEEL)
    for s in (-1,1):
        w=[[s*.72,.28,2.2],[s*3,.36,1.5],[s*6.4,.45,.1],[s*8.4,.5,-1.5],
           [s*8.2,.48,-2.4],[s*5.4,.4,-2.9],[s*2.4,.32,-2.7],[s*.72,.24,-2.6]]
        b.add(w,US); b.add([[p[0],p[1]-.2,p[2]] for p in w],US2)
        b.add([[s*.7,.5,-4.2],[s*3.4,.6,-5],[s*3.2,.58,-6],[s*.7,.48,-5.6]],US)
        b.add([[s*3.8,.46,-.9],[s*5.4,.48,-1.05],[s*5.4,.48,-1.6],[s*3.8,.46,-1.45]],BLUE)
        b.add([[s*4.05,.47,-1],[s*5.15,.48,-1.12],[s*5.15,.48,-1.5],[s*4.05,.47,-1.38]],WHITE)
        b.add([[s*4.4,.48,-1.12],[s*4.8,.48,-1.2],[s*4.8,.48,-1.42],[s*4.4,.48,-1.34]],RED)
    b.add([[0,.5,-4.2],[0,2.7,-5.6],[0,2.5,-6],[0,.5,-5.6]],US2)
    b.add([[-.6,.5,2],[-.66,1.45,1],[-.5,1.7,-.2],[.5,1.7,-.2],[.66,1.45,1],[.6,.5,2]],GLASSLT)
    b.add([[-.1,-2.9,5.65],[.1,-2.9,5.65],[.1,0,5.65],[-.1,0,5.65]],STEEL)
    b.add([[-.1,0,5.65],[.1,0,5.65],[.1,2.9,5.65],[-.1,2.9,5.65]],STEEL)
    return b.faces


def build_stuka():
    b = Builder()
    b.box(0,0,-.3,1.5,1.3,8.4,LUFT)
    b.add([[0,0,4.4],[-.75,-.55,3.5],[-.75,.55,3.5]],LUFT2)
    b.add([[0,0,4.4],[.75,.55,3.5],[.75,-.55,3.5]],LUFT2)
    for s in (-1,1):
        w=[[s*.72,.25,2.2],[s*2.6,-.05,1.2],[s*4.6,.18,-.3],[s*7.2,.62,-1.6],
           [s*7.8,.6,-2.4],[s*6.4,.55,-3],[s*3,.1,-2.6],[s*.72,.2,-2.4]]
        b.add(w,LUFT); b.add([[p[0],p[1]-.22,p[2]] for p in w],LUFT2)
        b.add([[s*1,-.6,1],[s*2.4,-2.9,.8],[s*2.6,-2.85,.8],[s*1.2,-.58,1.2]],DARK)
        b.add([[s*2.2,-3.15,.45],[s*2.9,-3.15,.45],[s*2.9,-2.7,.45],[s*2.2,-2.7,.45]],RUBBER)
        b.add([[s*.6,.5,-3.6],[s*3.3,.58,-4.5],[s*3.2,.56,-5.4],[s*.6,.48,-5]],LUFT)
    b.add([[0,.5,-3.6],[0,2.6,-5],[0,2.4,-5.4],[0,.5,-5]],LUFT2)
    b.add([[-.55,.55,1.3],[-.5,1.3,.4],[.5,1.3,.4],[.55,.55,1.3]],GLASS)
    b.add([[-.35,-1.1,-.8],[.35,-1.1,-.8],[.35,-1.1,-2.9],[-.35,-1.1,-2.9]],DARK)
    b.add([[-.35,-1.45,-.8],[.35,-1.45,-.8],[.35,-1.45,-2.9],[-.35,-1.45,-2.9]],GREY2)
    b.add([[-.1,-2.7,4.7],[.1,-2.7,4.7],[.1,0,4.7],[-.1,0,4.7]],STEEL)
    b.add([[-.1,0,4.7],[.1,0,4.7],[.1,2.7,4.7],[-.1,2.7,4.7]],STEEL)
    return b.faces


def build_sherman():
    b = Builder()
    b.box(0,.85,0,2.4,1.25,4.6,SAND)
    b.box(0,1.55,1.1,2.1,.8,2,SAND2)
    for s in (-1,1):
        b.box(s*1.35,.48,0,.62,1,4.9,RUBBER)
        for i in range(7):
            b.box(s*1.36,.48,-2+i*.67,.68,.14,.22,DARK)
    b.prism(0,2.1,-.3,1.05,.95,8,SAND,math.pi/8)
    b.box(0,2.45,.75,.85,.5,.6,SAND2)
    b.box(0,2.05,2,.24,.24,3.4,STEEL)
    b.box(0,2.05,3.75,.36,.36,.3,DARK)
    b.box(-.55,2.65,-.3,.2,.2,.2,GLASS)
    b.box(.55,2.65,-.3,.2,.2,.2,GLASS)
    return b.faces


def build_tiger():
    b = Builder()
    b.box(0,.9,0,2.9,1.35,5.6,GREY)
    b.box(0,1.65,1.2,2.55,.85,2.4,GREY2)
    for s in (-1,1):
        b.box(s*1.62,.52,0,.72,1.1,5.9,RUBBER)
        for i in range(8):
            b.box(s*1.63,.52,-2.5+i*.7,.78,.15,.24,DARK)
    b.prism(0,2.35,-.4,1.25,1.1,8,GREY,math.pi/8)
    b.prism(0,3,-.6,.5,.5,8,GREY2,math.pi/8)
    b.box(0,2.35,2.8,.28,.28,4.6,STEEL)
    b.box(0,2.35,5.15,.42,.42,.35,DARK)
    b.box(-.62,3.05,-.6,.2,.2,.2,GLASS)
    b.box(.62,3.05,-.6,.2,.2,.2,GLASS)
    b.add([[-1.45,.4,2.8],[1.45,.4,2.8],[1.45,1.5,2.8],[-1.45,1.5,2.8]],GREY2)
    return b.faces


BUILDERS = {
    "spitfire": build_spitfire, "bf109": build_bf109,
    "mustang": build_mustang, "stuka": build_stuka,
    "sherman": build_sherman, "tiger": build_tiger,
}


def export(kind):
    faces = BUILDERS[kind]()
    #_blender: (x, forward, up) = game (x, z, y)
    mesh = bpy.data.meshes.new(kind + "_mesh")
    verts = [(p[0], p[2], p[1]) for f in faces for p in f["pts"]]
    polys, idx = [], 0
    for f in faces:
        n = len(f["pts"])
        polys.append(tuple(range(idx, idx + n)))
        idx += n
    mesh.from_pydata(verts, [], polys)
    mesh.update()
    obj = bpy.data.objects.new(kind, mesh)
    bpy.context.collection.objects.link(obj)

    mats = {}
    for f in faces:
        key = tuple(f["c"])
        if key not in mats:
            m = bpy.data.materials.new("col_%d_%d_%d" % key)
            m.diffuse_color = (key[0]/255, key[1]/255, key[2]/255, 1)
            mats[key] = len(mesh.materials)
            mesh.materials.append(m)
    for poly, f in zip(mesh.polygons, faces):
        poly.material_index = mats[tuple(f["c"])]

    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, kind + ".glb"),
                              export_format="GLB", use_selection=False)

    js = os.path.join(OUT, kind + "_game.js")
    with open(js, "w", encoding="utf-8") as fh:
        fh.write("// FRONT 1943 + Blender — model %s\n" % kind)
        fh.write("const BLENDER_MODEL_%s = %s;\n" %
                 (kind.upper(), json.dumps(faces, separators=(",", ":"))))
    print("OK %-10s Ścian: %d" % (kind, len(faces)))


args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
kinds = []
for a in args:
    if a.startswith("--kind="):
        kinds.append(a.split("=", 1)[1].lower())
    elif a in KINDS or a == "all":
        kinds.extend(KINDS if a == "all" else [a])
if not kinds:
    kinds = ["all"] if "--kind" not in args else kinds
if not kinds:
    kinds = KINDS
for k in kinds:
    if k in BUILDERS:
        export(k)
    else:
        print("Nieznany model:", k)
