# Changelog

Release commits of the plugins, newest month first, taken from the git history. Each
plugin has its own version. Archives and build attestations are on the
[releases page](https://github.com/saadshahd/moo.md/releases).

## 2027-01

- hope 17.2.0: fly steers agents while they run; every change goes in the log first, then from the pilot to the parts it alters
- hope 17.1.0, hunch 0.56.0: fly and hammock graduate into hope, fly reports progress on every turn and runs on router, and router sends a failed piece back to its builder, for three fixes at most

## 2026-12

- hope 17.0.0, hold 6.1.0, hunch 0.55.0, craft 0.8.1, structure 0.2.1, design 0.6.2, sound 0.16.0: shorter skill descriptions, safer runs, a Codex listing
- hunch 0.54.0: add hammock entry and 5 problem-led moves (#226)
- hope 16.4.0: add regime, premortem, goodhart, isolate and tighten routing (#225)
- hunch 0.53.0: walk takes the user through a code change
- hope 16.3.0: brief says what a yes commits the reader to
- hunch 0.52.0: the asks list shows on Claude Code whenever an ask moves
- hold 6.0.0: learn runs small moves; grasp and toy are gone
- hope 16.2.0: a planner advises the agent when the ask changes (#223)
- hope 16.1.3: a blank line under a question's sketches
- hope 16.1.2: plan again when the ask changes (#222)
- hope 16.1.1: ask for compose only when an ask has several parts (#221)
- hope 16.1.0, hold 5.2.2: a question draws each option's sketch
- design 0.6.1: fix-design's list gets its four skills back (#220)
- hope 16.0.0, hunch 0.51.0, design 0.6.0: full goes, rival and picture-goal join (#219)
- craft 0.8.0, design 0.5.0, hunch 0.50.0: five moves cover what aiforui's UI prompts found (#218)
- hold 5.2.1, hope 15.3.1, hunch 0.49.1, sound 0.15.2: the move audit's fixes
- tag each plugin version, attest the archive, pin installer sha256
- hunch 0.49.0, design 0.4.0: raise and ablate join hunch; ratchet-count counts suppressions (#217)
- craft 0.7.0: vary-slots, and code-owns-exact names each claim's source (#216)
- sound 0.15.1: the stale-name gate scans the tree once, not once per name and hit (#214)
- hope 15.3.0, hold 5.2.0, hunch 0.48.0, structure 0.2.0, sound 0.15.0, craft 0.6.0, design 0.3.0: Codex and opencode load the plugins natively
- hope 15.2.0, hold 5.1.0, hunch 0.47.0, craft 0.5.0, structure 0.1.0, sound 0.14.0, design 0.2.0: plugins depend on hope and name its moves instead of restating them (#204)
- design 0.1.0: interface-design moves plus /design and /fix-design entries (#202)
- hope 15.1.0: the per-turn rule adds how to plan, check and use skills (#203)
- hunch 0.46.1: tend carries asks only to the session that replaces the one that sent them (#201)
- hunch 0.46.0: tend's chips unfold their card above the prompt, never in a pane, and the card a compaction ends on shows as one folded line
- hunch 0.45.1: the site's band demo draws tend's band as drawBand does, so the site builds again (#200)
- structure 0.0.2: structure:sketch gets a keep-or-delete rule (#199)
- structure 0.0.1, hold 5.0.0: structure:say absorbs hold:say, structure:sketch added (#198)
- hold 4.1.0: say shows what a listener heard and hands back sentences to say (#197)
- hope 15.0.0: slop's "N hidden" button and its pane are gone
- hope 14.7.0, hunch 0.45.0, sound 0.13.0: dream and complain removed, brief moves to hope, no skill disables model invocation (#195)
- hunch 0.43.0: tend's band and pane are plain Buttons, so cloud sessions draw them
- craft 0.4.1, hunch 0.42.1: no angle brackets in skill descriptions
- hold 4.0.0: Plain comes on with hold, cloud sessions included
- hope 14.6.0: draft settles what an A/B can, shape sorts blockers, judge counts what it checked, shift says where the comparison stops (#192)
- sound 0.12.0: review findings carry one fix at their cause, and a check flags import cycles (#193)
- craft 0.4.0: measure reference values and check at the lowest quality; moo-authoring: blocking rules name their exit, evals run controls (#191)
- craft 0.3.1: make is typed, not selected
- craft 0.3.0: make entry skill and route lines between moves
- craft 0.2.0: moves 5–16, one skill each (from #187) (#189)
- craft 0.1.0, hope 14.5.0, hunch 0.42.0: craft moves 1–4; target and brief checks (#186)
- hunch 0.41.0: compact one-line agy cards with ask status symbols (#185)
- hope 14.4.0: share Claude Code auto-memory on agy (#184)
- hunch 0.40.0: on agy, the card is a readable list, not JSON (#183)
- hope 14.3.0, hold 3.3.0, hunch 0.39.0, sound 0.11.0: moo runs on Antigravity's agy
- hunch 0.38.0: tend's card keeps each ask the user sends, in their words, until a proof shows it done, for roundup's Rail row (Closes #169)
- hunch 0.37.0: tend no longer cuts a reply to one line (Refs #171)
- hunch 0.36.0: tend no longer cuts a reply to one line; a long reply gets the short redraw it had before 0.35.0 (Refs #171)
- hold 3.2.0, hope 14.2.0, sound 0.10.0, hunch 0.36.0: moves from Kit Langton's seven published skills
- hold 3.1.0, hunch 0.35.0: an instruction turn that asks nothing is cut to one line; a turn that asks, or answers a question, keeps the form it has (Refs #171)
- hope 14.1.0, hold 3.0.0: an agent goes on with work the user asked for, and stops only for what the user holds (#170)
- hunch 0.34.1: named skills counts a skill that ran before a compaction as run, so the next prompt does not name it again
- hunch 0.34.0: tend's card keeps the skills the work still owes, and each of the user's prompts names them to Claude until each runs
- hope 14.0.1, sound 0.9.2: dig finds an insight into a subject by building a way to work it and using that on the real problem
- hunch 0.33.0: pin puts the card facts an agent's task depends on, word for word, in the prompt Claude writes for that agent, and tend's card feeds it (#168)
- hunch 0.32.0: the card a compaction carries draws as rows under its line
- sound 0.9.1: the size-cap and role-name gates block the commit when they crash, and the size gate skips submodules (#167)

## 2026-11

- sound 0.9.0: simple means unbraided, find gates on Simple, Correct and Secure, and information is plain data
- hunch 0.31.1: hum leaves moo.md, so roundup alone owns it (#166)
- hunch 0.31.0: a dream button above the prompt, and a skill a prompt names past its first command is named to Claude
- hope 14.0.0, hold 2.0.0, hunch 0.30.0, sound 0.8.1, hum 0.35.1: cut harvest, provocation, cross-check and hold's picture view, and trim repeated wording (#165)
- hope 13.14.1: a slop finding this session already showed never reaches the repeat check, and a reject the store refuses shows once (#161)
- hope 13.14.0: a slop finding you rejected stays hidden in later sessions (#158)
- sound 0.8.0: a check that needs a retry has a bug, and test selection is proven by a planted red
- sound 0.7.0: setup installs checks from the opt-in rules, block-comment-only flags every // comment that is not a tool directive, and review finds the linter as setup does
- sound 0.6.0: hot paths get memory-layout shapes, and a measurement buys a layout redesign before a cache
- sound 0.5.0: setup installs the tool a rule's measure needs, and review reads cognitive complexity from cccc
- hunch 0.29.3: statechart leaves a config's ALIAS out of every run, so a model with one charts as it does without (#155)
- hunch 0.29.2: statechart marks each path step a CONSTRAINT or ACTION_CONSTRAINT cuts, above --chart-states too (#117)
- sound 0.4.1: installing lint checks keeps the repo's lint ignores, so checks stop reverting
- hunch 0.29.1: statechart draws a rule that breaks only past a constraint, where it stopped with exit 2 (#113)
- hunch 0.29.0: statechart checks with everystate and needs only bun, and still marks every state a rule breaks (#112)
- sound 0.4.0: rules from the pstack and caldo audit, a test-suite review, and two new mechanical checks (#106)
- hunch 0.28.1: statechart, a new experiment, and complain, cross-check, harvest and smooth take the pstack audit's moves (#105)
- hold 1.2.0: Plain marks each claim's proof and names AI tells, loose pronouns and late conditions (#104)
- hope 13.13.0: skills take the pstack audit's moves (#103)
- hunch 0.22.0: tend's redraw keeps what the user acts on (#97)
- hunch 0.21.0: tend's redraw checks each pass, and keeps the reply long when none keeps every number, code span and link (#95)
- hunch 0.20.0, hope 13.12.0: unsaid turns work-order lines the user never said into questions (#93)
- sound 0.3.0: setup runs rules as checks in the repo's own lint
- sound 0.2.0: find and stack
- hunch 0.19.0: tend asks a skill for its card in the row that loads it, so Code Mode can start
- hold 1.1.0: grasp and learn rewrite the sentence that misled the reader
- hope 13.11.0: a slop judge run that fails reads "not run", and readback checks orders before they go out
- hope 13.10.0: /fix-slops applies every waiting slop finding, and dissolve keeps both sides of a trade-off
- hunch 0.18.4: a chip click Claude Code won't give a pane unfolds its card under the chips
- hold 1.0.0: [view] opens pictures only; markdown files Claude touches get no button
- hope 13.9.2: the look-it-up-first rule reaches Team, Enterprise and managed machines
- hope 13.9.1: shape asks every open choice before it edits anything
- hunch 0.18.3: tend's short form keeps every option and why it won or lost
- hold 0.1.1: a picture's [view] works in roundup and in Solo
- hunch 0.18.2: tend draws a consult reply on Claude Code's markdown (#82)
- hold 0.1.0: Mermaid diagrams draw as pictures in replies, and pictures and markdown open in place (#81)
- hunch 0.18.1: tend keeps the short form of a long reply

## 2026-10

- hope 13.9.0, hunch 0.18.0: consult chooses the ideas that fit you (#73)
- hope 13.8.0, hold 0.0.12, sound 0.1.1, factory 0.2.2: look before asking (#71)
- hunch 0.17.0: tend keeps only questions and suggestions
- hunch 0.16.0: smooth counts over a day, a week or a month
- hunch 0.15.0: smooth leaves one fix a night for what slowed the agents down
- hunch 0.14.0: tend drops the edit gate and the memory chip
- hope 13.7.0: shape hunts the route to failure on a path no contract judges
- hunch 0.13.1: suggestions show once, and complain stops re-sending them
- hunch 0.13.0: dream checks memory notes against the repo, on demand
- sound 0.1.0: rules can carry a pre-commit gate; first one caps file size
- hope 13.6.0: explain answers in small views, the way show-me does
- hunch 0.12.0: complain's box becomes suggestions, folding in suggestion-box
- hope 13.5.0: target picks the strongest check, router checks the merged tree
- hunch 0.11.0: complain hands back what Claude kept to itself, in a tend chip
- hope 13.4.0: intent no longer asks what the work must NOT do
- hold 0.0.11: Plain asks a question that changes others alone, first
- hunch 0.10.0: harvest tells three skill misses apart and adds repeats to past issues
- hope 13.3.0: reframe lifts a step to its goal, deepen aims past the pass mark
- hold 0.0.10: Plain puts a point whose parts relate in their form
- hope 13.2.0: intent holds the ask to the bar its field sets
- hope 13.1.1: accepting a slop finding whose file moved sends it to Claude
- hunch 0.9.4: a full store no longer costs tend its card and memory chips
- hunch 0.9.3: the card request says the block may follow the last line

## 2026-09

- hunch 0.9.2 — a short reply cut off at its token cap is dropped, and you see the whole reply
- hunch 0.9.1 — a harvest report notes a plugin updated after its session began
- hope 13.1.0 — shape checks what your own accounts and plans already offer
- hope 13.0.0 — the slop pane shows one chunk at a time as a whole diff you accept, edit or reject
- hunch 0.9.0 — after a hope move, the first edit waits for your goal and done-check in your words
- hunch 0.8.2 — the agent pane sets its sections apart and its facts short
- hunch 0.8.1 — the memory list keeps state, edit and ask in line, the name last
- hunch 0.8.0 — a long reply is redrawn short once its turn ends; /long shows it whole
- hold 0.0.9 — Plain keeps prose outside tables and code to three lines
- hold 0.0.8 — Plain opens the file, runs the check or labels the sample itself, and hands you only the steps that are yours
- hunch 0.7.0 — a finished agent's result stays in tend's agents pane, and reaches your thread only as one line when it changes your next step
- hope 12.1.0 — a skill hands back only the outcome you asked for, and asks what stays open first
- hold 0.0.7 — Plain answers finished background work in one line unless it changes your next step, and status rows come as a table that fits your screen
- hunch 0.6.2 — headless runs no longer push live sessions out of tend's store, so memory changes stay in the pane
- hunch 0.6.1 — a blank line parts the chips from the reply above them
- hunch 0.6.0 — consult's ideas list under their own chip, and its reply draws only the change bold
- hope 12.0.0 — consult hands back three to five one-line ideas to try, not a panel that argues
- hunch 0.5.0 — in tend's questions only the answers take a click, each question's answer starts its own line, and a card's questions are the whole list
- hunch 0.4.4 — clicking a question's answer fills "q1: yes ", and a changed answer swaps in place
- hold 0.0.6 — a step you only have to approve comes as a yes/no, and a choice on new ground comes with a sketch
- hunch 0.4.3 — typing into tend's band reaches the prompt instead of failing
- hold 0.0.5 — a step you haven't heard the reason for comes with one line on why
- hold 0.0.4 — a name you didn't bring in reaches you with what it is and where it came from
- hope 11.0.2 — judge hands back its verdict once, in three one-sentence bullets
- hunch 0.4.2 — tend empties an over-full store instead of failing on it
- hold 0.0.3 — a large set you must own reaches you as decisions, every item
- hope 11.0.1 — the slop pane shows one finding as one finding
- hunch 0.4.1 — tend keeps only the latest 20 sessions in its store
- hunch 0.4.0 — harvest reports where a session missed moo's standard, instead of drafting skills
- hunch 0.3.10 — tend's pane draws a long file instead of failing
- hunch 0.3.9 — harvest turns a repeated procedure into skills scored against none
- hunch 0.3.8 — tend's memory chip shows what steers Claude, and lets you change it
- hold 0.0.2 — Plain replies say only what you would miss, as aligned rows
- hunch 0.3.7 — every tend card reads in the right pane, laid out to read
- hope 11.0.0 — hope's classic hooks go; the slop judge becomes a function hook you review as diffs
- hunch 0.3.2 — tend asks for the card where a skill's run is certain: its Skill tool call or a prompt that starts with its command; skill.prompt goes, since managed settings seat sec-default and it never reaches a user plugin
- hunch 0.3.1 — tend's chips stay put: a card opens above them; one rule each for a chip's rows, label and open mark, and for when an agent's result loads
- hunch 0.3.0 — tend's agents as cards in the pane, typing reaches the prompt, cards stay current
- hunch 0.2.1 — tend's arrows move like a grid
- hunch 0.2.0 — tend, a band above the prompt
- hunch 0.1.2 — grasp, toy, land graduate into hold; bro, catch, plain become its output style
- hold 0.0.1 — comprehension at the human's pace

## 2026-08

- hope 10.0.4 — bodies spend their words on the procedure
- hope 10.0.3 — consult converts, compose completes
- hope 10.0.2 — descriptions carry their own trigger
- hope 10.0.1 — /hope:full drops retired card vocabulary
- hope 10.0.0 — moves layer ships as executor skills
- hunch@0.1.0 — soloflow separates contract from prompt, gains Retire
- hunch@0.0.20 — soloflow becomes an orchestrator brief
- hunch@0.0.19 — soloflow surfaces progress and never works a lane
- hunch@0.0.18 — soloflow rewritten by hand before its first run
- hunch@0.0.16 — the coordination cluster graduates out
- hope@9.7.6 — the judge says a thing once per session
- hope@9.7.5 — the slop judge stops at the repo boundary

## 2026-07

- hunch@0.0.15 — enforcement where the contract asserted, plus the boot-brief queue
- sound@0.0.7 — wait-on-a-bound-the-app-emits
- hope@9.7.4, sound@0.0.6, hunch@0.0.14 — C5 context-engineering migration
- hunch@0.0.13 — proj-9 autopsy unbundles the lead: steward seat, protected feedback pane, fork guard, 160k self-rotation
- hunch@0.0.12 — roster stages the board, soloism absorbs the solo-docs audit
- sound@0.0.5, hope@9.7.3, hunch@0.0.11 — corpus gains five seam rules, consult seats ousterhout + king, anti-invention fences ship
- hunch@0.0.10 — coordination distributes to workers, checkpoints make death cheap
- hunch@0.0.9 — soloism goes push-notify, handoffs get a contract
- hunch@0.0.8 — crew goes CLI-free, soloism owns the live plan
- hunch@0.0.7 — crew re-aimed to steering substrate
- hunch@0.0.6 — crew claim --wait
- hunch@0.0.5 — soloism
- hunch@0.0.4 — crew
- hunch 0.0.3
- hunch 0.0.2
- hope@9.7.2, sound@0.0.4
- sound 0.0.2 — per-rule evidence selection, project-tuned examples, three-class eval labels

## 2026-02

- hope@0.15.0, loop@1.7.0, product@0.9.0, counsel@0.9.0, career@0.6.0, design@0.6.0, wordsmith@0.6.0
- hope@0.14.0
- hope@0.13.0, loop@1.6.0, product@0.8.0, counsel@0.8.0, founder@0.5.0, career@0.5.0, design@0.5.0, wordsmith@0.5.0
- bump all plugins +1 minor
- hope@0.11.0, product@0.6.0, loop@1.4.0
- loop@1.3.0, product@0.5.0, hope@0.10.2

## 2026-01

- hope v0.10.1 - jq stdin fix
- hope v0.10.0 - delegation operating system
- bump all plugin versions above breaking release

## 2025-12

- counsel v0.5.0 - counsel plugin + docs
