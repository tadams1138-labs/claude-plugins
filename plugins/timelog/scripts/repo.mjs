import { existsSync, readFileSync, writeFileSync, appendFileSync, mkdirSync, copyFileSync, chmodSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { touch, recordCommit, parseLog, renderLog } from './timelog.mjs';

export const MARKER = '<!-- timelog:on -->';
export const LOG_FILE = 'TIMELOG.md';
const STATE_FILE = 'timelog-session';
const HOOK_SCRIPTS = ['timelog.mjs', 'repo.mjs', 'cli.mjs'];
const HOOK_LINE = 'node "$(git rev-parse --git-dir)/hooks/timelog/cli.mjs" precommit || true';

function git(cwd, ...args) {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

const read = path => (existsSync(path) ? readFileSync(path, 'utf8') : '');

export function locate(cwd) {
  const root = git(cwd, 'rev-parse', '--show-toplevel');
  if (!root) return null;
  return { root, gitDir: git(cwd, 'rev-parse', '--absolute-git-dir') };
}

export function isOptedIn(root) {
  return ['CLAUDE.md', 'AGENTS.md'].some(f => read(join(root, f)).includes(MARKER));
}

function openRepo(cwd) {
  const repo = locate(cwd);
  return repo && isOptedIn(repo.root) ? repo : null;
}

function loadState(repo) {
  try {
    return JSON.parse(read(join(repo.gitDir, STATE_FILE))) ?? null;
  } catch {
    return null;
  }
}

const saveState = (repo, state) => writeFileSync(join(repo.gitDir, STATE_FILE), JSON.stringify(state));

// The git hook runs copies under the git dir, so it keeps working without the plugin on disk.
export function installGitHook(gitDir) {
  const hooksDir = join(gitDir, 'hooks');
  const copyDir = join(hooksDir, 'timelog');
  mkdirSync(copyDir, { recursive: true });
  const here = dirname(fileURLToPath(import.meta.url));
  for (const f of HOOK_SCRIPTS) {
    if (join(here, f) !== join(copyDir, f)) copyFileSync(join(here, f), join(copyDir, f));
  }
  const hookPath = join(hooksDir, 'pre-commit');
  const current = read(hookPath);
  if (!current) writeFileSync(hookPath, '#!/bin/sh\n');
  if (!current.includes(HOOK_LINE)) appendFileSync(hookPath, `${HOOK_LINE}\n`);
  chmodSync(hookPath, 0o755);
}

export function refreshGitHook(cwd) {
  const repo = openRepo(cwd);
  if (repo) installGitHook(repo.gitDir);
}

export function runActivity(cwd, now = new Date()) {
  const repo = openRepo(cwd);
  if (!repo) return;
  saveState(repo, touch(loadState(repo), now));
}

export function runCommit(cwd, now = new Date(), note = '') {
  const repo = openRepo(cwd);
  if (!repo) return;
  const logPath = join(repo.root, LOG_FILE);
  const { rows, state } = recordCommit(parseLog(read(logPath)), loadState(repo), now, note);
  writeFileSync(logPath, renderLog(rows));
  saveState(repo, state);
  git(repo.root, 'add', LOG_FILE);
}
