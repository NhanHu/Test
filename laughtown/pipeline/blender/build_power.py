"""'COPY' kit -> out/power_assets.glb. Dark House kit plus the town square and action props:
  Stage, Podium      ceremony stage (from build_words)
  CityHall, Fountain town square (from build_assets)
  Car                small car
  Truck              box truck (nose toward -Y)
  Scroll             rolled scroll held by the judge (grip at origin)
"""
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_assets as K  # noqa: E402
import build_forge as F  # noqa: E402
import build_hide as Hd  # noqa: E402
import build_words as Wd  # noqa: E402
import build_dark as Dk  # noqa: E402

K.PALETTE.update({"TruckBody": "#E5533D", "TruckBox": "#F4F1EA", "TruckGlass": "#2A3550", "ScrollPaper": "#F3E6C4", "ScrollRod": "#8A5A35"})
box, cyl, blob, link = K.box, K.cyl, K.blob, K.link


def truck():
    r = link(bpy.data.objects.new("Truck", None))
    box("TKCab", (3.2, 3.0, 3.0), (0, -4.0, 2.2), "TruckBody", r, bevel=0.25)
    box("TKGlass", (3.24, 1.2, 1.2), (0, -4.6, 2.9), "TruckGlass", r, bevel=0.1)
    box("TKBox", (3.4, 7.0, 4.0), (0, 1.4, 2.9), "TruckBox", r, bevel=0.12)
    box("TKStripe", (3.44, 7.02, 0.5), (0, 1.4, 2.0), "TruckBody", r)
    box("TKChassis", (2.8, 10.2, 0.6), (0, -0.6, 0.9), "Tyre", r)
    for x in (-1.45, 1.45):
        for y in (-4.0, 0.2, 3.6):
            cyl("TKTyre", 0.75, 0.6, (x, y, 0.75), "Tyre", r, axis="X", verts=18, bevel=0.08)
            cyl("TKHub", 0.35, 0.62, (x, y, 0.75), "Hub", r, axis="X", verts=12)
    for x in (-1.1, 1.1):
        box("TKLight", (0.6, 0.12, 0.35), (x, -5.52, 1.6), "Lamp", r, bevel=0.05)
    box("TKGrill", (2.0, 0.1, 0.8), (0, -5.52, 1.6), "Hub", r)


def scroll():
    r = link(bpy.data.objects.new("Scroll", None))   # grip at origin, sheet faces -Y
    box("SCPaper", (1.9, 0.03, 2.4), (0, 0, 1.2), "ScrollPaper", r)
    for z in (0.0, 2.4):
        cyl("SCRod", 0.12, 2.3, (0, 0, z), "ScrollRod", r, axis="X", verts=12)


def main():
    out = Path(__file__).resolve().parent.parent / "out" / "power_assets"
    bpy.ops.wm.read_factory_settings(use_empty=True)
    K._mats.clear()
    K.character(); F.character_adult(); K.accessories(); F.hair()
    K.house_a(); K.house_b(); K.tree(); K.pine(); K.bush(); K.lamp(); K.cloud(); K.sign()
    K.car(); K.city_hall(); K.fountain()
    Hd.shop(); Hd.props()
    Wd.stage(); Wd.podium(); Wd.living(); Wd.small_props()
    Dk.airplane(); Dk.small()
    truck(); scroll()
    bpy.ops.wm.save_as_mainfile(filepath=str(out.with_suffix(".blend")))
    bpy.ops.export_scene.gltf(filepath=str(out.with_suffix(".glb")), export_format="GLB", export_apply=True, export_yup=True, export_animations=False)
    print("wrote", out.with_suffix(".glb"))


if __name__ == "__main__":
    main()
