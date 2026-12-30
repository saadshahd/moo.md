export type Config = {
  host: string;
  port: number;
};

export function parseConfig(raw: string): Config {
  return JSON.parse(raw) as Config;
}
