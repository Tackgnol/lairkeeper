import { spawnSync } from 'node:child_process';
import console from 'node:console';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';

const REACT_DOCTOR_VERSION = '0.9.23';
const TARGET_DIR = 'apps/web';
const FLOOR_SCORE = 80;
const SCORE_FILE = resolve(process.cwd(), '.react-doctor-score');

function readRecordedScore() {
  let raw;
  try {
    raw = readFileSync(SCORE_FILE, 'utf8').trim();
  } catch (err) {
    console.error(`Failed to read ${SCORE_FILE}: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
  if (!/^\d+$/.test(raw)) {
    console.error(`Invalid integer in .react-doctor-score: "${raw}"`);
    process.exit(1);
  }
  return Number.parseInt(raw, 10);
}

function parseScoreFromJson(stdout) {
  const trimmed = stdout.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const report = JSON.parse(trimmed);
    const score = report?.summary?.score;
    return typeof score === 'number' && Number.isFinite(score) ? score : null;
  } catch {
    return null;
  }
}

const recorded = readRecordedScore();

const args = ['--yes', `react-doctor@${REACT_DOCTOR_VERSION}`, TARGET_DIR, '--json'];
const result =
  process.platform === 'win32'
    ? spawnSync('cmd.exe', ['/d', '/s', '/c', `npx ${args.join(' ')}`], {
        encoding: 'utf8',
        maxBuffer: 20 * 1024 * 1024,
      })
    : spawnSync('npx', args, {
        encoding: 'utf8',
        maxBuffer: 20 * 1024 * 1024,
      });

if (result.error) {
  console.error(`Failed to run react-doctor@${REACT_DOCTOR_VERSION}: ${result.error.message}`);
  process.exit(1);
}

const stdout = result.stdout ?? '';
const stderr = result.stderr ?? '';
const score = parseScoreFromJson(stdout);

if (score === null) {
  console.error(
    `React Doctor gate failed: could not parse score from react-doctor@${REACT_DOCTOR_VERSION} --json output.`
  );
  if (stdout) {
    console.error('--- stdout ---\n' + stdout);
  }
  if (stderr) {
    console.error('--- stderr ---\n' + stderr);
  }
  process.exit(1);
}

if (score < FLOOR_SCORE) {
  console.error(
    `React Doctor gate failed: score ${score} is below minimum floor ${FLOOR_SCORE} (recorded baseline: ${recorded}).`
  );
  process.exit(1);
}

if (score < recorded) {
  console.error(
    `React Doctor gate failed: score dropped from recorded baseline ${recorded} to ${score}.`
  );
  process.exit(1);
}

if (score > recorded) {
  console.log(
    `Score rose from ${recorded} to ${score}. Update .react-doctor-score to ${score} in this pull request.`
  );
  process.exit(0);
}

console.log(`React Doctor gate passed: score ${score} / 100 (baseline: ${recorded}, floor: ${FLOOR_SCORE}).`);
