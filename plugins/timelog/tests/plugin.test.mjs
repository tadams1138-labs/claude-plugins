import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = path => JSON.parse(readFileSync(join(ROOT, path), 'utf8'));
const HOOK_COMMAND = 'node "${CLAUDE_PLUGIN_ROOT}/scripts/hook.mjs"';

test('plugin manifest names the timelog plugin without an author email', () => {
  const manifest = readJson('.claude-plugin/plugin.json');
  assert.equal(manifest.name, 'timelog');
  assert.equal(manifest.version, '1.0.0');
  assert.ok(manifest.description);
  assert.deepEqual(manifest.author, { name: 'Tom Adams' });
});

test('plugin hooks run hook.mjs from the plugin root on the four recording events', () => {
  const { hooks } = readJson('hooks/hooks.json');
  assert.deepEqual(Object.keys(hooks).sort(), ['PreToolUse', 'SessionStart', 'Stop', 'UserPromptSubmit']);
  for (const [event, groups] of Object.entries(hooks)) {
    assert.equal(groups.length, 1, event);
    assert.equal(groups[0].matcher, event === 'PreToolUse' ? 'Bash' : undefined, event);
    assert.deepEqual(groups[0].hooks, [{ type: 'command', command: HOOK_COMMAND, timeout: 10 }], event);
  }
});

test('hook command from hooks.json records a commit when the plugin root is substituted', () => {
  const dir = mkdtempSync(join(tmpdir(), 'timelog-plugin-'));
  execFileSync('git', ['init', '-q'], { cwd: dir });
  writeFileSync(join(dir, 'CLAUDE.md'), '<!-- timelog:on -->\n');
  const command = readJson('hooks/hooks.json').hooks.PreToolUse[0].hooks[0].command
    .replaceAll('${CLAUDE_PLUGIN_ROOT}', ROOT.replaceAll('\\', '/'));
  const input = JSON.stringify({ hook_event_name: 'PreToolUse', cwd: dir, tool_name: 'Bash',
    tool_input: { command: 'git commit -m "From plugin"' } });
  const r = spawnSync(command, { shell: true, input, encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(readFileSync(join(dir, 'TIMELOG.md'), 'utf8'), /From plugin/);
});

test('skill lives in the plugin and calls the CLI through the plugin root', () => {
  const skill = readFileSync(join(ROOT, 'skills', 'timelog', 'SKILL.md'), 'utf8');
  assert.match(skill, /^---\nname: timelog\n/);
  assert.match(skill, /node "\$\{CLAUDE_PLUGIN_ROOT\}\/scripts\/cli\.mjs" <subcommand>/);
  assert.doesNotMatch(skill, /~\/\.claude|\.claude[\\/]skills/);
  assert.ok(existsSync(join(ROOT, 'scripts', 'cli.mjs')));
});
