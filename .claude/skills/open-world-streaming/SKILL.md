---
name: open-world-streaming
description: Build 60fps open-world terrain and large-map streaming pipelines without loading screens or VRAM crashes using World Partitioning (128-256m spatial cells), velocity-based Async World Streaming (<=2ms main-thread mount budget), HLOD merged distant proxies with dither transitions, spline/slope/blue-noise PCG rules, and SoA ECS entity batching. Use when open-world scenes stutter on chunk crossings, run out of memory, drown in distant draw calls, or drop FPS with hundreds of active NPCs.
---

# Open-World Streaming & Large-Map Architecture (`open-world-streaming`)

Use this skill when an open-world map crashes VRAM by loading everything into one scene file, freezes for 500ms at chunk boundaries, wastes thousands of draw calls on distant buildings, or drops below 20 FPS once hundreds of NPCs roam simultaneously.

## 1. Trigger Scenarios
- A large 3D or 2.5D world map runs out of RAM/VRAM because all terrain, props, and NPCs sit inside a single monolithic scene.
- Crossing chunk borders causes visible frame hitches or loading spinners due to synchronous main-thread disk I/O and deserialization.
- Distant towns, mountains, and forests submit thousands of high-poly draw calls even when occupying a few screen pixels.
- Environment artists or developers manually copy-paste vegetation across kilometers of terrain, creating uniform grid artifacts.
- Hundreds or thousands of open-world NPCs, animals, or ambient particles stall CPU ticks due to OOP pointer chasing.

## 2. Core Architecture & Bilingual Jargon Glossary

| Layer | English Term | 中文黑话 | Engineering Role |
| :--- | :--- | :--- | :--- |
| 1 | **World Partitioning** | 世界分区 | Splits a multi-kilometer map into uniform spatial grid cells (`128-256m` for foot traversal) and mounts only the active ring around the player while unloading distant cells. |
| 2 | **Async World Streaming** | 异步流送 | Prefetches upcoming cells on background I/O workers along the player's velocity vector (`pos + vel * lookAheadSec`) and time-slices GPU/scene mounts to `<= 2ms` per frame. |
| 3 | **HLOD (Hierarchical LOD)** | 层级合并远景代理 | Merges distant buildings, hills, and tree clusters offline into a single low-poly proxy mesh + baked atlas, cutting far-field draw calls by 90%+. |
| 4 | **PCG (Procedural Content Generation)** | 程序化内容生成 | Uses deterministic rule graphs (road/river splines, slope masks, height bands, Poisson blue-noise scatter) to populate biome props per streamed cell. |
| 5 | **ECS (Entity Component System)** | 实体组件系统 | Stores NPC transforms, velocities, and AI states in contiguous Structure-of-Arrays (SoA) buffers for sequential cache-friendly batch updates. |

## 3. Engineering Parameter Baseline

| Parameter | Recommended Baseline | Tuning Notes |
| :--- | :--- | :--- |
| Ground Cell Size | `128m` to `256m` square grid | Smaller cells cause I/O thrashing; larger cells spike per-chunk memory and upload latency. Add a coarser outer grid (`512-1024m`) for aircraft or fast vehicles. |
| Active & Preload Rings | `3x3` active ring + velocity look-ahead cone (`2.0-3.0s` ahead) | Use hysteresis (unload radius slightly larger than load radius, e.g., `+0.5` cell) to stop oscillation at cell borders. |
| Main-Thread Mount Budget | `<= 2.0 ms` per frame for deserialization, mesh binding, and collider registration | Decode compressed textures and parse geometry buffers on worker threads; queue final scene attachments across frames. |
| HLOD Transition Guard | Dual-threshold hysteresis + screen-door dither fade (`0.3-0.5s`) | Eliminates abrupt skyline pop-in when players walk back and forth across the HLOD distance threshold. |
| Large-World Precision | Re-center Floating Origin whenever player exceeds `2,000-4,000m` from `(0, 0, 0)` | Prevents single-precision `float32` vertex jitter and shadow acne on multi-kilometer maps. |

## 4. Architecture Trade-Off: `Dynamic Streaming Grid + HLOD` vs. `Zone Portals / Async Sub-Levels`

| Decision Axis | Choose `World Partition + Async Streaming + HLOD` | Choose `Discrete Zones / Async Level Transitions` |
| :--- | :--- | :--- |
| **World Structure** | Continuous open worlds, vehicle traversal, long unobstructed sightlines | Compact narrative hubs, dungeon corridors, small indie teams (`1-3` devs) |
| **Engineering Overhead** | Requires offline HLOD baking, streaming hysteresis, persistent world-state serialization, and floating-origin math | Cuts streaming tooling and edge-case bugs roughly in half while keeping load transitions short via async fades or elevator/corridor airlocks |

