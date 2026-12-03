# Blocky shorts pipeline (Blender → Three.js → MP4)

```
blender/build_character.py   single test character  -> out/character.glb/.blend
blender/build_assets.py      full asset kit         -> out/assets.glb/.blend
web/src/animations.js        keyframe clip library (idle, walk, run, jump, wave, dance)
web/src/short.js             scene, cast, cameras, captions, post-processing
render_short.py              headless Chrome frame render -> out/frames/*.png
```

## Make a short
```bash
python3 blender/build_assets.py          # 1. model (Blender 5.3, bpy)
cd web && npm run short                  # 2. bundle scene -> out/short.html
cd .. && python3 render_short.py all 1   # 3. render 120 frames at 1080x1920
ffmpeg -framerate 30 -i out/frames/f%04d.png -c:v libx264 -preset veryfast -crf 16 -pix_fmt yuv420p out/short.mp4
```
Preview single frames: `python3 render_short.py 15,55,80,110 0.5`

## Conventions
- Characters face +Z (Three.js). Joints: Root(position) › Torso › Head, Left/RightArm, Left/RightLeg.
- Arm/leg x < 0 swings forward; torso x > 0 leans forward; LeftArm z > 0 / RightArm z < 0 raises sideways.
- Accessories (`Acc_*`) have their origin at the neck, so they attach to Head at (0,0,0).
- Material names are recolour slots: Skin, Shirt, ArmLower (= Shirt for long sleeves), Pants, Shoes, Hair, HatBand, Wall, Roof, Door…
- Faces are drawn canvas decals: neutral, scared, scream, angry, shout.
- Render look: ACES tone mapping, soft VSM sun shadows, GTAO ambient occlusion, light bloom, saturation + vignette grade.
