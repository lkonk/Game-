# Project Context — A Cinza de Oakhaven (`lkonk/Game-`)

## 1. Core Identity & Scope
- **Engine & Language:** Godot 4 (GDScript), focused on clean architecture, modularity, low CPU/memory overhead, and smooth performance even on modest/mobile-friendly targets.
- **Genre & Core Loop:** Dark-fantasy tactical survival and base-defense game across a **12-day cycle plus a secret 13th Blood Moon night** (`DAY` -> `DUSK` -> `NIGHT` / `BLOOD_MOON_13`).
- **Gameplay Pillars:** Daytime resource gathering, base/gate reinforcement & repairs, centralized enemy AI coordination, object pooling, and escalating night waves culminating on the 13th night.

## 2. Folder Architecture & Module Boundaries
Keep code separated by domain and responsibility—do NOT scatter logic or hardcode brittle scene paths (`get_node("../...")`):
- `res://core/`:
  - `game_state.gd`: Authoritative state machine (`DAY`, `DUSK`, `NIGHT`, `BLOOD_MOON_13`, `GAME_OVER`, `VICTORY`).
  - `day_night_cycle.gd`: Tracks day index (1–12 + 13th Blood Moon), phase transitions, lighting/atmosphere triggers, and wave start/end signals.
  - `event_bus.gd`: Global signal hub (`day_changed`, `phase_changed`, `wave_started`, `wave_cleared`, `gate_damaged`, `gate_destroyed`, `resource_changed`).
- `res://data/`:
  - Typed `Resource` definitions (`.tres` / data scripts) for enemy stats, wave tables per day/night 13, gate HP/repair costs, and resource values—no magic numbers hardcoded inside combat or spawner scripts.
- `res://systems/`:
  - `object_pool.gd`: Reusable pool for enemies, projectiles, and VFX to avoid frequent `instantiate()` / `queue_free()` spikes.
  - `wave_spawner.gd`: Spawns pooled enemies according to the current day/night rule and emits completion back to `GameState`/`DayNightCycle`.
  - `save_system.gd`: Clean serialization/loading of day count, resources, and base/gate state.
- `res://ai/`:
  - `enemy_ai_director.gd`: Centralized AI coordinator managing target assignment, attack slots/throttling, and batch decision updates so individual enemies stay lightweight.
- `res://entities/player/`: Player movement, gathering interaction, resource inventory, and combat/defense actions.
- `res://entities/enemies/`: Enemy scenes/scripts handling local movement execution, animations, hit flash/damage reaction, and returning to `ObjectPool` on death.
- `res://base/`: Base core and defensive gates (`HP`, damage intake, repair hooks, state visuals).

## 3. Architectural & Execution Rules for Claude
- **Decoupling First:** Communicate across major systems using `EventBus` signals or explicit method contracts/interfaces rather than tight cross-scene coupling.
- **Simulation vs. Presentation:** Keep state rules, HP, timers, wave logic, and AI decisions separate from visual/audio polish (`AnimationPlayer`, shaders, `CanvasModulate`/lighting, SFX).
- **No Invented Paths or Phantom Nodes:** Only reference nodes, signals, files, or properties that exist in the provided snippet/tree or explicitly define them in the same response.
- **Scoped, Complete Code:** When asked to implement or refactor a file, provide complete, clean, well-typed GDScript (`class_name`, explicit types where helpful, clear doc comments) for that specific file and note any required signals/connections.
- **Incremental & Testable Slices:** Build one module or vertical slice at a time with clear acceptance criteria so every piece can be verified before moving to the next.

## 4. Personagens 3D
Todos os personagens seguem `docs/PERSONAGENS_3D.md`: modelos `.glb` rigados em `res://personagens/` (gerados por `ferramentas/modelos/personagens.py`), rig partilhado em `rig_3d.gd`, simulação em `jogador.gd` e `game_manager.gd`. Estados `idle`, `move`/`run`, `attack`, `hurt`, `dead`; pés presos ao chão por IK; física secundária da capa; sem plataformas nem pedestais; sinais `hit_window_opened`, `animation_finished` e `died`.

