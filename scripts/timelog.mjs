const MINUTE = 60_000;

export function touch(state, now, gapMinutes = 30) {
  const iso = now.toISOString();
  if (state && now - new Date(state.last) <= gapMinutes * MINUTE) {
    return { start: state.start, last: iso };
  }
  return { start: iso, last: iso };
}

export function roundHours(start, end) {
  const quarters = Math.ceil((end - start) / (15 * MINUTE));
  return Math.max(1, quarters) / 4;
}

const HEADER = ['| Date | Start | End | Hours | Notes |', '|------|-------|-----|-------|-------|'];
const DATA_ROW = /^\|\s*(\d{4}-\d{2}-\d{2})\s*\|\s*([^|]*?)\s*\|\s*([^|]*?)\s*\|\s*([\d.]+)\s*\|\s*([^|]*?)\s*\|\s*$/;

export function renderLog(rows) {
  const total = rows.reduce((sum, r) => sum + r.hours, 0);
  const lines = rows.map(r =>
    `| ${r.date} | ${r.start} | ${r.end} | ${r.hours.toFixed(2)} | ${r.notes.join('; ')} |`);
  return ['# Time Log', '', ...HEADER, ...lines, '', `**Total: ${total.toFixed(2)}h**`, ''].join('\n');
}

export function parseLog(text) {
  if (!text) return [];
  return text.split(/\r?\n/).flatMap(line => {
    const m = DATA_ROW.exec(line);
    if (!m) return [];
    const [, date, start, end, hours, notes] = m;
    return [{ date, start, end, hours: Number(hours), notes: notes ? notes.split('; ') : [] }];
  });
}

const pad = n => String(n).padStart(2, '0');
export const localDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const localTime = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export function recordCommit(rows, state, now, note) {
  const next = touch(state, now);
  const start = new Date(next.start);
  const key = { date: localDate(start), start: localTime(start) };
  const out = rows.map(r => ({ ...r, notes: [...r.notes] }));
  let row = out.find(r => r.date === key.date && r.start === key.start);
  if (!row) {
    row = { ...key, end: '', hours: 0, notes: [] };
    out.push(row);
  }
  row.end = localTime(now);
  row.hours = roundHours(start, now);
  const clean = cleanNote(note);
  if (clean && !row.notes.includes(clean)) row.notes.push(clean);
  return { rows: out, state: next };
}

export function commitSubject(command) {
  if (!/\bgit\s+(?:-\S+\s+)*commit\b/.test(command)) return null;
  const heredoc = /<<-?\s*['"]?\w+['"]?[^\n]*\n([^\n]*)/.exec(command);
  if (heredoc) return heredoc[1].trim();
  const flag = /\s-[a-zA-Z]*m\s*(["'])([\s\S]*?)\1/.exec(command);
  if (flag) return flag[2].split('\n')[0].trim();
  return '';
}

const cleanNote = text => (text ?? '').replaceAll('|', '/').trim();

export function addManualRow(rows, hours, text, date) {
  const note = cleanNote(text);
  const quarters = Math.max(1, Math.ceil(hours * 4 - 1e-9));
  return [...rows, { date, start: '-', end: '-', hours: quarters / 4, notes: note ? [note] : [] }];
}

function isoWeek(dateText) {
  const d = new Date(`${dateText}T00:00:00Z`);
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((d - yearStart) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${pad(week)}`;
}

function totalsBy(rows, keyOf) {
  const totals = new Map();
  for (const r of rows) totals.set(keyOf(r.date), (totals.get(keyOf(r.date)) ?? 0) + r.hours);
  return [...totals].sort(([a], [b]) => a.localeCompare(b)).map(([k, h]) => `  ${k}  ${h.toFixed(2)}h`);
}

export function report(rows) {
  const total = rows.reduce((sum, r) => sum + r.hours, 0);
  return [
    'By week:', ...totalsBy(rows, isoWeek),
    'By month:', ...totalsBy(rows, d => d.slice(0, 7)),
    `Total: ${total.toFixed(2)}h over ${rows.length} sessions`,
  ].join('\n');
}
