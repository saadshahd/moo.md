import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { tools } from '../lint/tools.mjs';

export const matrix = [
  { tool: 'eslint', version: tools.eslint.floor },
  { tool: 'eslint', version: '9' },
  { tool: 'eslint', version: '10' },
  { tool: 'oxlint', version: tools.oxlint.floor },
  { tool: 'oxlint', version: 'latest' },
];

const packagesFor = ({ tool, version }) =>
  tool === 'eslint' ? [`eslint@${version}`, '@typescript-eslint/parser@8', 'typescript@5'] : [`oxlint@${version}`];

const isTruthy = (value) => Boolean(value) && value !== '0' && value !== 'false';

const shouldFailOnSkip = (options, env) =>
  Boolean(options?.failOnSkip) || isTruthy(env.CI) || isTruthy(env.SOUND_FAIL_ON_SKIP);

const failedInstalls = new Map();

export const installLinter = (linter, options = {}) => {
  const env = options.env ? { ...process.env, ...options.env } : process.env;
  const installRoot = options.installRoot ?? join(tmpdir(), 'sound-linters');
  const directory = join(installRoot, `${linter.tool}-${linter.version}`);
  const bin = join(directory, 'node_modules/.bin', linter.tool);
  const parserPath = join(directory, 'node_modules/@typescript-eslint/parser/dist/index.js');
  if (!existsSync(bin)) {
    let failure = failedInstalls.get(directory);
    if (!failure) {
      mkdirSync(directory, { recursive: true });
      writeFileSync(join(directory, 'package.json'), '{"private":true}');
      const install = spawnSync('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error', ...packagesFor(linter)], {
        cwd: directory,
        encoding: 'utf8',
        env,
      });
      if (install.status !== 0) {
        const detail = install.stderr?.trim() || install.error?.message || `exit status ${install.status}`;
        failure = `npm install of ${linter.tool}@${linter.version} failed: ${detail}`;
        failedInstalls.set(directory, failure);
      }
    }
    if (failure) {
      if (shouldFailOnSkip(options, env)) throw new Error(failure);
      return { skip: failure };
    }
  }
  return { bin, parserPath: linter.tool === 'eslint' ? parserPath : undefined };
};
