import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newSession,
  openTerminal,
  turnDial,
  transmit,
  nextSignal,
  mismatches,
  channels,
  waveAt,
} from '../../apps/minefriend-site/src/relay/session.js';

function tuned(round, steps) {
  let s = openTerminal(newSession(round));
  steps.forEach((n, i) => {
    for (let j = 0; j < n; j++) s = turnDial(s, i);
  });
  return s;
}

for (const round of [0, 1, 2])
  test('round ' + (round + 1) + ' has exactly one valid signal among 64 combinations', () => {
    let accepted = 0;
    for (let a = 0; a < 4; a++)
      for (let b = 0; b < 4; b++)
        for (let c = 0; c < 4; c++) {
          const s = tuned(round, [a, b, c]),
            expected = channels.filter((_, i) => s.dials[i] !== s.target[i]);
          assert.deepEqual(mismatches(s), expected);
          const reply = transmit(s);
          assert.deepEqual(reply.dials, s.dials);
          assert.equal(reply.report, expected.length ? 'mismatch' : 'received');
          const sameWave = Array.from(
            { length: 96 },
            (_, i) => Math.abs(waveAt(s.target, i / 95) - waveAt(s.dials, i / 95)) < 1e-9
          ).every(Boolean);
          assert.equal(sameWave, !expected.length);
          if (reply.phase === 'linked') {
            accepted++;
            assert.strictEqual(transmit(reply), reply);
            assert.strictEqual(turnDial(reply, 0), reply);
          }
        }
    assert.equal(accepted, 1);
  });
test('four steps wrap, reopening preserves the current positions, invalid inputs preserve the session', () => {
  const start = newSession();
  assert.equal(start.phase, 'standby');
  assert.strictEqual(transmit(start), start);
  assert.strictEqual(turnDial(start, 1), start);
  let s = openTerminal(start);
  for (let i = 0; i < 4; i++) s = turnDial(s, 0);
  assert.deepEqual(s.dials, [0, 0, 0]);
  s = turnDial(s, 1);
  assert.strictEqual(openTerminal(s), s);
  for (const value of [-1, 3, 0.5, '0', null]) assert.strictEqual(turnDial(s, value), s);
  assert.strictEqual(nextSignal(s), s);
  assert.deepEqual(start.dials, [0, 0, 0]);
});
test('next signal resets only after receipt and cycles through all three targets', () => {
  let s = newSession();
  for (let i = 0; i < 3; i++) {
    const done = transmit(tuned(i, s.target));
    s = nextSignal(done);
    assert.equal(s.round, (i + 1) % 3);
    assert.equal(s.phase, 'standby');
    assert.deepEqual(s.dials, [0, 0, 0]);
  }
  assert.deepEqual(s, newSession());
  assert.ok(Object.isFrozen(s.target) && Object.isFrozen(s.dials));
});
