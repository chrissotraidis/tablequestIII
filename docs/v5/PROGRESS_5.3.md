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

- Building the Floor 1 world for the menu backdrop is still synchronous, at about 300 ms. It now happens after the menu is on screen.
- Two effect shaders in Arena are created on demand at the first paint impact. At 60 Hz vsync there is no long frame. With the GPU queue saturated (uncapped test), the driver link wait shows as one frame of about 58 ms.
- With post-processing off, one shader still compiles on floors 1 and 6.
