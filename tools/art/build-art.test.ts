import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ART_FILES,
  CALLING_PORTRAITS,
  FEATURE_TOKENS,
  RACE_TOKENS,
  THEME_TOKENS,
} from '../../packages/contracts/src/art.ts';
import { describe, expect, it } from 'vitest';
import { assertAllowedArtPath } from './build-art.ts';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

describe('WO-050 art pipeline rules', () => {
  it('rejects Clocks/ folder and Wicked Ones logo paths', () => {
    expect(() => assertAllowedArtPath('Clocks/4-clock.png')).toThrow();
    expect(() => assertAllowedArtPath('Logos/Wicked Ones Logo.png')).toThrow();
    expect(() => assertAllowedArtPath('Undead Awakening/lich.png')).toThrow();
    expect(() => assertAllowedArtPath('Dungeon Tokens/lock - tier 1.png')).not.toThrow();
  });

  it('manifest contains only allowed CC0 paths', async () => {
    const raw = await fs.readFile(path.join(rootDir, 'tools/art/manifest.json'), 'utf8');
    const manifest = JSON.parse(raw) as { files: Array<{ repo_path: string; file: string }> };
    expect(manifest.files.length).toBeGreaterThan(80);
    for (const entry of manifest.files) {
      expect(() => assertAllowedArtPath(entry.repo_path)).not.toThrow();
    }
  });

  it('keeps generated ART_FILES and typed registries in sync with manifest.json and public/art', async () => {
    const raw = await fs.readFile(path.join(rootDir, 'tools/art/manifest.json'), 'utf8');
    const manifest = JSON.parse(raw) as { files: Array<{ file: string }> };
    const manifestFiles = [...new Set(manifest.files.map((f) => f.file))].sort();
    expect([...ART_FILES]).toEqual(manifestFiles);

    const artDir = path.join(rootDir, 'apps/web/public/art');
    const registryFiles = [
      ...Object.values(CALLING_PORTRAITS),
      ...Object.values(RACE_TOKENS),
      ...Object.values(FEATURE_TOKENS),
      ...Object.values(THEME_TOKENS).flat(),
    ];

    for (const file of new Set([...ART_FILES, ...registryFiles])) {
      await expect(fs.access(path.join(artDir, file))).resolves.toBeUndefined();
      const webp = file.replace(/\.(png|jpg|jpeg)$/i, '.webp');
      await expect(fs.access(path.join(artDir, webp))).resolves.toBeUndefined();
    }
  });
});
