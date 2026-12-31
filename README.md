# Happy Land

An interactive 3D website for the Happy Land building in Sulaymaniyah: scroll and the building opens floor by floor, from the cafe up to the kids' playground.

- `npm install`, then `npm run dev` to work on it, or `npm run build` to create the finished site in `out/`. That folder can go on any web host.
- **Phone numbers, name and location:** `src/lib/config.ts`. A floor with no WhatsApp number says "coming soon".
- **All text (English, Arabic, Sorani):** `src/lib/i18n.ts`
- **The floors:** `src/scene/floors/`. The building and street are next to them in `src/scene/`.
- **Scroll timing and camera:** `src/lib/world.ts`
- **Sound:** `src/lib/audio.ts`, made live in the browser, no sound files.

Phones and slower computers get a lighter picture automatically. Add `?hq` or `?lq` to the address to force either one.
