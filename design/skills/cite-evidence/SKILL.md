---
name: cite-evidence
description: Write each design review finding with where it is, the measured value and the reason, and drop any that rest on taste alone. Use when reviewing or auditing an interface and reporting what is wrong.
---

1. Capture the thing as rendered: a screenshot at the size people see it, or the measured boxes. Record the size.
2. Per suspected fault, write three parts: the location (file and line, or element and capture), the measured value, and the reason it matters to a person using it.
3. A fault with no measured value gets measured now. If it cannot be measured, drop it to a "Left out" list.
4. Grade each finding by what backs it: measured on the render, inferred from code, or suspected. When unsure between two grades, take the lower one: measured is highest, then inferred, then suspected.
5. A claim backed only by preference, with no measure or code behind it, is listed under "Left out" and not reported as a finding.
6. End with a "Not checked" list of every view, state or size that was not captured.

Evidence over opinion: a fault no one can re-measure cannot be fixed or contested.

Fixing the findings in turn → use **fix-in-order** skill.

## Check

Each finding shows location, measured value, reason and grade. No finding is graded above its evidence, and the report ends with "Left out" and "Not checked".
