// main.js — boot, the state machine (menu, grid, countdown, race,
// results), particles, and the deterministic screenshot states.

import { VIEW, PLAYER, SEGMENT_LENGTH, TOTAL_LAPS, clamp } from "./config.js";
import { createRace, stepRace, startCountdown, useItem } from "./race.js";
import { renderWorld, drawSpinStars } from "./road.js";
import { drawKart } from "./karts.js";
import { drawHud, drawCountdown, drawMenu, drawResults } from "./hud.js";
import { createAudio } from "./audio.js";
import { createInput } from "./input.js";
import { ITEMS } from "./config.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
document.getElementById("fallback").style.display = "none";

const params = new URLSearchParams(location.search);
const shotName = params.get("shot");
const audio = createAudio();

const ui = {
  mode: "menu", // menu | race
  selectedTrack: 0,
  paused: false,
  hoverStart: false,
  time: 0,
  skyOffset: 0,
  gridTimer: 0,
  confettiSpawned: false,
};
let race = createRace(0, 42);
let particles = [];

function newRace(trackIndex, seed = 42) {
  race = createRace(trackIndex, seed);
  particles = [];
  ui.gridTimer = 1.4;
  ui.paused = false;
  ui.confettiSpawned = false;
}

function startRace(trackIndex) {
  ui.selectedTrack = trackIndex;
  ui.mode = "race";
  newRace(trackIndex, 1000 + Math.floor(Math.random() * 9000));
  audio.unlock();
}

const input = createInput(canvas, {
  onItem() {
    audio.unlock();
    if (ui.mode === "race" && useItem(race)) playItemSound();
  },
  onConfirm() {
    audio.unlock();
    if (ui.mode === "menu") startRace(ui.selectedTrack);
    else if (race.state === "finished") startRace(ui.selectedTrack);
    else if (race.state === "grid") startCountdown(race);
  },
  onPause() {
    if (ui.mode === "race" && race.state === "racing") ui.paused = !ui.paused;
  },
  onRestart() {
    if (ui.mode === "race") newRace(ui.selectedTrack);
  },
  onMute() {
    const muted = audio.toggleMute();
    race.banner = muted ? "SOUND OFF" : "SOUND ON";
    race.bannerTimer = 1.2;
  },
  onTrack(index) {
    if (ui.mode === "menu") {
      ui.selectedTrack = index;
      race = createRace(index, 42);
    }
  },
  onHover(x, y) {
    ui.hoverStart = x > VIEW.width / 2 - 190 && x < VIEW.width / 2 + 190
      && y > 530 && y < 675;
  },
  onClick(x, y) {
    audio.unlock();
    if (ui.mode === "menu") {
      for (let i = 0; i < 3; i++) {
        const cardX = 150 + i * 340;
        if (x >= cardX && x <= cardX + 310 && y >= 262 && y <= 500) {
          ui.selectedTrack = i;
          race = createRace(i, 42);
          return;
        }
      }
      if (x > VIEW.width / 2 - 190 && x < VIEW.width / 2 + 190 && y > 530 && y < 615) {
        startRace(ui.selectedTrack);
      }
      return;
    }
    if (race.state === "finished") {
      if (x > VIEW.width / 2 - 170 && x < VIEW.width / 2 + 170 && y > 606 && y < 676) {
        startRace(ui.selectedTrack);
      }
      return;
    }
    if (race.state === "grid") {
      startCountdown(race);
      return;
    }
    // Clicking the item slot fires the item; elsewhere the pointer steers.
    if (x >= 22 && x <= 274 && y >= VIEW.height - 158 && y <= VIEW.height - 22) {
      if (useItem(race)) playItemSound();
    }
  },
});

function playItemSound() {
  const event = race.events.find((e) => e.type === "useItem");
  if (!event) return;
  if (event.item === "chilli" || event.item === "star") audio.boost();
  else if (event.item === "shield") audio.shield();
  else if (event.item === "horn") audio.horn();
  else audio.pickup();
}

