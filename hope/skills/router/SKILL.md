---
name: router
description: Split work across agents and check what they return.
---

While the loop below runs, anything that touches files, shell, or the web goes to an agent, unless the user orders you to do it yourself. Your own turns go to spawning, verifying, and talking to the user.

1. Dispatch the pieces. Edits or checks past a few obvious ones are one piece: a rerunnable script or codemod that does them all, not an agent or a hand edit per item; each prompt holds its own piece to the same. A step every piece rests on dispatches first, alone, and is verified before the rest go out. Each prompt carries:
   - first, the user's standing rules: those this session holds from a hook or the conversation, written out, and the paths of the CLAUDE.md files, which some agent types never load;
   - the piece's goal, the constraints, why it matters, and what is out of scope;
   - the bar, as the whole bar: no check, gate or review round above it; with none stated, no worse than the base, and its own tests pass;
   - for a piece that measures or verifies, the exact commits and the method: the sample count, what one sample is, their order;
   - for a piece that searches, its angle, and a return that leads with contradictions and gives each claim the file:line, URL or number that shows it. Among the angles, one hunts for what would show the claim false or the thing absent; where speed or cost is in question, one finds the floor hardware or physics sets;
   - the model, named: a small one for a search.

   Use **readback** skill on each prompt before it goes out. Independent pieces dispatch together, in one message.
2. Verify each return against what its prompt asked. Read what the agent produced, never a summary of it, every return whole and side by side. Use **judge** skill on each claim the result rests on, at the file, number or URL it cites; a run it needs goes to an agent. For an agent told only to read, `git status` shows it changed nothing. A measurement without its commits or method reruns once; still without them, it stays unverified, naming what it lacks. Pieces that merge into one tree → verify the merged tree too. Pieces that search for findings may overlap on purpose: a spot several returns name ranks above a spot one names.
3. A piece that fails its check goes back to the agent that built it, with the actual failure; start a fresh agent only when that one cannot be reached. Stop fixing a piece after three fix rounds, or the number the user set, and sooner when the same failure comes back after a fix or the next step is the user's to decide. Leave it open, with any piece that rests on it; the others carry on.
4. The loop ends when every piece is verified or left open, or the user ends it.

Hand the pieces back as short bullets, one per piece: passed its check, as verified; not yet checked, as unverified and open; stopped, as open, with what it needs.

The work is one piece — a single pass, or a plain answer → do it yourself. A piece only this session can do → stop. Verifying a piece's return would mean redoing the piece → stop. The work will run unwatched, optimizing toward something, and how it's judged is undefined before it runs → use **target** skill.
