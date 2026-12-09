import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';

type B = { t: string; kind?: string; lines?: string[] };

test('notas Intuición/Ojo/Hoy/Nota y bloque ecuacion', () => {
  const out = join(mkdtempSync(join(tmpdir(), 'libro-')), 'book.json');
  execFileSync('node', ['scripts/build-book.mjs', 'tests/fixtures/notas.md', out], { stdio: 'pipe' });
  const book = JSON.parse(readFileSync(out, 'utf8'));
  const blocks = book.pages
    .filter((p: { section: string | null }) => p.section === 'notas-prueba')
    .flatMap((p: { blocks: B[] }) => p.blocks) as B[];
  const notes = blocks.filter((b) => b.t === 'note');
  expect(notes.map((b) => b.kind)).toEqual(['intuicion', 'ojo', 'hoy', 'nota']);
  const eq = blocks.find((b) => b.t === 'eq');
  expect(eq).toEqual({ t: 'eq', lines: ['ŷ = w · x + b', 'error = ŷ − y'] });
  expect(blocks.indexOf(eq!)).toBeGreaterThan(blocks.lastIndexOf(notes[3]));
});
