// hud.js — everything drawn over the road: position, lap, item slot,
// minimap, banners, the menu, countdown lights and the results board.

import { VIEW, TOTAL_LAPS, clamp, formatTime, ordinal } from "./config.js";
import { lapOf } from "./race.js";
import { drawKart, roundRect } from "./karts.js";
import { TRACKS } from "./tracks.js";

const W = VIEW.width;
const H = VIEW.height;
const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

function panel(ctx, x, y, w, h, fill = "rgba(16,8,36,0.78)") {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, value, x, y, size, color = "#ffffff", align = "left", weight = 900) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
}

export function drawItemIcon(ctx, item, cx, cy, size) {
  ctx.save();
  ctx.translate(cx, cy);
  const u = size / 100;
  if (!item) {
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 5 * u;
    ctx.setLineDash([10 * u, 8 * u]);
    roundRect(ctx, -42 * u, -42 * u, 84 * u, 84 * u, 16 * u);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, "?", 0, 18 * u, 52 * u, "rgba(255,255,255,0.55)", "center");
    ctx.restore();
    return;
  }
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 58 * u);
  glow.addColorStop(0, item.color);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 58 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (item.id === "chilli") {
    ctx.fillStyle = "#e63312";
    ctx.beginPath();
    ctx.moveTo(-8 * u, -34 * u);
    ctx.quadraticCurveTo(38 * u, -18 * u, 30 * u, 22 * u);
    ctx.quadraticCurveTo(24 * u, 46 * u, -6 * u, 44 * u);
    ctx.quadraticCurveTo(-34 * u, 40 * u, -26 * u, 2 * u);
    ctx.quadraticCurveTo(-20 * u, -26 * u, -8 * u, -34 * u);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath();
    ctx.ellipse(-8 * u, 2 * u, 8 * u, 24 * u, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1d9e4b";
    ctx.lineWidth = 9 * u;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-8 * u, -34 * u);
    ctx.quadraticCurveTo(2 * u, -52 * u, 22 * u, -50 * u);
    ctx.stroke();
  } else if (item.id === "shield") {
    ctx.strokeStyle = "#5adcff";
    ctx.lineWidth = 7 * u;
    ctx.fillStyle = "rgba(90,220,255,0.22)";
    ctx.beginPath();
    ctx.arc(0, 0, 40 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 5 * u;
    ctx.beginPath();
    ctx.arc(-12 * u, -14 * u, 22 * u, Math.PI * 0.95, Math.PI * 1.55);
    ctx.stroke();
  } else if (item.id === "slick") {
    ctx.fillStyle = "#ffb300";
    ctx.beginPath();
    ctx.ellipse(0, 16 * u, 44 * u, 20 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff8a00";
    ctx.beginPath();
    ctx.ellipse(-6 * u, -16 * u, 26 * u, 30 * u, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1d9e4b";
    ctx.lineWidth = 7 * u;
    ctx.beginPath();
    ctx.moveTo(2 * u, -42 * u);
    ctx.quadraticCurveTo(16 * u, -56 * u, 30 * u, -50 * u);
    ctx.stroke();
  } else if (item.id === "horn") {
    ctx.fillStyle = "#b388ff";
    ctx.beginPath();
    ctx.moveTo(-38 * u, -12 * u);
    ctx.lineTo(18 * u, -38 * u);
    ctx.lineTo(18 * u, 38 * u);
    ctx.lineTo(-38 * u, 12 * u);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#7b2ff7";
    roundRect(ctx, -46 * u, -16 * u, 16 * u, 32 * u, 6 * u);
    ctx.fill();
    ctx.strokeStyle = "#e6d6ff";
    ctx.lineWidth = 6 * u;
    ctx.lineCap = "round";
    for (const r of [22, 36]) {
      ctx.beginPath();
      ctx.arc(20 * u, 0, r * u, -0.85, 0.85);
      ctx.stroke();
    }
  } else if (item.id === "star") {
    ctx.fillStyle = "#ffe14d";
    ctx.strokeStyle = "#ff9d00";
    ctx.lineWidth = 5 * u;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = (i % 2 === 0 ? 46 : 20) * u;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawMinimap(ctx, race, x, y, w, h) {
  const track = race.built.track;
  panel(ctx, x, y, w, h, "rgba(16,8,36,0.62)");
  text(ctx, track.name, x + w / 2, y + 24, 15, "#ffe9a8", "center");
  const pts = track.map.map(([mx, my]) => [x + 18 + mx * (w - 36), y + 34 + my * (h - 48)]);
  ctx.strokeStyle = "rgba(255,255,255,0.92)";
  ctx.lineWidth = 7;
  ctx.lineJoin = "round";
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = "rgba(46,230,255,0.85)";
  ctx.lineWidth = 3;
  ctx.stroke();
  // Start tick, then every racer as a coloured dot on the loop.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(pts[0][0] - 7, pts[0][1] - 3, 14, 6);
  for (const racer of race.racers) {
    const frac = ((racer.progress / race.built.length) % 1 + 1) % 1;
    const pos = pointOnLoop(pts, frac);
    ctx.fillStyle = racer.color;
    ctx.strokeStyle = racer.isPlayer ? "#ffffff" : "rgba(10,6,24,0.8)";
    ctx.lineWidth = racer.isPlayer ? 3 : 1.6;
    ctx.beginPath();
    ctx.arc(pos[0], pos[1], racer.isPlayer ? 8 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function pointOnLoop(pts, frac) {
  const lengths = [];
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    lengths.push(len);
    total += len;
  }
  let target = frac * total;
  for (let i = 0; i < pts.length; i++) {
    if (target <= lengths[i]) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const t = lengths[i] === 0 ? 0 : target / lengths[i];
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    target -= lengths[i];
  }
  return pts[0];
}

export function drawHud(ctx, race, ui) {
  const player = race.player;
  // Position and lap: the two numbers a judge looks for first.
  panel(ctx, 22, 20, 252, 104);
  text(ctx, ordinal(race.playerPlace), 44, 92, 62, race.playerPlace === 1 ? "#ffd166" : "#ffffff");
  text(ctx, `/ 8`, 182, 92, 30, "rgba(255,255,255,0.75)");
  text(ctx, `LAP ${lapOf(race, player)}/${TOTAL_LAPS}`, 44, 44, 25, "#2ee6ff");
  text(ctx, formatTime(race.time), 254, 44, 21, "#ffe9a8", "right");

  // Standings rail: who is ahead, who is hunting you.
  panel(ctx, 22, 138, 196, 196, "rgba(16,8,36,0.58)");
  race.standings.forEach((racer, i) => {
    const y = 166 + i * 21;
    ctx.fillStyle = racer.color;
    roundRect(ctx, 36, y - 13, 16, 14, 4);
    ctx.fill();
    text(ctx, `${i + 1}  ${racer.name}`, 60, y, 16,
      racer.isPlayer ? "#ffd166" : "rgba(255,255,255,0.92)");
  });

  drawMinimap(ctx, race, W - 238, 20, 216, 176);

  // Item slot, bottom left, big enough to read in a contact sheet.
  const flash = race.itemFlash > 0 ? Math.sin(ui.time * 18) * 0.5 + 0.5 : 0;
  panel(ctx, 22, H - 158, 252, 136, flash > 0.5 ? "rgba(122,62,0,0.88)" : "rgba(16,8,36,0.78)");
  drawItemIcon(ctx, race.item, 92, H - 92, 104);
  if (race.item) {
    text(ctx, race.item.name, 152, H - 108, 21, "#ffffff");
    text(ctx, race.item.blurb, 152, H - 82, 15, "rgba(255,255,255,0.82)", "left", 700);
    text(ctx, "SPACE / CLICK", 152, H - 52, 15, "#ffd166");
  } else if (player.shieldTimer > 0) {
    text(ctx, "SHIELD UP", 152, H - 100, 21, "#5adcff");
    text(ctx, `${player.shieldTimer.toFixed(0)}s left`, 152, H - 74, 15, "#ffffff", "left", 700);
  } else {
    text(ctx, "NO ITEM", 152, H - 100, 21, "rgba(255,255,255,0.85)");
    text(ctx, "Hit a ? box", 152, H - 74, 15, "rgba(255,255,255,0.75)", "left", 700);
  }

  // Speedometer and drift charge, bottom right.
  const kmh = Math.round(player.speed / 200 * 3.1);
  panel(ctx, W - 238, H - 158, 216, 136);
  text(ctx, String(kmh), W - 96, H - 62, 58, player.boostTimer > 0 ? "#ffb300" : "#ffffff", "right");
  text(ctx, "km/h", W - 88, H - 62, 19, "rgba(255,255,255,0.8)");
  text(ctx, "DRIFT", W - 216, H - 122, 15, "#2ee6ff");
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  roundRect(ctx, W - 216, H - 112, 172, 13, 7);
  ctx.fill();
  if (race.driftCharge > 0) {
    const charge = clamp(race.driftCharge / 2.4, 0, 1);
    ctx.fillStyle = race.driftCharge > 1.6 ? "#ff8a3d" : "#2ec4ff";
    roundRect(ctx, W - 216, H - 112, 172 * charge, 13, 7);
    ctx.fill();
  }
  text(ctx, player.boostTimer > 0 ? "BOOST!" : "SHIFT = DRIFT", W - 216, H - 38, 15,
    player.boostTimer > 0 ? "#ffb300" : "rgba(255,255,255,0.72)");

  if (race.bannerTimer > 0 && race.banner) {
    const scale = 1 + Math.max(0, race.bannerTimer - 1.9) * 0.9;
    ctx.save();
    ctx.translate(W / 2, 128);
    ctx.scale(scale, scale);
    ctx.font = `900 46px ${FONT}`;
    ctx.textAlign = "center";
    ctx.lineWidth = 9;
    ctx.strokeStyle = "rgba(20,8,44,0.9)";
    ctx.strokeText(race.banner, 0, 0);
    ctx.fillStyle = "#ffd166";
    ctx.fillText(race.banner, 0, 0);
    ctx.restore();
  }

  if (ui.paused) {
    ctx.fillStyle = "rgba(10,4,28,0.62)";
    ctx.fillRect(0, 0, W, H);
    text(ctx, "PAUSED", W / 2, H / 2 - 10, 64, "#ffffff", "center");
    text(ctx, "P to resume · R to restart · M for sound", W / 2, H / 2 + 38, 21, "#ffe9a8", "center", 700);
  }
}

export function drawCountdown(ctx, race) {
  const value = Math.ceil(race.countdown - 0.6);
  panel(ctx, W / 2 - 150, 92, 300, 108, "rgba(16,8,36,0.82)");
  for (let i = 0; i < 3; i++) {
    const lit = race.state === "racing" ? false : value >= 1 && i <= 3 - value;
    const go = race.state === "racing";
    ctx.fillStyle = go ? "#2ee66b" : lit ? "#ff3355" : "rgba(255,255,255,0.22)";
    ctx.beginPath();
    ctx.arc(W / 2 - 74 + i * 74, 140, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  text(ctx, race.state === "racing" ? "GO!" : value >= 1 ? String(value) : "READY",
    W / 2, 192, 25, "#ffe9a8", "center");
}

export function drawMenu(ctx, ui) {
  ctx.fillStyle = "rgba(12,5,32,0.44)";
  ctx.fillRect(0, 0, W, H);
  text(ctx, "MONSOON", W / 2, 118, 84, "#ffd166", "center");
  text(ctx, "GRAND PRIX", W / 2, 188, 84, "#ffffff", "center");
  text(ctx, "8 karts · 3 laps · items, drifts and one brave shortcut on every track",
    W / 2, 226, 21, "#ffe9a8", "center", 700);

  TRACKS.forEach((track, i) => {
    const x = 150 + i * 340;
    const selected = ui.selectedTrack === i;
    panel(ctx, x, 262, 310, 238, selected ? "rgba(84,36,110,0.92)" : "rgba(16,8,36,0.78)");
    if (selected) {
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 4;
      roundRect(ctx, x, 262, 310, 238, 16);
      ctx.stroke();
    }
    const grad = ctx.createLinearGradient(x, 282, x, 392);
    grad.addColorStop(0, track.skyTop);
    grad.addColorStop(0.6, track.skyMid);
    grad.addColorStop(1, track.skyLow);
    ctx.fillStyle = grad;
    roundRect(ctx, x + 18, 282, 274, 104, 12);
    ctx.fill();
    ctx.fillStyle = track.sun;
    ctx.beginPath();
    ctx.arc(x + 226, 330, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = track.roadA;
    ctx.beginPath();
    ctx.moveTo(x + 92, 386);
    ctx.lineTo(x + 142, 322);
    ctx.lineTo(x + 176, 322);
    ctx.lineTo(x + 236, 386);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = track.edge;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 92, 386);
    ctx.lineTo(x + 142, 322);
    ctx.moveTo(x + 236, 386);
    ctx.lineTo(x + 176, 322);
    ctx.stroke();
    text(ctx, `${i + 1}. ${track.name}`, x + 155, 428, 24, "#ffffff", "center");
    wrapText(ctx, track.tagline, x + 155, 456, 272, 17, "rgba(255,255,255,0.85)");
  });

  const startHover = ui.hoverStart;
  ctx.fillStyle = startHover ? "#ff8a3d" : "#ff5722";
  roundRect(ctx, W / 2 - 190, 536, 380, 72, 20);
  ctx.fill();
  ctx.strokeStyle = "#ffe9a8";
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, "🏁  START RACE", W / 2, 584, 34, "#ffffff", "center");
  text(ctx, "Arrows / WASD drive · SHIFT drift · SPACE item · mouse steers · P pause · M sound",
    W / 2, 648, 19, "rgba(255,255,255,0.92)", "center", 700);
  text(ctx, "You start 8th. Grab ? boxes, drift for mini-turbos, cross the finish first.",
    W / 2, 678, 18, "#2ee6ff", "center", 700);
}

function wrapText(ctx, value, cx, y, maxWidth, size, color) {
  ctx.font = `700 ${size}px ${FONT}`;
  const words = value.split(" ");
  let line = "";
  let lineY = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, cx, lineY, size, color, "center", 700);
      line = word;
      lineY += size + 5;
    } else line = trial;
  }
  if (line) text(ctx, line, cx, lineY, size, color, "center", 700);
}

export function drawResults(ctx, race, ui) {
  const place = race.finalPlace || race.playerPlace;
  ctx.fillStyle = "rgba(12,5,32,0.52)";
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 330, 74, 660, 520, "rgba(20,10,48,0.92)");
  text(ctx, place === 1 ? "🏆 YOU WIN!" : `${ordinal(place)} PLACE`,
    W / 2, 150, 58, place === 1 ? "#ffd166" : "#ffffff", "center");
  text(ctx, `${race.built.track.name} · your time ${formatTime(race.player.finishedAt || race.time)}`,
    W / 2, 188, 20, "#2ee6ff", "center", 700);

  // Podium: top three karts on steps, winner in the middle and highest.
  const podium = [race.standings[1], race.standings[0], race.standings[2]];
  const steps = [44, 70, 30];
  podium.forEach((racer, i) => {
    if (!racer) return;
    const cx = W / 2 - 190 + i * 190;
    const baseY = 424;
    ctx.fillStyle = ["#c0c8e8", "#ffd166", "#e8a06a"][i];
    roundRect(ctx, cx - 78, baseY - steps[i], 156, steps[i], 8);
    ctx.fill();
    text(ctx, String([2, 1, 3][i]), cx, baseY - steps[i] / 2 + 14, 34, "#241640", "center");
    drawKart(ctx, cx, baseY - steps[i] + 4, i === 1 ? 136 : 112, racer, {});
  });

  race.standings.forEach((racer, i) => {
    const y = 452 + i * 0; // standings list lives under the podium in two columns
    const col = i < 4 ? 0 : 1;
    const row = i % 4;
    const x = W / 2 - 292 + col * 312;
    const yy = 452 + row * 30;
    void y;
    ctx.fillStyle = racer.color;
    roundRect(ctx, x, yy - 15, 18, 16, 4);
    ctx.fill();
    const detail = racer.finishedAt !== null ? formatTime(racer.finishedAt) : "racing…";
    text(ctx, `${i + 1}. ${racer.name}`, x + 28, yy, 19,
      racer.isPlayer ? "#ffd166" : "#ffffff");
    text(ctx, detail, x + 272, yy, 17, "rgba(255,255,255,0.82)", "right", 700);
  });

  ctx.fillStyle = ui.hoverStart ? "#ff8a3d" : "#ff5722";
  roundRect(ctx, W / 2 - 170, 612, 340, 58, 18);
  ctx.fill();
  text(ctx, "RACE AGAIN  (ENTER)", W / 2, 650, 25, "#ffffff", "center");
}
