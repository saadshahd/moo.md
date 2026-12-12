# Design Skills Corpus: The Best Agent Skills for Design, Judged by Content

Date: 2026-12-12

The ask: "find the best design agent skills out there as I want to use them as corpus for my marketplace design plugin that has minimal moves … judge the content not the distribution."

The bar each skill was judged on: design judgment a capable model would not produce unprompted, shaped as moves (when to act, what to do, how to check), true for any style or brand, and checkable by number, test or render. Stars, installs, security and packaging were ignored.

## How the 43 were found

| Stage | Who | In → out |
| --- | --- | --- |
| Find | skills.sh (40 queries), GitHub code search on `SKILL.md` (30 queries), GitHub repo search (11 queries), 12 curated lists | 1,520 repos → 2,808 distinct design skills after merging copies |
| Screen | 8 Haiku agents, on name, description and outline | 1,175 kept; 1,132 after merging near-copies |
| Rank | 10 Haiku agents, on name, description, headings and first 30 lines | best 12 of each batch → 120 |
| Judge | 8 Sonnet agents, on the full text and the reference files they chose to fetch | 126 scored (the 120, the two skills you named, five popular controls) |
| Check | text search of every quoted line against its file | 278 of 279 quotes found word for word |

The two skills you named scored at the top: `Jaksenc/icon-design` 10/10 and `emilkowalski/skills · emil-design-eng` 9/10. The judges agree with your eye. The most-installed design skills scored 3–7 (see "Popular, but below the bar").

Scores are one Sonnet reading each. Treat a gap of one point as a tie.

## Moves that recur across authors

Each move below appears in skills by at least two unrelated authors. These are the candidates for a plugin of few moves; each holds for any style. Several motion skills echo Emil Kowalski's rules, so the motion gate counts as one source more than five.

| Move | Check that ends it | Found in |
| --- | --- | --- |
| Gate motion by how often it fires | keyboard-triggered or 100+-a-day actions get no motion; each kept motion has one stated purpose | emil-design-eng, charles-ux-animation, better-motion, khe-ui, motion-design-skill |
| Decide every state before styling, and draw it with worst-case data | each state (loading, empty, error, long, many, messy) is decided and seen; data enters at the data boundary | craft-states, khe-ui, break-ui, kubai-loading-states |
| Judge the render at its use size, never the source | stroke, gap, contrast and hierarchy measured on the rendered pixels at the size people see | icon-design, lucide-icon-contribution, better-colors, charles-design-laws, interface-craft, ui-review |
| Step through motion frame by frame, and interrupt it | slow replay or per-frame values show no jump when interrupted at 30% and 70% | interrupt-ui, dxe-interrogate-animation, better-motion, khe-launch-film |
| Run a sameness test | swap in another product's name or reduce the page to a silhouette; if it still fits, it is generic | avoid-ai-design, ai-slop, interface-craft |
| Read the host system before adding to it | sample the existing set, check its history, bind by role; report drift before fixing | icon-design, icon-set-audit, design-system-extract, khe-design-tokens, extract-taste |
| Fix in a fixed order, one pass at a time | the earlier fault is fixed before the later one (value before hue; spacing before color) | charles-color-analysis, interface-craft, extract-taste |
| Cut until something breaks | cover each element or moving part; remove it if every task still works | charles-design-laws, choreograph, tui-design |
| A finding carries its evidence | location, measured value and reason; a taste-only finding drops; unsure takes the lower grade | ui-review, khe-ui, accessibility-inspect |
| Explore one axis at a time, apart, then pick by pairs | variants differ on one named axis, come from separate contexts, and the person picks winner and worst | gacha-ui, ai-slop |
| Ratchet: the count only goes down | a lint baseline fails on new hard-coded values | design-system-adoption, migrate-design-system |

## The corpus, by area

Every skill scored 9 or 10 of 10. Links pin the commit read on 2026-12-12. Under each skill are its best moves, as the judge named them, with a line quoted from the file.

### Motion and interaction

