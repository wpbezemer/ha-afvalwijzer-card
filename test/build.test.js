// @vitest-environment node
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { expect, test } from 'vitest';
import { buildOptions } from '../build.js';

test('afvalwijzer-card.js is built from the current source (run `npm run build`)', async () => {
  const { outputFiles } = await build({ ...buildOptions, write: false });
  const committed = await readFile(new URL('../afvalwijzer-card.js', import.meta.url), 'utf8');
  expect(outputFiles[0].text === committed).toBe(true);
});
