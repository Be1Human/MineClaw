import { waveAt } from './session.js';

// The glass in the world and the large instrument read the same two signals.
export function paintScope(ctx, width, height, state, glass = false) {
  const left = glass ? 5 : 9;
  const mid = height / 2;
  ctx.fillStyle = glass ? '#143587' : '#0c211e';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = glass ? '#365398' : '#223b33';
  ctx.lineWidth = 1;
  ctx.setLineDash([]);
  ctx.beginPath();
  for (let i = 1; i < 12; i++) {
    const x = Math.round((i * width) / 12) + 0.5;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let i = 1; i < 6; i++) {
    const y = Math.round((i * height) / 6) + 0.5;
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();
  function trace(dials, color, dash, thickness) {
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.setLineDash(dash);
    ctx.beginPath();
    for (let x = left; x <= width - left; x++) {
      const y = mid - waveAt(dials, (x - left) / (width - left * 2)) * (mid - 4);
      if (x === left) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  trace(state.target, glass ? '#b1c3f8' : '#e4c68e', [3, 3], glass ? 2 : 2.1);
  trace(state.dials, glass ? '#c5fffe' : '#80e0ba', [], glass ? 1.5 : 2);
  ctx.setLineDash([]);
}
