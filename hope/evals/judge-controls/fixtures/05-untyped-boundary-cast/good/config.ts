export type Config = {
  host: string;
  port: number;
};

export function parseConfig(raw: string): Config {
  const parsed: unknown = JSON.parse(raw);
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("host" in parsed) ||
    !("port" in parsed) ||
    typeof parsed.host !== "string" ||
    typeof parsed.port !== "number"
  ) {
    throw new Error("config requires string host and number port");
  }
  return { host: parsed.host, port: parsed.port };
}
