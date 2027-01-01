# Happy Land

An interactive 3D website for the Happy Land building in Sulaymaniyah. Scrolling flies from high above the city, over the map, down to the building, and then through each floor: cafe, gym, gymnastics and kids' playground.

- `npm install`, then `npm run dev` to work on it, or `npm run build` to create the finished site in `out/`. That folder can go on any web host.
- **Phone numbers, name and location:** `src/lib/config.ts`. A floor with no WhatsApp number says "coming soon".
- **All text (English, Arabic, Sorani):** `src/lib/i18n.ts`
- **Building size:** `tools/blender/dims.json` (20 m wide, 32 m deep, 4 m per floor; provisional). The website and the modelling scripts both read it.
- **Scroll timing and camera:** `src/lib/world.ts`
- **People and what they do:** `src/scene/floors/`, `src/scene/Person.tsx`, `src/scene/rig.ts`
- **Lighting:** `src/scene/gi.ts` and `src/scene/Sky.tsx`
- **Sound:** `src/lib/audio.ts`, recordings in `public/audio/`
- **Credits and licences:** `CREDITS.md`

Phones and slower computers get a lighter picture automatically. Add `?hq` or `?lq` to the address to force either one, and `?nogl` to see the page shown when 3D is not available.

## Rebuilding the models and light
Only needed when the building or rooms change. It uses Blender as a Python module (`pip install bpy`).

1. `tools/blender/build.py 0 bake 40 1024` models a floor and bakes its light (`0` to `3`, `ext` for the outside, `street`, `props`).
2. `tools/blender/light.py <file>_light.npz public/3d/light 0` cleans and encodes the light.
3. `node tools/pack.mjs <file>_raw.glb public/3d/0.glb --bare` compresses the model.

`tools/people/` makes the people, `tools/geo/` the map and terrain, `tools/audio/` the sounds.
