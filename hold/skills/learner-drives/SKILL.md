---
name: learner-drives
description: Build a world the reader drives, so they learn how the thing behaves by causing it. Use when the reader lacks how the thing behaves and reading has not made it intuitive.
---

1. Name the one behavior the reader lacks, and pick its world from the table.
2. Let the reader fire every step. The agent fires one only when the reader asks to see it run. In chat, the next step waits for the reader.
3. Start the world a few steps from the case that breaks a first guess.
4. Cut every control and readout no prediction needs.
5. Drive the real system when it is cheap to run; otherwise use toy data, labeled so in the world.

| The reader lacks | Build | Such as |
| --- | --- | --- |
| How execution unfolds | Stepper | a regex engine on one input |
| What a migration, port or bulk change does | Command center | a rename over forty files, one file per press |
| How a structure or algorithm behaves | Objects they can move | a B-tree: drag a key in, watch the split |
| What a parameter space does | Sliders | a rate limiter's bucket size and refill rate |

The world is a playground, demo or UI wanted for itself → not learner-drives; say so and stop.

## Check

Reach the case that breaks a first guess using only the reader's controls. Take out any control or readout: some prediction can no longer be made.
