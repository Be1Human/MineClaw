import { createRailway } from './scene.js';
import { attachPanel } from './panel.js';
import { newSession, openTerminal, turnDial, transmit, nextSignal } from './session.js';

const root = document.querySelector('#game');
let state = newSession();
let expanded = false;
let unmount;

function mount() {
  const canvas = root.querySelector('#world');
  let availability = 'starting';
  let railway;

  function render() {
    panel.render(state, expanded, availability);
  }
  function apply(nextState) {
    if (nextState !== state) {
      state = nextState;
      railway.update(state);
    }
    render();
  }
  function open() {
    if (availability !== 'ready') return;
    expanded = true;
    apply(openTerminal(state));
    panel.focusPanel();
  }
  function close() {
    if (availability !== 'ready') return;
    expanded = false;
    render();
    panel.focusOpener();
  }
  const panel = attachPanel(root, {
    open,
    close,
    turn(index) {
      if (expanded && availability === 'ready') apply(turnDial(state, index));
    },
    send() {
      if (expanded && availability === 'ready') apply(transmit(state));
    },
    next() {
      if (!expanded || availability !== 'ready' || state.phase !== 'linked') return;
      expanded = false;
      apply(nextSignal(state));
      panel.focusOpener();
    },
  });
  try {
    railway = createRailway(canvas, state, open, (status) => {
      availability = status;
      render();
    });
    availability = 'ready';
  } catch (error) {
    availability = 'unavailable';
    console.error('中继站图形初始化失败', error);
  }
  render();
  return () => {
    panel.dispose();
    railway?.dispose();
    // A BFCache restoration needs an element with a fresh WebGL context.
    canvas.replaceWith(canvas.cloneNode(false));
  };
}

unmount = mount();
window.addEventListener('pagehide', () => {
  unmount?.();
  unmount = undefined;
});
window.addEventListener('pageshow', () => {
  if (!unmount) unmount = mount();
});
