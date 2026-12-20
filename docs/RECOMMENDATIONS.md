# Kickflip City: playtest findings and replay hooks

## Playtest summary
Ran 8 scripted runs (full skill range, plus a do-nothing run), an 8-minute stress sim (3,100 m, all four stages, no NaNs, no JS errors, worst frame update 5 ms), and UI flows on 390x844, 844x390 and 320x568 (start, jump, pause, resume, quit, death, restart).
Core loop is solid. Findings:

**Fixed in this PR**
- Landscape and small phones: the SKATE button was below the fold on the title screen. Compact layout added.
- Link badges had top-aligned text. Now centred.
- "NEW BEST!" could show when the score only matched the best after rounding.

**Observed, not changed (design calls)**
- A player who never steers lasts about 12 s and a typical run lasts 25-40 s. Run length is capped by 3 hearts that can never be recovered.
- Difficulty stops ramping at 900 m (`hard` clamps), so long runs plateau.
- Obstacle patterns and traffic spawn independently, so traffic can overlap an obstacle row.
- Stage names pop up but there is no goal tied to them.

## Recommendations (ordered by impact on replay)
1. **Instant restart plus "so close" feedback.** Game-over shows how far from best ("212 short of your best") and a ghost marker for best distance on the road. Biggest retry driver in short-run games.
2. **Daily challenge.** Seeded road and pickups per day (seed from date), one shared leaderboard-free score to beat, streak counter on title. Cheap and gives a reason to return tomorrow.
3. **Missions (3 active).** "Grind 3 rails in one run", "Hop over 5 cars", "Reach Night Street". Reward coins; always show progress on the game-over card.
4. **Persistent coins and unlocks.** Coins already exist but are discarded. Bank them for boards, wheel trails, outfits, spark colours. Show the next unlock bar.
5. **Heart recovery.** Rare heart pickup, or a heart for each 1,500 m or perfect combo, so skilled runs can go long and feel earned.
6. **Keep difficulty ramping past 900 m.** Faster cars, tighter hairpins, drone pairs, rail-gap-obstacle combos. Add a stage-clear bonus when entering each new stage.
7. **Trick depth.** Hold-to-spin direction, a trick combo meter that banks on landing, and a "style" bonus for chaining grind to air to grind. Gives mastery beyond dodging.
8. **Shareable moments.** Share button that exports a score card image (score, distance, best trick, daily date) via Web Share. Free acquisition.
9. **Near-miss and flow rewards.** Chain of close calls builds a "flow" meter that grants a short boost. Rewards risky lines.
10. **Boss and event segments.** Every stage ends with a set piece (mega ramp, drone swarm, chase car). Gives memorable goals.
11. **Local best list.** Top 5 runs plus lifetime stats (total distance, tricks, grinds). Lifetime totals make every run feel like progress.
12. **Juice.** Slow-motion on big air landings, screen flash on stage change, haptics on trick land, rising music layers with combo.
13. **Return nudges.** PWA install prompt after run 3, optional daily reminder notification.

Suggested first sprint: 1, 3, 4, 5 (all client-side with localStorage).