**[HKTITAN/skills · khe-ui](https://github.com/HKTITAN/skills/blob/4ace3cf6ea0ede5dab8232b458ef52c0b8c083ed/skills/khe-ui/SKILL.md)** — 10/10. Dense numeric decision rules, ordered lanes, failure patterns, a gate script and a looked-at verification loop; the best of this batch.

- *Decide every hidden state before styling.* When: starting or reviewing a screen, form or data view. Check: Each state (loading, empty, error, full, hover, press, focus, pending, disabled) has a decision, shown at 390px and with Tab and reduced motion. Quote: "A screen is finished when every state the screenshot hides has been decided, with a number from a lane, and seen running."
- *Gate whether an element animates at all.* When: before writing any transition or keyframe. Check: Keyboard-triggered or 100+ times a day gets no motion; otherwise one named purpose and under 300ms. Quote: "\| Motion on a keyboard shortcut or an action done 100+ times a day \| None \|"
- *Write review findings as quoted line, replacement value and reason.* When: reviewing a component or diff. Check: Each row carries file:line, a concrete value, why, then a verdict and a Not checked list. Quote: "A finding is the line quoted, the value that replaces it, and the reason."

**[kubai087/vibedesign-skills · kubai-ui-continuity](https://github.com/kubai087/vibedesign-skills/blob/f3599d2ec857a434a2f1cbaedd0129a42eeb1c41/skills/kubai-ui-continuity/SKILL.md)** — 10/10. Eight named jump patterns with what carries over, timing splits and diagnose, rank, ask, build, verify flow. Specific and stack-adapted.

- *Diagnose and rank jumps before building.* When: Auditing a product for continuity. Check: Ranked list of at most 10 with where, now, pattern, change, value, cost; user picks before build. Quote: "Put the frequent, disorienting ones with low cost first."
- *Make the touched element carry into the next state.* When: Row to detail, card to view, bar to panel, control to menu. Check: First and last frames match the real states; content exclusive to one state fades in the later half. Quote: "content that exists only at the end fades in after about 45-55% of the move"
- *Treat the transition as one element, not two.* When: Implementing a shared element move. Check: Animate transforms between measured boxes; no width, height or margin animation on reflowing things. Quote: "One element, not two."

**[kubai087/vibedesign-skills · kubai-hover-timing](https://github.com/kubai087/vibedesign-skills/blob/f3599d2ec857a434a2f1cbaedd0129a42eeb1c41/skills/kubai-hover-timing/SKILL.md)** — 10/10. Sizes hover overlays by kind with exact delays, grace times, pointer-speed intent and a gap-counts-as-card rule; end checks are testable.

- *Time a hover overlay by its size.* When: Auditing tooltips, hover cards and previews. Check: Label 500ms, card 700ms/300ms grace, preview 900ms/400ms grace behave as stated. Quote: "The gap between the trigger and the card counts as the card: cover it with an invisible area as wide as the card"
- *Read pointer speed before swapping.* When: Pointer crosses rows or triggers while an overlay is open. Check: Sweeping a toolbar opens nothing; resting swaps content in place. Quote: "It is moving fast above about 0.1px per ms (10px in 100ms); below that it is slowing down or resting."
- *Group tooltips so neighbours show at once.* When: Several adjacent icon-button tooltips. Check: Moving along the toolbar changes the label in place without flicker. Quote: "Once one label is showing, moving to a neighbour shows its label at once."

**[kubai087/vibedesign-skills · kubai-loading-states](https://github.com/kubai087/vibedesign-skills/blob/f3599d2ec857a434a2f1cbaedd0129a42eeb1c41/skills/kubai-loading-states/SKILL.md)** — 10/10. Classifies every wait by duration and kind with 300ms delay and 500ms minimum, shape-true skeletons and optimistic rollback; verified on throttled network.

- *Pick the loading state by wait kind and length.* When: Auditing any place a person waits. Check: Each wait mapped to nothing, spinner, skeleton, progress, optimistic or stream, with a rule cited. Quote: "a. Under 300ms: show no separate loader (no spinner, skeleton or bar): one that appears and goes in under 300ms reads as a flicker."
- *Delay then hold every loader.* When: Adding any spinner or skeleton. Check: Nothing flashes on Slow 4G; shown loaders stay at least 500ms. Quote: "Delay and minimum: what appears after 300ms stays at least 500ms. Write one helper for this and use it everywhere."
- *Limit optimistic updates to reversible actions.* When: Deciding whether to update before the server answers. Check: Offline test: change reverts, says why, Retry works. Quote: "Not for payments, deleting for good, sending something to other people, or anything that cannot be quietly put back."

**[emilkowalski/skills · choreograph](https://github.com/emilkowalski/skills/blob/8191efe18fc813cc77854c0b7dc10960d18130fa/skills/choreograph/SKILL.md)** — 10/10. Excellent choreography method: cast roles, pairwise relation tree, cut moving parts, interruption tests, timeline output. Budgets numeric; checked by recording.

- *Cast moving elements as Lead, Support, Decoration, Static.* When: several elements animate on one event. Check: Every moving element has a role row; non-lead and non-support movement removed. Quote: "Good choreography is mostly about cutting moving parts and running the remaining ones in parallel."
- *Allow one entrance per container.* When: a panel and its children both animate in. Check: Parent entrance or child stagger, never both. Quote: "One entrance per container. If the panel slides in, its content is already there."
- *Free the layout slot as an element leaves.* When: removing an item from a list or swapping views. Check: Siblings slide into the gap while the item fades. Quote: "An element that leaves must stop taking up space immediately. Take it out of the layout at the moment of removal"

**[emilkowalski/skills · gestures](https://github.com/emilkowalski/skills/blob/8191efe18fc813cc77854c0b7dc10960d18130fa/skills/gestures/SKILL.md)** — 10/10. Gesture rules split into track phase and release phase, with thresholds, velocity seeding and reasons. Dense, specific, physically grounded.

- *Split tracking from release.* When: building any drag or swipe. Check: while pointer is down, position maps 1:1 with no easing; after release a spring seeded with release velocity. Quote: "The element IS the finger."
- *Dismiss on distance or velocity.* When: coding drag release. Check: drag past about 40-50% travel or a fast flick dismisses; a short flick is not ignored. Quote: "Dismiss on distance OR velocity."
- *Keep keyframes off gesture-touched elements.* When: choosing animation type for draggable UI. Check: element can be caught mid-flight with no restart from zero. Quote: "Never use a keyframe animation on anything a gesture can touch."

**[emilkowalski/skills · interrupt-ui](https://github.com/emilkowalski/skills/blob/8191efe18fc813cc77854c0b7dc10960d18130fa/skills/interrupt-ui/SKILL.md)** — 10/10. Interrupt every animation at 30% and 70%, record per-frame transform, map symptom to cause and fix. Specific, testable, strong.

- *Interrupt each animation midway.* When: reviewing any open/close or switch animation. Check: transform and opacity recorded per frame show no jump around the click. Quote: "A jump is a value that changes far more in the frame after the click than in the frames around it."
- *Change state on the click, not at animation end.* When: wiring open or close state. Check: animation shows state but never decides it; no isAnimating guard. Quote: "State changes on the click, not when the animation ends."
- *Animate from the current value.* When: fixing a jump or restart. Check: new motion starts from where the element is now. Quote: "Always animate from where the element is right now."

**[jakubkrehel/skills · better-motion](https://github.com/jakubkrehel/skills/blob/db4bc36c5ad3689c880b638a9d97aefee2ce25d4/skills/better-motion/SKILL.md)** — 10/10. Exact values for duration, scale, distance and spring, tied to frequency and element size, plus detection-to-fix table and slow-motion check.

- *Skip motion on frequently used menus.* When: Animating a menu or list people use many times a day. Check: Opening has no animation; only close animates. Quote: "A menu people open many times a day skips its opening animation and animates only as it closes."
- *Shrink entry scale as the element grows.* When: Choosing enter scale for a popup or panel. Check: Tooltip 0.96-0.97, modal 0.98-0.99, exit smaller than enter. Quote: "because a large surface scaling from `0.95` changes too much of the screen"
- *Replay at a tenth of speed before done.* When: Finishing any animation. Check: Flaws seen at slow speed are fixed and rechecked at full speed. Quote: "Replay every animation you built or changed at a tenth of its speed and step through it, then fix what shows and check again at full speed."

**[LemonFace0309/charles-skills · charles-ux-animation](https://github.com/LemonFace0309/charles-skills/blob/5e0c8f939b732fec51600fdef55ad0e0e651fb76/skills/design/charles-ux-animation/SKILL.md)** — 10/10. Dense, ordered motion rulebook: frequency gate, easing by role, timings, async-button thresholds, review table. Strongest in set; exact numbers with reasons.

- *Gate motion by how often it fires.* When: Before animating any interaction. Check: Keyboard and all-day actions show new state next frame; each kept motion answers a stated question. Quote: "People repeat them all day long and press faster than any transition can finish"
- *Pick easing by the element role.* When: Choosing a curve for an enter, exit, move or finger-driven change. Check: Each element maps to spring, ease-out, ease-in-out, ease or linear; no ease-in in product UI. Quote: "Never ease-in in product UI. It starts slowly, and a slow start reads as lag."
- *Time the pending state of async buttons.* When: Wiring a button to a network action. Check: Trigger disabled at once; spinner appears only after 300ms and stays at least 500ms. Quote: "disable the trigger at once against double submits"

**[mblode/agent-skills · ui-animation](https://github.com/mblode/agent-skills/blob/84b523af28655c6b197c67b655218b0b2ac0930c/skills/ui-animation/SKILL.md)** — 9/10. Dense motion rules with reasons: retargeting, asymmetric timing, validation greps, recording-to-curve fitting. Heavy reference tree; skipped.

- *Pick transitions over keyframes for interruptible UI.* When: building any UI motion that can be re-triggered mid-flight. Check: Retoggle rapidly; transitions retarget instead of restarting from zero. Quote: "Prefer CSS transitions for interruptible UI: keyframes restart from zero on interruption, transitions retarget."
- *Confirm an action on the control that caused it.* When: designing success feedback for a user action. Check: Result appears on the touched control, not a far corner toast. Quote: "An action's result belongs on the control that caused it: the button becomes "Copied", holds, and reverts."
- *Fit curves to a recording per direction.* When: reproducing a motion from a screen recording. Check: Fit error below 0.08, open and close fitted separately. Quote: "Measure open and close as separate clips and report two curves; never fit one and reuse it reversed"

**[heygen-com/hyperframes · motion-doctrine](https://github.com/heygen-com/hyperframes/blob/7da3bd2d08d70781dfbd00aa60e9b11bbf62d72a/.claude/skills/motion-doctrine/SKILL.md)** — 9/10. Strong film-motion law: vector continuity across cuts, reserved directions, ban on idle wobble, stillness before climax, scripted seam gate. Video-flavoured.

- *Match exit and entry vectors at every cut.* When: planning transitions between scenes or views. Check: Ledger rows match and seam-gate verifier exits 0. Quote: "How Scene A exits determines how Scene B enters: same axis, same direction, matched"
- *Assign a sustained-motion route to each phase.* When: a scene has time left after its entrance. Check: Pause at any second and something meaningful is mid-flight. Quote: "Idle sine loops (breathe, float, drift, glow pulse) are BANNED as sustained motion — they"
- *Schedule stillness before the climax.* When: an action leads to a key result. Check: A 0.3-0.75s pause sits between action and result. Quote: "Schedule a 0.3–0.75s pause between the major action and its result — the dramatic"

**[emilkowalski/skills · emil-design-eng](https://github.com/emilkowalski/skills/blob/8191efe18fc813cc77854c0b7dc10960d18130fa/skills/emil-design-eng/SKILL.md)** — 9/10. Strong decision order for motion: frequency, purpose, easing, duration, interruption, with thresholds and reasons; review checklist is concrete.

- *Decide whether to animate by how often it is seen.* When: Before writing any animation for an action. Check: Keyboard-initiated and 100+/day actions have no animation; others have a stated purpose. Quote: "These actions are repeated hundreds of times daily."
- *Pick easing so the first frame moves.* When: Choosing a curve for an enter, exit or popover. Check: No ease-in on UI; ease-out custom curve; UI duration under 300ms except modals/drawers. Quote: "It starts slow, which makes the interface feel sluggish and unresponsive."
- *Mask a crossfade that looks off with blur.* When: A state crossfade still looks wrong after tuning easing and duration. Check: Slow-motion replay shows one object, not two overlapping states. Quote: "When a crossfade between two states feels off despite trying different easings and durations, add subtle `filter: blur(2px)` during the transition."

**[akornmeier/motion-design-skill · motion-design-skill](https://github.com/akornmeier/motion-design-skill/blob/43687511cdf1c9a588c64243a31d35dc8e0991f7/SKILL.md)** — 9/10. Decision framework: animate or not by frequency, purpose, easing, duration, plus a before/after review table. Mostly Emil-style known rules, crisply ordered.

- *Decide whether to animate by frequency.* When: Before writing any animation. Check: Frequency row chosen; keyboard-initiated actions get no animation. Quote: "Never animate keyboard-initiated actions."
- *Cap UI animation duration.* When: Choosing durations for repeated UI. Check: Duration at most 300ms; exit faster than enter. Quote: "Rule: UI animations stay under 300ms."
- *Reject ease-in on UI.* When: Reviewing or writing transitions. Check: No ease-in on entering or on-screen moving elements. Quote: "Never use `ease-in` for UI animations."

**[kemiljk/skills · dxe-interrogate-animation](https://github.com/kemiljk/skills/blob/8be5f113c401985a1cb11376bab8e372520e1ff5/skills/dxe-interrogate-animation/SKILL.md)** — 9/10. Frame-by-frame diagnosis of animation defects with a symptom-to-cause table and before/after replay; unusually concrete method.

- *Step the recording to the first broken frame.* When: A transition flashes, jumps, ghosts, clips or stalls. Check: First wrong frame is named by number and time, following one chosen feature. Quote: "Find the first frame where the interaction breaks its promise."
- *Map the frame symptom to its cause.* When: Frames show a defect such as two copies or a corner jump. Check: Cause tied to a specific state change, layer, layout pass or timing rule. Quote: "Tie the observation to a specific state change, layer, layout pass, or timing rule."
- *Replay the same interaction after the fix.* When: A fix is applied to an animation. Check: Second take aligned at first visible response shows the bad frames gone. Quote: "Align the clips at the trigger or first visible response, since recording may have started at different times."

### Icons and SVG

**[quanap5/industrial-icon-designer · icon-set-generator](https://github.com/quanap5/industrial-icon-designer/blob/063acc6d7dd54493ee85d5e2682790a63277b9d1/.claude/skills/icon-set-generator/SKILL.md)** — 10/10. Freezes a spec before drawing, validates the set by script; construction reference adds optical envelopes, junction notching, gap minimums.

- *Size each icon to its optical envelope.* When: Drawing icons of differing proportions for one set. Check: Grid preview at native size shows none looks bigger, smaller, heavier or lighter. Quote: "Equal measurements do not produce equal apparent size."
- *Enforce the minimum gap and simplify to meet it.* When: An icon has dense strokes at small render size. Check: No gap below 3 units on a 16 grid or 4.5 on a 24 grid. Quote: "Keep gaps at or above 3 units on a 16 grid and 4.5 units on a 24 grid."
- *Freeze the spec, then validate the batch.* When: Starting a new icon set with no target set. Check: Validator exits with zero errors and every warning has a disposition. Quote: "Treat the file as frozen during drawing."

**[Jaksenc/icon-design · icon-design](https://github.com/Jaksenc/icon-design/blob/da41f91f2d72e467571eb4332a8c0d113279b795/skills/icon-design/SKILL.md)** — 10/10. Best icon material in set: stroke-at-use-size math, reverse-engineering an undocumented set, label-free recognition test, optical fixes by symptom. Reference files carry the method.

- *Match the host stroke by computing rendered pixels.* When: Drawing a custom icon to match a host set. Check: Effective stroke equals the host at Use size, for example 1.33 px at 16 px. Quote: "A 24 × 24 `viewBox` with a 2-unit stroke renders at 1.33 px at 16 px Use size."
- *Reverse-engineer an undocumented icon family.* When: Extending a set with no written rules. Check: Observed viewBox, live area, stroke, joins and radii recorded before drawing; audit run on the sample. Quote: "Sample 6–10 representative SVGs from the repo or host library."
- *Test an icon at Use size without its label.* When: Choosing a symbol for a concept. Check: A plausible competing reading is named; label used alone if the glyph still misleads. Quote: "Inspect each candidate at Use size without its label."

**[quanap5/industrial-icon-designer · icon-set-audit](https://github.com/quanap5/industrial-icon-designer/blob/063acc6d7dd54493ee85d5e2682790a63277b9d1/.claude/skills/icon-set-audit/SKILL.md)** — 10/10. Relational icon-set audit: rank by visibility at render size and repair cost, distrust the majority, find coverage gaps. Failure-mode taxonomy adds depth.

- *Rank findings by visibility at render size and repair cost.* When: auditing an icon set. Check: every finding bucketed or deliberately omitted, one first repair named. Quote: "Rank findings by visibility at the actual render size"
- *Check history before conforming to the majority.* When: no written spec exists. Check: git history checked to see whether the set is migrating. Quote: "history before treating that majority as correct. A close split may mean the set is migrating."
- *Walk real screens for missing icons.* When: reviewing set coverage. Check: absent icons for product surfaces listed. Quote: "The most expensive problem in an audit is the icon that is absent from every file."

**[samuelalake/lucide-icon-contribution · lucide-icon-contribution](https://github.com/samuelalake/lucide-icon-contribution/blob/cf1084cfde9fb66114739bf536b4ad2587b28ec2/SKILL.md)** — 9/10. Dense, specific icon craft: closest-approach gap math, pixel alignment, prior-art search, render-and-look check. Tied to Lucide house rules.

- *Measure gaps at closest approach, not orthogonally.* When: spacing distinct elements in an icon. Check: corner-arc distance minus radii and stroke half-widths meets 2px. Quote: "measured at the *closest approach*, which is often a diagonal, not the orthogonal gap."
- *Render at 24px and 16px beside neighbors and look.* When: geometry passes the numeric rules. Check: icon reads as its subject, not as an existing icon, and survives the blur test. Quote: "Geometry that satisfies every rule can still fail to *read*, and that failure is invisible in path data."
- *Search prior art before drawing.* When: starting any new icon for a shared set. Check: near-duplicates, open issues and open PRs checked, with actual geometry read. Quote: "Read the actual SVG geometry of anything close — filenames lie."

**[HKTITAN/skills · khe-svg](https://github.com/HKTITAN/skills/blob/4ace3cf6ea0ede5dab8232b458ef52c0b8c083ed/skills/khe-svg/SKILL.md)** — 9/10. Concrete SVG construction and motion rules (morph vs rotate vs swap, engine by home, size budgets) with a gate script; moderately narrow to SVG.

- *Choose morph, rotate or swap before animating a shape.* When: an icon or logo shape is asked to change into another. Check: Same-shape turn is a rotation, unrelated icons swap, morph only with matching commands, and the morph does not jump. Quote: "5. Morph only between paths with the same number, order and type of commands."
- *Make the SVG recolourable and scalable.* When: creating or cleaning any SVG. Check: File recolours when one variable changes, has a viewBox and no fixed width or height. Quote: "2. Colour comes from `currentColor` or `var(--token, #fallback)`."
- *Pick the animation engine by where the file lives.* When: an SVG must move. Check: Engine runs in its home (inline vs img), reduced motion lives in the file, size inside budget. Quote: "4. Pick the engine by where the file lives."

### Color

**[LemonFace0309/charles-skills · charles-color-analysis](https://github.com/LemonFace0309/charles-skills/blob/5e0c8f939b732fec51600fdef55ad0e0e651fb76/skills/design/charles-color-analysis/SKILL.md)** — 10/10. Routes colour by purpose, then ordered measured checks (value, loudest thing, 60/30/10, hue gaps) with one-channel fixes in OKLCH; ships measuring scripts.

- *Route the visual before judging colour.* When: Starting any colour critique. Check: Route and one-line intent are written before any rule is applied. Quote: "Route first, because the same colour is right in one place and wrong in another."
- *Walk colour checks in a fixed order.* When: Critiquing a palette or screen. Check: Findings list numbers in order: value, loudest spot, proportions, hue, contrast. Quote: "The order is deliberate: a value problem makes hue fixes pointless, and contrast failures outrank taste."
- *Fix colour by changing one channel.* When: A colour finding needs a fix. Check: Fix changes only L, C, H or area, and is re-measured. Quote: "Change one channel per fix, picked by what the finding says:"

**[affaan-m/ecc · taste-distillation](https://github.com/affaan-m/ecc/blob/4adeee6732a12d1540f49a4d50a38ce8c97f9a53/skills/taste-distillation/SKILL.md)** — 9/10. Measurement beats prompting for a look: zone chroma, median and MAD, interface masking, hedge ban enforced in code. Video-grade focus; scripts skipped.

- *Measure the look from references instead of prompting it.* When: capturing the look of reference footage. Check: Applied pack hits target statistics deterministically. Quote: "Prompting cannot deliver a grade. Measurement can."
- *Mask static interface before measuring.* When: reference clips are screen recordings with bars or captions. Check: Temporal variance separates interface from footage. Quote: "Temporal variance separates them cleanly — the footage moves, the interface"
- *Enforce a hedge-word ban in code.* When: a model writes a style spec from measurements. Check: Violating fields are re-asked until the least hedged survives. Quote: "just in the prompt: it was violated in roughly one run in three. Re-ask"

**[jakubkrehel/skills · better-colors](https://github.com/jakubkrehel/skills/blob/db4bc36c5ad3689c880b638a9d97aefee2ce25d4/skills/better-colors/SKILL.md)** — 9/10. Precise color-system judgment: roles per step, one meaning per color, measure rendered pairs, ramp spacing in OKLCH, one filled action. Strong, measurable.

- *Measure the rendered pair and report, not recolor.* When: checking contrast. Check: foreground measured against the background it actually renders on, in both appearances. Quote: "Measure a foreground against the background it actually renders on, not the page background."
- *Build ramps with finer light-end steps.* When: generating a palette ramp. Check: light steps 0.04-0.05 OKLCH L apart, mid steps 0.07-0.10, adjacent steps at least 0.03. Quote: "Keep `50`–`200` about `0.04`–`0.05` apart in OKLCH `L` and mid-ramp steps about `0.07`–`0.10`."
- *Fill exactly one action per view.* When: styling button emphasis. Check: one filled primary, peers neutral. Quote: "When filled color encodes primary emphasis, one primary action gets it and peers stay neutral."

**[marckohlbrugge/skills · design-color-on-color](https://github.com/marckohlbrugge/skills/blob/a9013c9e3feea35406a8465ae00a9028295271c5/skills/design-color-on-color/SKILL.md)** — 9/10. Sharp color rule: shade the known background in OKLCH instead of mixing black or white; names when translucency is right; includes a render check.

- *Shade the known background instead of blending black or white.* When: coloring borders, hovers or text on a solid known color. Check: result reads as the background's own hue, checked on several hues in light and dark at 2x. Quote: "When you know the color behind an element, shade that color. Don't blend toward black or white, and don't use black or white with transparency."
- *Compare against the old version on several hues.* When: after changing tinted element colors. Check: rendered on green, blue, orange, purple and gray, gray still neutral. Quote: "Render it in light and dark mode on several hues (green, blue, orange, purple, gray) and compare the result with the old version at 2x."
- *Use a border not an outline for rings over rounded images.* When: ringing an image with a solid color. Check: no light fringe outside the ring at the corners. Quote: "A 1px `outline` with a negative offset drawn over an image's rounded corner anti-aliases on the same pixels as the image edge"

### Layout and states

**[diego3g/craft · craft-states](https://github.com/diego3g/craft/blob/a61231f83f6c299663858a25369681643aa14a6e/skills/craft-states/SKILL.md)** — 10/10. List every state in words, get approval, then draw with long messy data; sharp rules on failures, banners and layout shift. Catalog fetched and sound.

- *Write and approve the state list before drawing.* When: Designing or handing off any screen. Check: Every catalogue item is applies, does not apply with reason, or an open question; person approved. Quote: "List the states in words first, get the list approved, then draw."
- *Draw with long, many, messy data.* When: Drawing the main state. Check: Names and counts stress truncation and overflow. Quote: "Short tidy data hides truncation, overflow and wrapping bugs"
- *Word failures as failures.* When: Writing error and stopped states. Check: Failure reads as failure with the action and who does it. Quote: "A failure is worded as a failure, never as a deliberate pause"

**[huytieu/COG-second-brain · product-ui-taste](https://github.com/huytieu/COG-second-brain/blob/01a27f5352ffa9434a6c8b5293e0fa57f783700a/.claude/skills/product-ui-taste/SKILL.md)** — 9/10. Dense product-UI rules with firm decisions: rows not cards, one scroll owner, three empty states; hesitation test and stress matrix. Overlong.

- *Budget the frame before content.* When: Starting a dense product screen. Check: Shell regions named and given pixel budgets before any content. Quote: "Budget the frame in pixels before writing one line of content."
- *Run the hesitation test.* When: Finding problems in a working screen. Check: Each pause (second click, drift, undo, re-read) mapped to its cause. Quote: "No loading state or no feedback - the user believes the first click missed"
- *Walk the stress matrix.* When: Before calling a surface done. Check: Throttled network, long text, empty, failure, keyboard-only all pass. Quote: "An interface tested on fast wifi with short English strings and populated data is untested."

**[LemonFace0309/charles-skills · charles-design-tips](https://github.com/LemonFace0309/charles-skills/blob/5e0c8f939b732fec51600fdef55ad0e0e651fb76/skills/drops/charles-design-tips/SKILL.md)** — 9/10. Twenty measured defaults with numbers, reasons and per-tip checks; some tips are common, but ratios (label half of control height, 2:1 heading gaps) are sharp.

- *Size controls from label to height ratio.* When: Styling any button or field. Check: Font size x 1.4 divided by rendered height is between 0.4 and 0.6. Quote: "A button's label or a text field's text, set at a line height of 1.4, fills half the control's height: height = 2 × 1.4 × font size."
- *Space headings closer to their content.* When: Laying out a heading that introduces content. Check: Rendered space above is at least 2x space below. Quote: "48px above and 8px below by default"
- *Replace one big shadow with three layers.* When: Adding elevation to a card, menu or dialog. Check: Every box-shadow has three layers, none over 28px blur or 0.16 opacity. Quote: "every `box-shadow` in use has three layers, and no layer has a blur over 28px or an opacity over 0.16."

### Critique and review

**[LemonFace0309/charles-skills · charles-design-laws](https://github.com/LemonFace0309/charles-skills/blob/5e0c8f939b732fec51600fdef55ad0e0e651fb76/skills/drops/charles-design-laws/SKILL.md)** — 10/10. Twenty UX laws as ordered build-and-review steps, each with a measurable check (gap ratios, squint test, cover test). Strongest general procedure here.

- *Cover each element to see if it can go.* When: reviewing or building any screen. Check: cover each element in turn; if every task still works and reads as clearly, delete it. Quote: "cover each element in turn (on the screenshot, or by hiding it in code)"
- *Space groups at twice the inner gap.* When: laying out a screen with several groups. Check: every gap between groups is at least 2x the gaps inside them, measured on the render. Quote: "the gap between groups is at least twice the largest gap inside one"
- *Squint to find the single standout.* When: finishing hierarchy on a screen or dialog. Check: blurred greyscale quarter-width view shows exactly one thing standing out, the primary action. Quote: "shrink the screenshot to a quarter of its width, or blur it, then view it in greyscale"

**[Innei/ryugi · interface-craft](https://github.com/Innei/ryugi/blob/41ae146b4f6eb8b3cc40b3e6e9e13236537e94db/skills/interface-craft/SKILL.md)** — 10/10. Direction lines, objective-versus-hypothesis-versus-preference triage, ordered passes with reasons and name-swap test; renders and measures before claiming defects.

- *Capture the broken state before calling it a defect.* When: auditing a screen for visual faults. Check: screenshot, measurement or element rectangles prove the overlap or clip. Quote: "Before fixing a visual defect, capture the broken state: a screenshot, a measurement, or element rectangles proving the overlap."
- *Fix in ordered passes, spacing first.* When: repairing a whole screen. Check: one pass finished across the screen before the next: spacing, color, icons, copy, type, layout, details, visuals, motion. Quote: "Spacing first because it changes how everything reads"
- *Run the name-swap test.* When: judging whether a screen is product-specific. Check: swapping in another product's name makes the screen no longer fit. Quote: "if another product's name replaced this one, would the screen still fit?"

**[emilkowalski/skills · break-ui](https://github.com/emilkowalski/skills/blob/8191efe18fc813cc77854c0b7dc10960d18130fa/skills/break-ui/SKILL.md)** — 10/10. Adversarial worst-case data method with plausibility rule, failure-signature-to-fix table and per-field truncate/wrap choices; strong and reusable.

- *Build plausible worst-case data.* When: Stress-testing a component with demo data. Check: Every value is real-shaped or schema limit; one fixture hits many failures; toggle flips it. Quote: "Every worst-case value must be something a real user could plausibly produce, or the longest value the backend actually accepts."
- *Choose truncate, wrap or clamp per field.* When: A long string meets a fixed space. Check: Each field has a chosen strategy and a way to see the full value. Quote: "End-truncation makes them identical."
- *Inject data at the data boundary.* When: Producing a break to inspect. Check: No markup or CSS hand-edited; same component renders both datasets. Quote: "The worst case enters through the same boundary the demo data does"

**[waybarrios/opencode-power-pack · ai-slop](https://github.com/waybarrios/opencode-power-pack/blob/c3328ad1633c1561026532f29b718a2380bc52ee/skills/ai-slop/SKILL.md)** — 9/10. Operational slop rubric: substitution test, second-order reflex, pairwise review, separate shipping and slop scores. Long but rich.

- *Run the substitution test.* When: reviewing a page for genericness. Check: Swapping name, logo and accent leaves under 80% plausible for another product. Quote: "Substitution test: could the product name, logo, and accent color be swapped while 80% of the page stays equally plausible for another product?"
- *Review pairwise against a control.* When: scoring a design candidate. Check: Candidate preferred over previous version or no-rubric control. Quote: "Prefer pairwise preference over isolated "8/10" scores."
- *Check for second-order reflex after banning a cliche.* When: fixing a flagged default look. Check: Replacement is justified by the project, not the next fashionable default. Quote: "Do not turn "anti-slop" into another recognizable house style."

**[arla6ka/design.how · ui-review](https://github.com/arla6ka/design.how/blob/1ce5304466db2ba47a7a7524603e86df77c702bd/skills/ui-review/SKILL.md)** — 9/10. Evidence-first review: captures at widths, measured probes, findings with criterion, location and width, ship verdict by bucket. Measurable and procedural.

- *Measure press feedback instead of judging it.* When: reviewing responsiveness. Check: Each event duration under 100 ms from a PerformanceObserver result, not a screenshot. Quote: "Measure press feedback with the Event Timing API (a `PerformanceObserver` on `event` entries, each `duration` under 100 ms)."
- *Drop findings that rest on taste.* When: writing review findings. Check: Each finding names criterion, element and capture, width, and evidence. Quote: "A finding that rests on taste is dropped to Left out."
- *Derive the ship verdict from finding buckets.* When: ending a UI review. Check: Any blocking finding gives no; inferred blocking gives no, pending the check. Quote: "Any `blocking` finding makes the verdict `no`"

### Design systems

**[Trystan-SA/product-engineer-skills · design-system-adoption](https://github.com/Trystan-SA/product-engineer-skills/blob/5e0534c97f29b82a5e2077000eb1cb8732f03296/skills/design-system-adoption/SKILL.md)** — 9/10. Measures token and component adoption as reproducible ratios, then ratchets with lint baselines; strong, checkable system-health moves.

- *Measure token adoption as a ratio per area.* When: Asked whether the design system is used or why the UI is inconsistent. Check: Re-runnable commands yield adoption percent per category and area, with a stated false-positive rate. Quote: "Report adoption = token usages ÷ (token usages + hardcoded values) per category and per top-level area"
- *Ratchet hardcoded values with a lint baseline.* When: Planning a design-system migration. Check: Lint rule fails on new hardcoded values; violation count only goes down. Quote: "Ratchet: the count can go down, never up."

**[HKTITAN/skills · khe-design-tokens](https://github.com/HKTITAN/skills/blob/4ace3cf6ea0ede5dab8232b458ef52c0b8c083ed/skills/khe-design-tokens/SKILL.md)** — 9/10. Bind every UI value to a contract token by role, report gaps instead of guessing; names five failure modes and a literal-scan gate.

- *Bind each value by role, not by looks.* When: threading tokens through UI code. Check: no raw literal where a token exists; each survivor reported with its reason. Quote: "Bind by role, never by a value that looks close."
- *Report drift before fixing it.* When: after reading the contract, before editing. Check: drift list of added, removed, modified values written before any change. Quote: "Report drift between the contract and the real CSS before fixing any of it"

**[Trystan-SA/product-engineer-skills · design-system-extract](https://github.com/Trystan-SA/product-engineer-skills/blob/5e0534c97f29b82a5e2077000eb1cb8732f03296/skills/design-system-extract/SKILL.md)** — 9/10. Extract tokens by usage frequency, keep variants as findings, never merge silently. Sound procedure; moderate novelty.

- *Consolidate by frequency, keep variants as findings.* When: after counting color and size literals. Check: near-duplicates grouped, canonical chosen by usage count, variants listed with counts. Quote: "Don't merge silently: the inconsistency is information the team needs."

**[arla6ka/design.how · migrate-design-system](https://github.com/arla6ka/design.how/blob/1ce5304466db2ba47a7a7524603e86df77c702bd/skills/migrate-design-system/SKILL.md)** — 9/10. Migration run discipline: ratchet inventory, baselines before edits, pilot then codemod run twice, gaps not workarounds; orchestration heavy but sound.

- *Pilot by hand, then codemod twice.* When: Before fanning out a migration across surfaces. Check: Codemod output matches hand work and a second run changes nothing. Quote: "Then migrate the pilot surface by hand with a verifier, write the codemod from it, diff its output against the hand work, and run it twice."
- *Capture baselines before editing.* When: Starting any migration. Check: Baseline plus no-change control exist before the first edit. Quote: "No baseline, no parity claim."
- *Log missing tokens as gaps.* When: A needed token or component is absent. Check: Gap row exists and no local workaround was written. Quote: "A missing token or component is a gap for the system's owner, never a workaround here."

### Exploring directions

**[funboy322/avoid-ai-design · avoid-ai-design](https://github.com/funboy322/avoid-ai-design/blob/2cac8120da96b10101b38b4a3941ae3d781e6326/SKILL.md)** — 10/10. Names second-order defaults, judges a stack of tells, silhouette test and locked DESIGN.md; scanner and counts ground it.

- *Review the plan against second-order defaults.* When: Before rewriting, after choosing a direction. Check: No part of the plan is one you would produce for any similar page. Quote: "If you would have produced it for any similar page, it failed."
- *Run the silhouette test on the page.* When: Judging a rendered page for sameness. Check: Block silhouette cannot be mistaken for another product page. Quote: "reduce the screenshot to a small black-on-white block silhouette and ask whether it could be any other product's page"
- *Lock a design contract across pages.* When: Work spans more than one page. Check: Every page reuses the contract verbatim, tokens included. Quote: "Regenerating each page from scratch reverts to the training median, so page two drifts from page one."

**[sickn33/agentic-awesome-skills · extract-taste](https://github.com/sickn33/agentic-awesome-skills/blob/0c2d0d0b2c4b4564ea25b34184834092975eb2e0/skills/extract-taste/SKILL.md)** — 10/10. Turns a reference into measured values and numeric one-line rules, rebuilt and compared piece by piece; rules must beat model defaults.

- *Write only rules a model would get wrong.* When: Recording rules from a measured reference. Check: Each rule is one line with a number, no coordinates. Quote: "A rule earns its place only if a capable model told "make it look like this""
- *Convert measured pixels to CSS values.* When: Reading sizes off a capture. Check: Font size and line height derived from cap height and baseline, scale divided out. Quote: "size ≈ cap height ÷ 0.7 for most sans faces (÷ 0.66 for wide ones)"
- *Compare each rebuilt piece to the source in fixed order.* When: After building pieces. Check: First visible difference fixed, in the stated order, until none remain. Quote: "fix the first difference you see, then the next, in this order: size and weight of the largest"

**[fade2373/gacha-ui · gacha-ui](https://github.com/fade2373/gacha-ui/blob/04ec4d1cf076be7467ba259ec341c33f3d4a39c1/SKILL.md)** — 9/10. Divergence loop: vary one axis, lock real data and tokens, isolated generators per card, blind de-dup, human pick, ledger. Strong process, evidence cited not run.

- *Diverge on one axis, lock the rest.* When: Starting a round of mockups. Check: Every mockup uses identical real data and tokens and differs only on the named axis. Quote: "Every round varies exactly ONE unsettled dimension."
- *Generate each variant in an isolated context.* When: Producing N alternatives. Check: Each generator saw only its own constraint card; a blind reader describes each stance differently. Quote: "N agents on an identical prompt collapse to the mode."
- *Show side by side and ask for a relative pick.* When: Choosing among variants with the human. Check: User names winner and worst, reasons first; reaction is turned into a ledger row. Quote: "Pairwise/relative judgments are faster and far less biased than scores."

### Typography

**[OneWave-AI/claude-skills · typography-scale-builder](https://github.com/OneWave-AI/claude-skills/blob/57e9c62bc97c0e941c79811f2a460bcb109bfa72/typography-scale-builder/SKILL.md)** — 9/10. Type system builder: roles over sizes, per-step line-height and tracking, 7-9 role cap, audit of drift first. Mostly known practice with firm thresholds.

- *Audit type drift before building a scale.* When: Starting a type system. Check: Inventory of sizes; near-duplicates mapped to roles or deleted. Quote: "The typical finding -- 23 font sizes, 9 of them within 2px of each other -- is the case for the system."
- *Ship line-height and tracking with every step.* When: Defining each type role. Check: Each role token holds size, line-height, tracking, weight and family. Quote: "Every step ships with its line-height and tracking."
- *Cap the role count.* When: Finalizing the scale. Check: 7-9 roles; 12 or more means duplication. Quote: "7-9 roles cover almost any product; 12+ means roles are duplicating."

### Accessibility

**[AccessLint/skills · accessibility-inspect](https://github.com/AccessLint/skills/blob/87d9349f4220dd0051721ea69a793176af871fce/plugins/accesslint/skills/accessibility-inspect/SKILL.md)** — 10/10. Evidence-graded manual a11y method: grade lower when unsure, batched keyboard walk, ledger closing every criterion, evidence budget by grade. Reference file unfetched.

- *Grade each finding by evidence basis.* When: reporting an accessibility finding. Check: Verified cites selector, interaction and observed tree fact; unsure takes the lower grade. Quote: "When unsure between two evidence grades, use the lower one."
- *Walk keyboard focus in one batched script.* When: checking keyboard operation and focus order. Check: One call returns selector, name, focus style and box per stop. Quote: "One batched keyboard walk. Traverse focus in a single `evaluate_script` call, not one `press_key`/snapshot cycle per stop"
- *Close the ledger on every criterion.* When: finishing an inspection. Check: Each criterion lands as verified, flagged, not exercised or N/A. Quote: "Reported as undetermined, never silently dropped, and never as a pass."

### Charts

**[daymade/claude-code-skills · data-visualization-discipline](https://github.com/daymade/claude-code-skills/blob/4a77381d5e355edf435393f79a46499f19c7244c/data-visualization-discipline/SKILL.md)** — 9/10. Staged chart judgment: conclusion sentence per chart, aggregation validity, incomplete periods, invisible zeros, painted-span checks. Dense, measurable; Chinese, partly house-tone.

- *Write the reader conclusion per chart or delete it.* When: Before drawing any chart, once the audience is known. Check: Every chart has a sentence "reader should conclude ___" plus the action it implies; charts without one are removed. Quote: "读者看完这张图，应该得出 ___"
- *Resolve an unfinished final period.* When: A time series whose last period is incomplete. Check: The last point is dropped, drawn on a separate line, or converted to a like-for-like basis for all periods. Quote: "三选一，没有第四种做法"

### Other surfaces

**[gfargo/tui-design-skill · tui-design](https://github.com/gfargo/tui-design-skill/blob/ada0c939f8f2db803784912866792d0526d9807e/plugins/tui-design/skills/tui-design/SKILL.md)** — 10/10. Terminal UI design with countable clutter audit, signal budget and floor-size pressure test; concrete failure counts rather than vibes.

- *Run a countable clutter audit.* When: reviewing any layout that feels busy. Check: report border depth, signals per state, always-on markers and chrome share; name exact elements to cut. Quote: "The budget is at most one color cue plus one non-color cue"
- *Pressure-test the floor size.* When: designing or reviewing any multi-column layout. Check: state what happens at 80x24 and 60 columns, with a single-pane fallback. Quote: "Every multi-column design needs a single-pane fallback."
- *Fix the output contract before the layout.* When: starting a terminal tool design. Check: product shape and stdout/stderr contract named before choosing a framework. Quote: "Choose the output contract before choosing a framework or layout:"

**[HKTITAN/skills · khe-launch-film](https://github.com/HKTITAN/skills/blob/4ace3cf6ea0ede5dab8232b458ef52c0b8c083ed/skills/khe-launch-film/SKILL.md)** — 9/10. Measured launch-film method: brief with one moment, one register row for every number, plan gate before render, native-fps frame review. Film-specific, strong gates.

- *Name the one moment and take every number from one register.* When: Starting a launch film plan. Check: Plan names the moment on its own beat (1.5 s or more) and a single register row; no averaged targets. Quote: "A launch film is one moment a stranger must understand"
- *Cut mid-motion, never on a settled frame.* When: Writing the seam ledger between scenes. Check: Incoming frame acts within 0.3 to 0.4 s; no crossfade across two grounds. Quote: "A cut taken mid-motion, or an incoming frame that acts within 0.3 to 0.4 s"
- *Measure the render at native fps.* When: Reviewing an exported film. Check: Every frame decoded and cuts recounted by eye; the gate prints a render line and passes. Quote: "Decode every rendered frame, never a sample."

## Popular, but below the bar

Five of the most-installed design skills went to the judges as controls. Each lost points for a preset look or a rule list with little procedure.

| Skill | Score | Judge's verdict |
| --- | --- | --- |
| anthropics/skills · frontend-design | 4/10 | Mostly taste prose; a few named generated-page tells (single-word accent, eyebrows, unearned numbering) and UX-copy rules. Little checkable. |
| vercel-labs/agent-skills · web-design-guidelines | 7/10 | Wrapper over a pinned rule list; rules are concrete, code-checkable and include non-obvious ones (paste, submit state, overscroll). Little procedure beyond file:line output. |
| nextlevelbuilder/ui-ux-pro-max-skill · ui-ux-pro-max | 3/10 | Wrapper around a searchable database of styles, palettes and pairings; body is routing and query mechanics plus generic priority table. Value lives in preset catalogs. |
| kylezantos/design-motion-principles · design-motion-principles | 6/10 | Frequency gate plus context-weighted designer lenses. Gate is useful; lens mapping is interpretive and reference files unfetched. |
| leonxlnx/taste-skill · taste-skill | 5/10 | One house aesthetic for company sites, enforced by browser checker and gate; rules are preset look and dealt palettes, little portable judgment. |

## Gaps

- **Recall is unmeasured.** Screen and rank saw only the outline and first 30 lines. A skill whose value sits deep in its body or its reference files may have been cut before a judge read it.
- **Sources.** GitHub, skills.sh and curated lists only. X, Discord, Gists and private repos were not searched. GitHub code search returns at most 50 files per query.
- **Haiku screened leniently.** Asked to keep about one in eight, it kept 42%. The rank stage did the cutting.
- **Licenses.** No license: kubai087/vibedesign-skills, AccessLint/skills, samuelalake/lucide-icon-contribution, marckohlbrugge/skills, akornmeier/motion-design-skill. Custom license: diego3g/craft, Innei/ryugi. Read them for ideas; copy no text from them.
