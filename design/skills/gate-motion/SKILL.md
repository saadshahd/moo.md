---
name: gate-motion
description: Decide whether an element animates at all, from how often it fires and what the motion is for. Use when about to add a transition, keyframe or animation to an interaction.
---

1. Write out a list of each interaction that would move. For each, find how often one person fires it: per session or per day, from usage data, or from what the action is (a keyboard shortcut, a menu opened all day, a one-time onboarding step).
2. Write down the frequency line for this product, as a rate with its unit: the rate above which people repeat the action faster than a transition ends. Take it from the work, never a default.
3. At or above the line, or fired by keyboard: no motion. The new state shows on the next frame.
4. Below the line, name one purpose in a sentence: what the motion tells the viewer that the static change does not (where something came from, what changed, that it was received). No sentence → no motion.
5. Where an action repeats but one half of it is rare, keep motion on the rare half only.
6. Give each kept motion its duration and curve afterwards, from the purpose.

Frequency over taste: how much a motion pleases decays with repeats; the delay it adds does not.

An element already animates and it misbehaves mid-flight → use **step-motion** skill.

## Check

Each interaction in the list shows one of two entries: "none, fires above the line", or a purpose sentence. No kept motion lacks a sentence. No interaction at or above the line carries a transition, keyframe or animation in the code.
