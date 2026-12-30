import type { Plugin, Skill } from "@opencode/plugin";
import { isSdkSkipped } from "../hope/hosts/core/hook-io.ts";

/** One message of a session, as the user or the model said it. */
export type Said = { role: "user" | "assistant"; text: string };

/** A main session, as one part of a plugin sees it. State lives in the plugin's storage, under the
 * part and the session. `update` writes what `change` makes of a key's value and gives the value it
 * replaced; updates to one key run one at a time, so a deferred write never loses another. `ask`
 * puts one prompt to the session's model, with no tools and no history, and gives its answer, or
 * nothing when it did not answer within two minutes. `defer` runs work past the hook, so the turn is
 * not held; its failure shows on the next turn. */
export type Session = {
  id: string;
  root: string;
  ask(prompt: string): Promise<string | undefined>;
  said(): Promise<Said[]>;
  get<T>(key: string, empty: T): Promise<T>;
  set(key: string, value: unknown): Promise<void>;
  update<T>(key: string, empty: T, change: (value: T) => T): Promise<T>;
  defer(work: () => Promise<void>): void;
};

/** A session at a turn's start, with the prompt the user sent and every skill id that loads. */
export type Turn = Session & { prompt: string; skills(): Promise<string[]> };

/** A plugin part: texts the model reads on every call, what a turn's start adds to that turn's
 * calls (texts, and skills it loads), and work at a turn's end. `skipInSdk` leaves the part out of a
 * session the SDK runs. */
export type Part = {
  name: string;
  skipInSdk?: true;
  every?: string[];
  start?: (turn: Turn) => Promise<{ texts?: string[]; skills?: string[] }>;
  end?: (session: Session) => Promise<void>;
};

/** Set in a judge's own run, so its session is inert. */
const JUDGING = "HOPE_JUDGING";

type Message =
  | { type: "user"; text: string }
  | { type: "assistant"; content: readonly { type: string; text?: string }[] }
  | { type: string };

/** A session's messages as the user and the model said them; tool and reasoning parts drop out. */
export const said = (messages: readonly Message[]): Said[] =>
  messages.flatMap((m): Said[] => {
    if (m.type === "user" && "text" in m)
      return [{ role: "user", text: m.text }];
    if (m.type !== "assistant" || !("content" in m)) return [];
    const text = m.content
      .flatMap((p) => (p.type === "text" && p.text ? [p.text] : []))
      .join("\n");
    return text ? [{ role: "assistant", text }] : [];
  });

const ANY = "*";
const ASK_TIMEOUT_MS = 120_000;

const failure = (name: string, err: unknown) =>
  `moo ${name} hook failed, so it is off for this event: ${err instanceof Error ? err.message : String(err)}`;

/** Runs the parts in every main session: a subagent's session gets none of them. A hook fails
 * open: a part that throws costs only its own share, and its failure shows the model once. A
 * failure outside any session shows in the next turn. */
export async function serve(
  ctx: Plugin.Context,
  parts: Part[],
): Promise<() => void> {
  if (process.env[JUDGING]) return () => {};
  const active = parts.filter((part) => !(part.skipInSdk && isSdkSkipped()));
  const mains = new Map<string, Promise<boolean>>();
  const turns = new Map<string, string[]>();
  const notices = new Map<string, string[]>();
  const shown = new Set<string>();
  const writes = new Map<string, Promise<unknown>>();

  const isMain = (id: string) => {
    if (!mains.has(id))
      mains.set(
        id,
        ctx.session.get({ sessionID: id }).then(
          (s) => !s.parentID,
          (err) => {
            mains.delete(id);
            notice(id, failure("session lookup", err));
            return false;
          },
        ),
      );
    return mains.get(id)!;
  };
  const notice = (id: string, text: string) => {
    if (shown.has(text)) return;
    shown.add(text);
    notices.set(id, [...(notices.get(id) ?? []), text]);
  };
  const session = async (id: string, part: string): Promise<Session> => {
    const info = await ctx.session.get({ sessionID: id });
    const key = (k: string) => `${part}/${id}/${k}`;
    const get = async <T>(k: string, empty: T) =>
      ((await ctx.storage.get(key(k))) as T | undefined) ?? empty;
    return {
      id,
      root: info.location.directory,
      ask: (prompt) =>
        ctx.experimental.generate
          .text(
            {
              prompt,
              model: info.model && {
                providerID: info.model.providerID,
                id: info.model.id,
              },
            },
            { signal: AbortSignal.timeout(ASK_TIMEOUT_MS) },
          )
          .then(
            (r) => r.text,
            () => undefined,
          ),
      said: async () => said(await ctx.session.context({ sessionID: id })),
      get,
      set: (k, v) => ctx.storage.set(key(k), v as never),
      update: (k, empty, change) => {
        const next = (writes.get(key(k)) ?? Promise.resolve()).then(
          async () => {
            const old = await get(k, empty);
            await ctx.storage.set(key(k), change(old) as never);
            return old;
          },
        );
        const tail = next.catch(() => {});
        writes.set(key(k), tail);
        void tail.then(() => {
          if (writes.get(key(k)) === tail) writes.delete(key(k));
        });
        return next;
      },
      defer: (work) =>
        void work().catch((err) => notice(id, failure(part, err))),
    };
  };

  await ctx.session.hook("prompt", async (event) => {
    if (!(await isMain(event.sessionID))) return;
    const id = event.sessionID;
    const started = active.filter((p) => p.start);
    const results = await Promise.allSettled(
      started.map(async (p) =>
        p.start!({
          ...(await session(id, p.name)),
          prompt: event.prompt.text,
          skills: async () =>
            (await ctx.skill.list()).data.map((s) => s.id as string),
        }),
      ),
    );
    const texts = results.flatMap((r, i) => {
      if (r.status === "fulfilled") return r.value.texts ?? [];
      notice(id, failure(started[i]!.name, r.reason));
      return [];
    });
    const loaded = new Set<string>(
      (event.prompt.skills ?? []).map((s) => s.id),
    );
    const skills = results.flatMap((r) =>
      r.status === "fulfilled" ? (r.value.skills ?? []) : [],
    );
    event.prompt.skills = [
      ...(event.prompt.skills ?? []),
      ...[...new Set(skills)]
        .filter((s) => !loaded.has(s))
        .map((s) => ({ id: s as Skill.ID })),
    ];
    turns.set(id, [
      ...(notices.get(ANY) ?? []),
      ...(notices.get(id) ?? []),
      ...texts,
    ]);
    notices.delete(id);
    notices.delete(ANY);
  });

  await ctx.session.hook("context", async (event) => {
    if (!(await isMain(event.sessionID))) return;
    for (const text of [
      ...active.flatMap((p) => p.every ?? []),
      ...(turns.get(event.sessionID) ?? []),
    ])
      event.system.push({ type: "text", text });
  });

  const stop = new AbortController();
  void (async () => {
    for await (const event of ctx.event.subscribe({
      types: [
        "session.execution.succeeded",
        "session.execution.failed",
        "session.execution.interrupted",
      ],
      signal: stop.signal,
    })) {
      const id = event.data.sessionID;
      if (!(await isMain(id))) continue;
      const ended = active.filter((p) => p.end);
      const results = await Promise.allSettled(
        ended.map(async (p) => p.end!(await session(id, p.name))),
      );
      results.forEach((r, i) => {
        if (r.status === "rejected")
          notice(id, failure(ended[i]!.name, r.reason));
      });
    }
  })().catch((err) => notice(ANY, failure("turn end", err)));
  return () => stop.abort();
}
