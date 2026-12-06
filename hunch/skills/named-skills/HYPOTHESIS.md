With named skills on, each skill a typed prompt names past its first command (`/compose /intent … /consult`) is named to Claude beside that prompt: "The user named hope:consult in this prompt; run it with the Skill tool where its description holds." A skill whose text the conversation already holds since the last compaction is not named again. At the turn's end, a named skill whose text the conversation still lacks is named to Claude beside the user's next prompt: "… on the last prompt, and it did not run; run it now …". A turn the user stopped drops what its prompt named, and `/clear` drops all of it. Only the user's own Enter counts: a peer's, a notification's or a headless prompt adds nothing. No model call: the prompt's words, the session's skill listing and the skill rows the conversation holds.

Graduate when, over the next 20 skills the user names past a prompt's first command in real sessions, at least 19 run by the end of the next turn, and the user never stops a skill the check made run. Kill if 15 or fewer of those 20 run, no better than before it, or the user calls a run the check caused unwanted twice.

## Field notes

### 2026-11-29 — founding, from 100 labeled typed turns

| names in prompts | first command | later names | later names that ran | after the check, caught |
|---|---|---|---|---|
| 29, in 15 of 100 prompts | 7, all ran | 22 | 15 | 7 of 7 |

- Cases: 100 of the user's typed turns, 2026-10-30 to 2026-11-28, labeled with the moo moves each prompt names. The labels hold the user's words from private repos, so they stay on the Mac that measured them, at `~/.claude/hunch-insights-probe/labels/labels.json`.
- Claude Code runs only the command a prompt starts with. For each later `/name` it adds a line of its own, "If they are asking you to run it, call the Skill tool … If they only mention it, do not run it", and the agent still passed over 7 of 22: consult, freeze and widen in one prompt, widen and shape in another, reduce and deepen.
- The check's own code, replayed on those turns' transcripts, named all 22 later names, nothing in the 85 prompts that name none, and at turn end exactly the 7 that never ran. 5 of the 22 were already held from earlier in the session, so they added no line.
- A bare skill name never counts: 9 of the 85 prompts that name none hold one as a plain word ("draft", "shape", "review").
- Any skill the agent may run counts, not only moo's: the same prompts also name `/research`, `/term-radar` and `/mattpocock-skills:domain-modeling`, from other plugins and the user's own skills. The check names those too; all 3 ran.
- Live on 2026-11-29, Haiku in Code Mode: the run line rode the prompt, a skill that loaded through the REPL's Skill call cleared it, and one that did not was named on the next prompt. Haiku obeyed the prompt's own "reply with only ok" over the line, as the line's "where its description holds" allows.
- Not measured yet: whether the lines raise the 15 of 22.

### 2026-12-06 — a compaction in the middle of a turn

- A turn ran through a compaction, and the user's next prompt ("release it") got the line that compose, widen, dig and deepen never ran. The session's transcript holds Skill calls for all four before the compaction: compose once, widen once, dig twice, deepen three times.
- Cause: the turn's end reads which skill rows the conversation holds, and a compaction takes them out. A probe plugin on Haiku loaded one skill, then ran `/compact`. Its `session.compact` hook saw 1 skill row before calling `next` and after it, and 0 in the messages `next` returned. One turn later the conversation held 0: Claude Code put no skill back.
- Fix: just before a compaction, a skill the prompt named whose row the conversation holds counts as run. A later prompt that names it again still gets the run line, since Claude no longer holds its text.
