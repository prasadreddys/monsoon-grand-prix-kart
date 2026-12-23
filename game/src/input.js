// input.js — keyboard and mouse, mapped to plain driving booleans.

export function createInput(canvas, hooks) {
  const keys = new Set();
  const input = {
    up: false, down: false, left: false, right: false, drift: false,
    mouseSteer: 0, mouseDown: false, mouseX: 0, mouseY: 0,
  };

  function refresh() {
    input.up = keys.has("arrowup") || keys.has("w");
    input.down = keys.has("arrowdown") || keys.has("s");
    input.left = keys.has("arrowleft") || keys.has("a") || input.mouseSteer < 0;
    input.right = keys.has("arrowright") || keys.has("d") || input.mouseSteer > 0;
    input.drift = keys.has("shift") || keys.has("x");
  }

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(key);
    refresh();
    if (key === " " || key === "e") hooks.onItem();
    if (key === "enter") hooks.onConfirm();
    if (key === "p" || key === "escape") hooks.onPause();
    if (key === "r") hooks.onRestart();
    if (key === "m") hooks.onMute();
    if (key === "1" || key === "2" || key === "3") hooks.onTrack(Number(key) - 1);
  });
  window.addEventListener("keyup", (event) => {
    keys.delete(event.key.toLowerCase());
    refresh();
  });
  window.addEventListener("blur", () => {
    keys.clear();
    input.mouseSteer = 0;
    input.mouseDown = false;
    refresh();
  });

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * canvas.width,
      y: (event.clientY - rect.top) / rect.height * canvas.height,
    };
  }

  canvas.addEventListener("pointermove", (event) => {
    const point = canvasPoint(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    if (input.mouseDown) {
      // Hold and lean: the kart steers toward the pointer side.
      input.mouseSteer = point.x < canvas.width * 0.42 ? -1
        : point.x > canvas.width * 0.58 ? 1 : 0;
      refresh();
    }
    hooks.onHover(point.x, point.y);
  });
  canvas.addEventListener("pointerdown", (event) => {
    const point = canvasPoint(event);
    input.mouseDown = true;
    input.mouseX = point.x;
    input.mouseY = point.y;
    hooks.onClick(point.x, point.y);
  });
  window.addEventListener("pointerup", () => {
    input.mouseDown = false;
    input.mouseSteer = 0;
    refresh();
  });

  return input;
}
