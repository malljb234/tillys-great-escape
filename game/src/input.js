// Keyboard, mouse and on-screen buttons. One clear job: turn raw device
// events into a small per-frame input state the world step can read, with
// edge detection (justPressed) so taps and holds behave differently.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, clicked: false, down: false };
  const buttons = [];

  function keyName(event) {
    const k = event.key;
    if (k === ' ') return 'Space';
    if (k.length === 1) return k.toLowerCase();
    return k;
  }

  function onKeyDown(event) {
    const name = keyName(event);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
    }
    if (!keys.has(name)) pressed.add(name);
    keys.add(name);
  }

  function onKeyUp(event) {
    keys.delete(keyName(event));
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function onMouseMove(event) {
    const p = canvasPoint(event);
    mouse.x = p.x;
    mouse.y = p.y;
  }

  function onMouseDown(event) {
    const p = canvasPoint(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
  }

  function onMouseUp() {
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  return {
    keys,
    mouse,
    buttons,
    down(name) {
      return keys.has(name);
    },
    justPressed(name) {
      return pressed.has(name);
    },
    // Buttons drawn on the canvas register here each frame; a click on one
    // counts as pressing its action for exactly one frame.
    registerButton(rect, action) {
      buttons.push({ ...rect, action });
    },
    clickButtonAt(x, y) {
      for (const b of buttons) {
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.action;
      }
      return null;
    },
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
      buttons.length = 0;
    },
  };
}
