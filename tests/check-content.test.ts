import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
// @ts-expect-error módulo .mjs sin tipos
import { checkContent } from '../scripts/check-content.mjs';

const book = JSON.parse(readFileSync('public/content/book.json', 'utf8'));
const realScenes = JSON.parse(readFileSync('public/content/scenes.json', 'utf8'));
const sectionId: string = book.sections[0].id;

function part(id: string, n: number) {
  return { n, id, name: id, explode: [0, 0, 0], card: 'c', tech: 't' };
}
function scene(over: Record<string, unknown> = {}) {
  return {
    id: 'M-01',
    section: sectionId,
    title: 'T',
    figure: { number: 1, svg: 'figures/no-hay.svg', caption: 'c' },
    instruction: 'i',
    timeScale: 't',
    description: 'd',
    modes: [
      { id: 'a', label: 'A', default: true },
      { id: 'b', label: 'B' },
    ],
    parts: [part('uno', 1), part('dos', 2)],
    flows: [],
    priority: 'MVP',
    ...over,
  };
}
const run = (s: unknown): string[] => checkContent({ book, scenes: { scenes: [s] } });
const only = (errs: string[], needle: string) => errs.filter((e) => e.includes(needle));

describe('checkContent', () => {
  test('sección inexistente', () => {
    expect(only(run(scene({ section: 'no-existe' })), 'no-existe').length).toBeGreaterThan(0);
  });
  test('id repetido', () => {
    expect(only(run(scene({ parts: [part('uno', 1), part('uno', 2)] })), 'id «uno»').length).toBeGreaterThan(0);
  });
  test('n repetido', () => {
    expect(only(run(scene({ parts: [part('uno', 1), part('dos', 1)] })), 'n=1').length).toBeGreaterThan(0);
  });
  test('figura inexistente', () => {
    expect(only(run(scene()), 'figures/no-hay.svg').length).toBeGreaterThan(0);
  });
  test('flujo con modo inexistente', () => {
    const flows = [{ id: 'f', curve: [], modes: ['zzz'], color: 'ink-blue' }];
    expect(only(run(scene({ flows })), 'zzz').length).toBeGreaterThan(0);
  });
  test('value fuera de rango o sin param', () => {
    const param = { id: 'p', label: 'P', min: 0, max: 1, step: 0.1, default: 0.5 };
    const modes = (v: number) => [{ id: 'a', label: 'A', value: v }];
    expect(only(run(scene({ param, modes: modes(2) })), 'value').length).toBeGreaterThan(0);
    expect(only(run(scene({ param, modes: modes(0.5) })), 'value')).toEqual([]);
    expect(only(run(scene({ modes: modes(0.5) })), 'value').length).toBeGreaterThan(0);
  });
  test('el libro mínimo real no tiene errores', () => {
    expect(checkContent({ book, scenes: realScenes })).toEqual([]);
  });
});
