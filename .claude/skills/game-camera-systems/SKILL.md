---
name: game-camera-systems
description: Build cinema-grade 2D/3D game camera systems with exponential Smooth Follow damping, Dead Zone box, 200px directional Look Ahead, trauma-squared Screen Shake (world-layer only), Dynamic Zoom, Camera Bounds clamping, and pixel-snapped rendering. Use when fixing stiff player-welded cameras, black map borders, pixel shimmer, or shaking HUD elements.
---

# Game Camera Systems Engineering (`game-camera-systems`)

Use this skill to replace rigid `camera.x = player.x` tracking with responsive, nausea-free framing that guides player attention and elevates impact feel.

## 1. Trigger Scenarios
- Implementing side-scroller, top-down, metroidvania, or action-RPG cameras.
- Fixing dizzy micro-jitter when players adjust position, blind landings caused by zero forward visibility, black void peeking outside map bounds, blurry pixel-art shimmer on movement, or UI health bars shaking off-screen during screen shake.
- Choosing between continuous Smooth Follow and Room Transition cameras.

## 2. Core Architecture & Bilingual Jargon Glossary

| Layer | English Term | 中文黑话 | Engineering Role |
| :--- | :--- | :--- | :--- |
| 1 | **Smooth Follow** | 缓动跟随 | Uses frame-rate-independent exponential damping (`1 - exp(-k * dt)`) instead of welding camera to player coordinates. |
| 2 | **Dead Zone** | 镜头死区 | Defines a central safe rectangle; camera only pans once player exits the box, keeping micro-adjustments rock steady. |
| 3 | **Look Ahead** | 视野前瞻 | Offsets camera target `~150–220 px` (`200 px` default) along facing/velocity direction so traps and enemies appear early. |
| 4 | **Screen Shake (Trauma²)** | 镜头震动 | Accumulates clamped `trauma (0..1)` and shakes by `trauma²` with subtle micro-rotation; decays smoothly to zero. |
| 5 | **Dynamic Zoom** | 动态缩放 | Pulls camera out during sprints/boss arenas for awareness and punches in smoothly during finishers/executions. |

## 3. Engineering Parameter Baseline

| Parameter | Recommended Baseline | Tuning Notes |
| :--- | :--- | :--- |
| Exponential Follow Speed `k` | `6.0–10.0` (`1 - exp(-k * dt)`) | Frame-rate independent across 60Hz/120Hz/144Hz monitors. |
| Dead Zone Size | `10%–18%` of viewport width/height | Tighter in fast platformers; wider in exploration games. |
| Look Ahead Offset | `160–220 px` (`200 px` default) | Smoothly lerp offset when flipping direction to avoid whiplash. |
| Trauma Decay Rate | `1.5–2.5 / sec` (squared output) | Cap max translational shake `<= 14 px`, max roll `<= 1.5°`. |
| Room Transition Duration | `250–350 ms` (`300 ms` default) | Ease-out cubic between locked rooms; briefly freeze hazards during swap. |
| Pixel-Art Render Snap | `Math.round(camX)` at draw time only | Never round physics/damping state—only snap final render transform. |

## 4. Architecture Trade-Off: `Smooth Follow` vs. `Room Transition`

| Criterion | Smooth Follow (平滑跟拍) | Room Transition (房间切换) |
| :--- | :--- | :--- |
| **Level Structure** | Side-scrolling platformers, runners, open-world maps | Puzzle chambers, Zelda-like dungeons, precision screen-by-screen challenges |
| **Sightline Rhythm** | Continuous speed; requires Look Ahead + Dead Zone | Full-room overview at a glance; use `300ms` smooth door pan |

## 5. Reusable Camera Controller Skeleton

```ts
class Camera2D {
  x = 0; y = 0; zoom = 1;
  lookAheadX = 0;
  trauma = 0; // 0..1

  addTrauma(amount: number) {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  update(dt: number, player: { x: number; y: number; facingX: number }, bounds: { minX: number; maxX: number; minY: number; maxY: number }, viewW: number, viewH: number) {
    // 1. Dead Zone check
    const dzW = viewW * 0.08, dzH = viewH * 0.08;
    let targetX = this.x, targetY = this.y;
    if (Math.abs(player.x - this.x) > dzW) targetX = player.x - Math.sign(player.x - this.x) * dzW;
    if (Math.abs(player.y - this.y) > dzH) targetY = player.y - Math.sign(player.y - this.y) * dzH;

    // 2. Smooth Look Ahead (200px baseline)
    const desiredLook = player.facingX * 200;
    this.lookAheadX += (desiredLook - this.lookAheadX) * (1 - Math.exp(-5 * dt));

    // 3. Exponential Smooth Follow
    const t = 1 - Math.exp(-8 * dt);
    this.x += (targetX + this.lookAheadX - this.x) * t;
    this.y += (targetY - this.y) * t;

    // 4. Camera Bounds clamping (no black border leak)
    const halfW = (viewW / 2) / this.zoom, halfH = (viewH / 2) / this.zoom;
    this.x = Math.max(bounds.minX + halfW, Math.min(bounds.maxX - halfW, this.x));
    this.y = Math.max(bounds.minY + halfH, Math.min(bounds.maxY - halfH, this.y));

    // 5. Trauma^2 decay (applied ONLY to world render layer, never UI layer)
    this.trauma = Math.max(0, this.trauma - 2.0 * dt);
  }

  getWorldRenderTransform() {
    const shake = this.trauma * this.trauma;
    const offX = (Math.random() * 2 - 1) * 12 * shake;
    const offY = (Math.random() * 2 - 1) * 12 * shake;
    const rot = (Math.random() * 2 - 1) * 0.025 * shake;
    return { x: Math.round(this.x + offX), y: Math.round(this.y + offY), rot, zoom: this.zoom };
  }
}
```

## 6. Common Anti-Patterns (Must Avoid)
1. **Black Border Bleed at Map Edges (边缘穿帮露黑底)**: Failing to clamp camera center against `[minBounds + halfViewport, maxBounds - halfViewport]` exposes empty canvas space. Always enforce `Camera Bounds`.
2. **Sub-Pixel Shimmer in Pixel Art (像素移动发虚抖动)**: Rendering sprites at fractional camera coordinates causes crawling edges. Keep smooth floats in simulation, then `Math.round()` camera transform strictly at draw time.
3. **Shaking the HUD Layer (震屏时血条按钮满屏乱飞)**: Applying shake to the root canvas shakes health bars and touch buttons. Isolate shake strictly to the world transform while keeping the HUD layer pinned, returning to exact zero offset.

## 7. Self-Check Verification Checklist
- [ ] Smooth Follow uses exponential damping (`1 - exp(-k * dt)`) and behaves identically at 60Hz and 120Hz.
- [ ] Small player micro-steps stay inside the Dead Zone without nudging the camera.
- [ ] Facing forward smoothly opens `~200px` of Look Ahead vision without jarring snap flips.
- [ ] Camera Bounds clamp cleanly at all four map edges with zero black void exposed.
- [ ] Screen Shake affects only the world layer (UI stays rock-solid) and decays to exact zero drift.

---

### Full Bilingual Engineering Guide
- English Guide: https://game.threeradius.com/en/skills/game-camera-systems
- 中文深度解析: https://game.threeradius.com/zh/skills/game-camera-systems
