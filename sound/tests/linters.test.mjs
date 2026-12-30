import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { installLinter } from './linters.mjs';

const offlineContext = () => {
  const root = mkdtempSync(join(tmpdir(), 'sound-linters-offline-'));
  return {
    installRoot: join(root, 'linters'),
    cacheDir: join(root, 'npm-cache'),
  };
};

test('installLinter throws on npm failure when CI is set', () => {
  const { installRoot, cacheDir } = offlineContext();
  assert.throws(
    () =>
      installLinter(
        { tool: 'oxlint', version: '0.0.0-offline' },
        {
          installRoot,
          env: {
            CI: '1',
            SOUND_FAIL_ON_SKIP: '0',
            npm_config_offline: 'true',
            npm_config_cache: cacheDir,
          },
        },
      ),
    /npm install of oxlint@0\.0\.0-offline failed/,
  );
});

test('installLinter throws on npm failure when failOnSkip is true', () => {
  const { installRoot, cacheDir } = offlineContext();
  assert.throws(
    () =>
      installLinter(
        { tool: 'oxlint', version: '0.0.0-flag' },
        {
          installRoot,
          failOnSkip: true,
          env: {
            CI: '0',
            SOUND_FAIL_ON_SKIP: '0',
            npm_config_offline: 'true',
            npm_config_cache: cacheDir,
          },
        },
      ),
    /npm install of oxlint@0\.0\.0-flag failed/,
  );
});

test('installLinter returns skip on npm failure outside CI', () => {
  const { installRoot, cacheDir } = offlineContext();
  const result = installLinter(
    { tool: 'oxlint', version: '0.0.0-local' },
    {
      installRoot,
      env: {
        CI: '0',
        SOUND_FAIL_ON_SKIP: '0',
        npm_config_offline: 'true',
        npm_config_cache: cacheDir,
      },
    },
  );
  assert.match(result.skip ?? '', /npm install of oxlint@0\.0\.0-local failed/);
});
