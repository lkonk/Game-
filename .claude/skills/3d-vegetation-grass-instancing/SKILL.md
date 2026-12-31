---
name: 3d-vegetation-grass-instancing
description: Build 60 FPS 3D meadows and forests in Three.js, WebGL 2, WebGPU, Unity, Godot, and Unreal using five production vegetation baselines: world-space Vertex Wind with uv.y^2 tip bending, bone-free multi-level Pivot Painter canopy sway, single-draw-call GPU Grass Instancing with 5-7 vertex solid blades and chunk frustum culling, real-time Grass Interaction footprint displacement fields with damped spring recovery, and Biome Rules & Scattering driven by terrainNormal.y slope, altitude, and road masks.
---

# 3D Vegetation & Million-Blade Grass Instancing (`3d-vegetation-grass-instancing`)

Use this skill when AI-generated 3D grasslands drop to 18 FPS after spawning a few hundred tufts, grass blades look frozen like rigid plastic wire or sway in synchronized lockstep, trees tilt off their roots or tank CPU skinning budgets, grass pokes straight through character boots, or foliage sprouts across vertical cliffs and paved stone roads.

## 1. Trigger Scenarios
- Spawning 2,000+ grass clusters as individual `Object3D` / mesh draw calls chokes CPU submission and drags frame rate down to ~18 FPS.
- Grass blades sit motionless or share one global `sin(time)` phase so the entire field swings together like synchronized plastic toys.
- Trees rotate around their object origin (lifting roots out of the terrain) or bind full skeletal rigs that collapse performance above ~500 trees.
- Characters walk through tall grass while rigid blades clip straight through boots and shins with zero radial displacement.
- Uniform grid scattering plants grass across steep rock faces (`terrainNormal.y <= 0.84`) and straight through cobblestone paths.

## 2. Core Architecture & Bilingual Jargon Glossary

| Layer | English Term | 中文黑话 | Engineering Role |
| :--- | :--- | :--- | :--- |
| 1 | **Vertex Wind** | 顶点风场波浪摇曳 | Evaluates low-frequency gust waves plus high-frequency local noise from `worldPos.xz` in the vertex shader, anchoring roots while bending tips by `uv.y * uv.y` at zero CPU cost. |
| 2 | **Pivot Painter** | 树干枝叶层级摇曳 | Bakes trunk, primary branch, and leaf-cluster pivot positions and hierarchy indices into textures so the vertex shader animates nested sway without skeletal bones. |
| 3 | **Grass Instancing** | 百万草叶GPU实例化 | Shares one compact 5–7 vertex solid-geometry blade mesh across an instance buffer (`gl.drawArraysInstanced` / `InstancedMesh`) with chunked frustum culling to hold 60 FPS in 1 draw call. |
| 4 | **Grass Interaction** | 角色踩踏倒伏回弹 | Writes character and NPC world positions into a real-time trail displacement field so nearby blades bend radially away from footsteps and spring back with damping after departure. |
| 5 | **Biome Rules & Scattering** | 生物群系坡度散布 | Filters spawn candidates by `terrainNormal.y` slope threshold, elevation band, and road/rock masks so meadows and wildflowers grow on gentle slopes while cliffs and paths stay clean. |

## 3. Engineering Parameter Baseline

