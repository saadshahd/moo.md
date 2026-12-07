// hunch's contract: the session state its parts keep. Held by the host for the session only.
// Callers spell each ref as a literal in their own file: { plugin: "hunch", key: "unsaid" }.

/** The work orders checked this session, each by its labelled lines as written, oldest first. */
export type Unsaid = { checked: string[] };

/** The label of the button that starts a dream, while one is due. */
export type Dream = { due?: string };

/** The skills the user named past a prompt's first command: those a turn's end has yet to check, and
 * those it found the conversation still lacks, for the next prompt to name. */
export type Named = { asked: string[]; missed: string[] };

/** This session's redraw settings, each unset until `/redraw` sets it: the plugin's option stands
 * until then. */
export type Redraw = {
  off?: boolean;
  maxWaitSec?: number;
  kinds?: Partial<Record<"pad" | "todo" | "doc" | "commit" | "issue", boolean>>;
};

/** What a redraw changed or left, for the agent's next prompt to tell, oldest first. */
export type Redrawn = { redrew: string[]; left: string[] };

declare module "claude-code" {
  interface PluginState {
    hunch: {
      unsaid: Unsaid;
      dream: Dream;
      named: Named;
      redraw: Redraw;
      redrawn: Redrawn;
    };
  }
}
