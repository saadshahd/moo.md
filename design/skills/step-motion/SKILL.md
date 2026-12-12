---
name: step-motion
description: Replay an animation frame by frame, interrupt it midway, and name the first broken frame. Use when motion flashes, jumps, ghosts, clips or stalls, or when a motion can be re-triggered while it runs.
---

1. Pick the one interaction and the one element or feature to follow: the one in the reported defect, or the one under review.
2. Record it, or log its per-frame values (position, scale, opacity) at the display's frame rate. Replay slowly or step one frame at a time.
3. Choose interrupt points: at least one early and one late in the run. Trigger the opposite action, or the same one again, at each point, and record each.
4. Scan the frames in order for the earliest one where the motion breaks continuity or splits one object into two. Signs: a value that leaps at the trigger while the frames either side move gently, a duplicate of the object, a cut-off edge, a return to the start value. Name that frame by number and time.
5. Trace that frame to what produced it: which state flipped, which layer drew it, which layout recalculation ran, or which timing setting applied. The common culprit is a new motion that begins at its own fixed start instead of the element's current value.
6. Fix the cause, then repeat steps 2 to 4, aligning both takes at the trigger.

Stepping over watching at speed: a jump lasts a frame or two, below what an eye reads at full speed.

Whether the motion should exist at all → use **gate-motion** skill.

## Check

Each interrupt point has a take showing no jump: the value after the trigger continues from the value before it. The first broken frame of the original take is named by number, with its cause, and is gone in the second take.
