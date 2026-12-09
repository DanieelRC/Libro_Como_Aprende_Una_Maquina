import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

test('las claves de localStorage usan el prefijo libro-ia:', () => {
  const src = readFileSync('src/router/Storage.ts', 'utf8');
  expect(src).not.toMatch(/libro-motor:/);
  expect(src).toMatch(/'libro-ia:last-page'/);
  expect(src).toMatch(/'libro-ia:settings'/);
});
