import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const fixturesDir = path.join(rootDir, 'tools/lint-fixtures');

/** Lint a single bad fixture with ignores disabled so STD-002 and STD-003 rules can be verified. */
async function lintFixture(relativePath: string): Promise<string[]> {
  const eslint = new ESLint({
    cwd: rootDir,
    ignore: false,
    overrideConfigFile: path.join(rootDir, 'eslint.config.js'),
  });
  const results = await eslint.lintFiles([path.join(fixturesDir, relativePath)]);
  return results.flatMap((result) =>
    result.messages.map((message) => message.ruleId ?? 'unknown')
  );
}

describe('STD-002 and STD-003 ESLint rules', () => {
  it('flags multiple components in one file', async () => {
    const rules = await lintFixture('bad-multi-comp.tsx');
    expect(rules).toContain('std/no-multi-comp');
  }, 30000);

  it('flags unstable nested components', async () => {
    const rules = await lintFixture('bad-nested-comp.tsx');
    expect(rules).toContain('@eslint-react/no-nested-component-definitions');
  });

  it('flags JSX assigned to a variable', async () => {
    const rules = await lintFixture('bad-jsx-var.tsx');
    expect(rules).toContain('no-restricted-syntax');
  });

  it('flags an atom importing a molecule', async () => {
    const rules = await lintFixture('components/atoms/BadUpwardAtom/BadUpwardAtom.tsx');
    expect(
      rules.includes('boundaries/dependencies') || rules.includes('no-restricted-imports')
    ).toBe(true);
  });
});
