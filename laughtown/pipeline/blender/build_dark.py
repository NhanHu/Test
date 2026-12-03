"""'The Dark House' kit -> out/dark_assets.glb. Last Words kit plus:
  Airplane     small passenger plane (nose toward -Y)
  Nightlight   round base + glass bulb (Bulb slot glows in Three.js)
  Stove        kitchen stove with two burners and an oven door
  Pot          cooking pot with handles
  Clipboard    board + clip (grip at origin)
  Frame        standing picture frame (photo slot PhotoSlot textured in Three.js)
  Letter       folded letter (paper slot textured in Three.js)
  Mailbox2     post + box
"""
import math
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_assets as K  # noqa: E402
import build_forge as F  # noqa: E402
import build_hide as Hd  # noqa: E402
import build_words as Wd  # noqa: E402

K.PALETTE.update({
    "PlaneBody": "#F4F6FA", "PlaneStripe": "#E5533D", "PlaneWin": "#2A3550", "PlaneWing": "#C9CFD8",
    "NLBase": "#E8DCC8", "Bulb": "#FFE7A8", "Steel": "#9AA3AE", "StoveWhite": "#F2F2F0", "Burner": "#2A2B30",
    "PotRed": "#C0392B", "Board": "#B98A52", "Clip": "#9AA0A8", "Paper": "#FBF8EF", "FrameWood": "#8A5A35",
    "PhotoSlot": "#ffffff", "MailBlue": "#2F5D8A",
})
box, cyl, blob, link = K.box, K.cyl, K.blob, K.link


def airplane():
    r = link(bpy.data.objects.new("Airplane", None))
    o = cyl("APBody", 1.0, 14, (0, 0, 0), "PlaneBody", r, axis="Y", verts=20)
    blob("APNose", 1.0, (0, -7.0, 0), "PlaneBody", r, scale=(1, 1.4, 1), subd=2)
    blob("APTailc", 0.9, (0, 7.0, 0.1), "PlaneBody", r, scale=(0.8, 1.6, 0.8), subd=2)
    box("APWing", (16, 2.6, 0.25), (0, -0.5, -0.3), "PlaneWing", r, bevel=0.08)
    box("APFin", (0.25, 2.4, 3.2), (0, 7.6, 1.9), "PlaneStripe", r, bevel=0.06)
    box("APStab", (5.6, 1.6, 0.2), (0, 7.8, 0.3), "PlaneWing", r, bevel=0.05)
    box("APStripe", (2.04, 12, 0.3), (0, 0, -0.05), "PlaneStripe", r)
    for i in range(9):
        box(f"APWin{i}", (2.05, 0.5, 0.35), (0, -4.6 + i * 1.1, 0.42), "PlaneWin", r)
    for s in (-1, 1):
        cyl(f"APEng{s}", 0.45, 1.8, (s * 3.6, -1.2, -0.8), "PlaneWing", r, axis="Y", verts=14)


def nightlight():
    r = link(bpy.data.objects.new("Nightlight", None))
    cyl("NLB", 0.45, 0.25, (0, 0, 0.12), "NLBase", r, verts=20)
    cyl("NLNeck", 0.18, 0.25, (0, 0, 0.35), "Steel", r, verts=12)
    blob("NLBulb", 0.42, (0, 0, 0.82), "Bulb", r, subd=2)


def kitchen():
    r = link(bpy.data.objects.new("Stove", None))
    box("STBody", (4.4, 3.0, 3.0), (0, 0, 1.5), "StoveWhite", r, bevel=0.06)
    box("STTop", (4.5, 3.1, 0.15), (0, 0, 3.05), "Burner", r)
    for x in (-1.1, 1.1):
        cyl(f"STBurn{x}", 0.7, 0.06, (x, -0.2, 3.15), "Steel", r, verts=20)
    box("STDoor", (3.4, 0.1, 1.7), (0, -1.52, 1.2), "Burner", r, bevel=0.04)
    box("STHandle", (2.6, 0.2, 0.12), (0, -1.65, 2.2), "Steel", r)
    box("STBack", (4.4, 0.4, 1.0), (0, 1.35, 3.6), "StoveWhite", r, bevel=0.05)
    r = link(bpy.data.objects.new("Pot", None))
    cyl("POBody", 0.75, 0.9, (0, 0, 0.45), "PotRed", r, verts=20)
    cyl("POLid", 0.78, 0.08, (0, 0, 0.94), "PotRed", r, verts=20)
    for s in (-1, 1):
        box(f"POHand{s}", (0.45, 0.2, 0.12), (s * 0.95, 0, 0.75), "Burner", r)


def small():
    r = link(bpy.data.objects.new("Clipboard", None))   # grip at origin, board faces -Y
    box("CBBoard", (1.3, 0.06, 1.8), (0, 0, 0.9), "Board", r, bevel=0.03)
    box("CBPaper", (1.15, 0.07, 1.5), (0, -0.01, 0.82), "Paper", r)
    box("CBClip", (0.5, 0.12, 0.2), (0, -0.04, 1.72), "Clip", r, bevel=0.02)
    r = link(bpy.data.objects.new("Frame", None))
    box("FRBack", (1.6, 0.12, 2.0), (0, 0, 1.0), "FrameWood", r, bevel=0.05)
    box("FRPhoto", (1.3, 0.02, 1.7), (0, -0.07, 1.0), "PhotoSlot", r)
    r = link(bpy.data.objects.new("Letter", None))
    box("LTPaper", (1.6, 0.03, 2.1), (0, 0, 1.05), "Paper", r)
    r = link(bpy.data.objects.new("Mailbox2", None))
    box("MBPost", (0.3, 0.3, 3.2), (0, 0, 1.6), "FrameWood", r)
    box("MBBox", (0.9, 1.6, 0.9), (0, 0, 3.5), "MailBlue", r, bevel=0.15)


def main():
    out = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "out" / "dark_assets")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    K._mats.clear()
    K.character(); F.character_adult(); K.accessories(); F.hair()
    K.house_a(); K.house_b(); K.tree(); K.pine(); K.bush(); K.lamp(); K.cloud(); K.sign()
    Hd.shop(); Hd.props()
    Wd.living(); Wd.dinner_table(); Wd.small_props()
    airplane(); nightlight(); kitchen(); small()
    bpy.ops.wm.save_as_mainfile(filepath=str(out.with_suffix(".blend")))
    bpy.ops.export_scene.gltf(filepath=str(out.with_suffix(".glb")), export_format="GLB", export_apply=True, export_yup=True, export_animations=False)
    print("wrote", out.with_suffix(".glb"))


if __name__ == "__main__":
    main()
