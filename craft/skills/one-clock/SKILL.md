---
name: one-clock
description: Derive picture, sound and motion from one time value, so the same time always gives the same result. Use when parts that play over time must stay in step, or a render must repeat exactly.
---

1. Name the clock: one time value `t`, or a frame index `n` at `t = n / rate`.
2. Write each part — picture, sound, camera, motion, state — as a function of `t` alone. No callbacks, timers, wall-clock reads or real-time recording.
3. Seed every random value from `t` or `n`, never from the run.
4. Put each cut, cue and change on a time the clock names, such as a beat or a frame.

Function of `t` over playback in real time: a slow machine then makes the same piece, only later.

## Check

Render the same `t` twice, in two separate runs. The output bytes match. Each cut lands on the time it names.
