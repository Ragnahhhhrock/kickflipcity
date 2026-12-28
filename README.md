# Kickflip City

Mobile-first isometric skateboarding game: eight spots (a beachside walk, pools, bowls, a snake run, a plaza, a beach park and a half pipe) and nothing else to do but skate them. Canvas 2D, no runtime dependencies.

- **Steer:** control stick on touch screens (the skater turns to where it points), or left and right buttons and arrow keys on a computer. Left and right spin in the air.
- **Kick** (Space): push for speed; in the air tap to flip or hold to grab; hold at the lip to grind. **Jump** (up arrow or J): ollie, or bigger air when pressed on a wall.
- Source in `src/`; `npm i && npm run build` bundles it into `public/game.js` (committed). Spots are data in `src/04-spots.js`. Look and feel is in `STYLE.md`.
- Soundtrack: three original lo-fi beats tracks synthesised by `music/make.py` into `public/music/`.
- Deployed to https://www.kickflipcity.com via Cloudflare Workers static assets (`wrangler.jsonc`).

Earlier versions: the 720-style isometric city is at commit `c76937e`; the 3D neon downhill is in `game3d/` (`npm run build:neon`, not deployed).

[![Part of 30 Products 30 Days](https://img.shields.io/badge/Part%20of-30%20Products%2030%20Days-e8705a)](https://30products30days.com)
