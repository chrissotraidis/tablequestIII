# Table Quest 5.3 performance pass (local branch)

This pass is on branch `codex/v5.3-perf`, from `main` at `77f4551` (5.2). Every change was committed locally and nothing was pushed. Gameplay is unchanged: the collision signatures on all six floors are still bbd9de57, e5dd0df8, 473211ec, 9bcb4916, 6b1ee195 and 8af52568. `npm run gate` passed after every commit.

All numbers were measured on the M3 Max in headless Chrome at 1440x900 and 2x device scale, on Ultra, against the 5.2 release runtime served side by side. The machine had a load average of 8–10 from other work, so frame rates come from interleaved runs.

| Area | 5.2 | 5.3 | Change |
|:--|--:|--:|:--|
| Page size / compressed transfer | 12.3 MB / 8.55 MB | 4.1 MB / 2.39 MB | Screen images as q92 WebP; menu brush resized to display size; Fritos as bit-identical lossless WebP |
| Page ready (localhost) | 843 ms | 654 ms | Same |
| Heap after GC (boot / menu / floor 2) | 77 / 100 / 121 MB | 61 / 84 / 105 MB | Same |
| Shaders compiled mid-fight (six floors) | 3 on floors 1 and 6 | 0 | Warm-up matches the real draws: hidden pools, PostFX target, fog-less tool layer |
| Worst frame entering the menu | 500–700 ms | 180–370 ms | Backdrop compiled asynchronously; the menu is drawn first |
| Ultra uncapped fps (three scenes) | 161–172 | 182–189 | Projectile light pool 5 to 3; light counts balanced between passes |
| Campaign render CPU per frame / garbage | 2.3 ms / 31 MB/s | 1.35 ms / 6.5 MB/s | Light counts balanced, so three stops re-deriving shader keys twice a frame |
| Arena render CPU per frame / garbage | 3.06 ms / 52 MB/s | 1.74 ms / 10 MB/s | Same balancing; shader warm-up during the countdown |

## What was checked and not changed

- The compass was measured directly at 0.03 ms per call. The profiler had overstated it, so the attempted change was reverted.
- Scene graph updates take 0.04 ms. JavaScript game logic takes about 0.24 ms per frame.
- The AudioContext constructor takes 170 ms in headless Chrome; that is the browser opening its audio device. The game's own audio setup takes 5 ms.
- The code is 1.29 MB minified (387 KB gzip), mostly three.js.
- The archived generations are frozen and load only on demand.
- Soft shadows, bloom and grading are the look itself.

## Known limits

- With post-processing off, one shader still compiles on floors 1 and 6.

## Follow-up: the two remaining hitches (measured on the M3 Max MacBook Pro)

### Menu stall (Floor 1 backdrop)

The worst frame after the menu appears went from 180–370 ms to 33–50 ms. On each browser's first page, the harness also shows one frame of about 270 ms. That is the audio device opening; in real play it opens on the key press that leaves the boot card. Four causes were found:

- **Shadow type.** three swaps the deprecated PCFSoft shadow type for PCF inside its first shadow render. That changed every shader key after the warm-up had compiled them, so the first page load compiled everything twice. PCF is now set up front, which is what three renders with anyway. Screenshots match 5.2.
- **Shadow depth shaders.** three builds these inside the shadow pass, where `renderer.compile` never sees them, so the first shadow render compiled them synchronously (about 200 ms). `compileShadowCasters` now precompiles them against matching stand-ins. The stand-ins are kept alive, carry the same map, and have no fog.
- **GPU backlog.** The first synchronous WebGL call waited for the GPU process to finish every texture upload and shader compile queued before it. Shaders now compile a few at a time and textures upload in adaptive batches, each waiting on a non-blocking fence (`gpuSettled`).
- **Compiler start-up.** The GPU compiler has a one-time start-up cost of about 170 ms, and building Floor 1 takes about 100 ms. Both now happen while the static boot card is shown; music starts on the title card.

### Arena first-shot hitch

The first projectile used to cost one frame of 57–59 ms in the uncapped stress test, 9.4 s into a match. It is gone, and at 60 Hz the worst frame is 16.8 ms. The shaders were compiled but not yet "first used": three's first draw makes synchronous uniform queries, and with a full GPU queue those waited for it. The countdown warm-up now includes hidden projectile stand-ins, compiles gradually, and makes each program's first-use queries (at most two per tick) while the GPU is idle.

