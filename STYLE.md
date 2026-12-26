# Kickflip City style guide: laser neon

Dark fills, glowing 1px edges, bloom. Every asset must follow this.

- **Fills:** near-black purples (`#0a0120` road, `#07010f` UI). Never bright fills; bloom threshold relies on it.
- **Edges (glow):** cyan `#00f0ff`, magenta `#ff2fd0`, gold `#ffe14a`, red `#ff3b5c` for danger.
- **Zone grids:** forest `#1fff8a`, city `#ff2fd0`, desert `#ff9a1f`, beach `#00e5ff`, mountains `#9b7bff`.
- **Sky:** dark top, hot horizon glow, striped synthwave sun, cyan moon. Horizon colours stay under bloom threshold.
- **Obstacles:** red edges. Ramps: orange. Rails: gold. Rings: gold. Checkpoint gate: cyan and magenta.
- **UI type:** Chakra Petch bold italic, uppercase labels, text glow via `text-shadow`. Buttons: cyan fill with glow, outlined magenta for secondary.
- **Mobile first:** 44px minimum touch targets, safe-area insets, canvas sized from the window, pixel ratio capped at 2.
