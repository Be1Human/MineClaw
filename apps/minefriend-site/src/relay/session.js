export const channels = Object.freeze(['频率', '相位', '增益']);
const targets = [
  [2, 1, 3],
  [1, 3, 2],
  [3, 2, 1],
].map(Object.freeze);
const zero = () => Object.freeze([0, 0, 0]);

export function newSession(round = 0) {
  return Object.freeze({ round, target: targets[round], dials: zero(), phase: 'standby', report: '' });
}

export function mismatches(state) {
  return channels.filter((_, index) => state.dials[index] !== state.target[index]);
}

export function openTerminal(state) {
  return state.phase === 'standby' ? Object.freeze({ ...state, phase: 'tuning' }) : state;
}

export function turnDial(state, index) {
  if (state.phase !== 'tuning' || !Number.isInteger(index) || index < 0 || index >= channels.length)
    return state;
  const dials = [...state.dials];
  dials[index] = (dials[index] + 1) % 4;
  return Object.freeze({ ...state, dials: Object.freeze(dials), report: '' });
}

export function transmit(state) {
  if (state.phase !== 'tuning') return state;
  return mismatches(state).length
    ? Object.freeze({ ...state, report: 'mismatch' })
    : Object.freeze({ ...state, phase: 'linked', report: 'received' });
}

export function nextSignal(state) {
  return state.phase === 'linked' ? newSession((state.round + 1) % targets.length) : state;
}

export function waveAt(dials, x) {
  return (Math.sin(2 * Math.PI * ((dials[0] + 1) * x + dials[1] / 4)) * (dials[2] + 1)) / 4;
}

export function dialValue(channel, step) {
  return [String(step + 1) + ' 周', String(step * 90) + '°', String((step + 1) * 25) + '%'][channel];
}
