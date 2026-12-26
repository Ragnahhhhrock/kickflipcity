# Kickflip City

Mobile-first open-city isometric skateboarding game (canvas 2D, no dependencies), inspired by 720°. Roam the city, enter four skate parks (slalom, downhill, jump, half-pipe), win medals, shop for gear and outrun patrol drones.

- **Steering:** tilt the phone (the tilt acts as a thumb stick: direction and strength), or drag the left side of the screen. Buttons for KICK and JUMP.
- Source in `src/`, bundle with `npm i && npm run build` into `public/game.js` (committed).
- The 3D neon downhill experiment is kept in `game3d/` (`npm run build:neon`, not deployed) and its style previews in `previews-src/` (`npm run build:previews`).
- Deployed to https://www.kickflipcity.com via Cloudflare Workers static assets (`wrangler.jsonc`).

[![Part of 30 Products 30 Days](https://img.shields.io/badge/Part%20of-30%20Products%2030%20Days-ff4fb0)](https://30products30days.com)
