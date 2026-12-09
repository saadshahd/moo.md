import { run } from "./io.ts";
import { after as namedAfter, before as namedBefore } from "./named.ts";
import { after as tendAfter, before as tendBefore } from "./tend.ts";
import { after as unsaidAfter, before as unsaidBefore } from "./unsaid.ts";

await run({
  PreInvocation: {
    tend: tendBefore,
    named: namedBefore,
    unsaid: unsaidBefore,
  },
  Stop: {
    tend: tendAfter,
    named: namedAfter,
    unsaid: unsaidAfter,
  },
});
