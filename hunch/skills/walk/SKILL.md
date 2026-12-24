---
name: walk
description: Walk the user through a code change in short steps, in the order it makes sense, and list what the steps leave out. Use when the user asks to be walked through a diff, commit, branch or pull request.
---

A walk gives no verdict, names no defect and proposes no fix.

## Read the change

```sh
bun ${CLAUDE_SKILL_DIR}/scripts/walk.ts list <change>
```
(`${CLAUDE_SKILL_DIR}` is the folder holding this `SKILL.md`.)

`<change>` is a commit, or a range as `git diff` takes it. Leave it out for uncommitted work. For a pull request, fetch its base and head and give `<base>...<head>`.

It prints every hunk with an id. It refuses a change too big to walk whole and names the parts: hand the user those parts and stop until they pick one. Then give that part's `--path` to `list` and to `fill`, and say in the title which part this is. Never walk half a change, and never raise the limit unasked.

Read the commit messages or the pull request's text, and the code around each hunk, until you can say why each piece is there.

## Write the steps

Use **conceptual-order** skill to split and order the change. Write its parts as steps in a Markdown file outside the repo, in this form:

````
# <what the change does>

## 1 · Key change: <the step's point>

<two to four short sentences: what happened before, what happens now, and why>

```diff <id>
```

## 2 · Context: <the step's point>
````

- A callout is a quoted line, `> …`, beside the code it is about.
- **Key change** is what the change was made for. **Context** is what a key change needs or causes.
- Leave each fence empty: the script puts the path and the code in it. One id per fence; a step may hold several fences.
- A hunk that holds no idea, such as a version bump, gets no step and no mention: the script lists it.

## Fill it

```sh
bun ${CLAUDE_SKILL_DIR}/scripts/walk.ts fill <walk.md> <change>
```

It fills the fences, then writes two lists: the hunks no step covers, and the steps whose code has changed since. It refuses a walk that breaks the form and says what to fix. Never edit the lists by hand.

- A hunk in the first list that the user needs to follow the change → give it a step and fill again.
- The code changed after the walk → fill again with the same `<change>`. Rewrite each step it lists as outdated from the current hunks.

## Hand it over

Under roundup → write the filled file to a shown Pad and give its walk link. Elsewhere → open the filled file for the user. The reply is that link or path and nothing of how you made it.

## The experiment

- **Better looks like**: the user can say what the change does and which parts they have not seen, without opening the diff.
- **Graduates** to hold when the user has walked three real pull requests with it and every hunk of each was in a step or a list.
- **Dies** when nobody has used it on a real change by 2027-01-23.
