---
name: shorts-safe-zone
description: Keeps every important element of a vertical 9:16 video (1080x1920) out of the areas covered by the YouTube Shorts, TikTok and Reels buttons - 20% free at the top, 25% free at the bottom, 15% free on the right. Use when creating any new short/animation for the channel, when the user asks to fit texts, cards, timers or the character inside the safe zone / margin, says something is hidden behind the app buttons or touching the edges, or asks to check a short against the safe zone.
---

# Safe zone for Shorts / TikTok / Reels

Frame: 1080x1920. Areas the apps cover with their own interface:

| Zone | Pixels | Covered by |
|---|---|---|
| Top 20% | y 0–384 | channel name, search, tabs |
| Bottom 25% | y 1440–1920 | caption, user name, music, progress bar |
| Right 15% | x 918–1080 | like, comment, share, remix |

Everything that must be read or seen goes in the **content box `BOX = {l:54, r:888, t:408, b:1416}`**:
the free zone plus a 24–30 px cushion so nothing touches its edges. The horizontal centre of the
content is **x = 471**, not 540. Scenery (sky, ground, smoke, buildings) may and should fill the whole
frame; only the important layer is held inside the box.

### Preset `central` (when the user asks for it)

Some episodes use a tighter, centred zone: **content box x 90–870, y 330–1340**, with y < 320, y > 1350
and x > 880 kept free. Then `SAFE = {l:0, r:880, t:320, b:1350}`, `BOX = {l:90, r:870, t:330, b:1340}`,
`CX = 480`, characters' feet on `FLOOR = 1328` (12 px inside the box because the camera zooms 2% around the
box centre), cards 730 px wide from x 100, the stacked decision layout in y 450–834 so the characters
below (y ≈ 1000–1328) are never covered. Check with `--preset central`.
`shorts/curto-04-hindenburg.html` uses this preset.

## What goes inside the box

- **Texts:** centred on x 471, auto-shrunk to fit 794 px of width, each line kept between y 408 and 1416.
  Slightly smaller than you would like (the series uses ×0.82 of the original sizes; titles 70–110 px).
- **Cards / choice panels:** at most 790 px wide (x 74–864). Two stacked cards with a panel between them fit
  in y 590–1190; side by side compact cards are 385 px each (x 74–459 and 479–864).
- **Timers / counters:** a corner of the box (e.g. centre at x 116, y 470, radius ≤ 56), never in the top 20%.
- **Character:** whole figure inside, from the crest/head to the feet and the cape on both sides. Feet at
  most at y 1416; scale so that the head is below y 408; x so the cape is ≥ 54 and ≤ 888. Raise the ground
  line of the scene to ~1420 so the character does not float above it.
- Logos, subtitles, arrows, X/✓ marks, prices, dates: inside the box too.

## How to apply

1. Copy `scripts/safezone.js` into the animation's script. It has `SAFE`, `BOX`, `CX`, and helpers:
   `safeText()` (centre + shrink + clamp, Canvas), `safeFigure()` (clamps x/feet/scale of a figure),
   `safeRect()` (clamps a card/panel), `drawSafeOverlay()` (call at the end of each frame).
2. Lay out from the box, not from the frame: compute positions from `BOX`, put the character's feet on
   `BOX.b`, centre texts on `CX`. In DOM/SVG shorts, give titles `left:54px; right:192px` and tops
   between 408 and 1416 minus their height.
3. Make the character safe by default: clamp inside its drawing function (as `hero()` does in
   `shorts/curto-04-hindenburg.html`), so a new scene cannot place it in a forbidden zone by mistake.
4. Add the `#safe` hash overlay (red forbidden zones, green dashed box) so anyone can open
   `page.html#safe` and see it.

## Check

Run the checker on the seconds where each scene has the most on screen (titles + cards + character):
```bash
node "$SKILL_DIR/scripts/check_safe.mjs" shorts/<name>.html sheet.jpg 1.5 12 24 35 50 60
node "$SKILL_DIR/scripts/check_safe.mjs" --preset central shorts/<name>.html sheet.jpg 1.5 12 24 35 50 60
```
It works on any short in `shorts/` (Canvas or SVG; the page only has to open at `#t=<s>p`), draws the
zones over the 9:16 frame and writes a contact sheet. Look at it: no text, card, timer, mark or
character may cross a red area or the green dashes. Fix and run again before rendering the MP4.

`shorts/curto-04-hindenburg.html` is the reference implementation (central preset: BOX, HBOX, FLOOR, CARD/PILL, cardBackdrop, the clamped
`hero()`, `#safe`).
