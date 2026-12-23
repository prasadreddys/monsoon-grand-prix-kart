// race.js — the simulation: karts, items, drift, laps and the finish.
// No drawing and no DOM in here, so node can play a whole race in tests.

import {
  PLAYER, RACERS, SEGMENT_LENGTH, TOTAL_LAPS,
  clamp, makeRandom, rollItem,
} from "./config.js";
import { buildTrack, segmentAt } from "./tracks.js";

export function createRace(trackIndex, seed = 42) {
  const built = buildTrack(trackIndex);
  const random = makeRandom(seed);
  const racers = RACERS.map((identity, i) => ({
    ...identity,
    index: i,
    isPlayer: i === 0,
    // Grid slots: player starts last, rivals staggered ahead in pairs.
    progress: i === 0 ? -SEGMENT_LENGTH * 9 : -SEGMENT_LENGTH * (1 + Math.floor((i - 1) / 2) * 2),
    x: i === 0 ? 0 : ((i - 1) % 2 === 0 ? -0.42 : 0.42),
    speed: 0,
    skill: i === 0 ? 1 : 0.86 + random() * 0.10,
    wobble: random() * 6.28,
    spinTimer: 0,
    boostTimer: 0,
    shieldTimer: 0,
    starTimer: 0,
    finishedAt: null,
    lapTimes: [],
    lastLapAt: 0,
  }));
  return {
    built,
    trackIndex,
    random,
    racers,
    player: racers[0],
    state: "grid", // grid -> countdown -> racing -> finished
    countdown: 3.6,
    time: 0,
    item: null,
    itemFlash: 0,
    driftCharge: 0,
    drifting: false,
    driftSide: 0,
    airTimer: 0,
    shortcutCooldown: 0,
    banner: "",
    bannerTimer: 0,
    events: [],
    standings: racers.slice(),
    playerPlace: 8,
    finalPlace: null,
  };
}

export function lapOf(race, racer) {
  return clamp(Math.floor(racer.progress / race.built.length) + 1, 1, TOTAL_LAPS);
}

function updateStandings(race) {
  race.standings = race.racers.slice().sort((a, b) => {
    if (a.finishedAt !== null && b.finishedAt !== null) return a.finishedAt - b.finishedAt;
    if (a.finishedAt !== null) return -1;
    if (b.finishedAt !== null) return 1;
    return b.progress - a.progress;
  });
  race.playerPlace = race.standings.indexOf(race.player) + 1;
}

function say(race, text, seconds = 2.2) {
  race.banner = text;
  race.bannerTimer = seconds;
}

function spinOut(race, racer, cause) {
  if (racer.starTimer > 0) return false;
  if (racer.isPlayer && racer.shieldTimer > 0) {
    racer.shieldTimer = 0;
    race.events.push({ type: "shieldBlock" });
    say(race, "SHIELD BLOCKED IT!", 1.6);
    return true; // the hit is consumed, even though nobody spins
  }
  racer.spinTimer = 1.25;
  racer.speed *= 0.25;
  race.events.push({ type: "spin", who: racer.name, cause });
  if (racer.isPlayer) say(race, "SPUN OUT!", 1.6);
  return true;
}

export function useItem(race) {
  const player = race.player;
  if (!race.item || race.state !== "racing" || player.spinTimer > 0) return false;
  const item = race.item;
  race.item = null;
  race.events.push({ type: "useItem", item: item.id });
  if (item.id === "chilli") {
    player.boostTimer = Math.max(player.boostTimer, 2.6);
    say(race, "TURBO CHILLI!", 1.4);
  } else if (item.id === "shield") {
    player.shieldTimer = 9;
    say(race, "BUBBLE SHIELD UP!", 1.4);
  } else if (item.id === "star") {
    player.starTimer = 5;
    player.boostTimer = Math.max(player.boostTimer, 5);
    say(race, "STARFRUIT SURGE!", 1.6);
  } else if (item.id === "slick") {
    const segment = segmentAt(race.built, player.progress - SEGMENT_LENGTH * 2);
    segment.slicks.push({ offset: player.x, lap: lapOf(race, player), bornAt: race.time });
    say(race, "MANGO SLICK DROPPED!", 1.4);
  } else if (item.id === "horn") {
    const ahead = race.racers
      .filter((r) => !r.isPlayer && r.progress > player.progress && r.progress - player.progress < SEGMENT_LENGTH * 45)
      .sort((a, b) => a.progress - b.progress)[0];
    if (ahead && spinOut(race, ahead, "horn")) say(race, `HORN GOT ${ahead.name}!`, 1.6);
    else say(race, "HORN BLAST!", 1.2);
  }
  return true;
}

