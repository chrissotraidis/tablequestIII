# Changelog

## 2026-12-02 — 5.3: faster loading, cleaner rendering, lighter multiplayer

Same floors, tools, music, intro and rules as 5.2. Collision is identical on all six floors.

- **Loading and frame pacing:**
  - the page is 4.1 MB instead of 12.3 MB (2.4 MB compressed)
  - no shaders compile mid-fight on any floor
  - the worst frame entering the menu went from 500–700 ms to 33–50 ms
  - Ultra runs at 182–189 fps uncapped (was 161–172)
- **Rendering fixes:**
  - staff no longer draw broken (NaN) pixels along the bottom edge of each body block, which bloom could smear
  - the Fritos health pickup always gets its texture in Arena
  - the Penthouse's trophy spotlights point the right way
- **Surfaces and lighting:**
  - calmer Office ceiling tiles and plaster, and carpet that reads as carpet tiles
  - sharper Archives stone at close range
  - the city outside the windows has building-sized lit windows instead of specks
  - the Penthouse's dark panelling is readable
  - plants have broad leaves
- **Menus and HUD:**
  - the main menu fits from 1100x640 to 1920x1080 (its plaques were cut off at 1440x900)
  - Floor Select, Options, Versions, Instructions and Pause grow with the window, and Options fits on short windows
  - Arena's lobby and match menu use the campaign's panel style
  - Arena's feed lists eliminations only, and hints use the notice above the bench
  - the boss floor shows a dash instead of "0/0" tables
- **Arena online:**
  - a client receives about 14 KB/s instead of 68 KB/s (snapshots are compressed)
  - snapshots arrive 30 times a second instead of 15, so other players are drawn 30 ms more recently
- **Details:** see [docs/v5/PROGRESS_5.3.md](docs/v5/PROGRESS_5.3.md).

## 2026-09-27 — 5.2: smoother Sandy, no hands, faster frames

Same floors, tools, music, intro and rules as 5.1.

- **Sandy's portrait:** the smudges under her eyes are gone. They came from painted-on "eyelids" drawn in the wrong place; she now blinks with a real painted closed-eye frame. She glances left and right on her own, and grin, hurt and low-health faces are repainted from the same pose, so changes melt instead of showing a double image. The portrait redraws up to 60 times a second (it was 15).
- **Hands removed** in the campaign and Arena. The tools float, as in 4.1.
- **Performance** (Ultra, 2x Retina, M3 Max, Floor 2): 8.4 ms to 6.3 ms per frame, about 120 to 150 fps, so a 120 Hz display no longer drops frames. Draw calls are halved (614 to 312).
  - ambient occlusion reuses the scene's depth instead of drawing everything a second time, with its buffer capped at 0.8x the window
  - no SMAA pass at Retina density
  - the world shadow map refreshes at 60 Hz on displays faster than 100 Hz
  - the tool-only shadow pass is gone with the hands
- **HUD numbers:** zeros no longer read as the letter o ("0/3", "0K · 0D"). Georgia only has old-style figures, so counters now use a serif with lining figures.
- **Details:** see [docs/v5/PROGRESS_5.2.md](docs/v5/PROGRESS_5.2.md).

## 2026-09-26 — 5.1: polish pass from playtest notes

Same floors, tools, music, intro and rules as 5.0. Collision is identical to 4.1 on all six floors.

