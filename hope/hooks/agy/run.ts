import { run } from "./io.ts";
import { reach } from "./reach.ts";
import { after, before } from "./slop.ts";

await run({
  PreInvocation: { reach, slop: before },
  Stop: { slop: after },
});