function handleEvents() {
  for (const event of race.events) {
    if (event.type === "pickup") audio.pickup();
    else if (event.type === "boostPad" || event.type === "shortcut") {
      if (event.type === "shortcut") audio.shortcut(); else audio.boost();
      burst(VIEW.width / 2, VIEW.height - 90, 26, ["#ffd166", "#ff8a3d", "#ffffff"], 320);
    } else if (event.type === "miniTurbo") {
      audio.miniTurbo(event.charge > 1.6);
      burst(VIEW.width / 2, VIEW.height - 70, 22, ["#2ec4ff", "#ffb300", "#ffffff"], 300);
    } else if (event.type === "spin") {
      audio.spin();
      if (event.who === "YOU") burst(VIEW.width / 2, VIEW.height - 180, 20, ["#ffe14d", "#ffffff"], 240);
    } else if (event.type === "bump") audio.bump();
    else if (event.type === "count") audio.count(event.value === 0);
    else if (event.type === "go") audio.count(true);
    else if (event.type === "lap") audio.lap(event.lap === TOTAL_LAPS);
    else if (event.type === "finish") {
      audio.fanfare(event.place === 1);
      spawnConfetti();
    } else if (event.type === "shieldBlock") audio.shield();
  }
}

function burst(x, y, count, colors, power) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = power * (0.3 + Math.random() * 0.7);
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 120,
      life: 0.5 + Math.random() * 0.6,
      maxLife: 1.1,
      size: 3 + Math.random() * 5,
      color: colors[i % colors.length],
      gravity: 520,
      shape: "spark",
    });
  }
}

function spawnConfetti() {
  const colors = ["#ff4d6d", "#ffd166", "#2ee6ff", "#7be495", "#b388ff", "#ff8a3d"];
  for (let i = 0; i < 190; i++) {
    particles.push({
      x: Math.random() * VIEW.width,
      y: -30 - Math.random() * 320,
      vx: (Math.random() - 0.5) * 90,
      vy: 90 + Math.random() * 150,
      life: 3.4 + Math.random() * 1.6,
      maxLife: 5,
      size: 6 + Math.random() * 7,
      color: colors[i % colors.length],
      gravity: 26,
      shape: "confetti",
      spin: Math.random() * 6.28,
    });
  }
}

function updateParticles(dt) {
  for (const p of particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
    if (p.shape === "confetti") {
      p.x += Math.sin(ui.time * 5 + p.spin) * 46 * dt;
      p.spin += dt * 7;
    }
  }
  particles = particles.filter((p) => p.life > 0 && p.y < VIEW.height + 40);
}

function drawParticles() {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    if (p.shape === "confetti") {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin);
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawPlayerKart() {
  const player = race.player;
  const speedRatio = player.speed / PLAYER.maxSpeed;
  const airLift = race.airTimer > 0 ? Math.sin((0.85 - race.airTimer) / 0.85 * Math.PI) * 86 : 0;
  const bounce = race.state === "racing"
    ? Math.sin(ui.time * 26) * 2.2 * speedRatio
    + (Math.abs(player.x) > 1.02 ? Math.sin(ui.time * 61) * 4 : 0)
    : 0;
  const tilt = (player.steerVisual || 0) * 0.04
    + (race.drifting ? race.driftSide * 0.1 : 0);
  const spin = player.spinTimer > 0 ? Math.sin(ui.time * 20) * 0.75 : 0;
  const kartW = 352;
  const groundY = VIEW.height - 14 - airLift;
  drawKart(ctx, VIEW.width / 2 + (player.steerVisual || 0) * 14, groundY, kartW, player, {
    tilt,
    spin,
    bounce,
    flames: player.boostTimer > 0 && race.state === "racing",
    flamePower: player.starTimer > 0 ? 1.5 : 1,
    shield: player.shieldTimer > 0,
    starGlow: player.starTimer > 0,
    time: ui.time,
  });
  if (player.spinTimer > 0) {
    drawSpinStars(ctx, VIEW.width / 2, groundY - kartW * 1.02, 62, ui.time);
  }
  if (race.drifting && race.state === "racing") {
    const color = race.driftCharge > 1.6 ? "#ff8a3d" : "#2ec4ff";
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        particles.push({
          x: VIEW.width / 2 + side * 138,
          y: VIEW.height - 34,
          vx: side * (120 + Math.random() * 220),
          vy: -40 - Math.random() * 130,
          life: 0.32 + Math.random() * 0.25,
          maxLife: 0.55,
          size: 4 + Math.random() * 6,
          color: i === 0 ? "#ffffff" : color,
          gravity: 420,
          shape: "spark",
        });
      }
    }
  }
  if (player.boostTimer > 0 && race.state === "racing") {
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const y = 90 + ((i * 137 + ui.time * 900) % 520);
      const x = VIEW.width / 2 + side * (430 + (i % 3) * 70);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + side * 26, y + 74);
      ctx.stroke();
    }
  }
}

