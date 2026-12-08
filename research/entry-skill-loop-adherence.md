# Why agents skip the next step of a loop, and what Anthropic and the papers say to do

Nothing is built. Primary sources only, read on 2026-12-06: Anthropic's Agent Skills
best-practices page, two Anthropic engineering posts, Claude Code's docs (hooks, skills,
sub-agents, interactive mode), six arXiv papers read as PDFs, the NASA checklist report
and the WHO implementation manual. Anything I only know second-hand is marked
**unverified**. Page text was taken as served on that date (the skills page says it was
last modified 2026-12-04), so a later edit can change a quote.

## The claim being tested
An agent follows a concrete next step that sits in context at the moment it decides, and
does not follow a general loop instruction held from earlier. The plugin's own numbers
(94 runs): "route again" ran 0 times, a named step like deepen or readback ran in 25-40%
of runs, most skips came in question or status turns. Those numbers are the plugin's, not
a published source. Nothing below tests that exact contrast; section "Gaps" says so.

## 1. Anthropic's own guidance on workflows and loops

| Source and section | What it says | What it does not say |
|---|---|---|
| [Skill best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices), "Use workflows for complex tasks" | "For particularly complex workflows, provide a checklist that Claude can copy into its response and check off as it progresses." Example list: `- [ ] Step 1 ... Step 5`. After the PDF example: "Clear steps prevent Claude from skipping critical validation. The checklist helps both Claude and you track progress." | No measurement. It is an assertion. |
| same, "Implement feedback loops" | "Common pattern: Run validator → fix errors → repeat. This pattern greatly improves output quality." The PDF steps end with "If verification fails, return to Step 2." | Each loop-back is a one-line instruction at the point of failure, driven by a script's output. No claim that a model loops unprompted. |
| same, "Create verifiable intermediate outputs" | Plan-validate-execute: Claude writes a plan in a structured format, "then validate that plan with a script before executing it." | Same: no rates. |
| same, "Conditional workflow pattern" | Decision points as "Creating new content? → Follow 'Creation workflow' below". | Routing is shown as one branch per decision, not as repeat-until-done. |
| same, "Concise is key" | Once SKILL.md loads, "every token competes with conversation history and other context." | — |
| [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), "Workflow: Prompt chaining" | "decomposes a task into a sequence of steps, where each LLM call processes the output of the previous one. You can add programmatic checks (see 'gate' in the diagram below) on any intermediate steps to ensure that the process is still on track." Use it when a task "can be easily and cleanly decomposed into fixed subtasks"; goal is "to trade off latency for higher accuracy, by making each LLM call an easier task." | No adherence rates. |
| same, "Workflows and agents" | "Workflows are systems where LLMs and tools are orchestrated through predefined code paths. Agents, on the other hand, are systems where LLMs dynamically direct their own processes and tool usage." | — |
| same, agents section | Agents "gain 'ground truth' from the environment at each step", "can pause for human feedback at checkpoints", and "it's also common to include stopping conditions (such as a maximum number of iterations) to maintain control." | The loop and its stop are in the harness, not in a sentence the model holds. |
| [Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents), "Context engineering vs. prompt engineering" / context rot | "as the number of tokens in the context window increases, the model's ability to accurately recall information from that context decreases." LLMs "have an 'attention budget' that they draw on when parsing large volumes of context. Every new token introduced depletes this budget." Goal: "the smallest possible set of high-signal tokens." | Not a measurement of instruction following; it is about recall. |
| same, "Structured note-taking" | "Structured note-taking, or agentic memory, is a technique where the agent regularly writes notes persisted to memory outside of the context window. These notes get pulled back into the context window at later times." "Like Claude Code creating a to-do list, or your custom agent maintaining a NOTES.md file, this simple pattern allows the agent to track progress across complex tasks, maintaining critical context and dependencies that would otherwise be lost across dozens of tool calls." | The post names the to-do list but does not say how it is pulled back or how often. |
| [Claude Code best practices](https://code.claude.com/docs/en/best-practices), CLAUDE.md note | "If Claude keeps ignoring a line that is in CLAUDE.md, adding IMPORTANT probably won't fix it. Either the file has grown long enough that the line gets lost, or the line is a rule that can't have exceptions, in which case it belongs in a hook." | — |
| [Claude Code skills](https://code.claude.com/docs/en/skills), "Claude stops following a skill" | Skipped "a rule that must hold every time": "move the rule into a hook ... Claude Code runs that hook when its event occurs ... whether or not Claude is following the skill." Skipped judgment guidance: "word the guidance so it applies to the whole task, for example 'Run the tests after every edit' rather than 'Run the tests'." After compaction: "invoke the skill again", and "put the most important instructions near the top of SKILL.md." | This is Anthropic stating the same failure the plugin sees, with two fixes: a hook, or a standing-rule wording. No rates. |
| same, "Skill content lifecycle" | "the rendered SKILL.md content enters the conversation as a single message and stays there across later turns ... Claude Code does not re-read the skill file on later turns, so write guidance that should apply throughout a task as standing instructions rather than one-time steps." Compaction re-attaches each skill's "first 5,000 tokens", sharing "a combined budget of 25,000 tokens", most recent first. | — |

## 2. Claude Code mechanics (hooks, skill and subagent hooks, task list)

Source: [Hooks reference](https://code.claude.com/docs/en/hooks) unless named.

**Injecting a next step.**
- "The additionalContext field passes a string from your hook into Claude's context window. Claude Code wraps the string in a system reminder and inserts it into the conversation at the point where the hook fired." (section "Add context for Claude")
- Where it lands, per event: "UserPromptSubmit and UserPromptExpansion: alongside the submitted prompt"; "PreToolUse, PostToolUse, PostToolUseFailure, and PostToolBatch: next to the tool result"; "Stop and SubagentStop: at the end of the turn. The conversation continues so Claude can act on the feedback."
- UserPromptSubmit has two routes: "Plain text stdout" or "JSON with additionalContext". "Neither channel produces a visible transcript entry."
- Wording warning, same section: "Write the text as factual statements rather than imperative system instructions ... Text framed as out-of-band system commands can trigger Claude's prompt-injection defenses, which causes Claude to surface the text to you instead of treating it as context." Cap: "10,000 characters" per string, over which Claude gets a file path and a 2,000-character preview.
- Mid-session injected text is saved and, for "PostToolUse or UserPromptSubmit, when you resume with --continue or --resume, Claude Code replays the saved text" (the sentence is cut in my copy; the rest is unread).

**Forcing the loop to continue (Stop and SubagentStop).** Section "Stop decision control":
- "decision: "block" prevents Claude from stopping. Omit to allow Claude to stop"; "reason: Required when decision is "block". Tells Claude why it should continue."
- "hookSpecificOutput.additionalContext: Non-error feedback for Claude. The conversation continues so Claude can act on it." Example: "To give Claude one more instruction before it stops, such as running the tests, return the instruction in the additionalContext field."
- "A hook that blocks by exiting 2 routes the same way as reason: Claude receives the stderr message as the explanation for why it should continue."
- Section "Stop input": "The stop_hook_active field is true when Claude Code is already continuing as a result of a stop hook. Check this value or process the transcript to avoid blocking on a condition that will never resolve."
- Same section: "Claude Code applies an 8-consecutive-continuation cap: after stop hooks have continued the turn eight times in a row, Claude Code overrides the next block and ends the turn. The count of consecutive continuations resets each time Claude calls a tool. To raise the cap, set CLAUDE_CODE_STOP_HOOK_BLOCK_CAP."
- SubagentStop takes the same `stop_hook_active` field and: "To keep the subagent running, return decision: "block" with a reason field, or return a hookSpecificOutput.additionalContext field, as for Stop hooks. The subagent receives that text."
- Stop "Does not run if the stoppage occurred due to a user interrupt." The built-in `/goal` "is a built-in shortcut for a session-scoped prompt-based Stop hook."

**Hooks declared in a skill's or subagent's frontmatter.** Section "Hooks in skills and agents":
- "hooks can be defined directly in skills and subagents using frontmatter, in the same configuration format as settings-based hooks."
- Subagent: "Claude Code runs them only while that subagent is running and removes them when it finishes. Claude Code converts a Stop hook here to SubagentStop."
- Skill: "these don't run before you or Claude invoke the skill. They're removed when you exit or leave the conversation with a command such as /clear or /resume. To remove one sooner, see once." So a skill hook lives for the rest of the session after the first invoke, not for the skill's own run.
- `once`, in the common-fields table: "If true, Claude Code removes the hook after its first successful run. A run that fails, blocks with exit code 2, or times out leaves the hook in place, so it runs again on the next matching event. Only honored for hooks declared in skill frontmatter."
- Which events: the skills frontmatter table says only "Hook definitions as a YAML map keyed by event name, such as PreToolUse." The [sub-agents page](https://code.claude.com/docs/en/sub-agents) lists "the most common hook events for subagents": PreToolUse, PostToolUse, and Stop (converted to SubagentStop). **No page I read gives a closed list of events valid in a skill, and none says a Stop hook works in a skill.** Treat skill-level Stop as untested.
- Limits: skills from an MCP server ignore `hooks`; a plugin skill keeps its frontmatter hooks under the plugin-only lock; "each source of skills ... can register at most 1,024 hooks."
- Frontmatter hooks in a project skill "follow the same workspace trust rule as hooks in settings files".

**Task list.** [Interactive mode](https://code.claude.com/docs/en/interactive-mode), "Task list": "The task list is Claude's to-do checklist: items Claude created to plan multi-step work, with indicators showing what's pending, in progress, or complete." "Tasks persist across context compactions, helping Claude stay organized on larger projects." Shown to the user, five at a time, with Ctrl+T. [Tools reference](https://code.claude.com/docs/en/tools-reference): TodoWrite "Manages the session task checklist. Disabled by default in favor of TaskCreate, TaskGet, TaskList, and TaskUpdate." **None of the pages I fetched says the list is re-shown to the model each turn, or how often, or in what wording.** I searched for "remind" across the five pages and found nothing about it. The hooks page lists TaskCreated and TaskCompleted events with a "decision control" heading; I did not read their text.

## 3. Measured research on why instructions given once decay

All numbers below are from the paper's own text (PDF from arxiv.org/pdf/<id>), not from write-ups.

### Laban et al. 2025, [LLMs Get Lost In Multi-Turn Conversation](https://arxiv.org/abs/2505.06120)
- **Setup.** Take single-turn tasks, split each instruction into "shards" and reveal one shard per turn ("sharded simulation"). 15 LLMs, six generation tasks, 600 instructions, 10 runs per pair, "more than 200,000 simulated conversations", temperature 1. LLM-simulated user, so the authors call their figures "most likely underestimates" of real use.
- **Effect.** "an average degradation of -39%" from fully-specified single-turn to sharded. Split into "a minor loss in aptitude and a significant increase in unreliability." The CONCAT control (same shards in one turn) scored "95.1% of the FULL counterpart", so the loss is not the rewording.
- **Premature answers.** "when LLMs take a wrong turn in a conversation, they get lost and do not recover." Four causes named: overly verbose replies, "propose final solutions prematurely", "incorrect assumptions about underspecified details", and "rely too heavily on previous (incorrect) answer attempts." By when the first answer attempt came (Table 6, the two tasks where this varied, Math and Code): first attempt in the first 20% of turns averaged 30.9; in the last 20%, 64.4. "premature answer attempts detract LLM performance."
- **Fix tested.** RECAP (one final turn restating every shard) and SNOWBALL (each turn restates all shards so far), Section 7.1, GPT-4o and GPT-4o-mini, four tasks. Both beat plain sharded but "still lags behind FULL or CONCAT." SNOWBALL, the realistic one, "can mitigate the FULL-to-SHARDED performance deterioration by 15-20%." Lower temperature did not fix unreliability (Section 7.2, Table 3; I read the setup, not the table values). Authors' conclusion: "relying on an agent-like framework to process information might be limiting."
- **Fit.** Same direction as the plugin's "route once, then answer" behaviour: the model commits early and does not go back. The tasks are information-gathering across user turns, not agent loops with tools.

### Li et al. 2024, [Measuring and Controlling Instruction (In)Stability in Language Model Dialogs](https://arxiv.org/abs/2402.10962) (COLM 2024)
- **Setup.** Two instructed chatbots talk to each other; after a set length (8 rounds) a probe question tests whether the agent still follows its system prompt. LLaMA2-chat-70B and GPT-3.5; Figure 3 uses 200 random pairs of system prompts.
- **Effect.** "a significant instruction drift within eight rounds of conversations." They measure "a strong attention decay effect" to the prompt tokens. I read the figure captions, not a table; **I did not extract a numeric drop.**
- **Fixes tested.** System Prompt Repetition (SPR): "We inject the system prompt with probability p before each user utterance." Classifier-free guidance. Their own split-softmax (reweights attention to the system prompt at inference, needs model access). Result text: CFG "helps ... remarkably well for the first round of the conversation, but it does not generalize well into extended conversations. Both system prompt repetition and split-softmax demonstrate higher effectiveness"; SPR "excels in regions with a larger number of turns" but "consumes a substantial portion of the context window."
- **Fit.** The closest published test of "put the instruction back in front of the model each turn." Models and setup are persona chat, not Claude, not tool use.

### Liu et al. 2023/24, [Lost in the Middle](https://arxiv.org/abs/2307.03172) (TACL)
- **Setup.** Multi-document QA and key-value retrieval; move the position of the relevant item in long inputs.
- **Effect.** "a distinctive U-shaped performance curve": best at the start (primacy) or end (recency) of the context, worse in the middle, "even for explicitly long-context models." "GPT-3.5-Turbo's multi-document QA performance can drop by more than 20%" in the worst position, and in 20- and 30-document settings is "lower than performance without any input documents (i.e., the closed-book setting; 56.1%)."
- **Fix tested.** "Query-aware contextualization (placing the query before and after the documents ...) enables near-perfect performance on the synthetic key-value task, but minimally changes trends in multi-document QA."
- **Fit.** About where information sits in one prompt, not about multi-turn drift. It supports "the end of the context is read best", but only for retrieval tasks, and the fix did not carry to the harder QA task.

### Jaroslawicz et al. 2025, [How Many Instructions Can LLMs Follow at Once?](https://arxiv.org/abs/2507.11538) (IFScale)
- **Setup.** 500 keyword-inclusion instructions in a report-writing task; densities 10 to 500; 20 models, 7 providers, 5 seeds; scored by regex match.
- **Effect.** "even the best frontier models only achieve 68% accuracy at the max density of 500 instructions." Three decay shapes: threshold (reasoning models, "near-perfect performance until a critical density"), linear (gpt-4.1, claude-sonnet-4), exponential (gpt-4o, llama-4-scout). A "bias towards earlier instructions" that peaks at mid density. Errors are mostly omissions: at 500, llama-4-scout's omission-to-modification ratio is 34.88.
- **Fix tested.** None. It is a measurement paper.
- **Fit.** Weak. It is about many instructions in one prompt. It shows dropping (omission) is the default failure at load, which matches skipped steps, but the plugin's skills hold far fewer than 100 instructions.

### Wu et al. 2024, [StateFlow](https://arxiv.org/abs/2403.11322) (COLM 2024)
- **Setup.** Model the task as a state machine. Code (or the LLM) picks the state; on entering a state the model gets that state's instruction, examples and response format "in the system message". InterCode SQL, Bash, and ALFWorld; GPT-3.5 and GPT-4.
- **Effect.** Abstract: "13% and 28% higher success rates compared to ReAct in InterCode SQL and ALFWorld benchmark, with 5x and 3x less cost respectively."
- **The control that matters.** "ReAct Refined" rewrites the ReAct prompt to contain the same ideal workflow, all at once. SQL success rate, GPT-3.5: ReAct 50.68, ReAct Refined 57.74, StateFlow 63.73. GPT-4: ReAct 60.16, ReAct Refined 57.93 (worse), StateFlow 69.34 (Table 6). GPT-3.5 cost: ReAct $17.73, StateFlow $3.82.
- **Fit.** Best direct support for "a step delivered when its state arrives beats the same workflow written up front." The transition is made by harness code or a model decision on state, not by the model remembering. Not Claude; one author-built comparison.

### Cemri et al. 2025, [Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657) (MAST)
- **Setup.** 1,642 annotated traces from 7 multi-agent frameworks; a taxonomy of 14 failure modes in 3 groups, built from 150 traces with annotator agreement "κ = 0.88"; an LLM judge labels the rest.
- **Effect (paper text).** Group shares: system design 41.8%, inter-agent misalignment 36.9%, task verification 21.3%. Modes: disobey task specification 11.8%, step repetition 15.7%, "Unaware of Termination Conditions" 12.4%, premature termination 6.20%, no or incomplete verification 8.20%, incorrect verification 9.10%. A figure in the same PDF shows other percentages (for example premature termination 8.64%), so quote shares with the version in hand. **There is no "step skipping" mode in the taxonomy**; the nearest are disobeying the task spec, premature termination and incomplete verification.
- **Fixes tested.** Case studies with the same model: "improving agent role specifications alone yields a +9.4% success rate increase for ChatDev"; "adding a high-level task objective verification step to ChatDev yields a +15.6% improvement in task success on ProgramDev." Authors: "not all failure modes are resolved, and task completion rates still remain low."
- **Fit.** Shows added explicit steps and clearer roles help, with modest size, on coding tasks with GPT-4o.

## 4. Human factors on procedure adherence

Only what the source states.

**Degani and Wiener 1990, [Human Factors of Flight-Deck Checklists: The Normal Checklist, NASA CR-177549](https://ntrs.nasa.gov/citations/19910017830).** (Text is OCR; wording can have small scan errors.)
- Why a checklist exists: the first one came from a pilot who "realiz[ed] that he could no longer commit to memory all the required steps of configuring a complicated aircraft." The FAR rule they quote: the procedure "must be designed so that a flight crewmember will not need to rely upon his memory for items to be checked." Section 2.1 lists objectives; the abnormal list says it should "Act as memory guide", "Ensure that all critical actions are taken", "Reduce variability between pilots."
- Two methods, section 3.1.4. Challenge-response, "more accurately termed 'challenge-verification-response'": pilots configure the plane from memory, then the checklist is "a backup" used "to verify that several critical items have been correctly accomplished." Do-list, "call-do-response": the checklist "lead[s] and direct[s]" the work step by step. The report's words for the do-list: it is "very detailed and time-consuming", and "due to the elimination of the configuration redundancy, a mistake can easily pass unnoticed once the sequence is interrupted." The names "read-do" and "do-confirm" do not appear in this report; those are the later names for the same split, **unverified here**.
- Paper card weakness, section 2.2.1: "The main one is the lack of a pointer to distinguish between accomplished and non-accomplished items. Other disadvantages are the lack of a memory system to store unaccomplished items." Section 5 summary: "the step-by-step sequence of conducting a checklist is the only available technique to control this procedure" and outside events "can easily break the delicate sequence of the checklist and leave the pilots with no safeguards against checklist omissions."
- Interruption, section 5.4: "Distractions and interruptions can 'break' the checklist process and may result in a checklist error or omission. Conversely, the checklist process itself can be a distractor for other cockpit tasks."
- Memory-run lists, section 5.2.1: they watched pilots run the checklist "from memory" with the card not drawn, and a flight engineer run "the entire checklist for a trip from memory."
- Completion, section 5.3: the completion call "provides a 'cap' to the checklist process and enables all crew members to mentally move from the checklist to other areas of the operation with assurance of completion."
- Habit, section 6.1.1: repeated tasks build a mental model that can "override the perception of physical stimuli", "seeing what one is used to seeing."

**Haynes et al. 2009, "A Surgical Safety Checklist to Reduce Morbidity and Mortality in a Global Population", NEJM 360:491** (abstract via Europe PMC, PMID 19144931; NEJM full text was blocked, so **the pause-point design is not read from this paper**). Setup: 8 hospitals, 3,733 patients before and 3,955 after a 19-item checklist. Death rate "1.5% before ... declined to 0.8% afterward (P=0.003)"; inpatient complications "11.0% ... and 7.0%" (P<0.001). Before-and-after, no control group; the abstract calls it "associated with" the drop.

**WHO Surgical Safety Checklist, [Implementation Manual, 2009](https://iris.who.int/server/api/core/bitstreams/135fa0d8-8c94-4ecc-a606-c1a8d41ecc7d/content)** (WHO's own text for the pause design).
- Three phases, each a named time in the flow: "before induction of anaesthesia, ... after induction and before surgical incision, and ... during or immediately after wound closure but before removing the patient from the operating room."
- "In each phase, the Checklist coordinator must be permitted to confirm that the team has completed its tasks before it proceeds onward."
- "a single person must be made responsible for performing the safety checks on the list." "Having a single person lead the Checklist process is essential for its success ... any of the steps may be overlooked during the fast-paced preoperative, intraoperative, or postoperative preparations." The coordinator "can and should prevent the team from progressing to the next phase of the operation until each step is satisfactorily addressed", at the cost of possibly irritating the team.
- The pause: "Before making the first surgical incision, a momentary pause should be taken by the team in order to confirm that several essential safety checks are undertaken."
- Steps are spoken: the nurse "Verbally Confirms" the procedure name, counts and specimen labels.
- Scope: "This checklist is not intended to be comprehensive."

## Mechanisms, by evidence

Rating words: **direct** = a primary source measured it on language models doing a comparable thing; **plausible** = a primary source describes the mechanism or a neighbouring effect, nobody measured it for this case; **contradicted** = a primary source shows it failing.

### (a) Looping across tool calls inside one turn
| Mechanism | Rating | Evidence |
|---|---|---|
| Deliver the step for the current state when the state is reached, by harness code | **direct** (not on Claude) | StateFlow: per-state instruction beat the same workflow in one prompt (SQL, GPT-3.5 63.73 vs 57.74; GPT-4 69.34 vs 57.93). |
| Hook injects text next to the tool result (PostToolUse additionalContext) | **plausible** | The docs say where it lands ("next to the tool result"); no adherence measure. Wording caveat: imperative text "can trigger Claude's prompt-injection defenses." |
| A copyable checklist the model ticks | **plausible** | Anthropic: "Clear steps prevent Claude from skipping critical validation." No measurement. |
| Script-driven validate-fix-repeat | **plausible** | Anthropic: "greatly improves output quality." The loop-back is the script's output, not the model's memory. |
| One written workflow in the prompt, model tracks it | **contradicted in part** | StateFlow: ReAct Refined on GPT-4 (57.93) scored below plain ReAct (60.16). MAST: step repetition 15.7% and unaware of termination 12.4% of failures. |
| Harness enforces the loop and its stop | **direct (docs, mechanism only)** | Anthropic's agents: stopping conditions "such as a maximum number of iterations"; Stop hook block with an 8-continuation cap. |

### (b) Resuming a loop across user turns
| Mechanism | Rating | Evidence |
|---|---|---|
| Instruction loaded once stays in context and keeps steering | **contradicted** | Li: drift "within eight rounds". Laban: -39%, models "do not recover". Claude Code's own page: skills "stay" in the conversation yet "Claude stops following a skill" is a documented problem. |
| Re-insert the instruction before every user turn | **direct (not on Claude, persona chat)** | Li: SPR "excels in regions with a larger number of turns", costs context. Laban SNOWBALL recovered only 15-20% of the loss. |
| UserPromptSubmit hook injects state each turn | **plausible** | Docs place it "alongside the submitted prompt". Same repeat-the-instruction idea as SPR; not measured on Claude. |
| Persisted task list or notes pulled back in | **plausible** | Anthropic names it ("Structured note-taking"); docs say tasks "persist across context compactions". How and when the list reaches the model is undocumented in the pages read. |
| Hard rule via hook, not skill text | **plausible** | Anthropic tells users to do this for rules that "must hold every time". |
| Skill-frontmatter hook as the carrier | **plausible, partly unknown** | Active after first invoke until /clear or /resume; valid event list not documented; skill-level Stop untested. |

### (c) Running a named follow-up step
| Mechanism | Rating | Evidence |
|---|---|---|
| Add an explicit named verification or role step | **direct (modest, coding, GPT-4o)** | MAST: +15.6% on ProgramDev from adding a verification step; +9.4% from clearer roles; many failure modes remain. |
| State-entry instruction naming the step | **direct** | StateFlow, as in (a). |
| Stop-hook block with reason naming the step | **plausible** | Docs give the mechanism ("keeps working and receives your text"); no rate. Needs a guard on `stop_hook_active`. |
| Pause point where a named person confirms before the next phase | **plausible by analogy** | WHO: the coordinator confirms "before it proceeds onward"; Degani and Wiener: a mistake passes unnoticed "once the sequence is interrupted." Human teams, not models. Haynes shows the whole checklist program was followed by fewer deaths, with no control group. |
| Memory-run procedure (no card in view) | **contradicted for humans** | Degani and Wiener saw checklists run "from memory"; the FAR text says procedures must not depend on memory. The authors do not report error rates for those runs in the text I read. |
| A general "route again until done" line | **no source supports it** | Nothing found tests it. Li, Laban and Claude Code's own page all describe it as the case that decays. |

## Gaps
- **No source tests a concrete next step against a general loop line for the same model.** StateFlow is nearest (GPT-3.5 and GPT-4), but its "general" arm is a whole workflow written into one prompt, not one loop sentence, and no Claude model was run.
- **Nothing on Claude models and skill instructions in agent loops.** Laban's 15 models, Li's two, StateFlow's two, IFScale's 20 are measured in other setups; I did not check which Claude models each included beyond IFScale naming claude-sonnet-4 and Laban's figure showing Claude 3.7 Sonnet.
- **No source on turn type.** Nothing says question or status turns skip steps more than rough asks. Laban is about underspecified asks only.
- **Li et al.'s effect size** is in figures I did not extract; only the claim "within eight rounds" is quoted.
- **Whether Claude Code re-shows the task list to the model**, and with what words, is not in any page I read. The system-reminder behaviour I may know from other sources is unverified here.
- **Which hook events work in skill frontmatter**, and whether a Stop hook there fires on the main agent's stop, is not documented in the pages read. It needs a test run, not a reading.
- **What happens after the 8-continuation cap** when a skill's loop needs more rounds is documented as a cap with an env override only; no source says what a good limit is.
- **Haynes 2009's design details** (pause points, who reads what) were not read from the NEJM paper (blocked); the WHO manual covers the design instead. "Read-do" and "do-confirm" labels are not in Degani and Wiener's 1990 report, so I did not source them.
- **Human to model transfer.** The checklist sources are about people. Nothing says a model needs a "pause" the way a surgical team does; the transfer is an inference.
- **MAST percentages** differ between figures in one PDF; I did not check which version each belongs to.
