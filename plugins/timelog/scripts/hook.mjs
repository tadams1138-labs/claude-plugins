// Claude Code hook entry point. Must never fail or print: tracking is best-effort.
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { commitSubject } from './timelog.mjs';
import { runActivity, runCommit, refreshGitHook } from './repo.mjs';

export function handleHook(input, now = new Date()) {
  const cwd = input.cwd ?? process.cwd();
  if (input.hook_event_name === 'PreToolUse') {
    const subject = commitSubject(input.tool_input?.command ?? '');
    if (subject !== null) runCommit(cwd, now, subject);
    return;
  }
  if (input.hook_event_name === 'SessionStart') refreshGitHook(cwd);
  runActivity(cwd, now);
}

// Compare real paths: Node resolves links for import.meta.url but not argv[1].
if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) {
  try {
    handleHook(JSON.parse(readFileSync(0, 'utf8')));
  } catch {
    // ignore
  }
  process.exit(0);
}