## 5. Reusable Streaming Queue & SoA ECS Batch Skeleton

```ts
// 1. Velocity Look-Ahead Cell Planner with Hysteresis & Time-Sliced Main-Thread Mount
export interface CellCoord { cx: number; cz: number; }
export type CellState = "UNLOADED" | "LOADING" | "MOUNTING" | "ACTIVE";

export function planDesiredCells(
  px: number,
  pz: number,
  vx: number,
  vz: number,
  cellSize = 256,
  lookAheadSec = 2.5
): Map<string, number> {
  const desired = new Map<string, number>(); // cellKey -> priority (lower = higher priority)
  const centerX = Math.floor(px / cellSize);
  const centerZ = Math.floor(pz / cellSize);

  // Core 3x3 active ring around player
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      desired.set(`${centerX + dx},${centerZ + dz}`, Math.hypot(dx, dz));
    }
  }

  // Velocity look-ahead prefetch target
  const predX = Math.floor((px + vx * lookAheadSec) / cellSize);
  const predZ = Math.floor((pz + vz * lookAheadSec) / cellSize);
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      const key = `${predX + dx},${predZ + dz}`;
      if (!desired.has(key)) desired.set(key, 2.0 + Math.hypot(dx, dz));
    }
  }
  return desired;
}

export function drainMountQueue(queue: Array<() => void>, maxBudgetMs = 2.0): void {
  const start = performance.now();
  while (queue.length > 0 && performance.now() - start < maxBudgetMs) {
    const job = queue.shift();
    if (job) job();
  }
}

// 2. Contiguous SoA ECS Buffer (eliminates OOP heap pointer chasing)
export class MotionStore {
  readonly count: number;
  readonly posX: Float32Array;
  readonly posZ: Float32Array;
  readonly velX: Float32Array;
  readonly velZ: Float32Array;

  constructor(capacity: number) {
    this.count = capacity;
    this.posX = new Float32Array(capacity);
    this.posZ = new Float32Array(capacity);
    this.velX = new Float32Array(capacity);
    this.velZ = new Float32Array(capacity);
  }

  step(activeCount: number, dt: number): void {
    const { posX, posZ, velX, velZ } = this;
    for (let i = 0; i < activeCount; i++) {
      posX[i] += velX[i] * dt;
      posZ[i] += velZ[i] * dt;
    }
  }
}
```

## 6. Common Anti-Patterns (Must Avoid)
1. **Mis-Sized Grid Cells (区块切太细或切太大都翻车)**: Cutting cells to 16m causes constant disk churn every few steps; cutting them to 2km causes massive VRAM spikes and multi-second parses. Start at `128-256m` for ground play and add a separate outer grid for fast flight.
2. **Partitioning Without Async Deserialization (只切分区不做异步反序列化)**: Splitting files on disk does nothing for frame pacing if texture decoding, JSON/glTF parsing, and physics collider builds run synchronously on the main thread. Decode on worker threads and cap main-thread mounting to `<= 2ms` per frame.
3. **Hard-Cut HLOD Swaps Without Hysteresis or Dither (HLOD 切换边界没做平滑过渡)**: Switching a whole town between HLOD proxy and detailed buildings at a single exact distance causes jarring visual popping when the player strafes near the threshold. Pair an unload buffer band with a short screen-door dither fade.

## 7. Self-Check Verification Checklist
- [ ] Map is partitioned into `128-256m` cells with verified unload cleanup (VRAM/RAM returns to baseline after walking away).
- [ ] Background streaming prefetches along the player velocity vector and enforces a `<= 2ms` per-frame main-thread mount budget.
- [ ] Distant terrain, buildings, and foliage render through merged HLOD proxies with dither + hysteresis transitions.
- [ ] Biome vegetation and rock placement are generated deterministically from spline, slope, and Poisson blue-noise rules per cell.
- [ ] High-count world entities (NPCs, wildlife, ambient props) update through contiguous SoA/ECS arrays rather than scattered heap objects.

---

### Related Skills & Bilingual Engineering Guides
- English Guide: https://game.threeradius.com/en/skills/open-world-streaming
- 中文深度解析: https://game.threeradius.com/zh/skills/open-world-streaming
- Companion 3D & Exploration Skills: [`3d-game-performance-profiling`](../3d-game-performance-profiling/SKILL.md), [`adventure-exploration-design`](../adventure-exploration-design/SKILL.md), [`webgpu-3d-environment-vfx`](../webgpu-3d-environment-vfx/SKILL.md)