The uncapped stress test still shows frames of about 40 ms in the first 2.4 s of the countdown, while the warm-up runs and bodies spawn, before anyone can fire.

### Simulators (Mobile Safari on iPad Pro 11-inch M5 and iPhone 17 Pro Max, iOS 26.5)

These are simulator results, not device results. The simulators render on this Mac's GPU, and during testing the machine was running other heavy work (load average 80–200).

- Both load to the main menu with the Lobby backdrop and no errors.
- `#play=2` deploys Floor 2, which then runs at 55–60 fps.
- On the iPhone simulator, Floor 2 is ready in 1.99 s (2.57 s before adaptive uploads). The `render.prepare` telemetry shows the phases: 0.49 s capture compile, 0.75 s uploads, 0.2 s capture, 0.45 s world and tool compile.
- Before any tap, iOS keeps the AudioContext "interrupted". The game's audio monitor retries every few seconds and logs `audio.resume-timeout` each time. This is noise in the telemetry, not a hitch.

Gate, fixed shots and collision signatures were unchanged after every commit.

## Third round: iOS audio log noise and the next hitches (M3 Max MacBook Pro plus my own iPhone simulator)

- **iOS audio warnings.** The once-a-second monitor retry no longer logs a request and a timeout each time. A monitor retry is now silent, and one `audio.resume-waiting` info event is logged per interruption. Resumes requested by the player log as before.
  - iPhone simulator, 105 s with no tap: about 21 warnings before, now 1 (the start-up attempt).
- **Floor 1 play.** The autopilot played the whole floor at 1x speed, at 1440x900 and 2x Retina.
  - At 60 Hz there were 0 frames over 25 ms in two runs. A single 167 ms frame in a third run did not repeat.
  - Uncapped, the Lobby spawn view was the heaviest scene at about 8 ms, and AO cost 2.3 ms of it.
  - AO now uses 8 samples on Ultra (as High) with its buffer capped at 0.6x the window. In an in-page A/B over three rounds this saved 0.4–0.6 ms, with crops indistinguishable and fixed shots matching 5.2.
  - Bloom resolution made no measurable difference, so it is unchanged.
  - Whole-playthrough A/Bs were too noisy for sub-millisecond changes: other workloads moved the load average between 14 and 200.
- **Arena.**
  - A 60 s bot match with the local player moving and firing had 0 frames over 25 ms at 60 Hz.
  - Uncapped, without scripted input, frames were 5.4 ms median and 9.4 ms p99, with 1.8% over 8.3 ms. Scripted Playwright input pins frames near 17 ms; that is a harness artifact.
  - The countdown's first frames (55–170 ms uncapped) were shaders being used for the first time. Arena now warms its shaders on joining the lobby, and those frames are gone.
  - Left as it is: one frame of about 40 ms (uncapped only) when the seven staff spawn and their geometry uploads.
- **Telemetry.** `render.prepare` now records per-phase waits, program counts and parallel-compile support. One iPhone-simulator run showed a 2.8 s tool compile that did not reproduce (1.46 s on the repeat, the same as desktop).
- **Disk.** The data volume hit 100% during this round (105 MB free) and blocked a commit. I removed only my own scratch files, and space recovered as other work released it.

## Goal loop of 2 December 2026 (see GOAL_LOOP_5.3.md)

Measured in headless Chrome on the M3 Max at 1440x900. The machine's load average was 7–8.

### B0 — Baseline

| Floor | Uncapped frame, median / p99 (2x Retina, Ultra) | Load after another floor |
|:--|--:|--:|
| 1 | 4.6 / 6.1 ms | — |
| 2 | 4.9 / 6.0 ms | 1.08 s |
| 3 | 4.6 / 7.1 ms | 1.10 s |
| 4 | 5.3 / 7.5 ms | 0.9–2.2 s |
| 5 | 4.9 / 7.7 ms | 1.09 s |
| 6 | 4.7 / 6.7 ms | 1.44–1.59 s |

- Arena, eight players: 930 snapshots in 62 s, 2,753 bytes on average and 5,007 at most, which is 41 KB/s per client.
- A 60 s Arena bot match at 60 Hz had one frame over 25 ms (200 ms).

### B1 — NaN pixels on every staff member, and the Factory's rejected reflections

