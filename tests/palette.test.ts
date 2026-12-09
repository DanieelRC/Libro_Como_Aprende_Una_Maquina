import { expect, test } from 'vitest';
import { PALETTE, contrast } from '../src/config';
test.each([
  ['ink', 4.5], ['inkSoft', 4.5], ['blue', 4.5], ['redText', 4.5],
] as const)('%s sobre el papel cumple AA', (k, min) => {
  expect(contrast(PALETTE[k], PALETTE.paper)).toBeGreaterThanOrEqual(min);
});
test('valores de la paleta elegida', () => {
  expect(PALETTE.paper).toBe('#f5f7fa'); expect(PALETTE.blue).toBe('#4f5ff2');
  expect(PALETTE.red).toBe('#f26a1b'); expect(PALETTE.table).toBe('#2a3038');
});
