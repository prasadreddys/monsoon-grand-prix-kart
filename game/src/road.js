// road.js — the pseudo-3D renderer: sky, projected road segments,
// roadside furniture, item boxes, boost pads and the rival karts.

import {
  VIEW, SEGMENT_LENGTH, ROAD_WIDTH, CAMERA_HEIGHT, CAMERA_DEPTH,
  DRAW_DISTANCE, FOG_DENSITY, clamp,
} from "./config.js";
import { drawKart, drawItemBox, drawSlick, roundRect } from "./karts.js";

const W = VIEW.width;
const H = VIEW.height;
export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;

function project(point, cameraX, cameraY, cameraZ) {
  point.camera.x = point.world.x - cameraX;
  point.camera.y = point.world.y - cameraY;
  point.camera.z = point.world.z - cameraZ;
  point.screen.scale = CAMERA_DEPTH / Math.max(1, point.camera.z);
  point.screen.x = Math.round(W / 2 + point.screen.scale * point.camera.x * W / 2);
  point.screen.y = Math.round(H / 2 - point.screen.scale * point.camera.y * H / 2);
  point.screen.w = Math.round(point.screen.scale * ROAD_WIDTH * W / 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

export function drawSky(ctx, track, skyOffset, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  sky.addColorStop(0, track.skyTop);
  sky.addColorStop(0.55, track.skyMid);
  sky.addColorStop(1, track.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  if (track.id === "alpine") {
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 90; i++) {
      const x = ((i * 173 + 41) % W);
      const y = (i * 97) % 300;
      ctx.globalAlpha = 0.35 + ((i * 31) % 60) / 100;
      ctx.fillRect(x, y, 2.4, 2.4);
    }
    ctx.globalAlpha = 1;
    for (let band = 0; band < 3; band++) {
      ctx.strokeStyle = `rgba(64,255,170,${0.34 - band * 0.09})`;
      ctx.lineWidth = 26 - band * 6;
      ctx.beginPath();
      for (let x = -40; x <= W + 40; x += 40) {
        const y = 92 + band * 34 + Math.sin(x * 0.006 + time * 0.35 + band * 1.7) * 30;
        if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  // Sun or moon, low and huge: the postcard every screenshot shares.
  const sunX = W * 0.72 - (skyOffset * 0.12 % 240);
  const sunY = track.id === "alpine" ? 118 : 252;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 230);
  glow.addColorStop(0, track.sun);
  glow.addColorStop(0.28, "rgba(255,190,90,0.45)");
  glow.addColorStop(1, "rgba(255,190,90,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 240, sunY - 240, 480, 480);
  ctx.fillStyle = track.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, track.id === "alpine" ? 40 : 62, 0, Math.PI * 2);
  ctx.fill();
  if (track.id === "alpine") {
    ctx.fillStyle = "rgba(190,220,240,0.7)";
    ctx.beginPath();
    ctx.arc(sunX - 14, sunY - 8, 9, 0, Math.PI * 2);
    ctx.arc(sunX + 16, sunY + 14, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clouds drift against the curve parallax.
  ctx.fillStyle = track.id === "alpine" ? "rgba(200,230,255,0.20)" : "rgba(255,220,200,0.5)";
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 - skyOffset * 0.35) % (W + 320) + W + 320) % (W + 320) - 160;
    const cy = 58 + (i % 3) * 52;
    for (const [dx, dy, r] of [[0, 0, 44], [42, 8, 34], [-44, 10, 30], [8, -16, 30]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + dy, r * 1.7, r * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawFarSilhouette(ctx, track, skyOffset);
}

function drawFarSilhouette(ctx, track, skyOffset) {
  const horizon = H * 0.585;
  ctx.fillStyle = track.far;
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  for (let x = 0; x <= W; x += 32) {
    const wave = Math.sin((x + skyOffset * 0.8) * 0.008) * 44
      + Math.sin((x + skyOffset * 0.8) * 0.021) * 22;
    ctx.lineTo(x, horizon - 74 - Math.abs(wave));
  }
  ctx.lineTo(W, horizon);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = track.near;
  if (track.id === "harbour") {
    // Cranes and lit towers along the waterfront.
    for (let i = 0; i < 9; i++) {
      const x = ((i * 191 - skyOffset * 1.6) % (W + 240) + W + 240) % (W + 240) - 120;
      const towerH = 70 + ((i * 53) % 80);
      ctx.fillRect(x, horizon - towerH, 54, towerH);
      ctx.fillStyle = "rgba(255,214,120,0.95)";
      for (let wy = 0; wy < 5; wy++) {
        for (let wx = 0; wx < 3; wx++) {
          if ((i + wy + wx) % 2 === 0) ctx.fillRect(x + 8 + wx * 15, horizon - towerH + 10 + wy * 16, 7, 9);
        }
      }
      ctx.fillStyle = track.near;
      if (i % 3 === 0) {
        ctx.fillRect(x + 62, horizon - 128, 7, 128);
        ctx.fillRect(x + 30, horizon - 132, 96, 7);
        ctx.fillRect(x + 112, horizon - 132, 3, 42);
        ctx.fillRect(x + 102, horizon - 92, 22, 14);
      }
    }
  } else if (track.id === "canyon") {
    for (let i = 0; i < 7; i++) {
      const x = ((i * 257 - skyOffset * 1.6) % (W + 340) + W + 340) % (W + 340) - 170;
      const mesaH = 84 + ((i * 67) % 70);
      ctx.beginPath();
      ctx.moveTo(x, horizon);
      ctx.lineTo(x + 36, horizon - mesaH);
      ctx.lineTo(x + 196, horizon - mesaH);
      ctx.lineTo(x + 238, horizon);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 16; i++) {
      const x = ((i * 113 - skyOffset * 1.6) % (W + 160) + W + 160) % (W + 160) - 80;
      const pineH = 64 + ((i * 41) % 66);
      ctx.beginPath();
      ctx.moveTo(x, horizon);
      ctx.lineTo(x + 26, horizon - pineH);
      ctx.lineTo(x + 52, horizon);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.fillStyle = track.groundB;
  ctx.fillRect(0, horizon, W, H - horizon);
}

function drawScenery(ctx, kind, cx, groundY, w, track, time) {
  const u = w / 100;
  ctx.save();
  ctx.translate(cx, groundY);
  if (kind === "lantern") {
    ctx.strokeStyle = "#241640";
    ctx.lineWidth = 5 * u;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -150 * u);
    ctx.quadraticCurveTo(0, -168 * u, 30 * u, -168 * u);
    ctx.stroke();
    const glow = ctx.createRadialGradient(34 * u, -150 * u, 2, 34 * u, -150 * u, 46 * u);
    glow.addColorStop(0, "rgba(255,220,130,0.95)");
    glow.addColorStop(1, "rgba(255,220,130,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(34 * u, -150 * u, 46 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd166";
    roundRect(ctx, 24 * u, -164 * u, 20 * u, 28 * u, 8 * u);
    ctx.fill();
    ctx.fillStyle = "#ff4d6d";
    ctx.fillRect(24 * u, -164 * u, 20 * u, 6 * u);
    ctx.fillRect(24 * u, -142 * u, 20 * u, 6 * u);
  } else if (kind === "palm") {
    ctx.strokeStyle = "#5a3a22";
    ctx.lineWidth = 11 * u;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(14 * u, -90 * u, 38 * u, -158 * u);
    ctx.stroke();
    ctx.strokeStyle = "#1d9e75";
    ctx.lineWidth = 8 * u;
    for (let i = 0; i < 7; i++) {
      const a = -0.25 - i * 0.42;
      ctx.beginPath();
      ctx.moveTo(38 * u, -158 * u);
      ctx.quadraticCurveTo(
        38 * u + Math.cos(a) * 62 * u, -158 * u + Math.sin(a) * 52 * u - 18 * u,
        38 * u + Math.cos(a) * 104 * u, -158 * u + Math.sin(a) * 78 * u + 26 * u,
      );
      ctx.stroke();
    }
    ctx.fillStyle = "#8a5a2b";
    ctx.beginPath();
    ctx.arc(30 * u, -150 * u, 9 * u, 0, Math.PI * 2);
    ctx.arc(46 * u, -148 * u, 8 * u, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "pine") {
    ctx.fillStyle = "#4a3220";
    ctx.fillRect(-6 * u, -34 * u, 12 * u, 34 * u);
    for (let tier = 0; tier < 3; tier++) {
      const tw = (92 - tier * 24) * u;
      const ty = (-26 - tier * 52) * u;
      ctx.fillStyle = tier % 2 ? "#14532d" : "#166b3a";
      ctx.beginPath();
      ctx.moveTo(-tw / 2, ty);
      ctx.lineTo(0, ty - 74 * u);
      ctx.lineTo(tw / 2, ty);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.beginPath();
      ctx.moveTo(-tw * 0.22, ty - 46 * u);
      ctx.lineTo(0, ty - 74 * u);
      ctx.lineTo(tw * 0.22, ty - 46 * u);
      ctx.quadraticCurveTo(0, ty - 36 * u, -tw * 0.22, ty - 46 * u);
      ctx.fill();
    }
  } else if (kind === "rock") {
    ctx.fillStyle = track.id === "alpine" ? "#8fb6cc" : "#8a4f2e";
    ctx.beginPath();
    ctx.moveTo(-52 * u, 0);
    ctx.lineTo(-34 * u, -62 * u);
    ctx.lineTo(6 * u, -88 * u);
    ctx.lineTo(44 * u, -52 * u);
    ctx.lineTo(56 * u, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath();
    ctx.moveTo(-34 * u, -62 * u);
    ctx.lineTo(6 * u, -88 * u);
    ctx.lineTo(18 * u, -40 * u);
    ctx.lineTo(-16 * u, -34 * u);
    ctx.closePath();
    ctx.fill();
  } else if (kind === "cactus") {
    ctx.strokeStyle = "#1d7a4f";
    ctx.lineWidth = 17 * u;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -128 * u);
    ctx.moveTo(0, -84 * u);
    ctx.quadraticCurveTo(-40 * u, -84 * u, -40 * u, -118 * u);
    ctx.moveTo(0, -62 * u);
    ctx.quadraticCurveTo(40 * u, -62 * u, 40 * u, -98 * u);
    ctx.stroke();
    ctx.fillStyle = "#ff8fab";
    ctx.beginPath();
    ctx.arc(0, -136 * u, 10 * u, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "arch") {
    ctx.fillStyle = "#a85f36";
    ctx.fillRect(-86 * u, -150 * u, 30 * u, 150 * u);
    ctx.fillRect(56 * u, -150 * u, 30 * u, 150 * u);
    ctx.beginPath();
    ctx.arc(0, -150 * u, 86 * u, Math.PI, 0);
    ctx.lineTo(56 * u, -150 * u);
    ctx.arc(0, -150 * u, 56 * u, 0, Math.PI, true);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,210,160,0.5)";
    ctx.fillRect(-86 * u, -150 * u, 30 * u, 14 * u);
    ctx.fillRect(56 * u, -150 * u, 30 * u, 14 * u);
  } else if (kind === "billboard") {
    ctx.fillStyle = "#241640";
    ctx.fillRect(-7 * u, -96 * u, 14 * u, 96 * u);
    const board = ctx.createLinearGradient(-95 * u, -190 * u, 95 * u, -96 * u);
    board.addColorStop(0, "#ff4d6d");
    board.addColorStop(1, "#7b2ff7");
    ctx.fillStyle = board;
    roundRect(ctx, -98 * u, -192 * u, 196 * u, 98 * u, 12 * u);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 5 * u;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = `900 ${34 * u}px "Trebuchet MS", sans-serif`;
    ctx.fillText("MONSOON", 0, -148 * u);
    ctx.font = `900 ${25 * u}px "Trebuchet MS", sans-serif`;
    ctx.fillText("GRAND PRIX", 0, -114 * u);
  } else if (kind === "crate") {
    for (const [dx, dy, s, c] of [[-44, 0, 62, "#2ec4ff"], [16, 0, 62, "#ff8a3d"], [-14, -62, 58, "#7be495"]]) {
      ctx.fillStyle = c;
      roundRect(ctx, dx * u, (dy - s) * u, s * u, s * u, 5 * u);
      ctx.fill();
      ctx.strokeStyle = "rgba(20,12,40,0.55)";
      ctx.lineWidth = 4 * u;
      ctx.strokeRect((dx + 7) * u, (dy - s + 7) * u, (s - 14) * u, (s - 14) * u);
    }
  } else if (kind === "snowman") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, -30 * u, 34 * u, 0, Math.PI * 2);
    ctx.arc(0, -82 * u, 24 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff7a1a";
    ctx.beginPath();
    ctx.moveTo(0, -82 * u);
    ctx.lineTo(30 * u, -76 * u);
    ctx.lineTo(0, -72 * u);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#173a8f";
    ctx.fillRect(-20 * u, -112 * u, 40 * u, 9 * u);
    ctx.fillRect(-13 * u, -134 * u, 26 * u, 24 * u);
    ctx.fillStyle = "#ff4d6d";
    ctx.fillRect(-18 * u, -64 * u, 36 * u, 9 * u);
  } else if (kind === "shortcutSign") {
    ctx.fillStyle = "#241640";
    ctx.fillRect(-6 * u, -120 * u, 12 * u, 120 * u);
    ctx.fillStyle = "#ffb300";
    roundRect(ctx, -104 * u, -196 * u, 208 * u, 82 * u, 14 * u);
    ctx.fill();
    ctx.strokeStyle = "#7a2e00";
    ctx.lineWidth = 6 * u;
    ctx.stroke();
    ctx.fillStyle = "#4a1c00";
    ctx.textAlign = "center";
    ctx.font = `900 ${40 * u}px "Trebuchet MS", sans-serif`;
    ctx.fillText("SHORTCUT →", 0, -142 * u);
  }
  ctx.restore();
}

function drawGantry(ctx, segment, track, isFinish) {
  const { x, y, w } = segment.p1.screen;
  if (w < 60) return;
  const postH = w * 0.62;
  ctx.fillStyle = "#241640";
  ctx.fillRect(x - w * 1.18 - w * 0.05, y - postH, w * 0.1, postH);
  ctx.fillRect(x + w * 1.18 - w * 0.05, y - postH, w * 0.1, postH);
  const bannerY = y - postH;
  const bannerH = Math.max(14, w * 0.17);
  if (isFinish) {
    const cells = 16;
    const bw = (w * 2.43) / cells;
    for (let i = 0; i < cells; i++) {
      for (let j = 0; j < 2; j++) {
        ctx.fillStyle = (i + j) % 2 ? "#15131f" : "#ffffff";
        ctx.fillRect(x - w * 1.215 + i * bw, bannerY + j * bannerH / 2, bw + 1, bannerH / 2 + 1);
      }
    }
  } else {
    const grad = ctx.createLinearGradient(x - w, bannerY, x + w, bannerY);
    grad.addColorStop(0, "#ff4d6d");
    grad.addColorStop(0.5, "#7b2ff7");
    grad.addColorStop(1, "#2ec4ff");
    ctx.fillStyle = grad;
    roundRect(ctx, x - w * 1.215, bannerY, w * 2.43, bannerH, bannerH * 0.24);
    ctx.fill();
  }
  if (w > 104) {
    ctx.fillStyle = isFinish ? "#ffd166" : "#ffffff";
    ctx.font = `900 ${bannerH * 0.62}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (isFinish) {
      ctx.strokeStyle = "rgba(20,12,40,0.85)";
      ctx.lineWidth = bannerH * 0.14;
      ctx.strokeText("FINISH", x, bannerY + bannerH / 2);
    }
    ctx.fillText(isFinish ? "FINISH" : track.name, x, bannerY + bannerH / 2 + 1);
    ctx.textBaseline = "alphabetic";
  }
}

// Renders the whole world behind the HUD. Returns the player segment so
// the caller can place drift sparks and speed lines.
export function renderWorld(ctx, race, time, skyOffset) {
  const { built, player } = race;
  const track = built.track;
  const segments = built.segments;
  const total = segments.length;
  drawSky(ctx, track, skyOffset, time);

  const baseIndex = Math.floor(player.progress / SEGMENT_LENGTH);
  const baseSegment = segments[((baseIndex % total) + total) % total];
  const basePercent = (((player.progress % SEGMENT_LENGTH) + SEGMENT_LENGTH) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerY = baseSegment.p1.world.y
    + (baseSegment.p2.world.y - baseSegment.p1.world.y) * basePercent;
  const cameraZ = player.progress - PLAYER_Z;

  // Which rivals sit in which visible segment this frame.
  const rivalsBySegment = new Map();
  for (const rival of race.racers) {
    if (rival.isPlayer) continue;
    const rel = rival.progress - player.progress;
    if (rel < -SEGMENT_LENGTH * 1.5 || rel > DRAW_DISTANCE * SEGMENT_LENGTH) continue;
    const segIndex = Math.floor(rival.progress / SEGMENT_LENGTH);
    const key = ((segIndex % total) + total) % total;
    if (!rivalsBySegment.has(key)) rivalsBySegment.set(key, []);
    rivalsBySegment.get(key).push(rival);
  }

  let maxY = H;
  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const segment = segments[(baseSegment.index + n) % total];
    segment.looped = segment.index < baseSegment.index;
    segment.fog = Math.exp(-FOG_DENSITY * Math.pow(n / DRAW_DISTANCE, 2));
    segment.clip = maxY;
    const loopOffset = segment.looped ? built.length : 0;
    const lapBase = Math.floor(player.progress / built.length) * built.length;
    project(segment.p1, player.x * ROAD_WIDTH - x, playerY + CAMERA_HEIGHT, cameraZ - loopOffset - lapBase);
    project(segment.p2, player.x * ROAD_WIDTH - x - dx, playerY + CAMERA_HEIGHT, cameraZ - loopOffset - lapBase);
    x += dx;
    dx += segment.curve;
    if (segment.p1.camera.z <= CAMERA_DEPTH || segment.p2.screen.y >= segment.p1.screen.y || segment.p2.screen.y >= maxY) {
      segment.hidden = true;
      continue;
    }
    segment.hidden = false;
    maxY = segment.p1.screen.y;
  }

  for (let n = DRAW_DISTANCE - 1; n >= 0; n--) {
    const segment = segments[(baseSegment.index + n) % total];
    if (segment.hidden) continue;
    const alt = Math.floor(segment.index / 3) % 2 === 0;
    const p1 = segment.p1.screen;
    const p2 = segment.p2.screen;

    ctx.fillStyle = alt ? track.groundA : track.groundB;
    ctx.fillRect(0, p2.y, W, p1.y - p2.y);

    const r1 = p1.w * 0.14;
    const r2 = p2.w * 0.14;
    polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, alt ? track.rumbleA : track.rumbleB);
    polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, alt ? track.rumbleA : track.rumbleB);
    polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, alt ? track.roadA : track.roadB);

    // Neon edge lines make the racing line read at a glance.
    const e1 = Math.max(1.5, p1.w * 0.018);
    const e2 = Math.max(1, p2.w * 0.018);
    polygon(ctx, p1.x - p1.w, p1.y, p1.x - p1.w + e1, p1.y, p2.x - p2.w + e2, p2.y, p2.x - p2.w, p2.y, track.edge);
    polygon(ctx, p1.x + p1.w - e1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w - e2, p2.y, track.edge);

    if (alt) {
      const l1 = Math.max(1, p1.w * 0.016);
      const l2 = Math.max(1, p2.w * 0.016);
      for (const laneX of [-0.34, 0.34]) {
        polygon(ctx,
          p1.x + laneX * p1.w - l1, p1.y, p1.x + laneX * p1.w + l1, p1.y,
          p2.x + laneX * p2.w + l2, p2.y, p2.x + laneX * p2.w - l2, p2.y, track.lane);
      }
    }

    if (segment.index === 0) {
      // Chequered start/finish paint across the road itself.
      const cells = 10;
      for (let i = 0; i < cells; i++) {
        const fx1 = p1.x - p1.w + (2 * p1.w * i) / cells;
        const fx2 = p1.x - p1.w + (2 * p1.w * (i + 1)) / cells;
        const gx1 = p2.x - p2.w + (2 * p2.w * i) / cells;
        const gx2 = p2.x - p2.w + (2 * p2.w * (i + 1)) / cells;
        polygon(ctx, fx1, p1.y, fx2, p1.y, gx2, p2.y, gx1, p2.y, i % 2 ? "#15131f" : "#ffffff");
      }
    }

    if (segment.boostPad) {
      const off = segment.padOffset || 0;
      const bw1 = p1.w * 0.34;
      const bw2 = p2.w * 0.34;
      polygon(ctx,
        p1.x + off * p1.w - bw1, p1.y, p1.x + off * p1.w + bw1, p1.y,
        p2.x + off * p2.w + bw2, p2.y, p2.x + off * p2.w - bw2, p2.y, "#ffb300");
      polygon(ctx,
        p1.x + off * p1.w - bw1 * 0.55, p1.y, p1.x + off * p1.w, p1.y - (p1.y - p2.y) * 0.8,
        p1.x + off * p1.w + bw1 * 0.55, p1.y, p1.x + off * p1.w, p1.y, "#ff5722");
    }

    if (segment.shortcut) {
      polygon(ctx,
        p1.x + p1.w * 1.02, p1.y, p1.x + p1.w * 1.62, p1.y,
        p2.x + p2.w * 1.62, p2.y, p2.x + p2.w * 1.02, p2.y,
        Math.floor(segment.index / 2) % 2 ? "#ff8a3d" : "#ffd166");
    }

    for (const slick of segment.slicks) {
      drawSlick(ctx, p1.x + slick.offset * p1.w, p1.y, clamp(p1.w * 0.5, 8, 260));
    }

    // Scenery, then boxes, then karts: nearest last within the segment.
    for (const sprite of segment.sprites) {
      if (sprite.kind === "banner") {
        drawGantry(ctx, segment, track, false);
        continue;
      }
      const spriteW = clamp(p1.w * 0.5 * sprite.scale, 4, 360);
      const spriteX = p1.x + sprite.offset * p1.w;
      if (spriteX > -spriteW && spriteX < W + spriteW) {
        drawScenery(ctx, sprite.kind, spriteX, p1.y, spriteW, track, time);
      }
    }
    if (segment.index === 0) drawGantry(ctx, segment, track, true);

    const lap = clamp(Math.floor(player.progress / built.length) + 1, 1, 3);
    for (const box of segment.boxes) {
      if (box.takenLap === lap) continue;
      const size = clamp(p1.w * 0.15, 5, 66);
      if (size < 7) continue;
      drawItemBox(ctx, p1.x + box.offset * p1.w, p1.y - size * 1.05, size, time + box.spin);
    }

    const rivals = rivalsBySegment.get(segment.index) || [];
    for (const rival of rivals) {
      const rel = rival.progress - player.progress;
      const scale = CAMERA_DEPTH / Math.max(60, rel + PLAYER_Z);
      const kartW = clamp(640 * scale * W / 2, 8, 430);
      const percent = ((rival.progress % SEGMENT_LENGTH) + SEGMENT_LENGTH) % SEGMENT_LENGTH / SEGMENT_LENGTH;
      const roadX = p1.x + (p2.x - p1.x) * percent;
      const roadY = p1.y + (p2.y - p1.y) * percent;
      const roadW = p1.w + (p2.w - p1.w) * percent;
      const spinAngle = rival.spinTimer > 0 ? Math.sin(time * 22) * 0.7 : 0;
      drawKart(ctx, roadX + rival.x * roadW, roadY, kartW, rival, {
        tilt: clamp(-segment.curve * 0.02, -0.14, 0.14),
        spin: spinAngle,
        nameTag: kartW > 118,
        bounce: Math.sin(time * 18 + rival.index * 2) * kartW * 0.008,
      });
      if (rival.spinTimer > 0 && kartW > 50) drawSpinStars(ctx, roadX + rival.x * roadW, roadY - kartW * 1.05, kartW * 0.3, time);
    }

    if (segment.fog < 0.98) {
      ctx.globalAlpha = (1 - segment.fog) * 0.82;
      ctx.fillStyle = track.fog;
      ctx.fillRect(0, p2.y, W, p1.y - p2.y);
      ctx.globalAlpha = 1;
    }
  }
  return baseSegment;
}

export function drawSpinStars(ctx, cx, cy, radius, time) {
  ctx.save();
  ctx.fillStyle = "#ffe14d";
  ctx.font = `900 ${radius * 0.8}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = "center";
  for (let i = 0; i < 3; i++) {
    const a = time * 7 + i * 2.1;
    ctx.fillText("★", cx + Math.cos(a) * radius, cy + Math.sin(a) * radius * 0.34);
  }
  ctx.restore();
}
