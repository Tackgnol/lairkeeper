import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

interface ArtManifestEntry {
  file: string;
  repo_path: string;
  width: number;
  height: number;
  crop?: [number, number, number, number];
}

interface ArtManifest {
  repo: string;
  commit: string;
  target_dir: string;
  files: ArtManifestEntry[];
}

const FORBIDDEN_PATH_PATTERNS = [/(^|[/\\])clocks[/\\]/i, /wicked\s*ones\s*logo/i, /wfto/i, /undead/i];

/** Validate that a manifest repo path obeys CC0 and trademark exclusions. */
export function assertAllowedArtPath(repoPath: string): void {
  for (const pattern of FORBIDDEN_PATH_PATTERNS) {
    if (pattern.test(repoPath)) {
      throw new Error(`Forbidden art source path: ${repoPath}`);
    }
  }
}

/** Generate a typed TypeScript union module of all manifest filenames so art references cannot drift. */
export async function generateArtManifestModule(
  manifestPath: string,
  outModulePath: string
): Promise<number> {
  const raw = await fs.readFile(manifestPath, 'utf8');
  const manifest = JSON.parse(raw) as ArtManifest;
  const files = [...new Set(manifest.files.map((entry) => entry.file))].sort();
  const lines = [
    '// Auto-generated from tools/art/manifest.json by tools/art/build-art.ts. Do not edit by hand.',
    'export const ART_FILES = [',
    ...files.map((file) => `  '${file}',`),
    '] as const;',
    '',
    'export type ArtFile = (typeof ART_FILES)[number];',
    '',
  ];
  await fs.mkdir(path.dirname(outModulePath), { recursive: true });
  await fs.writeFile(outModulePath, lines.join('\n'), 'utf8');
  return files.length;
}

/** Build deterministic WebP and PNG/JPG assets from the CC0 Wicked Ones repository. */
export async function buildArtAssets(options: {
  manifestPath: string;
  outDir: string;
  repoDir: string;
}): Promise<{ written: number; missing: string[] }> {
  const raw = await fs.readFile(options.manifestPath, 'utf8');
  const manifest = JSON.parse(raw) as ArtManifest;

  try {
    await fs.access(options.repoDir);
  } catch {
    await fs.mkdir(path.dirname(options.repoDir), { recursive: true });
    execFileSync('git', ['clone', '--depth', '1', manifest.repo, options.repoDir], {
      stdio: 'inherit',
    });
  }

  await fs.mkdir(options.outDir, { recursive: true });

  const missing: string[] = [];
  let written = 0;

  for (const entry of manifest.files) {
    assertAllowedArtPath(entry.repo_path);
    const srcPath = path.join(options.repoDir, entry.repo_path);
    try {
      await fs.access(srcPath);
    } catch {
      missing.push(entry.repo_path);
      continue;
    }

    let pipeline = sharp(srcPath);
    if (entry.crop) {
      const [left, top, right, bottom] = entry.crop;
      pipeline = pipeline.extract({
        left,
        top,
        width: right - left,
        height: bottom - top,
      });
    }
    pipeline = pipeline.resize(entry.width, entry.height, { fit: 'fill' });

    const outOriginal = path.join(options.outDir, entry.file);
    const ext = path.extname(entry.file).toLowerCase();
    const baseName = entry.file.slice(0, -ext.length);
    const outWebp = path.join(options.outDir, `${baseName}.webp`);

    if (ext === '.jpg' || ext === '.jpeg') {
      await pipeline.clone().jpeg({ quality: 78, mozjpeg: true }).toFile(outOriginal);
      await pipeline.clone().webp({ quality: 78 }).toFile(outWebp);
    } else {
      await pipeline.clone().png({ compressionLevel: 9 }).toFile(outOriginal);
      await pipeline.clone().webp({ quality: 82, alphaQuality: 90 }).toFile(outWebp);
    }
    written += 1;
  }

  return { written, missing };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const repoArg = process.argv[2];
  const repoDir = repoArg ? path.resolve(repoArg) : path.join(rootDir, '.cache/WickedOnes');
  const manifestPath = path.join(rootDir, 'tools/art/manifest.json');
  const outDir = path.join(rootDir, 'apps/web/public/art');
  const generatedModulePath = path.join(rootDir, 'packages/contracts/src/art-manifest.generated.ts');

  if (process.argv.includes('--manifest-only')) {
    generateArtManifestModule(manifestPath, generatedModulePath)
      .then((count) => {
        console.log(`Generated typed ArtFile union (${count} assets) at ${generatedModulePath}`);
      })
      .catch((err) => {
        console.error(err);
        process.exit(1);
      });
  } else {
    buildArtAssets({ manifestPath, outDir, repoDir })
      .then(async ({ written, missing }) => {
        await generateArtManifestModule(manifestPath, generatedModulePath);
        console.log(`Processed ${written} art assets into ${outDir}`);
        if (missing.length > 0) {
          console.error(`Missing ${missing.length} source files:\n${missing.join('\n')}`);
          process.exit(1);
        }
      })
      .catch((err) => {
        console.error(err);
        process.exit(1);
      });
  }
}
