// Keyboard and mouse intents: the game reads these, it never reads events directly.
export function createInput(canvas) {
  const input = {
    mouseX: -1, mouseY: -1, mouseDown: false, clicked: null,
    keys: new Set(), pressed: new Set(),
  };
  function pos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }
  canvas.addEventListener('mousemove', (event) => {
    const p = pos(event);
    input.mouseX = p.x; input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = pos(event);
    input.mouseX = p.x; input.mouseY = p.y; input.mouseDown = true;
    input.clicked = { x: p.x, y: p.y };
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys.add(event.key.toLowerCase());
    input.pressed.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.key.toLowerCase()));
  input.consumeClick = () => {
    const c = input.clicked;
    input.clicked = null;
    return c;
  };
  input.consumeKey = (key) => {
    const k = key.toLowerCase();
    if (!input.pressed.has(k)) return false;
    input.pressed.delete(k);
    return true;
  };
  input.clearPressed = () => input.pressed.clear();
  return input;
}