- **Cause:** the vertical shade baked into staff vertex colours used `Math.pow(t, 0.7)`. Float error put the bottom row of each block a hair below 0, and a negative base returns NaN. Every staff mesh carried 72–864 NaN colour values.
- **Effect in play:** a guard seen from 0.6 m drew 289 NaN pixels in a 1024x640 half-float buffer, 63 at 1.2 m and 2–20 at 3 m, with or without an environment map. Bloom and AO read those pixels.
- **Effect on the Factory:** a guard stands one cell from the reflection probe, so the capture always contained NaN texels and was rejected with `render.reflections-rejected`.
- **Change:** the shade input is clamped at 0. NaN pixels: 0 on Floors 1 and 5 at all three distances (36 views each).
- **Factory look:** with the capture accepted, the metal wall panels reflected a dark hall and went nearly black. I compared environment intensities from 0.32 to 6 with raised fill light; none matched the readability of the neutral studio environment the floor has shipped with. The Factory rig now asks for that environment (`reflections: 'studio'`), so the look is unchanged, nothing is captured and no warning is logged.

### B2 — Floor 6 load

Cause recorded, no change. Floor 6 loads in 1.44–1.59 s after another floor against about 1.1 s for Floors 2–5, a ratio of 1.4. Its light count differs, so 10 world and 5 tool shaders compile again (36 programs against 20). A direct cold load takes 3.2 s, of which 1.9 s is texture upload. The 5.3 s seen in the audit was measured while other tests were running.

### R2 — Slow session of 27 September on Floors 3 and 4

Shown to be machine load. Idle, Floors 3 and 4 run at 4.6 and 5.3 ms median uncapped at 2x Retina on Ultra (217 and 189 fps).
### B3 — Main menu clipped below about 1000 px of height

- **Cause:** a later `all: unset` rule for `.menu-item` cancelled the short-window overrides, so the eight items kept their full size.
- **Change:** item height, padding and type now scale with window height in that one rule.
- **Result:** the plaques overflowed the footer by 23 px at 1440x900, 61 px at 1366x768, 41 px at 1280x800, 29 px at 1024x768 and 25 px at 1100x640. All nine sizes from 1100x640 to 1920x1080 now fit, and 1920x1080 is unchanged.

### B4 — Arena HUD

- The rack uses the campaign's labels, so "NAIL GUN" (two lines) is now "NAILS".
- The feed lists eliminations only, with a gold edge on lines that involve you. "Find …" hints and paint or health pickups use the notice above the bench. The "HIT · n HP" lines are gone; the health bar, the flash and the direction arrow already show a hit.

### M1 — Snapshot bandwidth

- **Measured with** `node tools/measure_arena_wire.mjs` (new): one moving, firing human and seven bots for 30 s, counting bytes read from the socket.
- **Before:** 68.5 KB/s per client (snapshots average 4,349 bytes of JSON at 15 Hz).
- **After:** 6.0 KB/s, a 91% drop. The server now negotiates per-message deflate for messages over 512 bytes; consecutive snapshots are nearly identical, so the shared dictionary removes most of the stream. The protocol and the snapshot contents are unchanged.
- Server tick p95 was 3.2 ms before and 2.9 ms after. The browser client negotiated the extension in a 60 s bot match with no errors.

### M2 — The 200 ms frame in a bot match

Not reproduced. A second identical 60 s match had no frame over 16.8 ms (1,283 frames). Left open as a single unexplained frame.
### T1 — Office ceiling and plaster relief

- The acoustic ceiling read as crumpled paper under grazing light and the plaster as cottage cheese. Ceiling relief is 0.6 (was 1.0) with a lighter pore layer, and the plaster's height noise is 0.12 (was 0.35) with fine grain added to its colour.
- Pair: `shots/loop-5.3/T1-office-ceiling-and-plaster.jpg`.

### T2 — Archives stone

- **Cause of the blur:** every noise layer is a 256 px canvas stretched over a 1024 px surface. A shared 1024 px grain layer (one noise cell per two texels) now gives each block grain and pitting that holds at arm's length. Relief is 1.9 (was 2.4) so the grain reads instead of the bevel swamping it. Block sizes are unchanged.
- Cost: the grain is generated once, 12 ms on the first surface that uses it.
- Pair: `shots/loop-5.3/T2-archives-stone.jpg`.

### T3 — Skyline behind the windows

- **Cause:** the lit-window texture repeated 0.9 times per world unit, so each window was about 6 cm wide and a building face held hundreds of dots. It now repeats 0.085 times across and 0.024 times up (about 1.5 windows per unit, 0.75 floors per unit), and 40% of windows are lit instead of 55%.
- Pair: `shots/loop-5.3/T3-T6-lobby-skyline-and-plant.jpg`. Floors 1, 2, 4, 5 and 6 share the change.

