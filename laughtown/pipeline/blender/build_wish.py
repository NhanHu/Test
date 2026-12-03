"""'The Wish Machine' kit -> out/wish_assets.glb. The COPY kit plus:
  WishMachine  arcade-style wish booth (front -Y, i.e. +Z in three.js); screen slot left empty (drawn in three.js)
  Coin         gold coin, faces -Y
  IceCream     cone with two scoops (grip at origin)
  DoorSlab     a loose front door with knob (hinge edge at origin)
"""
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_assets as K  # noqa: E402
import build_power as Pw  # noqa: E402

K.PALETTE.update({"WMBody": "#7B3FE4", "WMTrim": "#F2C230", "WMDark": "#2A1F45", "WMGlass": "#BFE9FF", "Bulb": "#FFF4C2", "Gold": "#F2C230",
                  "Cone": "#D9A35A", "ScoopPink": "#F7A8C8", "ScoopMint": "#A8F0D0", "DoorRed": "#B5533C", "Knob": "#E8C76A"})
box, cyl, blob, link = K.box, K.cyl, K.blob, K.link


def wish_machine():
    r = link(bpy.data.objects.new("WishMachine", None))
    box("WMBase", (5.6, 3.6, 1.0), (0, 0, 0.5), "WMDark", r, bevel=0.15)
    box("WMBody", (5.0, 3.2, 6.4), (0, 0, 4.2), "WMBody", r, bevel=0.3)
    box("WMTrimL", (0.35, 3.3, 6.5), (-2.55, 0, 4.2), "WMTrim", r, bevel=0.1)
    box("WMTrimR", (0.35, 3.3, 6.5), (2.55, 0, 4.2), "WMTrim", r, bevel=0.1)
    box("WMScreenFrame", (3.9, 0.2, 2.6), (0, -1.65, 5.2), "WMDark", r, bevel=0.1)
    box("WMPanel", (4.2, 0.6, 1.2), (0, -1.75, 3.0), "WMDark", r, bevel=0.1)
    box("WMSlot", (0.7, 0.1, 0.18), (-1.0, -2.07, 3.2), "Gold", r)
    box("WMTray", (1.2, 0.6, 0.5), (1.0, -1.95, 2.0), "WMDark", r, bevel=0.08)
    cyl("WMButton", 0.32, 0.2, (0.9, -2.08, 3.15), "Lamp", r, axis="Y", verts=20)
    box("WMTop", (5.6, 3.6, 0.6), (0, 0, 7.7), "WMTrim", r, bevel=0.15)
    blob("WMDome", 2.0, (0, 0, 8.0), "WMGlass", r)
    blob("WMOrb", 0.9, (0, 0, 9.0), "Lamp", r)
    for i in range(9):
        x = -2.2 + i * 0.55
        blob("WMBulb", 0.16, (x, -1.82, 7.0), "Bulb", r)
        blob("WMBulb", 0.16, (x, -1.82, 1.4), "Bulb", r)
    for z in (2.0, 3.0, 4.0, 5.0, 6.0):
        blob("WMBulb", 0.16, (-2.75, -1.6, z), "Bulb", r)
        blob("WMBulb", 0.16, (2.75, -1.6, z), "Bulb", r)
    # star on top
    st = box("WMStar", (1.2, 0.3, 1.2), (0, 0, 11.0), "WMTrim", r, bevel=0.1)
    st.rotation_euler[1] = 0.785


def coin():
    r = link(bpy.data.objects.new("Coin", None))
    cyl("CoinDisc", 0.45, 0.1, (0, 0, 0), "Gold", r, axis="Y", verts=28, bevel=0.03)
    box("CoinStar", (0.3, 0.12, 0.3), (0, 0, 0), "WMTrim", r)


def ice_cream():
    r = link(bpy.data.objects.new("IceCream", None))
    cyl("ICCone", 0.32, 1.1, (0, 0, 0.45), "Cone", r, verts=14)
    blob("ICScoop1", 0.42, (0, 0, 1.15), "ScoopPink", r)
    blob("ICScoop2", 0.38, (0, 0, 1.6), "ScoopMint", r)


def door_slab():
    r = link(bpy.data.objects.new("DoorSlab", None))
    box("DSlab", (2.0, 0.25, 4.0), (1.0, 0, 2.0), "DoorRed", r, bevel=0.06)
    box("DPanel", (1.4, 0.28, 1.4), (1.0, 0, 2.9), "DoorRed", r, bevel=0.05)
    box("DPanel2", (1.4, 0.28, 1.4), (1.0, 0, 1.1), "DoorRed", r, bevel=0.05)
    blob("DKnob", 0.14, (1.7, -0.2, 2.0), "Knob", r)


def main():
    out = Path(__file__).resolve().parent.parent / "out" / "wish_assets"
    bpy.ops.wm.read_factory_settings(use_empty=True)
    K._mats.clear()
    K.character(); Pw.F.character_adult(); K.accessories(); Pw.F.hair()
    K.house_a(); K.house_b(); K.tree(); K.pine(); K.bush(); K.lamp(); K.cloud(); K.sign()
    K.car(); K.city_hall(); K.fountain()
    Pw.Hd.shop(); Pw.Hd.props()
    Pw.Wd.stage(); Pw.Wd.podium(); Pw.Wd.living(); Pw.Wd.small_props()
    Pw.Dk.airplane(); Pw.Dk.small()
    Pw.truck(); Pw.scroll()
    wish_machine(); coin(); ice_cream(); door_slab()
    bpy.ops.wm.save_as_mainfile(filepath=str(out.with_suffix(".blend")))
    bpy.ops.export_scene.gltf(filepath=str(out.with_suffix(".glb")), export_format="GLB", export_apply=True, export_yup=True, export_animations=False)
    print("wrote", out.with_suffix(".glb"))


if __name__ == "__main__":
    main()
