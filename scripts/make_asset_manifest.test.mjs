import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { MANIFEST_FILE, buildAssetManifest, listAssetFiles } from './make_asset_manifest.mjs';

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), 'make_asset_manifest.mjs');
let dist;

function put(rel, content) {
  const file = path.join(dist, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}
const sha = (s) => createHash('sha256').update(s).digest('hex');

beforeEach(() => {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'asset-manifest-'));
  put('index.html', '<html>');
  put('assets/index-abc.js', 'code');
  put('draco/draco_decoder.wasm', 'decoder');
  put('models/body-rest/bones.glb', 'bones');
  put('models/upper-limb-left/nerves.glb', 'nerves!');
  put('ct/depict-044/meta.json', '{}');
  put('ct/depict-044/.DS_Store', 'junk');
  put('models-female/body-rest/bones.glb', 'her bones');
  put('models-female/SOURCES.md', 'sources');
});
afterEach(() => fs.rmSync(dist, { recursive: true, force: true }));

it('lists only both bodies and the CT, sorted, without hidden files', () => {
  expect(listAssetFiles(dist)).toEqual([
    'ct/depict-044/meta.json',
    'models-female/SOURCES.md',
    'models-female/body-rest/bones.glb',
    'models/body-rest/bones.glb',
    'models/upper-limb-left/nerves.glb',
  ]);
});

it('gives each file its size and SHA-256', () => {
  const m = buildAssetManifest(dist);
  expect(m.format).toBe(1);
  expect(m.files).toContainEqual({ path: 'models/body-rest/bones.glb', size: 5, sha256: sha('bones') });
  expect(m.files).toContainEqual({ path: 'models/upper-limb-left/nerves.glb', size: 7, sha256: sha('nerves!') });
  expect(m.totalSize).toBe(2 + 5 + 7 + 9 + 7);
});

it('keeps the version while nothing changes and changes it when any file does', () => {
  const first = buildAssetManifest(dist).version;
  expect(first).toMatch(/^[0-9a-f]{16}$/);
  expect(buildAssetManifest(dist).version).toBe(first);
  put('models/body-rest/bones.glb', 'bones2');
  const second = buildAssetManifest(dist).version;
  expect(second).not.toBe(first);
  fs.renameSync(path.join(dist, 'models/body-rest/bones.glb'), path.join(dist, 'models/body-rest/bone.glb'));
  expect(buildAssetManifest(dist).version).not.toBe(second);
});

it('is not changed by files outside the asset folders', () => {
  const before = buildAssetManifest(dist).version;
  put('assets/index-def.js', 'new code');
  expect(buildAssetManifest(dist).version).toBe(before);
});

it('writes asset-manifest.json from the command line', () => {
  const run = spawnSync(process.execPath, [script, dist], { encoding: 'utf8' });
  expect(run.status).toBe(0);
  expect(run.stdout).toContain('5 files');
  const written = JSON.parse(fs.readFileSync(path.join(dist, MANIFEST_FILE), 'utf8'));
  expect(written).toEqual(buildAssetManifest(dist));
});

it('fails when the female body is missing', () => {
  fs.rmSync(path.join(dist, 'models-female'), { recursive: true });
  const run = spawnSync(process.execPath, [script, dist], { encoding: 'utf8' });
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('models-female/ is missing');
});

it('fails when an asset folder is missing', () => {
  fs.rmSync(path.join(dist, 'ct'), { recursive: true });
  const run = spawnSync(process.execPath, [script, dist], { encoding: 'utf8' });
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('ct/ is missing');
});
