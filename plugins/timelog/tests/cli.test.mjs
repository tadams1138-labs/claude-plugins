import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'cli.mjs');
const cli = (cwd, ...args) => execFileSync('node', [CLI, ...args], { cwd, encoding: 'utf8' });
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
const read = (dir, f) => readFileSync(join(dir, f), 'utf8');

function tempRepo() {
  const dir = mkdtempSync(join(tmpdir(), 'timelog-cli-'));
  git(dir, 'init', '-q');
  git(dir, 'config', 'user.email', 't@example.com');
  git(dir, 'config', 'user.name', 'T');
  return dir;
}

test('init creates CLAUDE.md marker, TIMELOG.md and pre-commit hook', () => {
  const dir = tempRepo();
  cli(dir, 'init');
  assert.match(read(dir, 'CLAUDE.md'), /## Time tracking\n<!-- timelog:on -->/);
  assert.match(read(dir, 'CLAUDE.md'), /\(timelog skill\)/);
  assert.match(read(dir, 'TIMELOG.md'), /^# Time Log/);
  const hook = read(join(dir, '.git', 'hooks'), 'pre-commit');
  assert.match(hook, /^#!\/bin\/sh/);
  assert.match(hook, /timelog\/cli\.mjs" precommit/);
  assert.ok(existsSync(join(dir, '.git', 'hooks', 'timelog', 'timelog.mjs')));
});

test('init is idempotent and keeps existing content', () => {
  const dir = tempRepo();
  writeFileSync(join(dir, 'CLAUDE.md'), '# Rules\n');
  writeFileSync(join(dir, '.git', 'hooks', 'pre-commit'), '#!/bin/sh\necho lint\n');
  cli(dir, 'init');
  cli(dir, 'init');
  const claude = read(dir, 'CLAUDE.md');
  assert.match(claude, /^# Rules\n/);
  assert.equal(claude.split('timelog:on').length, 2);
  const hook = read(join(dir, '.git', 'hooks'), 'pre-commit');
  assert.match(hook, /echo lint/);
  assert.equal(hook.split('precommit').length, 2);
});

test('init uses AGENTS.md when only AGENTS.md exists', () => {
  const dir = tempRepo();
  writeFileSync(join(dir, 'AGENTS.md'), '# Agents\n');
  cli(dir, 'init');
  assert.match(read(dir, 'AGENTS.md'), /timelog:on/);
  assert.equal(existsSync(join(dir, 'CLAUDE.md')), false);
});

test('manual git commit includes updated TIMELOG.md via pre-commit hook', () => {
  const dir = tempRepo();
  cli(dir, 'init');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'Init');
  const committed = git(dir, 'show', 'HEAD:TIMELOG.md');
  assert.match(committed, /\| \d{4}-\d{2}-\d{2} \| \d{2}:\d{2} \| \d{2}:\d{2} \| 0\.25 \|/);
  assert.equal(git(dir, 'status', '--porcelain'), '');
});

test('note adds manual row and report prints totals', () => {
  const dir = tempRepo();
  cli(dir, 'init');
  cli(dir, 'note', '1.5', 'Design on paper', '2026-10-30');
  assert.match(read(dir, 'TIMELOG.md'), /\| 2026-10-30 \| - \| - \| 1\.50 \| Design on paper \|/);
  assert.match(cli(dir, 'report'), /Total: 1\.50h over 1 sessions/);
});

test('Claude hook plus git hook give one row with one note', async () => {
  const { handleHook } = await import('../scripts/hook.mjs');
  const dir = tempRepo();
  cli(dir, 'init');
  git(dir, 'add', '-A');
  handleHook({ hook_event_name: 'PreToolUse', cwd: dir, tool_input: { command: 'git commit -m "Init"' } });
  git(dir, 'commit', '-q', '-m', 'Init');
  const rows = git(dir, 'show', 'HEAD:TIMELOG.md').split('\n').filter(l => /^\| \d{4}/.test(l));
  assert.equal(rows.length, 1);
  assert.match(rows[0], /\| Init \|$/);
});