function stepPlayer(race, input, dt) {
  const player = race.player;
  const segment = segmentAt(race.built, player.progress);
  const speedRatio = player.speed / PLAYER.maxSpeed;
  const boosting = player.boostTimer > 0 || player.starTimer > 0;
  const topSpeed = boosting ? PLAYER.boostSpeed : PLAYER.maxSpeed;

  if (player.spinTimer > 0) {
    player.spinTimer -= dt;
    player.speed = Math.max(0, player.speed - PLAYER.brake * dt);
    race.drifting = false;
    race.driftCharge = 0;
  } else {
    if (input.up) player.speed += PLAYER.accel * dt * (boosting ? 1.7 : 1);
    else if (input.down) player.speed -= PLAYER.brake * dt;
    else player.speed -= PLAYER.coast * dt;

    const steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    const wantDrift = input.drift && steer !== 0 && speedRatio > 0.42;
    if (wantDrift) {
      if (!race.drifting) race.driftSide = steer;
      race.drifting = true;
      race.driftCharge = Math.min(2.4, race.driftCharge + dt);
    } else if (race.drifting) {
      // Release the drift: charge becomes a mini-turbo.
      if (race.driftCharge > 0.55) {
        player.boostTimer = Math.max(player.boostTimer, 0.7 + race.driftCharge * 0.55);
        race.events.push({ type: "miniTurbo", charge: race.driftCharge });
        say(race, race.driftCharge > 1.6 ? "SUPER MINI-TURBO!" : "MINI-TURBO!", 1.2);
      }
      race.drifting = false;
      race.driftCharge = 0;
    }
    const steerRate = race.drifting ? PLAYER.driftSteerRate : PLAYER.steerRate;
    player.x += steer * steerRate * dt * (0.35 + speedRatio * 0.85);
    player.x -= segment.curve * speedRatio * PLAYER.centrifugal * dt * 2.1;
    player.steerVisual = steer;
  }

  const offRoad = Math.abs(player.x) > 1.02 && race.airTimer <= 0;
  if (offRoad && player.speed > PLAYER.offRoadLimit) {
    // Grass, sand and snow grab hard: speed bleeds toward the limit.
    player.speed -= (player.speed - PLAYER.offRoadLimit) * Math.min(1, dt * 2.4)
      + PLAYER.offRoadDecel * dt * 0.35;
    race.events.push({ type: "rumble" });
  }
  player.speed = clamp(player.speed, 0, topSpeed);
  player.x = clamp(player.x, -2.3, 2.3);
  player.boostTimer = Math.max(0, player.boostTimer - dt);
  player.shieldTimer = Math.max(0, player.shieldTimer - dt);
  player.starTimer = Math.max(0, player.starTimer - dt);
  race.airTimer = Math.max(0, race.airTimer - dt);
  race.shortcutCooldown = Math.max(0, race.shortcutCooldown - dt);

  const before = player.progress;
  player.progress += player.speed * dt;
  checkPickups(race, before);
  checkShortcut(race, segment);
  checkSlicks(race, player);
}

function checkPickups(race, beforeProgress) {
  const player = race.player;
  const lap = lapOf(race, player);
  const from = Math.floor(beforeProgress / SEGMENT_LENGTH);
  const to = Math.floor(player.progress / SEGMENT_LENGTH);
  for (let i = from; i <= to; i++) {
    const segment = race.built.segments[((i % race.built.segments.length) + race.built.segments.length) % race.built.segments.length];
    for (const box of segment.boxes) {
      if (box.takenLap !== lap && Math.abs(player.x - box.offset) < 0.34 && !race.item) {
        box.takenLap = lap;
        race.item = rollItem(race.playerPlace, race.random);
        race.itemFlash = 1.6;
        race.events.push({ type: "pickup", item: race.item.id });
        say(race, `GOT ${race.item.name}!`, 1.6);
      }
    }
    if (segment.boostPad && Math.abs(player.x - segment.padOffset) < 0.4) {
      if (player.boostTimer < 0.9) {
        player.boostTimer = 0.9;
        race.events.push({ type: "boostPad" });
      }
    }
  }
}

function checkShortcut(race, segment) {
  const player = race.player;
  if (segment.shortcut && player.x > 0.86 && race.shortcutCooldown <= 0 && player.speed > PLAYER.maxSpeed * 0.4) {
    race.airTimer = 0.85;
    race.shortcutCooldown = 20;
    player.boostTimer = Math.max(player.boostTimer, 1.5);
    player.progress += SEGMENT_LENGTH * 14;
    player.x = 0.25;
    race.events.push({ type: "shortcut" });
    say(race, "SHORTCUT! CLEAN JUMP!", 1.8);
  }
}