- **Sandy's portrait:** a painted likeness with five expressions (neutral, grin, hurt, low, down), crossfaded with breathing, blinks, flinches and paint splats. Used in the campaign HUD, pause menu and Arena.
- **Hands:** leather work gloves on smoothed hands for all five tools.
- **Tools:** studio reflections on metal, paint and plastic; a warm rim light; the tool lights take each floor's colour.
- **Bench HUD:** larger type, bigger portrait, a damage trail on the health bar, a low-health pulse, and clickable tool slots. Arena uses the same sizes. Numbers use lining figures, so "0K · 0D" no longer reads as "oK · oD".
- **Menus:** the menu backdrop renders at 30 fps, at lower resolution and without AO or bloom, so the menu stays responsive. Full quality returns in play. Options has a Back button, the generation choice no longer wraps, and hover sounds play only when the selection changes.
- **Intro:** captions are larger, brighter and shadowed. The sequence itself is unchanged.
- **Fritos:** the stray specks floating around the pickup are gone (the texture's faint edge pixels are cleaned on load).
- **Details:** see [docs/v5/PROGRESS_5.1.md](docs/v5/PROGRESS_5.1.md).

## 2026-09-26 — 5.0: Table Quest 5

The same six floors, tools, Cartel and Arena rules, rebuilt to look a generation newer. 4.1 stays playable under **Versions**.

- **Renderer:**
  - Graphics quality presets (Ultra/High/Medium/Low)
  - ambient occlusion
  - SMAA anti-aliasing
  - reflections captured from each floor
  - sharper shadows
  - Arena uses the same post-processing as the campaign
- **Surfaces:** every wall, floor and ceiling regenerated with real height detail (bevels, grout, grain, pores), up to 2048 px.
- **First-person hands** are back, in the campaign and in Arena: better grips, slimmer sleeves and skin shading.
- **Characters:** bevelled, shaded staff with a fabric weave; Arena players are the detailed campaign staff in their paint color.
- **Effects:** pooled particles, lit wet paint, no per-impact memory churn.
- **Online:** bounded lag compensation, and the push from walking into another player is predicted.
- **Performance:** Ultra runs at about 115–119 fps at 2× Retina on an M3 Max.
- **Details:** see [docs/v5/PROGRESS.md](docs/v5/PROGRESS.md).


## 2026-09-26 — 4.1: Arena online

Table Quest gets its first multiplayer mode. The campaign is unchanged.

### Added

- **Arena — 8 Players.** An Office free-for-all for up to eight staff (humans plus server bots), five minutes, most eliminations wins. It has lobby chat, ready-up and countdown, results with rematch, all five tools as weapon stations, breakable cover, and campaign-style doors: walk in to open, E to open or close the one you face, and they swing shut behind you.
- **Online play that holds up on real connections.**
  - The server applies each input once at a fixed 30 Hz step, and the client predicts exactly that step and draws smoothly between steps.
  - Other players are drawn between snapshots on an adaptive delay.
  - A heartbeat frees dead connections, and dropped players reconnect automatically to their slot and score.
  - Slow clients skip snapshots instead of growing server memory.
- **Hosting.**
  - One server (`npm run serve:arena`) serves the game, Arena and the scoreboard, with gzip and cache revalidation.
  - `npm run package:vps` builds a self-contained release, and the VPS guide covers systemd and Caddy HTTPS.
  - An optional `TQ_ACCESS_PASSWORD` puts a sign-in page in front of everything.
- **Arena lobby.** Staff, paint and tool choices are in-theme buttons, with a rotatable staff preview and a weapon inspector.

### Changed

- Other players' held tools and the weapon stations use the detailed first-person models in each player's paint color.

### Verified

- Every Arena, scoreboard, leaderboard and audio suite passes, as do the eight-browser smoke test, the classic frozen check and level validation.
- Browser measurements through a 40–100 ms jitter relay:
  - zero correction for your own movement at median and p90
  - constant drawn walking speed
  - no remote-player freezes
  - reconnect in about 0.26 s
- See `docs/online/ARENA_REFINEMENT_23.md` and `_24.md`.
- Not yet verified: public VPS hosting, and feel with real players.


## 2026-09-11 — VPS scoreboard live reference

- Documented the remaining scoreboard host traps and public restart checks in [`docs/online/VPS_SCOREBOARD.md`](docs/online/VPS_SCOREBOARD.md). Local tests are not a deployed service.

## 2026-09-09 — Social links and Zo hosting preparation

- Added main-menu X/GitHub links, native keyboard activation and narrow-screen spacing.
- Separated shared-network API limits, bounded request uploads and telemetry storage, protected malformed score data, and added real storage readiness plus static cache revalidation.
- Added visible scoreboard polling/manual refresh, bounded checkpoint retries and timeouts, and isolated delayed score submissions from later games.
- Documented the Zo deployment/rollback recipe and a proposed eight-player Arena using all six modern maps. Arena is not implemented; no public Zo deployment is claimed.
- Preserved the previous build at `codex/stable-before-zo-2026-09-09`; campaign rules/maps and frozen legacy generations are unchanged. See [the goal-loop evidence](docs/online/PROGRESS.md) for verification.

## 2026-09-04 — 4.0: MODERN is the game

Fifteen goal-based rounds later, the modern build is the main version, `main` carries it, and every generation ships inside it.

### Added

- **Versions.** A sixth main-menu entry lists every generation of the game (3 · Modern, 2.1 · 3D Remaster, 2.0 · First 3D Remaster, 1 · Original 199X). Bundled generations open **inside the page** in a player with a BACK TO MODERN bar, an open-in-new-tab link and a loading label, so you can click between versions without leaving. The Options row does the same.
- **Richer floating weapons.** A loaded sash brush (varnished handle with grain, crimped brass ferrule, striated bristles, a glossy paint load with sag and drips), dimpled overmould and labels on the nailer, paint runs down the spray gun's cup, paint from the launcher's bell, a torn plate with splinters and fraying tape on the leg.
- **Harness and tools.** `TQ.settle(n)` (wait rendered frames), `TQ.handLab`, `TQ.THREE`; `tools/vm_crops.mjs`, `tools/state_shots.mjs`, `tools/readme_shots.mjs`; shot tools wait on rendered frames and hide enemies.
- Documentation: `docs/modern/INDEX.md` (start here), `docs/modern/HANDS_REINTRODUCTION.md`, goal loops 9–11, the full pass log in `docs/modern/PROGRESS.md`.

### Changed

- **Hands and arms are parked.** After twelve rounds they were structurally right but still read as bizarre; the weapons now float Doom-style with their grips behind the bench (`SHOW_HANDS = false` in `src/handrig.js`). Everything needed to bring them back is kept and documented.
- Viewmodel lens widened to 56°, rest pose pushed back; every tool rebuilt as a hard-surface object (rounded boxes, seams, screws, decals, scuffed grain) with a measured grip frame.
- Loading card heading layout; the Gen 1 card is reachable again (it had never been registered as a screen).

### Verified

- The autopilot wins the whole campaign on the built file (six floors, `docs/evidence/R1/campaign.json`); every screen in the flow screenshotted; smoke green; collision hashes identical to the classic on all six floors; the classic generation byte-identical to `v2.1-classic-final`.

## 2026-09-03 — 3.0: MODERN becomes the main version

### Changed

- The modern build is now the main game: sources at the repository root, built to `dist/index.html`. The classic 2.1 generation moved byte-for-byte to `classic/` (`npm run dev:classic`, `dist/classic/index.html`), and generation 1 (the first 3D remaster, from the first commit) and generation 2 ship beside the main build under `generations/`, selectable under Options → Generation.
- Sandy's portrait redrawn as a painted portrait from the cover art; hands rebuilt as lofted organic meshes with skin and leather maps; the five tools rebuilt on real-world references; the bench no longer fades.

## 2026-09-03 — Modern preview build (fork, rounds 1–2)

### Changed (polish round 2)

- The classic workbench menu cover and the cinematic story crawl return to the modern preview, modernized (parallax, dust, grain, letterbox, kinetic beats, satellite inset).
- The workbench status bar returns as the HUD, with Sandy's portrait reacting to hits, health, pickups, aiming, sprinting, firing, and the boss's rage.
- New arms and hands, rebuilt tools with procedural textures, per-tool firing feedback, a dynamic crosshair, and a controls pass (look smoothing, aim sensitivity, hold/toggle aim and sprint, head-bob amount, new keys).

### Added

- `modern/`: a preview build that re-presents the same game in a mid-2000s shooter style. Same six floors, weapons, enemies, pickups, story, nine pieces of music, and original artwork; new lighting and shadows, materials with normal and roughness maps, trim, windows, and exteriors, a modern HUD and front-end, two-handed weapons with aim-down-sights and recoil, particles and decals, layered character animation with staff callouts, per-floor set dressing, a re-orchestrated score with ambience beds and a dynamic mix, and post-processing. Builds to `dist/modern/index.html` (`npm run build:modern`).
- `docs/modern/GOAL_LOOP.md` (the plan), `modern/PROGRESS.md` (the log), `modern/docs/comparison.md` (classic vs modern, every screen and floor), `docs/modern/design.md` (design chapter).
- Scripts: `dev:modern`, `build:modern`, `preview:modern`, `build:all`, `validate:levels:modern`, `check:classic`, `smoke:modern`, `smoke:classic`; `playwright-core` as a dev dependency for the headless harness.

### Unchanged

- The classic build (`index.html`, `src/`, `dist/index.html`, `tools/`) is frozen and byte-identical; `npm run check:classic` guards it.

## 2026-07-10 — Presentation overhaul

### Added

- A cinematic workbench main menu with responsive layouts, keyboard/pointer parity, dynamic action descriptions, and live sound status.
- Dedicated workbench and paintbrush assets for the menu presentation.
- A more cinematic version of the existing post–New Game story crawl, with six focused story beats, center-screen emphasis, atmospheric motion, and progress feedback.
- `design.md` covering the visual language, interaction principles, responsive behavior, and future screen directions.
- `design-qa.md` plus reference/comparison captures documenting the menu fidelity checks.
- An archived copy of the previous menu under `design/archive/` for quick restoration.

### Changed

- Replaced the incorrectly named startup artwork with corrected `memory_screen.png` and `title_screen.png` assets.
- Kept the startup order as memory screen → title screen → main menu.
- Removed redundant flashing boot prompts because the memory artwork already instructs the player to press a key.
- Preserved the full intro story and continuous upward crawl while improving typography, staging, pacing, and the final “They took the tables. She’s taking them back.” payoff.

### Validation

- Production single-file Vite build passes.
- Main-menu keyboard navigation, pointer actions, sound toggle, Instructions, and Floor Select paths were verified.
- Menu layouts were checked at wide desktop, compact desktop, and narrow viewport sizes.
