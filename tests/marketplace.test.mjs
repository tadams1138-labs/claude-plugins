import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = path => readFileSync(join(ROOT, path), 'utf8').replaceAll('\r\n', '\n');
const readJson = path => JSON.parse(read(path));

const PLUGINS = [
  'todo',
  'timelog',
  'fireteam',
  'google-oauth',
  'microsoft-oauth',
  'twitter-x-oauth',
  'facebook-oauth',
  'digitalocean-app-platform',
  'cloudflare-terraform',
  'harvest-lessons',
];

const KNOWLEDGE_PLUGINS = [
  'google-oauth',
  'microsoft-oauth',
  'twitter-x-oauth',
  'facebook-oauth',
  'digitalocean-app-platform',
  'cloudflare-terraform',
];

const skillDirs = plugin => {
  const dir = join(ROOT, 'plugins', plugin, 'skills');
  return existsSync(dir) ? readdirSync(dir) : [];
};

const frontmatter = text => {
  const match = text.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(match, 'SKILL.md starts with frontmatter');
  return Object.fromEntries(
    match[1].split('\n').map(line => {
      const i = line.indexOf(':');
      return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
    }),
  );
};

test('marketplace lists exactly the expected plugins, each sourced from its folder in this repo', () => {
  const { plugins } = readJson('.claude-plugin/marketplace.json');
  assert.deepEqual(plugins.map(p => p.name).sort(), [...PLUGINS].sort());
  for (const p of plugins) {
    assert.equal(p.source, `./plugins/${p.name}`, p.name);
    assert.ok(p.description, p.name);
  }
});

for (const plugin of PLUGINS) {
  test(`${plugin}: manifest names the plugin, versions it and carries no author email`, () => {
    const manifest = readJson(`plugins/${plugin}/.claude-plugin/plugin.json`);
    assert.equal(manifest.name, plugin);
    assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
    assert.ok(manifest.description);
    assert.deepEqual(manifest.author, { name: 'Tom Adams' });
  });

  test(`${plugin}: every skill's frontmatter names its folder and has a description`, () => {
    for (const skill of skillDirs(plugin)) {
      const fm = frontmatter(read(`plugins/${plugin}/skills/${skill}/SKILL.md`));
      assert.equal(fm.name, skill);
      assert.ok(fm.description, `${skill} description`);
      assert.equal(fm.version, undefined, `${skill} has no unused version field`);
    }
  });
}

for (const plugin of KNOWLEDGE_PLUGINS) {
  test(`${plugin}: ships one skill of the same name, dated for re-verification and kept short`, () => {
    assert.deepEqual(skillDirs(plugin), [plugin]);
    const text = read(`plugins/${plugin}/skills/${plugin}/SKILL.md`);
    assert.match(text, /^Last verified: \d{4}-\d{2}-\d{2}/m);
    assert.ok(text.split('\n').length <= 120, 'under 120 lines');
  });
}

test('harvest-lessons ships the harvest-lessons skill', () => {
  assert.deepEqual(skillDirs('harvest-lessons'), ['harvest-lessons']);
});

test('README lists every plugin', () => {
  const readme = read('README.md');
  for (const plugin of PLUGINS) assert.match(readme, new RegExp(`\\| \`${plugin}\` +\\|`), plugin);
});
