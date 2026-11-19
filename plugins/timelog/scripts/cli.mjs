// timelog CLI: init | precommit | note <hours> <text> [YYYY-MM-DD] | report
import { existsSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseLog, renderLog, addManualRow, report, localDate } from './timelog.mjs';
import { locate, runCommit, installGitHook, MARKER, LOG_FILE } from './repo.mjs';

const SECTION = `\n## Time tracking\n${MARKER}\nThis repo logs development time in ${LOG_FILE} (timelog skill). Do not edit rows by hand except to fix notes.\n`;

const read = path => (existsSync(path) ? readFileSync(path, 'utf8') : '');

function requireRepo(cwd) {
  const repo = locate(cwd);
  if (!repo) throw new Error(`Not a git repository: ${cwd}`);
  return repo;
}

function addMarker(root) {
  const agents = join(root, 'AGENTS.md');
  const claude = join(root, 'CLAUDE.md');
  const target = !existsSync(claude) && existsSync(agents) ? agents : claude;
  if (read(target).includes(MARKER)) return target;
  appendFileSync(target, SECTION);
  return target;
}

function init(cwd) {
  const { root, gitDir } = requireRepo(cwd);
  const marked = addMarker(root);
  const logPath = join(root, LOG_FILE);
  if (!existsSync(logPath)) writeFileSync(logPath, renderLog([]));
  installGitHook(gitDir);
  return `timelog on. Marker in ${marked}. Log: ${logPath}. Git pre-commit hook installed.`;
}

function note(cwd, [hours, text, date]) {
  const h = Number(hours);
  if (!(h > 0) || !text) throw new Error('Usage: note <hours> <text> [YYYY-MM-DD]');
  const logPath = join(requireRepo(cwd).root, LOG_FILE);
  writeFileSync(logPath, renderLog(addManualRow(parseLog(read(logPath)), h, text, date ?? localDate(new Date()))));
  return `Added ${h}h on ${date ?? 'today'}: ${text}`;
}

function printReport(cwd) {
  return report(parseLog(read(join(requireRepo(cwd).root, LOG_FILE))));
}

const [command, ...args] = process.argv.slice(2);
const cwd = process.cwd();

if (command === 'precommit') {
  try { runCommit(cwd); } catch { /* never block a commit */ }
  process.exit(0);
}

try {
  const handlers = { init: () => init(cwd), note: () => note(cwd, args), report: () => printReport(cwd) };
  const handler = handlers[command];
  if (!handler) throw new Error('Usage: cli.mjs init | note <hours> <text> [YYYY-MM-DD] | report');
  console.log(handler());
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