function render() {
  renderWorld(ctx, race, ui.time, ui.skyOffset);
  drawPlayerKart();
  drawParticles();
  if (ui.mode === "menu") {
    drawMenu(ctx, ui);
  } else {
    if (race.state !== "finished") drawHud(ctx, race, ui);
    if (race.state === "countdown" || (race.state === "racing" && race.banner === "GO!" && race.bannerTimer > 0.4)) {
      drawCountdown(ctx, race);
    }
    if (race.state === "grid") {
      ctx.fillStyle = "rgba(16,8,36,0.72)";
      ctx.fillRect(VIEW.width / 2 - 330, 96, 660, 74);
      ctx.fillStyle = "#ffffff";
      ctx.font = '900 34px "Trebuchet MS", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(`${race.built.track.name} — ${TOTAL_LAPS} LAPS`, VIEW.width / 2, 142);
    }
    if (race.state === "finished") {
      drawResults(ctx, race, ui);
      drawParticles();
    }
  }
}

let lastStamp = performance.now();
let accumulator = 0;
function frame(stamp) {
  const dt = Math.min(0.1, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!shotName) {
    ui.time += dt;
    if (ui.mode === "race" && !ui.paused) {
      if (race.state === "grid") {
        ui.gridTimer -= dt;
        if (ui.gridTimer <= 0) startCountdown(race);
      }
      accumulator += dt;
      const step = 1 / 60;
      while (accumulator >= step) {
        stepRace(race, input, step);
        handleEvents();
        accumulator -= step;
      }
      const segmentCurve = race.built.segments[
        ((Math.floor(race.player.progress / SEGMENT_LENGTH) % race.built.segments.length)
          + race.built.segments.length) % race.built.segments.length].curve;
      ui.skyOffset += segmentCurve * (race.player.speed / PLAYER.maxSpeed) * dt * 46;
      audio.engine(
        race.player.speed / PLAYER.maxSpeed,
        race.player.boostTimer > 0,
        race.state === "racing",
      );
    }
    updateParticles(dt);
  }
  render();
  if (shotName) window.__shotReady = true;
  requestAnimationFrame(frame);
}

