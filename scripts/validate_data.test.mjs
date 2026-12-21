import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, expect, it } from 'vitest';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOWER_LIMB = 'src/data/structures/lower-limb-structures.json';
const MANIFEST = 'src/data/generated/body-manifest.json';
let copy;

beforeEach(() => {
  copy = fs.mkdtempSync(path.join(os.tmpdir(), 'anatomy-data-'));
  fs.cpSync(path.join(repo, 'src/data'), path.join(copy, 'src/data'), { recursive: true });
});
afterEach(() => fs.rmSync(copy, { recursive: true, force: true }));

function change(file, edit) {
  const target = path.join(copy, file);
  const data = JSON.parse(fs.readFileSync(target, 'utf8'));
  edit(data);
  fs.writeFileSync(target, JSON.stringify(data));
}
const check = () =>
  spawnSync(process.execPath, [path.join(repo, 'scripts/validate_data.mjs'), copy], { encoding: 'utf8' });

it('accepts the real data', () => {
  const run = check();
  expect(run.stderr).not.toContain('FAILED');
  expect(run.status).toBe(0);
});

it('rejects a record with a misspelled region', () => {
  change(LOWER_LIMB, (records) => (records.find((r) => r.id === 'patella').region = 'lower-limb'));
  const run = check();
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('"patella" (lower-limb-structures.json) has unknown region "lower-limb"');
});

it('rejects a model part with a misspelled region', () => {
  change(MANIFEST, (m) => m.structures.find((s) => s.originalName === 'Patella.l').regions.push('left-nee'));
  const run = check();
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('"Patella.l" has unknown region "left-nee"');
});

it('rejects a right-side part without its region tag', () => {
  change(MANIFEST, (m) => {
    const part = m.structures.find((s) => s.originalName === 'Patella.r');
    part.regions = part.regions.filter((r) => r !== 'right-knee');
  });
  const run = check();
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('"Patella.r" does not match its left twin');
});

it('rejects a part whose side is missing', () => {
  change(MANIFEST, (m) => (m.structures.find((s) => s.originalName === 'Cochlear nerve').side = 'midline'));
  const run = check();
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('"Cochlear nerve" has a left or right twin but no side');
});
