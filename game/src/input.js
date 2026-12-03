// Keyboard and mouse, read once a frame: arrows/WASD to drive, Shift to spend
// nitro, P or Escape to pause, Enter/Space to confirm, R to race again.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';
export const ACTION_NITRO = 'nitro';

const KEY_BINDINGS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: ACTION_NITRO, ShiftRight: ACTION_NITRO,
  Enter: ACTION_CONFIRM, Space: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE, Escape: ACTION_PAUSE,
  KeyR: ACTION_RESTART,
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let mouseX = 0;
  let mouseY = 0;
  let mousePressed = false;

  function onKeyDown(event) {
    const action = KEY_BINDINGS[event.code];
    if (action === undefined) return;
    event.preventDefault();
    if (!event.repeat) pressed.add(action);
    held.add(action);
  }

  function onKeyUp(event) {
    const action = KEY_BINDINGS[event.code];
    if (action === undefined) return;
    held.delete(action);
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
  }

  function onMouseDown(event) {
    onMouseMove(event);
    mousePressed = true;
    pressed.add(ACTION_CONFIRM);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    /** True while the key is held. */
    held(action) { return held.has(action); },
    /** True only on the frame the key went down. */
    pressed(action) { return pressed.has(action); },
    get mouse() { return { x: mouseX, y: mouseY, pressed: mousePressed }; },
    /** Call once a frame, after the game has read the input. */
    endFrame() { pressed.clear(); mousePressed = false; },
  };
}
