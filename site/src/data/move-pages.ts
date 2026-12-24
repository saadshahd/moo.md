import { HOPE_PAGES } from "./move-pages/hope";
import { HOLD_PAGES } from "./move-pages/hold";
import { HUNCH_PAGES } from "./move-pages/hunch";
import { SOUND_PAGES } from "./move-pages/sound";
import { STRUCTURE_PAGES } from "./move-pages/structure";
import { CRAFT_PAGES } from "./move-pages/craft";
import { DESIGN_PAGES } from "./move-pages/design";

/** The "How it works" and "Example" sections of each move page, keyed by doc id. */

export type Step = {
  /** At most four words. */
  label: string;
  /** A few words the label and chips leave out; `code` and **bold** spans allowed. */
  note?: string;
  /** Slugs of the moves this step runs. */
  calls?: string[];
  /** The step waits on you. */
  you?: true;
};

export type Example = {
  /** The typed command, when the case starts with one. */
  cmd?: string;
  /** What you typed after the command, or the case the move ran on. */
  input: string;
  /** What the move did. */
  did: string;
  /** Named fields of a structured result, or lines of a plain one. */
  out: { key: string; items: string[] }[] | string[];
};

export type MovePage = { steps: Step[]; example: Example };

export const MOVE_PAGES: Record<string, MovePage> = {
  ...HOPE_PAGES,
  ...HOLD_PAGES,
  ...HUNCH_PAGES,
  ...SOUND_PAGES,
  ...STRUCTURE_PAGES,
  ...CRAFT_PAGES,
  ...DESIGN_PAGES,
};
