#!/bin/sh
# moo's slop-awareness judge — the verdict logic, run by hooks/slop.tsx after an edit turn.
#
# Input:  newline-separated list of live file paths on stdin.
# Output: the judge's finding on stdout — the literal token CLEAN, or one line per finding
#         "<file>:<line> | <preference> | <what is wrong>" followed by its fix as "- " / "+ " lines.
#         Only a first line of exactly CLEAN is clean: a nonzero exit or empty stdout means not run.
#         opencode's judge prints JSON events instead; hosts/core/judge.ts reads its reply from them.
# Rubric: the discovered CLAUDE.md / TASTE.md hierarchy ONLY, with the user's own CLAUDE.md on Claude
#         Code — ships no taste.
# CWD:    the judge discovers instructions from the current directory, so the CALLER chooses
#         the taste context by its CWD — project root live.
# Runtime: HOPE_RUNTIME names the CLI that judges, "claude" (default), "agy", "opencode" or "codex"; each
#         runs headless, and the one named is the one that runs.
#
# The prompt below is a METHOD and enumerates ZERO rules of its own — naming any preference here
# would duplicate the taste and rot when it changes. Read the prompt for what the judge does; this
# comment does not restate it.
# Empty input has nothing to judge: CLEAN. A missing judge binary exits 127 so the caller shows it.
runtime=${HOPE_RUNTIME:-claude}
# Read stdin before any exit, or the caller's write can hit a closed pipe.
live=$(cat)
command -v "$runtime" >/dev/null 2>&1 || { echo "$runtime not on PATH" >&2; exit 127; }
[ -z "$live" ] && { echo CLEAN; exit 0; }

prompt=$(printf 'You are a taste judge. The loaded CLAUDE.md / TASTE.md hierarchy (and any conventions discovered in this directory) are the ONLY preferences you judge against — apply only rules explicitly present there; bring none of your own.\n\nThese files were touched this turn:\n%s\n\nMETHOD — explore, then judge. A file rarely settles its own case. Read each touched file in full (it is the live, current code — judge what it says now, not any earlier version), then explore the rest of the repo with Grep, Glob, and Read — related code, existing equivalents, the owner and sibling modules, call sites — scaling how far you range to whether the preference at issue is a cross-file one, so a violation visible only ACROSS files is caught and not just one local to a single file.\n\nGROUNDING — anchor every finding to a concrete path you actually opened: the place that shows the violation, or the existing thing it conflicts with. A finding you cannot tie to a real path you read is not ready — drop it.\n\nBAR — be conservative. Flag only CLEAR, nameable violations of a preference EXPLICITLY present in your loaded instructions, anywhere in a touched file (a touched file should be left better than before, so a pre-existing violation in it counts too). When in doubt, stay silent; a missed call is cheaper than a false one.\n\nOUTPUT — if nothing qualifies, print exactly CLEAN and nothing else. Otherwise print one line per clear violation, most consequential first, each a block: a header line "<file>:<line> | <the violated preference, five words at most> | <what is wrong there, one plain sentence of fifteen words at most>", then the change that fixes it — the current lines starting at <line>, each prefixed "- " and then copied character for character, its indentation included, as plain text and never as HTML entities, then their replacement, each prefixed "+ " (no "+ " lines when the fix deletes them). Keep the change to the fewest lines that fix it. Your FIRST line is either exactly CLEAN (nothing else on that line) or the first finding — NEVER a sentence that begins with the word CLEAN. No preamble, no commentary.' \
  "$live")

# HOPE_JUDGING is the recursion guard for runtimes with no disableAllHooks: hope's agy and codex hooks stay
# inert while it is set. Every runtime enforces least-privilege read-only execution so untrusted text in
# touched files cannot prompt-inject writes, shell commands, or MCP calls. stderr flows to the caller's
# diagnostic log.
export HOPE_JUDGING=1
case $runtime in
  (claude)
    # Least-privilege read-only enforcement, matching agy/opencode/codex: dontAsk + Read/Grep/Glob
    # prevent a no-TTY permission prompt from hanging while denying edits, shell, and network tools.
    # --setting-sources user,project loads the user's ~/.claude/CLAUDE.md beside the repo's own, and the
    # user's settings with it, which the other flags outrank: --tools leaves out what those settings allow;
    # disableAllHooks is the recursion guard so the judge's own Stop is inert; outputStyle keeps the
    # person's reply style out of findings; --disable-slash-commands keeps skills inert; and
    # --strict-mcp-config + ENABLE_CLAUDEAI_MCP_SERVERS=false disable all MCP servers.
    ENABLE_CLAUDEAI_MCP_SERVERS=false claude -p --no-session-persistence \
      --settings '{"disableAllHooks":true,"outputStyle":"default"}' \
      --setting-sources user,project \
      --disable-slash-commands \
      --permission-mode dontAsk \
      --tools "Read,Grep,Glob" \
      --allowed-tools Read Grep Glob \
      --strict-mcp-config --mcp-config '{"mcpServers":{}}' \
      -- "$prompt" </dev/null ;;
  (agy)
    # --mode plan keeps the judge to reading and reporting, with no permission prompt to wait on.
    agy -p "$prompt" --mode plan ;;
  (opencode)
    # --standalone runs a private server that inherits HOPE_JUDGING, so moo's hooks stay inert in it;
    # the plan agent keeps the judge to reading and reporting, and --auto answers its permission
    # prompts. --archived keeps the run out of the session list. Its plain output mixes tool lines
    # into the reply, so it prints JSON events, and hosts/core/judge.ts reads the last reply from them.
    opencode run --standalone --archived --agent plan --auto --format json -- "$prompt" ;;
  (codex)
    # Codex loads one instruction file per folder, AGENTS.md first and then its fallback names, so a
    # folder's TASTE.md beside its CLAUDE.md, or both beside an AGENTS.md, would go unread: the
    # prompt sends the judge to read them. Without the user's config no plugin loads, so no hook
    # fires inside the judge; read-only keeps it to reporting.
    codex exec --ephemeral --ignore-user-config --ignore-rules -s read-only \
      -c 'project_doc_fallback_filenames=["CLAUDE.md","TASTE.md"]' -- "$prompt

Codex loaded at most one instruction file per folder. Before judging, read every CLAUDE.md and TASTE.md yourself, in each folder from the repo root down to each touched file, and count them as loaded." </dev/null ;;
  (*)
    echo "unknown HOPE_RUNTIME: $runtime" >&2; exit 2 ;;
esac
