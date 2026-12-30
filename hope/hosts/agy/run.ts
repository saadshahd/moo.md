import { run } from "./io.ts";
import { memory } from "./memory.ts";
import { reach } from "./reach.ts";
import { after, before } from "./slop.ts";

await run({
  PreInvocation: { reach, memory, slop: before },
  Stop: { slop: after },
});