| Technique | Broken Default (Anti-Pattern) | Recommended Baseline | Physical Constraint / Caveat |
| :--- | :--- | :--- | :--- |
| **Vertex Wind** | Static blades or uniform global `sin(time)` phase | World-space gust wave (`worldPos.xz`) + high-frequency noise * `uv.y * uv.y` | Anchor base vertices at `uv.y == 0` so roots never detach from terrain; vary phase by world XZ to form rolling waves. |
| **Pivot Painter** | Whole-tree origin rotation or skeletal skinning per tree | 2–3 level baked pivot textures (Level 0 trunk, Level 1 boughs, Level 2 foliage) | Rotate children sequentially around their parent pivots before applying local flutter so branches stay attached to the trunk. |
| **Grass Instancing** | Loop of 2,400 separate meshes (~18 FPS) or stacked alpha-cutout quads | 1 `InstancedBufferGeometry` (`5–7` vertices, zero alpha discard) + spatial chunk frustum culling | Compact solid-geometry blades avoid alpha-test overdraw and run ~2x faster than layered transparent grass cards up close. |
| **Grass Interaction** | Static blades clipping straight through player legs | Radial displacement (`smoothstep(0.9, 0.2, d)`) written to a ping-pong trail RT with exponential decay | Keep a small horizontal crush clamp (`maxBend <= 0.85 * bladeHeight`) and preserve blade arc length so pushed grass does not stretch artificially. |
| **Biome Rules & Scattering** | Uniform grid across the entire heightmap | `terrainNormal.y > 0.84` (slope `< ~33°`) AND `pathMask < 0.2` AND altitude band + blue-noise jitter | Pre-filter chunks during streaming or compute-shader indirect compaction so rejected instances consume zero vertex invocations. |

## 4. Architecture Trade-Off: `5–7 Vertex Solid Geometry Blades` vs. `Alpha-Tested Crossed Billboards`

| Decision Axis | Choose `5–7 Vertex Solid Geometry Blades` | Choose `Low-Poly Clump Proxy Cards` |
| :--- | :--- | :--- |
| **Viewing Distance** | Near-to-midground meadows (`0–100m`) where individual wind ripples and boot interaction stay visible | Far hillsides (`> 100m`) where individual blades sub-pixel alias into shimmer |
| **GPU Bottleneck** | Zero `discard` / alpha overdraw; vertex-bound on modern GPUs and ~2x faster than stacked transparent quads up close | Cuts vertex count sharply in distant LOD chunks while keeping silhouette density across wide valleys |

## 5. Reusable Vertex Wind, Pivot Painter, Interaction & Biome Scattering Skeleton

```glsl
// 1. Vertex Wind + Grass Interaction displacement (GLSL ES 3.00 / WebGL 2)
vec3 evalGrassVertex(
  vec3 localPos, vec2 bladeUv, vec3 instWorldPos,
  float uTime, vec3 heroWorldPos, sampler2D uTrailField, vec4 uTrailBounds
) {
  float h2 = bladeUv.y * bladeUv.y; // Lock root (uv.y = 0), bend tip quadratically
  vec2 gustUV = instWorldPos.xz * 0.08 - vec2(uTime * 0.65, uTime * 0.25);
  float gust = sin(gustUV.x * 2.1 + cos(gustUV.y * 1.7)) * 0.65 + 0.35;
  float flutter = sin(uTime * 4.2 + dot(instWorldPos.xz, vec2(1.9, 2.3))) * 0.18;
  vec2 windXZ = vec2(0.85, 0.35) * (gust * 0.38 + flutter) * h2;

  // Radial character stomp + persistent damped trail map
  vec2 toBlade = instWorldPos.xz - heroWorldPos.xz;
  float dist = length(toBlade);
  vec2 stompDir = dist > 1e-4 ? (toBlade / dist) : vec2(1.0, 0.0);
  float stompWeight = smoothstep(0.9, 0.2, dist);
  vec2 trailUV = (instWorldPos.xz - uTrailBounds.xy) / uTrailBounds.zw;
  vec2 trailBend = texture(uTrailField, clamp(trailUV, 0.0, 1.0)).xy;

  vec2 totalXZ = windXZ + (stompDir * stompWeight * 0.65 + trailBend) * h2;
  float bendLen = length(totalXZ);
  vec3 pos = localPos;
  pos.xz += totalXZ;
  pos.y -= min(localPos.y * 0.45, bendLen * bendLen * 0.55); // Preserve blade length
  return pos;
}

// 2. Bone-free Pivot Painter hierarchical rotation (Level 0 trunk -> Level 1 branch)
vec3 rotAroundPivot(vec3 p, vec3 pivot, vec3 axis, float angle) {
  vec3 rel = p - pivot;
  float c = cos(angle), s = sin(angle);
  return pivot + rel * c + cross(axis, rel) * s + axis * dot(axis, rel) * (1.0 - c);
}
```

