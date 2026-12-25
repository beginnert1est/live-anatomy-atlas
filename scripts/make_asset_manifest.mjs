#!/usr/bin/env node
// Writes asset-manifest.json into a build: every downloadable data file (both 3D bodies and the CT scan)
// with its size and SHA-256, plus a version that changes whenever any of them does.
// The app reads it to download the files once, check them, and fetch only what changed later.
//
// Usage: node scripts/make_asset_manifest.mjs [build folder, default dist] [output file, default in that folder]
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MANIFEST_FILE = 'asset-manifest.json';
/** Folders of the build that the app downloads: the male body, the CT and the female body. The Draco decoder ships inside the app instead. */
export const ASSET_DIRS = ['models', 'ct', 'models-female'];
/** Version of this file's layout, for the app to refuse one it does not understand. */
export const FORMAT = 1;

const IGNORED = new Set(['.DS_Store', 'Thumbs.db']);

/** Paths under `root` of every file in the asset folders, with forward slashes, sorted. */
export function listAssetFiles(root, dirs = ASSET_DIRS) {
  const found = [];
  const walk = (rel) => {
    for (const entry of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) {
      if (IGNORED.has(entry.name) || entry.name.startsWith('.')) continue;
      const child = `${rel}/${entry.name}`;
      if (entry.isDirectory()) walk(child);
      else if (entry.isFile()) found.push(child);
    }
  };
  for (const dir of dirs) {
    if (!fs.existsSync(path.join(root, dir))) throw new Error(`${dir}/ is missing from ${root}`);
    walk(dir);
  }
  return found.sort();
}

function sha256(file) {
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

/** The manifest for a build folder. The same files always give the same manifest. */
export function buildAssetManifest(root, dirs = ASSET_DIRS) {
  const files = listAssetFiles(root, dirs).map((rel) => ({
    path: rel,
    size: fs.statSync(path.join(root, rel)).size,
    sha256: sha256(path.join(root, rel)),
  }));
  if (files.length === 0) throw new Error(`no asset files in ${root}`);
  // The version hashes every path, size and hash, so renaming a file changes it too
  const version = createHash('sha256')
    .update(files.map((f) => `${f.path}\t${f.size}\t${f.sha256}\n`).join(''))
    .digest('hex')
    .slice(0, 16);
  const totalSize = files.reduce((sum, f) => sum + f.size, 0);
  return { format: FORMAT, version, totalSize, files };
}

/** Writes the manifest of `root`, by default into `root` itself. */
export function writeAssetManifest(root, outFile = path.join(root, MANIFEST_FILE)) {
  const manifest = buildAssetManifest(root);
  fs.writeFileSync(outFile, `${JSON.stringify(manifest, null, 1)}\n`);
  return manifest;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(process.argv[2] ?? 'dist');
  try {
    const out = process.argv[3] ? path.resolve(process.argv[3]) : undefined;
    const m = writeAssetManifest(root, out);
    console.log(
      `${out ? path.relative(process.cwd(), out) : MANIFEST_FILE}: ${m.files.length} files, ${(m.totalSize / 1e6).toFixed(1)} MB, version ${m.version}`
    );
  } catch (error) {
    console.error(`make_asset_manifest FAILED: ${error.message}`);
    process.exit(1);
  }
}
