import type { Part } from "../../../opencode/host.ts";
import { judge } from "../core/judge.ts";
import { RULE } from "../core/reach.ts";
import { snapshot } from "../core/snapshot.ts";
import { EMPTY, report, touched } from "../core/slop.ts";
import type { Judged } from "../core/slop.ts";
import type { Slop } from "../../slop.d.ts";

/** hope on opencode. reach rides every model call of a main session, so a compaction never drops
 * it. opencode shows no band, so slop's findings reach the model as text on the turn after its
 * judge finishes, as on agy. */

export const reach: Part = { name: "reach", every: [RULE] };

type Hashes = Record<string, string>;

export const slop: Part = {
  name: "slop",
  async start(turn) {
    await turn.set("baseline", await snapshot(turn.root).catch(() => ({})));
    const runs = await turn.get<Judged[]>("judged", []);
    await turn.set("judged", []);
    const { slop, texts } = report(await turn.get<Slop>("slop", EMPTY), runs);
    await turn.set("slop", slop);
    return { texts };
  },
  async end(session) {
    const [now, then, s] = await Promise.all([
      snapshot(session.root).catch((): Hashes => ({})),
      session.get<Hashes>("baseline", {}),
      session.get<Slop>("slop", EMPTY),
    ]);
    await session.set("baseline", now);
    const files = touched(now, then, s);
    if (!files.length) return;
    session.defer(async () => {
      const verdict = await judge(files, session.root, "opencode");
      const runs = await session.get<Judged[]>("judged", []);
      await session.set("judged", [...runs, { files, verdict }]);
    });
  },
};
