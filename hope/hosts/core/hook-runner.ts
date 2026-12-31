import { spawn } from "node:child_process";

/** A hook still running after this long is killed, so its exit code is null. */
const HOOK_TIMEOUT_MS = 30_000;

/** Runs the shell script at `path` on `input`; a null input leaves its stdin open. */
export const hookRunner =
  (path: string) => (input: object | null, env: Record<string, string>) =>
    new Promise<{ code: number | null; out: string }>((done, reject) => {
      const child = spawn("/bin/sh", [path], {
        env: { ...process.env, ...env },
        timeout: HOOK_TIMEOUT_MS,
      });
      let out = "";
      child.stdout.on("data", (c) => (out += c));
      child.on("close", (code) => done({ code, out }));
      child.stdin.on("error", reject);
      if (input !== null) child.stdin.end(JSON.stringify(input));
    });
