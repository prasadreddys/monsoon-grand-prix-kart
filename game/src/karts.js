// karts.js — drawing the karts themselves and the things they collect.
// One chunky rear-view kart, recoloured per racer, scaled by distance.

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wheel(ctx, x, y, w, h) {
  ctx.fillStyle = "#15131f";
  roundRect(ctx, x - w / 2, y - h, w, h, w * 0.32);
  ctx.fill();
  ctx.fillStyle = "#2c2a3d";
  roundRect(ctx, x - w / 2 + w * 0.14, y - h + h * 0.1, w * 0.72, h * 0.34, w * 0.2);
  ctx.fill();
  ctx.fillStyle = "#cfd6ff";
  ctx.beginPath();
  ctx.arc(x, y - h * 0.34, w * 0.17, 0, Math.PI * 2);
  ctx.fill();
}

// Draws a kart with its wheels on (cx, groundY), `w` pixels wide.
// tilt leans it into corners; flames, shield and spin are race states.
export function drawKart(ctx, cx, groundY, w, racer, options = {}) {
  const tilt = options.tilt || 0;
  const bounce = options.bounce || 0;
  const spin = options.spin || 0;
  ctx.save();
  ctx.translate(cx, groundY + bounce);
  ctx.rotate(tilt + spin);
  const u = w / 100; // one kart unit

  // Shadow stays on the road even when the kart hops.
  ctx.fillStyle = "rgba(10,6,24,0.42)";
  ctx.beginPath();
  ctx.ellipse(0, 2 * u, 52 * u, 9 * u, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rear wheels are the biggest read at a glance, then the spoiler.
  wheel(ctx, -43 * u, 0, 27 * u, 40 * u);
  wheel(ctx, 43 * u, 0, 27 * u, 40 * u);
  ctx.fillStyle = racer.color;
  roundRect(ctx, -48 * u, -64 * u, 96 * u, 10 * u, 5 * u);
  ctx.fill();
  ctx.fillStyle = racer.accent;
  ctx.fillRect(-48 * u, -57 * u, 96 * u, 3 * u);
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = `900 ${11 * u}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText(String(racer.number), 0, -55.5 * u);
  ctx.fillStyle = "#221d33";
  ctx.fillRect(-38 * u, -57 * u, 7 * u, 18 * u);
  ctx.fillRect(31 * u, -57 * u, 7 * u, 18 * u);
  ctx.fillStyle = racer.accent;
  roundRect(ctx, -52 * u, -70 * u, 7 * u, 20 * u, 3 * u);
  ctx.fill();
  roundRect(ctx, 45 * u, -70 * u, 7 * u, 20 * u, 3 * u);
  ctx.fill();

  // Body shell with a bright centre stripe.
  const body = ctx.createLinearGradient(0, -46 * u, 0, -8 * u);
  body.addColorStop(0, racer.color);
  body.addColorStop(1, shade(racer.color, -38));
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-42 * u, -10 * u);
  ctx.quadraticCurveTo(-44 * u, -38 * u, -26 * u, -44 * u);
  ctx.lineTo(26 * u, -44 * u);
  ctx.quadraticCurveTo(44 * u, -38 * u, 42 * u, -10 * u);
  ctx.quadraticCurveTo(0, -2 * u, -42 * u, -10 * u);
  ctx.fill();
  ctx.fillStyle = racer.accent;
  ctx.beginPath();
  ctx.moveTo(-9 * u, -44 * u);
  ctx.lineTo(9 * u, -44 * u);
  ctx.lineTo(13 * u, -8 * u);
  ctx.lineTo(-13 * u, -8 * u);
  ctx.closePath();
  ctx.fill();

  // Exhausts and tail lights.
  ctx.fillStyle = "#8f97b8";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 24 * u, -13 * u, 7 * u, 5 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2a2438";
    ctx.beginPath();
    ctx.ellipse(side * 24 * u, -13 * u, 4 * u, 3 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff3355";
    roundRect(ctx, side * 36 * u - 6 * u, -30 * u, 12 * u, 6 * u, 3 * u);
    ctx.fill();
    ctx.fillStyle = "#8f97b8";
  }

  if (options.flames) drawFlames(ctx, u, options.flamePower || 1);

  // Driver: suit, arms to the wheel, helmet with a racing stripe.
  ctx.fillStyle = racer.accent;
  roundRect(ctx, -14 * u, -64 * u, 28 * u, 28 * u, 11 * u);
  ctx.fill();
  ctx.strokeStyle = racer.accent;
  ctx.lineWidth = 6.5 * u;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-12 * u, -56 * u);
  ctx.quadraticCurveTo(-22 * u, -47 * u, -17 * u, -37 * u);
  ctx.moveTo(12 * u, -56 * u);
  ctx.quadraticCurveTo(22 * u, -47 * u, 17 * u, -37 * u);
  ctx.stroke();
  // Steering wheel the arms are reaching for.
  ctx.strokeStyle = "#221d33";
  ctx.lineWidth = 4.5 * u;
  ctx.beginPath();
  ctx.ellipse(0, -40 * u, 13 * u, 8 * u, 0, 0, Math.PI * 2);
  ctx.stroke();
  const helmet = ctx.createRadialGradient(-6 * u, -82 * u, 3 * u, 0, -75 * u, 20 * u);
  helmet.addColorStop(0, "#ffffff");
  helmet.addColorStop(0.35, racer.helmet);
  helmet.addColorStop(1, shade(racer.helmet, -30));
  ctx.fillStyle = helmet;
  ctx.beginPath();
  ctx.arc(0, -75 * u, 15.5 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = racer.color;
  ctx.beginPath();
  ctx.moveTo(-5 * u, -90 * u);
  ctx.quadraticCurveTo(0, -92 * u, 5 * u, -90 * u);
  ctx.lineTo(4 * u, -61 * u);
  ctx.lineTo(-4 * u, -61 * u);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(18,24,48,0.88)";
  roundRect(ctx, -12 * u, -81 * u, 24 * u, 8 * u, 4 * u);
  ctx.fill();

  if (options.shield) {
    ctx.strokeStyle = "rgba(90,220,255,0.95)";
    ctx.lineWidth = 3.5 * u;
    ctx.fillStyle = "rgba(90,220,255,0.16)";
    ctx.beginPath();
    ctx.ellipse(0, -48 * u, 58 * u, 54 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    ctx.arc(-26 * u, -78 * u, 16 * u, Math.PI * 0.9, Math.PI * 1.5);
    ctx.stroke();
  }
  if (options.starGlow) {
    ctx.strokeStyle = "rgba(255,225,77,0.9)";
    ctx.lineWidth = 3 * u;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + (options.time || 0) * 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 52 * u, -48 * u + Math.sin(a) * 46 * u);
      ctx.lineTo(Math.cos(a) * 64 * u, -48 * u + Math.sin(a) * 56 * u);
      ctx.stroke();
    }
  }
  ctx.restore();

  if (options.nameTag && w > 46) {
    ctx.save();
    ctx.font = `900 ${Math.max(11, w * 0.14)}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = "center";
    const label = racer.name;
    const tw = ctx.measureText(label).width + 16;
    ctx.fillStyle = "rgba(14,8,32,0.72)";
    roundRect(ctx, cx - tw / 2, groundY - w * 1.18, tw, Math.max(16, w * 0.2), 8);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(label, cx, groundY - w * 1.18 + Math.max(12, w * 0.15));
    ctx.restore();
  }
}

