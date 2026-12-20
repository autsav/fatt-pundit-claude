import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DONT_CLAIM } from '../../src/data/story';

const SRC = fileURLToPath(new URL('../../src', import.meta.url));
const BANNED = [
  /Tangra, (its|Calcutta's) Chinatown/,
  /where Indo-Chinese food is born/,
  /All meals in Tangra start with these/,
  /Indo-Chinese food is born/,
];

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return name === 'assets' ? [] : walk(full);
    return [full];
  });

// story.ts holds DONT_CLAIM itself; its regex source would match, so that block is skipped.
const copyOf = (file: string) => {
  const text = readFileSync(file, 'utf8');
  return file.replace(/\\/g, '/').endsWith('/data/story.ts') ? text.replace(/export const DONT_CLAIM[\s\S]*?\n\];/, '') : text;
};

describe('site copy states the same facts', () => {
  it("no banned phrase or don't-claim phrase anywhere in src/ (outside assets/)", () => {
    const hits: string[] = [];
    for (const file of walk(SRC)) {
      const text = copyOf(file);
      for (const re of [...BANNED, ...DONT_CLAIM]) {
        if (re.test(text)) hits.push(`${relative(SRC, file)}: ${re}`);
      }
    }
    expect(hits).toEqual([]);
  });
});