// --- Screenshot states -------------------------------------------------
// Each ?shot= state arranges a real race moment, then freezes it. The
// pictures in screenshots/ are browser renders of exactly these frames.
function arrangeShot(name) {
  ui.mode = "race";
  ui.time = 12.5;
  if (name === "grid") {
    newRace(0, 7);
    race.state = "countdown";
    race.countdown = 2.45;
    race.banner = "";
    race.standings = race.racers.slice().sort((a, b) => b.progress - a.progress);
    race.playerPlace = 8;
    return;
  }
  if (name === "canyon") {
    newRace(1, 11);
    const length = race.built.length;
    race.state = "racing";
    race.time = 148.6;
    race.player.progress = length * 2 + length * 0.545;
    race.player.x = 0.52;
    race.player.speed = PLAYER.maxSpeed * 0.86;
    race.player.steerVisual = 1;
    race.item = ITEMS.shield;
    race.banner = "FINAL LAP!";
    race.bannerTimer = 2.0;
    placeRival(1, SEGMENT_LENGTH * 13, -0.38);  // Zara ahead
    placeRival(2, SEGMENT_LENGTH * 8, 0.18);    // Bolt ahead, just slipped
    race.racers[2].spinTimer = 0.9;
    placeRival(3, -SEGMENT_LENGTH * 3, -0.7);
    placeRival(4, -SEGMENT_LENGTH * 7, 0.2);
    placeRival(5, -SEGMENT_LENGTH * 11, -0.3);
    placeRival(6, -SEGMENT_LENGTH * 15, 0.55);
    placeRival(7, -SEGMENT_LENGTH * 19, -0.55);
    const slickSegment = race.built.segments[
      Math.floor((race.player.progress + SEGMENT_LENGTH * 5) / SEGMENT_LENGTH) % race.built.segments.length];
    slickSegment.slicks.push({ offset: 0.34, lap: 3, bornAt: 0 });
    refreshStandingsForShot();
    return;
  }
  if (name === "finish") {
    newRace(0, 13);
    const length = race.built.length;
    race.state = "finished";
    race.time = 201.4;
    race.player.progress = length * TOTAL_LAPS - SEGMENT_LENGTH * 2.2;
    race.player.x = 0;
    race.player.speed = PLAYER.maxSpeed * 0.7;
    race.player.finishedAt = 201.4;
    race.finalPlace = 1;
    const gaps = [4.8, 9.6, 14.2, 19.5, 25.1, 31.4, 38.9];
    race.racers.forEach((racer, i) => {
      if (i === 0) return;
      racer.progress = race.player.progress - SEGMENT_LENGTH * (6 + i * 5);
      racer.finishedAt = 201.4 + gaps[i - 1];
      racer.x = [-0.4, 0.42, -0.2, 0.25, -0.55, 0.6, 0][i - 1];
    });
    race.standings = race.racers.slice();
    race.playerPlace = 1;
    spawnConfetti();
    for (const p of particles) p.y += 260 + Math.random() * 200;
    return;
  }
  // cover: lap 2 at Neon Harbour, drifting behind the leader with a
  // chilli in hand and the next item row coming up.
  newRace(0, 5);
  const length = race.built.length;
  race.state = "racing";
  race.time = 74.3;
  race.player.progress = length + length * 0.052;
  race.player.x = -0.28;
  race.player.speed = PLAYER.maxSpeed * 0.82;
  race.player.steerVisual = 1;
  race.player.boostTimer = 1.4;
  race.item = ITEMS.chilli;
  race.drifting = true;
  race.driftSide = 1;
  race.driftCharge = 1.95;
  race.banner = "LAP 2!";
  race.bannerTimer = 1.7;
  placeRival(1, SEGMENT_LENGTH * 7.5, 0.34);  // Zara leads
  placeRival(3, -SEGMENT_LENGTH * 4, 0.62);   // Miso hunting behind
  placeRival(2, -SEGMENT_LENGTH * 7, -0.5);
  placeRival(4, -SEGMENT_LENGTH * 10, 0.3);
  placeRival(5, -SEGMENT_LENGTH * 14, -0.35);
  placeRival(6, -SEGMENT_LENGTH * 18, 0.55);
  placeRival(7, -SEGMENT_LENGTH * 22, -0.6);
  refreshStandingsForShot();
  // Frozen drift sparks so the cover shows the slide, not just the meter.
  for (let i = 0; i < 42; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    particles.push({
      x: VIEW.width / 2 + side * (128 + Math.random() * 130),
      y: VIEW.height - 36 - Math.random() * 66,
      vx: side * 160, vy: -80,
      life: 0.5, maxLife: 0.55,
      size: 4 + Math.random() * 7,
      color: i % 3 === 0 ? "#ffffff" : "#ff8a3d",
      gravity: 420, shape: "spark",
    });
  }
}

function placeRival(index, relative, x) {
  const rival = race.racers[index];
  rival.progress = race.player.progress + relative;
  rival.x = x;
  rival.speed = PLAYER.maxSpeed * 0.88;
}

function refreshStandingsForShot() {
  race.standings = race.racers.slice().sort((a, b) => b.progress - a.progress);
  race.playerPlace = race.standings.indexOf(race.player) + 1;
}

if (shotName) arrangeShot(shotName);

// A small handle for the play-test script: read the race, drive it with
// synthetic input, and confirm the finish is reachable first.
window.__game = {
  get race() { return race; },
  get ui() { return ui; },
  startRace,
  step(inputState, seconds) {
    const steps = Math.round(seconds * 60);
    for (let i = 0; i < steps; i++) stepRace(race, inputState, 1 / 60);
    return {
      state: race.state,
      place: race.playerPlace,
      finalPlace: race.finalPlace,
      progress: race.player.progress,
      item: race.item ? race.item.id : null,
    };
  },
};

requestAnimationFrame(frame);