### T4 — Flat cream slab in Arena

No change. The slab in the audit shot is the side of an office prop standing 0.3 m from the first spawn, seen edge-on. It is a flat panel in the model as well, and spawns are part of the frozen Arena rules.

### T5 — Dark floors

- **Penthouse:** ambient 0.2 (was 0.09), hemisphere 0.18 (was 0.07), captured environment at 0.9 (new per-rig `envIntensity`, default 0.32), vignette 0.42 (was 0.5). The panelling and display cases read in the dark half of the hall; the red accent pools are unchanged.
- **Penthouse trophy spotlights** were upside down (wide at the lamp, a point at the statue). The beam now widens toward the statue.
- **Factory:** unchanged, see B1.
- Pair: `shots/loop-5.3/T5-penthouse-fill.jpg`.

### T6 — Plants

Eight cones became sixteen broad blades in three tiers inside the same 0.24 footprint and 0.85 height, so collision and shot blocking are the same. The damaged state keeps fewer, drooping leaves.

### Checks after B3–T6

- `npm run gate`: PASS.
- Collision signatures: bbd9de57, e5dd0df8, 473211ec, 9bcb4916, 6b1ee195, 8af52568 (unchanged).
- Fixed shots: 14 shots, 0 errors, worst p95 16.8 ms at 60 Hz.
### B5 — Fritos texture rejected by the GPU in Arena (found during the loop)

- **Symptom:** one `GL_INVALID_VALUE: glCopySubTextureCHROMIUM: Offset overflows texture dimensions` each time the Arena page loads.
- **Cause:** the Fritos texture is created from an empty 300x150 canvas and filled when its image decodes. Arena uploads scene textures before that, so the GPU storage was fixed at 300x150 and the later 500x500 upload was refused. The health pickup kept the empty texture.
- **Change:** the texture is released when the image arrives, so its storage is allocated again at the right size. GL errors on Arena load: 1 before, 0 after (every `texImage2D`, `texSubImage2D` and `texStorage2D` call checked with `getError`).

### M3 — Arena menus in the campaign's style

- The lobby, match menu and settings dialog use the campaign panel treatment from `index.html`: cool dark panel, gold top rule, condensed uppercase titles in gold, outlined uppercase buttons and a gold primary button.
- Checked at 1440x900, 1280x720 and 1024x768: no button text overflows its box.
- Pair: `shots/loop-5.3/M3-arena-menus.jpg`.

### R1 — Hitches in play

None found. A scripted fight (chasing and firing at the nearest staff, changing tool every 4 s) ran for 40 s each on Floors 2, 4 and 5 at 2x Retina on Ultra. All 7,203 frames were at or under 16.8 ms.
## Second round (goals added during the loop)

### U1 — Menu panels were small on larger screens

- Floor Select, Options, Versions, Instructions, Pause and Controls were laid out for a 1180x720 window, so their 9–10 px notes were hard to read at 1440x900 and above. They now scale with the window (1.0 at 1180x720, 1.22 at 1440x900, 1.5 from 1770x1080). The scoreboard keeps its size because it already fills the height.
- Instructions used the old serif title and body; it now uses the shared panel type.
- Pair: `shots/loop-5.3/U1-menu-panels.jpg`.

### B6 — "TABLES 0/0" on the boss floor

The Penthouse has no tables, and the counter showed a green "0/0". It now shows a dash.

### B7 — Console warning on every page load

`Unrecognized feature: 'pointer-lock'` came from `allow="pointer-lock"` on the Versions frame. Pointer lock is not a permissions-policy feature, so the attribute did nothing; it is removed. Console warnings on load: 1 before, 0 after.

### M4 — Other players are drawn 30 ms more recently

- With bandwidth no longer the limit (M1), the server sends a snapshot on every 30 Hz tick instead of every second one, and the client's minimum interpolation delay is 50 ms instead of 80 ms.
- Measured by feeding real snapshots into the client's `ServerClock` for 12 s on localhost: snapshots 15.2/s to 30.2/s, gap p99 70 ms to 42 ms, view delay 80 ms to 50 ms. Lag compensation follows automatically, because each input reports the client's real view delay.
- Cost: 10.4 KB/s per client (6.0 at 15 Hz, 68.5 before the loop). Server tick p95 1.7 ms.
- Balance, weapons, round length and spawns are unchanged. `snapshotRate` lives in `shared/arena/rules.js` but is a network setting.

