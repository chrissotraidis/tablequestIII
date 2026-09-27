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
