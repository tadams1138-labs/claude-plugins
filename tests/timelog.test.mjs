import { test } from 'node:test';
import assert from 'node:assert/strict';
import { touch, roundHours, renderLog, parseLog, recordCommit, commitSubject, addManualRow, report } from '../scripts/timelog.mjs';

const at = (h, m, day = 29) => new Date(2026, 9, day, h, m);

test('touch starts new session when no state', () => {
  const s = touch(null, at(9, 0));
  assert.equal(s.start, at(9, 0).toISOString());
  assert.equal(s.last, at(9, 0).toISOString());
});

test('touch extends session when within 30 min gap', () => {
  const s = touch(touch(null, at(9, 0)), at(9, 30));
  assert.equal(s.start, at(9, 0).toISOString());
  assert.equal(s.last, at(9, 30).toISOString());
});

test('touch starts new session when gap exceeds 30 min', () => {
  const s = touch(touch(null, at(9, 0)), at(9, 31));
  assert.equal(s.start, at(9, 31).toISOString());
});

test('roundHours rounds up to next quarter hour', () => {
  assert.equal(roundHours(at(9, 0), at(10, 1)), 1.25);
  assert.equal(roundHours(at(9, 0), at(10, 0)), 1);
});

test('roundHours minimum is 0.25', () => {
  assert.equal(roundHours(at(9, 0), at(9, 0)), 0.25);
});

const rows = [
  { date: '2026-10-29', start: '00:05', end: '01:10', hours: 1.25, notes: ['Add spec', 'Add skeleton'] },
  { date: '2026-10-30', start: '-', end: '-', hours: 1, notes: [] },
];

test('renderLog writes table and total', () => {
  assert.equal(renderLog(rows), [
    '# Time Log',
    '',
    '| Date | Start | End | Hours | Notes |',
    '|------|-------|-----|-------|-------|',
    '| 2026-10-29 | 00:05 | 01:10 | 1.25 | Add spec; Add skeleton |',
    '| 2026-10-30 | - | - | 1.00 |  |',
    '',
    '**Total: 2.25h**',
    '',
  ].join('\n'));
});

test('parseLog reads rows back from rendered log', () => {
  assert.deepEqual(parseLog(renderLog(rows)), rows);
});

test('parseLog of empty or missing text gives no rows', () => {
  assert.deepEqual(parseLog(''), []);
  assert.deepEqual(parseLog(undefined), []);
});

test('recordCommit adds row for new session', () => {
  const r = recordCommit([], null, at(9, 5), 'First');
  assert.deepEqual(r.rows, [{ date: '2026-10-29', start: '09:05', end: '09:05', hours: 0.25, notes: ['First'] }]);
  assert.equal(r.state.start, at(9, 5).toISOString());
});

test('recordCommit extends row of current session and appends note', () => {
  const first = recordCommit([], null, at(9, 0), 'First');
  const r = recordCommit(first.rows, touch(first.state, at(9, 30)), at(9, 50), 'Second');
  assert.deepEqual(r.rows, [{ date: '2026-10-29', start: '09:00', end: '09:50', hours: 1, notes: ['First', 'Second'] }]);
});

test('recordCommit skips empty and duplicate notes', () => {
  const first = recordCommit([], null, at(9, 0), 'First');
  const second = recordCommit(first.rows, first.state, at(9, 10), 'First');
  const third = recordCommit(second.rows, second.state, at(9, 20), '');
  assert.deepEqual(third.rows[0].notes, ['First']);
});

test('recordCommit replaces pipe in note', () => {
  const r = recordCommit([], null, at(9, 0), 'a | b');
  assert.deepEqual(r.rows[0].notes, ['a / b']);
});

test('recordCommit adds second row after idle gap', () => {
  const first = recordCommit([], null, at(9, 0), 'First');
  const r = recordCommit(first.rows, first.state, at(13, 0), 'Later');
  assert.equal(r.rows.length, 2);
  assert.equal(r.rows[1].start, '13:00');
});

test('commitSubject is null for non-commit commands', () => {
  assert.equal(commitSubject('git status'), null);
  assert.equal(commitSubject('echo commit'), null);
});

test('commitSubject reads -m double and single quotes', () => {
  assert.equal(commitSubject('git commit -m "Add spec"'), 'Add spec');
  assert.equal(commitSubject("git add . && git commit -am 'Fix bug'"), 'Fix bug');
});

test('commitSubject reads first line of heredoc message', () => {
  const cmd = "git commit -m \"$(cat <<'EOF'\nAdd timelog plugin\n\nBody text\nEOF\n)\"";
  assert.equal(commitSubject(cmd), 'Add timelog plugin');
});

test('commitSubject is empty string for commit without message', () => {
  assert.equal(commitSubject('git commit'), '');
});

test('addManualRow appends row with dashes for times', () => {
  assert.deepEqual(addManualRow([], 1.5, 'Design | sketch', '2026-10-30'),
    [{ date: '2026-10-30', start: '-', end: '-', hours: 1.5, notes: ['Design / sketch'] }]);
});

test('addManualRow rounds hours up to quarter', () => {
  assert.equal(addManualRow([], 1.1, 'x', '2026-10-30')[0].hours, 1.25);
});

test('report totals per ISO week, month and overall', () => {
  const r = report([
    { date: '2026-10-29', start: '-', end: '-', hours: 1, notes: [] },  // Thu, W44
    { date: '2026-11-02', start: '-', end: '-', hours: 2, notes: [] },  // Mon, W45
    { date: '2026-11-03', start: '-', end: '-', hours: 0.5, notes: [] },
  ]);
  assert.equal(r, [
    'By week:',
    '  2026-W44  1.00h',
    '  2026-W45  2.50h',
    'By month:',
    '  2026-10  1.00h',
    '  2026-11  2.50h',
    'Total: 3.50h over 3 sessions',
  ].join('\n'));
});