### Checks after the second round

`npm run gate`: PASS, including the eight-browser Arena smoke test at 30 Hz snapshots.

## Boss report (evidence only, nothing changed)

- **A human win is on record.** The local scoreboard file holds one completed campaign: CHRIS, 39,845 points, floor 6 completed, 5 September 2026.
- **The numbers allow a win.** The Head Designer has 1,560 health. The Penthouse holds 11 paint pickups (+14 each) and 8 Fritos (+25 each). Starting from Floor Select with 30 paint, that is 184 paint and 300 health in total.
  - Paintbrush: 16 damage per paint, so 98 hits. All the paint on the floor covers that at 53% accuracy.
  - Table leg: 50 damage per swing with no paint, so 32 swings.
  - He deals 18 per hit, so the health on the floor absorbs 16 hits.
- **The autopilot still loses** (24 deaths on Floor 6 in this audit, 23 in the 5.0 run). It walks straight at targets and does not dodge.
- **Telemetry shows 0 victories in 55 played sessions.** One of them played on Floor 6. No win has been recorded on 5.x.
## Third round (regression check on this loop's own changes)

### B1 follow-up — GL errors when the Factory loaded (my regression, fixed)

- A lap test over all six floors found 256 `GL_INVALID_OPERATION: Mismatch between texture format and sampler type` errors each time the Factory loaded. The pre-loop build has none.
- **Cause:** my B1 change skipped the reflection capture on the Factory, and that capture was also the line that requested the floor's first shadow render. Frames drawn before play started sampled a shadow map that did not exist yet.
- **Change:** the shadow render is requested for every floor before the capture decision. Errors over the sequence 1-2-3-4-5-6-1-5-6-5: 256 before, 0 after.

### B8 — "Program object expected" warnings when a floor starts during the menu warm-up (open, cosmetic)

- `GL_INVALID_VALUE: glGetProgramiv: Program object expected` appears 12 times in about one run in six when a floor starts within half a second of the menu appearing. The pre-loop build does the same.
- **Cause located:** the floor change disposes the menu backdrop's materials while 12 of their shaders are still compiling. The warning comes from the browser's own completion polling of those deleted programs. With every JavaScript program query instrumented, a run that logged the 12 warnings recorded no query on a deleted program.
- Nothing is drawn wrongly and it cannot happen from New Game, where the intro runs first. Removing it would mean delaying the floor load until the backdrop finishes compiling, which I did not judge worth the risk in this loop.
- The shader warm-up now also skips destroyed programs before its deferred first-use queries, which closes a real path to the same error.

### Leak check

Three laps of all six floors: geometry and texture counts are identical on laps two and three (195/102, 222/109, 185/97, 235/125, 256/102, 132/101), and no console errors.

### Final checks

- `npm run gate`: PASS.
- Fixed shots (`shots/final-5.3`, console GL warnings now counted as errors by `tools/v5_shots.mjs`): two runs, 14 shots, 0 errors, worst p95 16.8 ms.
- Collision signatures: bbd9de57, e5dd0df8, 473211ec, 9bcb4916, 6b1ee195, 8af52568 (unchanged).
- Low and Medium presets render the changed surfaces correctly.

### T7 — Office carpet read as gravel

- **Cause:** the carpet's pile noise is a 256 px canvas stretched eight times over a 2048 px floor, with strong relief. Most of the texture now comes from the texel-sharp grain, and the stretched layers are faint. The tile seams read, as they should on carpet tiles. Arena's Office shares the change.
- Pair: `shots/loop-5.3/T7-office-carpet.jpg`.

### M3 follow-up and M4 at eight clients

- The Arena countdown card uses the same panel style as the lobby. The results screen was checked at 1440x900 and 1024x700.
- Eight connected clients for 15 s at 30 Hz: every client received 30.0 snapshots/s and 13.6 KB/s, server tick p95 1.8 ms, no skipped snapshots, 85 MB RSS. `docs/online/VPS_DEPLOY.md` has the new capacity numbers.

### Checks after T7

`npm run gate`: PASS. Fixed shots: 14 shots, 0 errors, worst p95 16.8 ms. Floor loads in that run: 0.56–0.85 s.

### T8 — Wood panelling

