import { holds } from "../core/holds.ts";
import { headerFor, memoryDir, memoryPrompt } from "../core/memory.ts";
import { transcriptTexts } from "./io.ts";
import type { Handler } from "./io.ts";

const WRITE =
  "Use \`read_file\`, \`write_file\`, and \`edit_file\` with absolute paths under that folder — never \`run_command\` (the terminal sandbox blocks \`~/.claude\`).";

/** Injects shared Claude Code auto-memory once per compaction window in the
 * main conversation; skips subagents and mid-session edits. */
export const memory: Handler = async (input) => {
  if (input.conversationId !== input.rootConversationId) return [];
  const dir = memoryDir(input.workspacePaths[0] || input.cwd);
  if (!dir) return [];
  const held = await transcriptTexts(input.transcriptPath);
  if (holds(held, headerFor(dir))) return [];
  return [await memoryPrompt(dir, WRITE)];
};