```ts
// 3. Biome Rules & Scattering filter + single-draw-call InstancedBufferGeometry packing
interface BiomeSample {
  x: number; y: number; z: number;
  normalY: number; pathMask: number; altitude: number;
}

function packBiomeGrassInstances(samples: BiomeSample[], maxInstances: number): Float32Array {
  const packed = new Float32Array(maxInstances * 4); // xyz + random scale/phase
  let count = 0;
  for (const s of samples) {
    if (count >= maxInstances) break;
    if (s.normalY <= 0.84) continue;        // Reject cliffs steeper than ~33 deg
    if (s.pathMask >= 0.2) continue;        // Keep stone roads and plazas clean
    if (s.altitude < 1.5 || s.altitude > 180.0) continue;
    const o = count * 4;
    packed[o] = s.x;
    packed[o + 1] = s.y;
    packed[o + 2] = s.z;
    packed[o + 3] = 0.75 + ((Math.sin(s.x * 12.9898 + s.z * 78.233) * 43758.5453) % 1 + 1) * 0.25;
    count++;
  }
  return packed.subarray(0, count * 4);
}
```

## 6. Common Anti-Patterns (Must Avoid)
1. **Looping One `Object3D` / Draw Call per Grass Tuft (每棵草单独建网格循环提交)**: Even 2,400–3,000 tufts overwhelm CPU draw submission and crash frame rate to ~18 FPS. Merge all blades into one GPU instance buffer with chunked frustum culling.
2. **Stacking Oversized Alpha-Cutout Grass Cards Close to the Camera (用带透明孔洞的大贴图叠十层草)**: Overlapping transparent pixels trigger heavy overdraw and stall mobile/integrated GPUs whenever the camera nears the ground. Use 5–7 vertex solid-geometry blades up close and reserve clump proxy cards for `> 100m` hillsides.
3. **Driving All Vegetation with One Uniform Global Sine Wave (风场只写统一全局正弦函数)**: Synchronized left-right swaying across the whole meadow immediately breaks realism. Combine world-space low-frequency gust waves with high-frequency local noise offsets.

## 7. Self-Check Verification Checklist
- [ ] Grass blades anchor firmly at `uv.y == 0` while bending quadratically (`uv.y * uv.y`) under world-space gust waves plus local noise with zero CPU per-frame loop updates.
- [ ] Trees sway hierarchically via baked Pivot Painter textures (trunk slow, boughs medium, leaves fast) with zero detached roots and zero skeletal rigs.
- [ ] Near-field grass uses 5–7 vertex solid geometry (zero alpha discard) packed into GPU instancing (`1` draw call per visible chunk/meadow) holding stable 60 FPS, swapping to low-poly clump proxies past `100m`.
- [ ] Running through grass pushes blades radially away from feet (`smoothstep(0.9, 0.2, d)`) and leaves a damped spring-recovery trail behind the character.
- [ ] Steep rock cliffs (`terrainNormal.y <= 0.84`) and paved roads (`pathMask >= 0.2`) contain `0` stray grass blades while gentle meadow slopes scatter grass and wildflowers naturally.

---

### Related Skills & Bilingual Engineering Guides
- English Guide: https://game.threeradius.com/en/skills/3d-vegetation-grass-instancing
- 中文深度解析: https://game.threeradius.com/zh/skills/3d-vegetation-grass-instancing
- Companion 3D & Open-World Skills: [`3d-game-performance-profiling`](../3d-game-performance-profiling/SKILL.md), [`open-world-streaming`](../open-world-streaming/SKILL.md), [`3d-pbr-lighting-materials`](../3d-pbr-lighting-materials/SKILL.md), [`3d-reflections-transparency-oit`](../3d-reflections-transparency-oit/SKILL.md)
