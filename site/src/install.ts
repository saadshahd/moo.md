import script from "../public/install.sh?raw";

/** Every install command the site shows, built from the policy values at the
 * top of public/install.sh, so a page never names a plugin source, an output
 * style or a flag the script does not use. A value the script drops fails the
 * build. tools/check-install.sh reads INSTALL_LINE from this file. */
const value = (name: string) => {
  const found = script.match(new RegExp(`^${name}="(.*)"$`, "m"))?.[1];
  if (found === undefined) throw new Error(`public/install.sh sets no ${name}`);
  return found;
};
const MARKETPLACE_SOURCE = value("MARKETPLACE_SOURCE");
const REPO_URL = `https://github.com/${MARKETPLACE_SOURCE}`;
const MARKETPLACE_NAME = value("MARKETPLACE_NAME");
const MARKETPLACE_REF = value("MARKETPLACE_REF");
const RELEASE_URL = `${REPO_URL}/releases/download`;
/** One plugin's release pin: its version and the sha256 of its archive. */
const pin = (plugin: string) => {
  const [, version, sha256] = script
    .match(/^PINS="([^"]*)"/m)![1]
    .split("\n")
    .map((line) => line.split(" "))
    .find(([name]) => name === plugin)!;
  return { version, sha256 };
};
const archiveName = (plugin: string) => `${plugin}-${pin(plugin).version}.tar`;
const OUTPUT_STYLE = value("OUTPUT_STYLE");
const SKILLS_CLI = value("SKILLS_CLI");
const SKILLS_AGENT = value("SKILLS_AGENT");

export const INSTALL_LINE = "curl -fsSL https://roundup.sh/moo | sh";
export const UNINSTALL_LINE = `${INSTALL_LINE} -s -- --uninstall`;
export const INSTALL_SCRIPT_URL = INSTALL_LINE.split(" ").find((word) =>
  word.startsWith("https://"),
)!;
export const FIRST_COMMAND = "/hope:compose <your seed>";
export const RELOAD_PLUGINS = "/reload-plugins";

/** A skill's instructions file on GitHub. */
export const skillSourceUrl = (plugin: string, skill: string) =>
  `${REPO_URL}/blob/main/${plugin}/skills/${skill}/SKILL.md`;

/** The plugins the one line installs. */
export const CORE_PACK = value("CORE_PACK").split(" ");
/** The one line for another pack or plugin, beside what is already installed. */
export const packLine = (pack: string) => `${INSTALL_LINE} -s -- --plugins ${pack}`;

export const MARKETPLACE_ADD = `claude plugin marketplace add ${MARKETPLACE_SOURCE}#${MARKETPLACE_REF}`;
export const MARKETPLACE_UPDATE = `claude plugin marketplace update ${MARKETPLACE_NAME}`;
export const pluginInstallFromMarketplace = (plugin: string) =>
  `claude plugin install ${plugin}@${MARKETPLACE_NAME} --scope user`;
/** A plugin's release archive, installed only if its sha256 matches the pin. */
export const verifiedPluginInstall = (plugin: string) =>
  [
    `curl -fsSL ${RELEASE_URL}/${plugin}@${pin(plugin).version}/${archiveName(plugin)} -o ${archiveName(plugin)}`,
    `echo "${pin(plugin).sha256}  ${archiveName(plugin)}" | shasum -a 256 --check`,
    `tar -xf ${archiveName(plugin)}`,
    `agy plugin install ./${plugin}`,
  ].join("\n");
const CODEX_MARKETPLACE_NAME = value("CODEX_MARKETPLACE_NAME");
export const CODEX_MARKETPLACE_ADD = `codex plugin marketplace add ${MARKETPLACE_SOURCE} --ref ${MARKETPLACE_REF}`;
export const CODEX_MARKETPLACE_UPGRADE = `codex plugin marketplace upgrade ${CODEX_MARKETPLACE_NAME}`;
export const codexPluginInstall = (plugin: string) =>
  `codex plugin add ${plugin}@${CODEX_MARKETPLACE_NAME}`;
export const CODEX_SKILL_DESCRIPTIONS =
  "codex features disable omit_skill_descriptions";
/** opencode loads the whole repo as one plugin. */
export const OPENCODE_PLUGIN_ADD = `opencode plugin add 'github:${MARKETPLACE_SOURCE}#${MARKETPLACE_REF}'`;
export const pluginUpdate = (plugin: string) =>
  `claude plugin update ${plugin}@${MARKETPLACE_NAME}`;

export const OUTPUT_STYLE_SETTING = `"outputStyle": "${OUTPUT_STYLE}"`;
/** The marketplace's source, pinned to the release commit. */
export const MARKETPLACE_PIN_SETTING = `"extraKnownMarketplaces": { "${MARKETPLACE_NAME}": { "source": { "source": "github", "repo": "${MARKETPLACE_SOURCE}", "ref": "${MARKETPLACE_REF}" } } }`;
export const OUTPUT_STYLE_COMMAND = `/output-style ${OUTPUT_STYLE}`;

/** One plugin's skills as files in the shared .agents folder, which Claude
 * Code does not read. */
export const skillFiles = (plugin: string) =>
  `npx --yes ${SKILLS_CLI} add ./${plugin} --global --agent ${SKILLS_AGENT} --skill '*' --yes`;
/** The picker: the reader chooses the skills and the agent. */
export const SKILL_PICKER = `npx ${SKILLS_CLI} add ${MARKETPLACE_SOURCE}`;
