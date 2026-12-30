import { isSdkSkipped } from "../core/hook-io.ts";
import { endTurn, judgedTexts, startTurn } from "../core/judged.ts";
import { memoryDir, memoryPrompt } from "../core/memory.ts";
import { RULE } from "../core/reach.ts";
import { run } from "./io.ts";
import type { Handler } from "./io.ts";
import { planAfter, planBefore } from "./planner.ts";

const WRITE =
  "Edit it with `apply_patch` and absolute paths under that folder. It lies outside the workspace, so the sandbox may ask the user to approve each write.";

const reach: Handler = async () => [RULE];

const memory: Handler = async (input) => {
  const dir = memoryDir(input.cwd);
  return dir ? [await memoryPrompt(dir, WRITE)] : [];
};

const slopBefore: Handler = async (input, dir) => {
  if (isSdkSkipped()) return [];
  await startTurn(dir, input.cwd);
  return judgedTexts(dir);
};

const slopAfter: Handler = async (input, dir) => {
  if (isSdkSkipped()) return [];
  await endTurn(dir, input.cwd, "codex");
  return [];
};

await run({
  SessionStart: { reach, memory },
  UserPromptSubmit: { slop: slopBefore, planner: planBefore },
  Stop: { slop: slopAfter, planner: planAfter },
});
