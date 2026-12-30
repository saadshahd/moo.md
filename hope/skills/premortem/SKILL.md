---
name: premortem
description: Assume a concrete unshipped plan already shipped and failed quietly, then surface the assumed facts that broke. Use when a plan is chosen or loved — especially if irreversible or high-stakes — and its hidden assumptions have not been checked.
---

Imagine the plan shipped as written and failed quietly six months later — no crash, no loud alert, just the wrong outcome.

1. List the distinct ways it failed, favoring mundane assumed facts over dramatic disasters: data shape, timing, retries, caller behavior, rollback gap, human handoff, or silent drift.
2. For each failure story, name the single assumed fact the plan rests on and mark it **checked** (with source, line, or run) or **unchecked**.
3. For each unchecked assumption, give the cheapest check that could falsify it before shipping.
4. Drop vague risks ("could be slow") that name no broken assumption and no check.

Hand back the broken assumptions, unchecked ones first, each with its pre-ship check. Stop there.

No concrete plan exists yet, or the user wants to defend choices interactively → use **interrogate** skill. A goal keeps failing head-on and needs negated imperative rules → use **inversion** skill. A live failure already happened → use **isolate** skill.
