---
name: shape
description: Decide the technical path once the ask is clear. Use when the WHAT is confirmed but more than one way to build it remains — architecture, technology, design.
---

Change no file while a choice the path rests on is open. A choice you settle by assuming, however likely the assumption, is open.

## Route

Decide only among ways that differ where it matters. Sort each blocker first: real → design around it; assumed → cut it; a missing check → build the check first. Where a layer's limit blocks a way, the ways include one that goes under that layer, through a lower layer you control, or replaces it with a small build: name what the build does differently and the size of its first version. When an input turns cheap — as rewrites have for agents — redesign the path around it instead of speeding up the old steps; a from-scratch layer is a real way. Where no work order states the bar the ask must meet, use **deepen** skill first. Look up what settles a choice without the user — the bar, their taste from CLAUDE.md and project rules, what their own accounts and plans already offer, facts from the repo, docs, the web, a quick throwaway run outside the working tree. Only choices that stay open after that route to a skill.

Route each open choice by what keeps it open, invoking the named skill with the Skill tool (on agy, read its `SKILL.md`):

- A claim about something that exists — a library fits, the schema holds, a tool can't do what the path needs, the current design bears the load → use **judge** skill.
- The user can't choose from nothing — nothing exists to react to → use **draft** skill: the fewest versions that show a real fork, differing where it matters — who owns the data, where the seam sits, what fails how.
- The user holds taste they can't yet state → use **elicit** skill.
- Their stated preference reads two ways that would build different things → use **clarify** skill.
- They're missing something already settled about the technology → use **explain** skill.
- Every way loses something: each gives up one wanted thing to get another → use **dissolve** skill.
- The choice turns on how the subject behaves → use **dig** skill.

When the work iterates — an agent loop, a refinement cycle — which loop is itself one of the choices: read `loop-selection.md`.

Each decision re-enters the routing: a resolved choice can open the next one or conflict with an earlier one; a conflict is one more choice, surfaced to the user. A failed attempt re-enters with one cause — underspecified, a missing check, a real limit, or a model limit — and the cause picks what changes. Route again until every open choice has the user's decision or confirmation and none conflict.

## The path

Ask every choice still open at once, with AskUserQuestion (agy: `ask_question`). Then state each resolved choice with its reason and what lost. A change of many units splits into units that each land alone, the riskiest unknown first.

The path is chosen and no target contract will judge it → use **inversion** skill on it; each negated line joins the path as a constraint.

The ask itself is still rough — starting would mean inventing what the user means → use **intent** skill.