function checkSlicks(race, racer) {
  const segment = segmentAt(race.built, racer.progress);
  for (const slick of segment.slicks) {
    if (race.time - slick.bornAt < 1.2 && racer.isPlayer) continue;
    if (Math.abs(racer.x - slick.offset) < 0.3 && racer.spinTimer <= 0) {
      if (spinOut(race, racer, "slick")) {
        segment.slicks = segment.slicks.filter((s) => s !== slick);
      }
    }
  }
}

function stepRival(race, rival, dt) {
  const player = race.player;
  if (rival.spinTimer > 0) {
    rival.spinTimer -= dt;
    rival.speed = Math.max(0, rival.speed - PLAYER.brake * dt);
  } else {
    // Gentle rubber-banding keeps the pack honest but beatable:
    // far ahead they ease off a touch, far behind they push.
    const gap = (rival.progress - player.progress) / SEGMENT_LENGTH;
    let target = PLAYER.maxSpeed * rival.skill;
    if (gap > 90) target *= 0.93;
    if (gap < -90) target *= 1.05;
    const segment = segmentAt(race.built, rival.progress);
    target *= 1 - Math.min(0.22, Math.abs(segment.curve) * 0.035);
    rival.speed += clamp(target - rival.speed, -PLAYER.brake * dt, PLAYER.accel * 0.8 * dt);
    rival.wobble += dt * 0.7;
    const lane = Math.sin(rival.wobble + rival.index * 1.7) * 0.55;
    rival.x += clamp(lane - rival.x, -dt * 0.8, dt * 0.8);
  }
  rival.progress += rival.speed * dt;
  checkSlicks(race, rival);
}

function checkCollisions(race) {
  const player = race.player;
  for (const rival of race.racers) {
    if (rival.isPlayer) continue;
    const dz = rival.progress - player.progress;
    if (Math.abs(dz) < SEGMENT_LENGTH * 1.1 && Math.abs(rival.x - player.x) < 0.34) {
      if (player.starTimer > 0) {
        spinOut(race, rival, "star");
        say(race, `SURGE THROUGH ${rival.name}!`, 1.4);
      } else if (dz > 0 && player.speed > rival.speed) {
        player.speed = rival.speed * 0.92;
        player.x += player.x < rival.x ? -0.22 : 0.22;
        race.events.push({ type: "bump", who: rival.name });
      }
    }
  }
}

function checkLapsAndFinish(race) {
  for (const racer of race.racers) {
    const lapsDone = Math.floor(racer.progress / race.built.length);
    if (racer.isPlayer && lapsDone >= 1 && racer.lapTimes.length < lapsDone && lapsDone < TOTAL_LAPS) {
      racer.lapTimes.push(race.time - racer.lastLapAt);
      racer.lastLapAt = race.time;
      say(race, lapsDone === TOTAL_LAPS - 1 ? "FINAL LAP!" : `LAP ${lapsDone + 1}!`, 2.0);
      race.events.push({ type: "lap", lap: lapsDone + 1 });
    }
    if (lapsDone >= TOTAL_LAPS && racer.finishedAt === null) {
      racer.finishedAt = race.time;
      if (racer.isPlayer) {
        racer.lapTimes.push(race.time - racer.lastLapAt);
        updateStandings(race);
        race.finalPlace = race.playerPlace;
        race.state = "finished";
        race.events.push({ type: "finish", place: race.finalPlace });
      }
    }
  }
}

// One fixed slice of race time. Input is plain booleans from keyboard,
// mouse or the test autopilot.
export function stepRace(race, input, dt) {
  race.events = [];
  race.bannerTimer = Math.max(0, race.bannerTimer - dt);
  race.itemFlash = Math.max(0, race.itemFlash - dt);
  if (race.state === "grid") return race;
  if (race.state === "countdown") {
    const before = Math.ceil(race.countdown);
    race.countdown -= dt;
    const after = Math.ceil(race.countdown);
    if (after !== before && after >= 0) race.events.push({ type: "count", value: after });
    if (race.countdown <= 0) {
      race.state = "racing";
      say(race, "GO!", 1.2);
      race.events.push({ type: "go" });
    }
    return race;
  }
  if (race.state === "finished") {
    // Rivals keep rolling so the results board fills in behind you.
    race.time += dt;
    for (const rival of race.racers) if (!rival.isPlayer) stepRival(race, rival, dt);
    checkLapsAndFinish(race);
    updateStandings(race);
    return race;
  }
  race.time += dt;
  stepPlayer(race, input, dt);
  for (const rival of race.racers) if (!rival.isPlayer) stepRival(race, rival, dt);
  checkCollisions(race);
  checkLapsAndFinish(race);
  updateStandings(race);
  return race;
}

export function startCountdown(race) {
  if (race.state === "grid") {
    race.state = "countdown";
    race.countdown = 3.6;
  }
}
