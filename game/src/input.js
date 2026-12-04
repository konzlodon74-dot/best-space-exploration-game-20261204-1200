// input.js — keyboard + mouse. Held keys drive the ship; single presses
// (scan, dock, map, restart) are queued as one-shot actions. A mouse click
// drops a navigation waypoint the ship's nav arrow points toward.

export function makeInput(canvas, toWorld) {
  const input = {
    up: false, down: false, left: false, right: false,
    actions: [],        // one-shot: 'scan' | 'dock' | 'map' | 'restart'
    waypoint: null,     // {x, y} in world coords
  };
  const held = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };
  window.addEventListener('keydown', (e) => {
    if (held[e.code]) { input[held[e.code]] = true; e.preventDefault(); }
    if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'KeyE') { input.actions.push('scan'); e.preventDefault(); }
    if (e.code === 'KeyF') input.actions.push('dock');
    if (e.code === 'KeyM') input.actions.push('map');
    if (e.code === 'KeyR') input.actions.push('restart');
  });
  window.addEventListener('keyup', (e) => {
    if (held[e.code]) input[held[e.code]] = false;
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.waypoint = toWorld(e.clientX - rect.left, e.clientY - rect.top);
  });
  return input;
}

export function takeActions(input) {
  const a = input.actions;
  input.actions = [];
  return a;
}
