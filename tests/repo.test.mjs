import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { runActivity, runCommit } from '../scripts/repo.mjs';

const at = (h, m) => new Date(2026, 9, 29, h, m);
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

function tempRepo({ optIn = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'timelog-'));
  git(dir, 'init', '-q');
  if (optIn) writeFileSync(join(dir, 'CLAUDE.md'), '# X\n<!-- timelog:on -->\n');
  return dir;
}

test('runCommit writes and stages TIMELOG.md in opted-in repo', () => {
  const dir = tempRepo();
  runActivity(dir, at(9, 0));
  runCommit(dir, at(9, 20), 'Add thing');
  const log = readFileSync(join(dir, 'TIMELOG.md'), 'utf8');
  assert.match(log, /\| 2026-10-29 \| 09:00 \| 09:20 \| 0\.50 \| Add thing \|/);
  assert.match(git(dir, 'diff', '--cached', '--name-only'), /TIMELOG\.md/);
});

test('runCommit does nothing without opt-in marker', () => {
  const dir = tempRepo({ optIn: false });
  runCommit(dir, at(9, 20), 'Add thing');
  assert.equal(existsSync(join(dir, 'TIMELOG.md')), false);
});

test('runActivity keeps state out of working tree', () => {
  const dir = tempRepo();
  runActivity(dir, at(9, 0));
  assert.equal(git(dir, 'status', '--porcelain', '--untracked-files=all'), '?? CLAUDE.md');
});

test('runCommit works from subdirectory and outside a repo is a no-op', () => {
  const dir = tempRepo();
  const sub = join(dir, 'src');
  execFileSync('node', ['-e', `require('fs').mkdirSync(${JSON.stringify(sub)})`]);
  runCommit(sub, at(9, 0), 'Sub');
  assert.ok(existsSync(join(dir, 'TIMELOG.md')));
  assert.doesNotThrow(() => runCommit(tmpdir(), at(9, 0), 'x'));
});

test('opt-in marker also read from AGENTS.md', () => {
  const dir = tempRepo({ optIn: false });
  writeFileSync(join(dir, 'AGENTS.md'), '<!-- timelog:on -->\n');
  runCommit(dir, at(9, 0), 'A');
  assert.ok(existsSync(join(dir, 'TIMELOG.md')));
});
