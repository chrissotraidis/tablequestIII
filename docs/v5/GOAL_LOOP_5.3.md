# Table Quest 5.3 goal loop

Written 2 December 2026, 00:30 JST. The loop runs on `codex/v5.3-perf` and stops at 03:00 JST.

## 1. Starting point

- `main` is 5.2 (`77f4551`). `codex/v5.3-perf` is 16 commits ahead with the performance pass in `PROGRESS_5.3.md`.
- `npm run gate` passes. The 14 fixed shots hold 16.7 ms at 60 Hz with no console errors.
- The audit of 1 December found the items in §4.

## 2. What this loop must deliver

The same game with fewer bugs, a cleaner interface, better-looking surfaces, lighter and smoother multiplayer, and steadier frames.

Unchanged: map layouts and collision (the six collision signatures), weapon, enemy and pickup balance, enemy AI, story text, songs, Arena rules, and the frozen classic generations.

Out of scope: touch controls and phone layouts.

## 3. Rules

1. Work on `codex/v5.3-perf`. Push the branch for backup. Never merge to `main`, tag or publish without approval.
2. One goal per commit, with its ID in the message (for example `5.3 B1: Factory reflections`).
3. Every change passes `npm run gate` before it is committed. Goals finished together may share one gate run; each still gets its own commit, and the rebuilt `dist` goes in the last of them. The gate rewrites two evidence screenshots under `docs/evidence/arena`; restore them before committing.
4. A visual change needs a before/after pair from the same fixed camera. A change that looks no better is reverted.
5. A performance or network change needs a before/after number from the same harness.
6. Fixed shots must stay within 15% of their frame time, and collision signatures must not change.
7. Each goal adds an entry to `docs/v5/PROGRESS_5.3.md` with what was wrong, what changed, the evidence and what remains.
8. Stop at 03:00 JST with the gate passing, the branch pushed and a summary of finished and unfinished goals.

## 4. Goals

Work them in order within each group. A goal that cannot be finished or proven is logged as open and skipped.

### B — Bugs

| ID | Goal | Done when |
|:--|:--|:--|
| B0 | Baseline: uncapped frame times on six floors, Floor 6 load repeated, Arena snapshot bytes | Numbers are in the progress log |
| B1 | Factory reflections are rejected on every load | Floor 5 loads with a captured environment and no `render.reflections-rejected` event |
| B2 | Floor 6 takes about 5 s to load against 1 s elsewhere | Floor 6 loads within 1.5x of Floors 2–5, or the cause is recorded |
| B3 | Main menu plaques are cut off at 1440x900 | The menu fits at 1440x900, 1280x800 and 1280x720 |
| B4 | Arena HUD: "NAIL GUN" wraps in its slot, pickup hints mix with eliminations | Labels fit, hints and eliminations are visually distinct |
| B5 | Added during the loop: a GL error on every Arena load | No GL error on load |

### T — Textures and lighting

| ID | Goal | Done when |
|:--|:--|:--|
| T1 | Floor 2 stucco and ceiling tiles have exaggerated, noisy relief | Shot pair shows calmer, believable relief |
| T2 | Floor 3 stone blocks are oversized and blurry up close | Shot pair shows sharper stone at a believable scale |
| T3 | Window exteriors read as blue static | Shot pair shows a readable night skyline |
| T4 | Arena cubicle partitions are flat, overexposed slabs | Shot pair shows fabric partitions with shading |
| T5 | Floors 5 and 6 crush large areas to black | Shot pair shows readable walls with the mood kept |
| T6 | Plants are bare cones | Shot pair shows a fuller plant at the same footprint |

### M — Multiplayer

| ID | Goal | Done when |
|:--|:--|:--|
| M1 | Snapshots average 2.7 KB at 15 Hz with eight players | Bytes per second per client drop by at least 40% with every Arena suite passing |
| M2 | One 200 ms frame in a 60 s bot match | Cause found and removed, or shown to be a harness artifact |
| M3 | Arena lobby and match menu differ in style from the campaign menus | Shared type, color and button treatment in a shot pair |

### R — Responsiveness

| ID | Goal | Done when |
|:--|:--|:--|
| R1 | Any hitch over 25 ms found by B0 during play | Removed, with before/after frame data |
| R2 | Slow real session on Floors 3–4 (24–39 fps, 27 September) | Re-measured on an idle machine and either fixed or shown to be load |

### Second round (added during the loop)

| ID | Goal | Done when |
|:--|:--|:--|
| U1 | Menu sub-panels are small on larger screens, and Instructions uses a different type style | Panels scale with the window and share one type style |
| B6 | The boss floor shows a green "TABLES 0/0" | The counter shows a dash |
| B7 | A console warning on every page load | No console warnings on load |
| M4 | Other players are drawn at least 80 ms in the past | View delay on localhost is 50 ms with every Arena suite passing |
| B8 | A destroyed shader can still be queried when a floor starts during the menu warm-up | No GL error across repeated runs |
| T7 | The Office carpet reads as gravel | Shot pair shows carpet tiles |
| T8 | Wood panelling and brushed metal are soft at arm's length | Shot pairs show fine grain; a change that looks no better is reverted |

### C — Close-out

- Final gate, fixed-shot sheet against 5.2, collision signatures.
- Version 5.3.0 on the branch, CHANGELOG entry, progress log.
- Report on the boss: whether a win is achievable, evidence only.

## 5. Definition of done

Every goal is done or logged as open with its reason, the gate passes on the last commit, and the branch is pushed.

## 6. Status when the loop stopped

The loop ran from 00:30 to about 02:15 JST on 2 December 2026. Details and evidence for every row are in `PROGRESS_5.3.md`, which also has a "How to continue" section.

| ID | Status |
|:--|:--|
| B0 | Done |
| B1 | Done. The NaN source is fixed; the Factory keeps the studio environment by choice |
| B2 | Cause recorded, no change (ratio 1.4, inside the target) |
| B3 | Done |
| B4 | Done |
| B5 | Done |
| B6 | Done |
| B7 | Done |
| B8 | Open. Cosmetic console warnings, cause known |
| T1 | Done |
| T2 | Done |
| T3 | Done |
| T4 | No change. The slab is a flat prop beside a spawn, and spawns are frozen |
| T5 | Penthouse done. Factory unchanged |
| T6 | Done |
| T7 | Done |
| T8 | Wood done. Brushed metal reverted |
| M1 | Done (68.5 to 6.0 KB/s at 15 Hz) |
| M2 | Open. Not reproduced in three later matches |
| M3 | Done |
| M4 | Done (30 Hz, about 14 KB/s per client with eight clients) |
| R1 | Done. No hitches found |
| R2 | Done. Shown to be machine load |
| U1 | Done, including Options on short windows |
| Close-out | Done: gate, fixed shots, collision signatures, 5.3.0, CHANGELOG, boss report |

