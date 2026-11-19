import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { handleHook } from '../scripts/hook.mjs';

const at = (h, m) => new Date(2026, 9, 29, h, m);
const HOOK = join(dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'hook.mjs');

function tempRepo() {
  const dir = mkdtempSync(join(tmpdir(), 'timelog-hook-'));
  execFileSync('git', ['init', '-q'], { cwd: dir });
  writeFileSync(join(dir, 'CLAUDE.md'), '<!-- timelog:on -->\n');
  return dir;
}

const log = dir => readFileSync(join(dir, 'TIMELOG.md'), 'utf8');

test('prompt then commit logs session from prompt time with subject', () => {
  const dir = tempRepo();
  handleHook({ hook_event_name: 'UserPromptSubmit', cwd: dir }, at(9, 0));
  handleHook({ hook_event_name: 'PreToolUse', cwd: dir, tool_name: 'Bash',
    tool_input: { command: 'git commit -m "Add feature"' } }, at(9, 25));
  assert.match(log(dir), /\| 09:00 \| 09:25 \| 0\.50 \| Add feature \|/);
});

test('non-commit Bash command does not write log', () => {
  const dir = tempRepo();
  handleHook({ hook_event_name: 'PreToolUse', cwd: dir, tool_name: 'Bash',
    tool_input: { command: 'git status' } }, at(9, 0));
  assert.equal(existsSync(join(dir, 'TIMELOG.md')), false);
});

test('hook script exits 0 silently on bad input', () => {
  const r = spawnSync('node', [HOOK], { input: 'not json', encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.equal(r.stdout, '');
});

test('hook script runs when called through a linked folder', () => {
  const dir = tempRepo();
  const link = join(mkdtempSync(join(tmpdir(), 'timelog-link-')), 'scripts');
  symlinkSync(dirname(HOOK), link, 'junction');
  const input = JSON.stringify({ hook_event_name: 'PreToolUse', cwd: dir, tool_name: 'Bash',
    tool_input: { command: "git commit -m 'Via link'" } });
  const r = spawnSync('node', [join(link, 'hook.mjs')], { input, encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(log(dir), /Via link/);
});

const hooksDir = dir => join(dir, '.git', 'hooks');
const SCRIPTS_DIR = dirname(HOOK);

test('SessionStart installs git pre-commit hook and script copies in opted-in repo', () => {
  const dir = tempRepo();
  handleHook({ hook_event_name: 'SessionStart', cwd: dir }, at(9, 0));
  const hook = readFileSync(join(hooksDir(dir), 'pre-commit'), 'utf8');
  assert.match(hook, /^#!\/bin\/sh\n/);
  assert.match(hook, /node "\$\(git rev-parse --git-dir\)\/hooks\/timelog\/cli\.mjs" precommit \|\| true/);
  for (const f of ['timelog.mjs', 'repo.mjs', 'cli.mjs']) {
    assert.equal(readFileSync(join(hooksDir(dir), 'timelog', f), 'utf8'), readFileSync(join(SCRIPTS_DIR, f), 'utf8'));
  }
});

test('SessionStart refreshes stale script copies and keeps hook line single', () => {
  const dir = tempRepo();
  handleHook({ hook_event_name: 'SessionStart', cwd: dir }, at(9, 0));
  writeFileSync(join(hooksDir(dir), 'timelog', 'cli.mjs'), '// stale copy from an older plugin version\n');
  handleHook({ hook_event_name: 'SessionStart', cwd: dir }, at(9, 5));
  assert.equal(readFileSync(join(hooksDir(dir), 'timelog', 'cli.mjs'), 'utf8'), readFileSync(join(SCRIPTS_DIR, 'cli.mjs'), 'utf8'));
  assert.equal(readFileSync(join(hooksDir(dir), 'pre-commit'), 'utf8').split('precommit').length, 2);
});

test('SessionStart keeps existing pre-commit content', () => {
  const dir = tempRepo();
  writeFileSync(join(hooksDir(dir), 'pre-commit'), '#!/bin/sh\necho lint\n');
  handleHook({ hook_event_name: 'SessionStart', cwd: dir }, at(9, 0));
  const hook = readFileSync(join(hooksDir(dir), 'pre-commit'), 'utf8');
  assert.match(hook, /^#!\/bin\/sh\necho lint\n/);
  assert.match(hook, /timelog\/cli\.mjs" precommit/);
});

test('SessionStart installs nothing in a repo without the opt-in marker', () => {
  const dir = mkdtempSync(join(tmpdir(), 'timelog-hook-'));
  execFileSync('git', ['init', '-q'], { cwd: dir });
  handleHook({ hook_event_name: 'SessionStart', cwd: dir }, at(9, 0));
  assert.equal(existsSync(join(hooksDir(dir), 'pre-commit')), false);
  assert.equal(existsSync(join(hooksDir(dir), 'timelog')), false);
  assert.equal(existsSync(join(dir, '.git', 'timelog-session')), false);
});

test('UserPromptSubmit does not install the git hook', () => {
  const dir = tempRepo();
  handleHook({ hook_event_name: 'UserPromptSubmit', cwd: dir }, at(9, 0));
  assert.equal(existsSync(join(hooksDir(dir), 'pre-commit')), false);
});

test('fresh clone of an opted-in repo records manual commits after SessionStart', () => {
  const origin = tempRepo();
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  git(origin, 'config', 'user.email', 't@example.com');
  git(origin, 'config', 'user.name', 'T');
  git(origin, 'add', '-A');
  git(origin, 'commit', '-q', '--no-verify', '-m', 'Opt in');
  const clone = join(mkdtempSync(join(tmpdir(), 'timelog-clone-')), 'repo');
  execFileSync('git', ['clone', '-q', origin, clone]);
  git(clone, 'config', 'user.email', 't@example.com');
  git(clone, 'config', 'user.name', 'T');
  handleHook({ hook_event_name: 'SessionStart', cwd: clone });
  writeFileSync(join(clone, 'a.txt'), 'a\n');
  git(clone, 'add', 'a.txt');
  git(clone, 'commit', '-q', '-m', 'Manual');
  assert.match(git(clone, 'show', 'HEAD:TIMELOG.md'), /\| \d{4}-\d{2}-\d{2} \| \d{2}:\d{2} \| \d{2}:\d{2} \| 0\.25 \|/);
});

test('hook script reads stdin JSON', () => {
  const dir = tempRepo();
  const input = JSON.stringify({ hook_event_name: 'PreToolUse', cwd: dir, tool_name: 'Bash',
    tool_input: { command: "git commit -m 'Via stdin'" } });
  const r = spawnSync('node', [HOOK], { input, encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(log(dir), /Via stdin/);
});