function drawFlames(ctx, u, power) {
  for (const side of [-1, 1]) {
    const flicker = 0.85 + Math.random() * 0.4;
    const len = (34 + power * 26) * u * flicker;
    const flame = ctx.createLinearGradient(side * 24 * u, -12 * u, side * 24 * u, -12 * u + len);
    flame.addColorStop(0, "#fff7ae");
    flame.addColorStop(0.35, "#ffb300");
    flame.addColorStop(0.75, "#ff5722");
    flame.addColorStop(1, "rgba(255,60,40,0)");
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(side * 24 * u - 8 * u, -12 * u);
    ctx.quadraticCurveTo(side * 24 * u, -12 * u + len, side * 24 * u + 8 * u, -12 * u);
    ctx.closePath();
    ctx.fill();
  }
}

// The floating prize box every kart racer is judged by. It spins, glows
// and carries a fat question mark that reads at thumbnail size.
export function drawItemBox(ctx, cx, cy, size, time) {
  const bob = Math.sin(time * 3.2 + cx * 0.01) * size * 0.08;
  const squash = 0.72 + Math.abs(Math.sin(time * 2.4 + cx * 0.005)) * 0.28;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(squash, 1);
  const glow = ctx.createRadialGradient(0, 0, size * 0.1, 0, 0, size * 1.15);
  glow.addColorStop(0, "rgba(255,220,90,0.55)");
  glow.addColorStop(1, "rgba(255,220,90,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.15, 0, Math.PI * 2);
  ctx.fill();
  const face = ctx.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
  face.addColorStop(0, "#ffe873");
  face.addColorStop(0.55, "#ffb300");
  face.addColorStop(1, "#ff7a1a");
  ctx.fillStyle = face;
  roundRect(ctx, -size / 2, -size / 2, size, size, size * 0.18);
  ctx.fill();
  ctx.lineWidth = Math.max(2, size * 0.07);
  ctx.strokeStyle = "#fff6d8";
  ctx.stroke();
  ctx.fillStyle = "#7a2e00";
  ctx.font = `900 ${size * 0.78}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("?", 0, size * 0.04);
  ctx.restore();
}

export function drawSlick(ctx, cx, cy, w) {
  ctx.save();
  ctx.fillStyle = "rgba(255,170,0,0.9)";
  ctx.beginPath();
  ctx.ellipse(cx, cy, w * 0.5, w * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,230,140,0.95)";
  ctx.beginPath();
  ctx.ellipse(cx - w * 0.14, cy - w * 0.03, w * 0.22, w * 0.07, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amount));
  return `rgb(${r},${g},${b})`;
}

export { roundRect };
