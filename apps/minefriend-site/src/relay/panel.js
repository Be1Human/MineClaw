import { channels, dialValue, mismatches } from './session.js';
import { paintScope } from './scope.js';

export function attachPanel(root, actions) {
  const panel = root.querySelector('#panel'),
    open = root.querySelector('#open'),
    close = root.querySelector('#close');
  const field = root.querySelector('#dials'),
    feedback = root.querySelector('#feedback'),
    send = root.querySelector('#send');
  const scope = root.querySelector('#scope'),
    ctx = scope.getContext('2d'),
    graphics = root.querySelector('#graphics'),
    next = root.querySelector('#next');
  const abort = new AbortController(),
    listen = { signal: abort.signal };
  const knobs = channels.map((name, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'dial';
    const face = document.createElement('i');
    face.className = 'knob';
    face.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.textContent = name;
    const measure = document.createElement('output');
    measure.setAttribute('aria-hidden', 'true');
    b.append(face, label, measure);
    b.addEventListener('click', () => actions.turn(i), listen);
    return b;
  });
  field.replaceChildren(...knobs);
  open.addEventListener('click', actions.open, listen);
  close.addEventListener('click', actions.close, listen);
  send.addEventListener('click', actions.send, listen);
  next.addEventListener('click', actions.next, listen);
  root.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !panel.hidden) {
        e.preventDefault();
        actions.close();
      }
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
    },
    listen
  );

  return {
    render(state, expanded, availability) {
      const ready = availability === 'ready',
        linked = state.phase === 'linked',
        missing = mismatches(state);
      panel.hidden = !expanded;
      root.classList.toggle('panel-open', expanded);
      root.classList.toggle('linked', linked);
      open.hidden = expanded;
      open.disabled = !ready;
      close.disabled = !ready;
      root.querySelector('#status').textContent = ready
        ? { standby: '待机', tuning: '调谐中', linked: '已接通' }[state.phase]
        : '图形暂停';
      graphics.hidden = ready;
      graphics.textContent =
        availability === 'lost'
          ? '画面连接暂时中断。图形恢复后可继续当前调谐。'
          : ready
            ? ''
            : '此设备无法启动 WebGL 2。请打开浏览器的图形加速后重新载入。';
      send.hidden = linked;
      send.disabled = !ready || linked;
      next.hidden = !linked;
      next.disabled = !ready || !linked;
      root.querySelector('#panel-title').textContent = linked ? '收到回信' : '信号调谐';
      root.querySelector('#matched').textContent = String(3 - missing.length) + ' / 3 已对准';
      knobs.forEach((b, i) => {
        const correct = state.dials[i] === state.target[i],
          value = dialValue(i, state.dials[i]);
        b.disabled = !ready || linked;
        b.classList.toggle('tuned', correct);
        b.style.setProperty('--turn', String(-105 + state.dials[i] * 70) + 'deg');
        b.querySelector('output').textContent = (correct ? '✓ ' : '') + value;
        b.setAttribute('aria-label', channels[i] + ' ' + value + (correct ? ' 已对准' : '，转动一档'));
      });
      feedback.textContent = linked
        ? '“这里是山线另一端。你的信号很清楚。”'
        : state.report === 'mismatch'
          ? '待校准：' + missing.join('、')
          : missing.length
            ? '转动旋钮，使实线与目标虚线重合。'
            : '波形已重合，可以发报。';
      paintScope(ctx, scope.width, scope.height, state);
    },
    focusPanel() {
      (knobs.find((b) => !b.disabled) || next).focus({ preventScroll: true });
    },
    focusOpener() {
      open.focus({ preventScroll: true });
    },
    dispose() {
      abort.abort();
    },
  };
}
