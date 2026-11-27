// Keyboard and pointer input. Held keys give a steering direction; one-shot
// presses (flap, start, pause, restart, mute) are queued as bit flags and
// taken once by the loop, so a press between two frames is never lost and
// never counted twice.

export const ACTION_FLAP = 1;
export const ACTION_DUCK = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;
export const ACTION_RESTART = 16;
export const ACTION_MUTE = 32;

const FLAP = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const RESTART = new Set(['KeyR']);
const MUTE = new Set(['KeyM']);
const SLOW = new Set(['ArrowLeft', 'KeyA']);
const FAST = new Set(['ArrowRight', 'KeyD']);

export function createInput(target) {
  let slow = false;
  let fast = false;
  let duckHeld = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (FLAP.has(event.code)) {
      if (!event.repeat) actions |= ACTION_FLAP | ACTION_CONFIRM;
    } else if (DUCK.has(event.code)) {
      duckHeld = true;
      if (!event.repeat) actions |= ACTION_DUCK;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (SLOW.has(event.code)) {
      slow = true;
    } else if (FAST.has(event.code)) {
      fast = true;
    } else {
      return;
    }
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (DUCK.has(event.code)) duckHeld = false;
    else if (SLOW.has(event.code)) slow = false;
    else if (FAST.has(event.code)) fast = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    slow = false;
    fast = false;
    duckHeld = false;
  });
  // A click or tap flaps (and confirms on menus).
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_FLAP | ACTION_CONFIRM;
  });

  return {
    /** -1 to ease off, 1 to push on, 0 to hold the stage's pace. */
    pace() {
      return (fast ? 1 : 0) - (slow ? 1 : 0);
    },
    duckHeld() {
      return duckHeld;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