Each plank gets 70 fine fibres one or two texels wide, so panelling in the Lobby, Office and Showroom holds up at arm's length. The fibres draw from the same random sequence, so individual plank shades differ from 5.2 within the same range. A matching change to brushed metal looked no better in its pair and was reverted.

Pair: `shots/loop-5.3/T8-wood-panelling.jpg`.

### Test added

`tools/test_arena_connection.mjs` now fails if the Arena socket stops negotiating compression.

### U1 follow-up — Options on short windows

- Options is the tallest sub-panel (744 px unscaled). At 1.39x on a 1728x1000 window it overflowed the screen by 27 px, and at 1280x720 it already overflowed by 12 px before this loop.
- The panel scale is now limited so Options fits with a 20 px margin, and on windows shorter than 784 px Options alone shrinks (to 0.85x at most). Options, Floor Select, Versions and Instructions fit at all nine sizes tested, from 1100x640 to 2560x1440.
- Mouse clicks land correctly on the scaled panels: an Options row toggles, a Floor Select floor selects and plays, and a Pause item activates.

### Campaign and soak on the final build

- **Autopilot campaign:** Floors 1–5 cleared with 0 page errors; the bot loses to the boss as before. Floor 5 took 19 deaths, against 8 in the run before the loop and 13 in the 5.0 run. Balance values are untouched and the bot's fights are random, but I ran it once, so this is not a controlled comparison.
- **Arena soak, 5 minutes at 30 Hz snapshots with seven bots:** server memory 90.7 MB at the start and 90.8 MB at the end, tick p95 0.68 ms, 0 server errors, two rounds.
- **Arena bot match, 60 s in the browser:** no frame over 16.8 ms.

## Open after this loop

- B8 above (cosmetic console warnings, cause known).
- M2: one unexplained 200 ms frame in the first of four Arena bot matches. The last 60 s match, at 30 Hz snapshots, had no frame over 16.8 ms.
- No Arena round has been played by two people on two networks, and I could not move a player in the headless browser (no pointer lock), so the 30 Hz and compression changes are verified by the server suites, the eight-browser smoke test, the jittered-snapshot simulation and the two probes, not by play.
- Nothing here was judged on a real display or by ear.
- The Factory still crushes its far walls to black. Its captured reflections made that worse, so the look is unchanged from 5.2 (see B1).
- Brushed metal is soft at arm's length; one attempt looked no better and was reverted (see T8).
- Touch controls and phone layouts were out of scope.

## How to continue

State when the loop stopped (2 December 2026):

- Branch `codex/v5.3-perf`, pushed to GitHub, 5.3.0 in `package.json`. It is ahead of `main` (5.2, `77f4551`) and has no pull request. Nothing is merged, tagged, released or deployed.
- `npm run gate` passes on the last commit. `dist/` is rebuilt and committed.

To pick the work up:

1. `git checkout codex/v5.3-perf && npm install`
2. `npm run gate` (about 90 s). It rewrites two screenshots under `docs/evidence/arena`; run `git checkout -- docs/evidence/arena` afterwards.
3. Play it: `npm run serve:arena` serves the built game, Arena and scoreboard on http://127.0.0.1:4180/, or `npm run dev` serves the source on http://localhost:5174/.
4. Measure:
   - `node tools/v5_shots.mjs http://127.0.0.1:4180/ docs/v5/shots/current` for the 14 fixed shots with frame times
   - `node tools/collision_sig.mjs http://127.0.0.1:4180/` for the six collision signatures
   - `node tools/measure_arena_wire.mjs` for Arena bandwidth
   - `TURBO=8 node tools/campaign.mjs http://127.0.0.1:4180/ /tmp/campaign.json` for the autopilot campaign

Decisions waiting for Chris:

- Merge to `main`, tag `v5.3-modern` and publish a release.
- Deploy: `npm run package:vps` builds the server package (see `docs/online/VPS_DEPLOY.md`). The Arena protocol number is unchanged, but the server and client must be deployed together because snapshots now arrive at 30 Hz and compressed.
- Whether the boss needs a balance change. The numbers allow a win and one is on record from September (see the boss report), but none has been recorded on 5.x.

Suggested next work, in order:

1. A hand playtest of the campaign on a real display with sound, and a two-person Arena round on two networks. Both are the largest unverified areas.
2. B8, the console warnings when a floor starts during the menu warm-up: wait for the backdrop's shaders before disposing it.
3. The Factory's dark walls and brushed metal.
4. Touch controls and phone layouts, if wanted.
