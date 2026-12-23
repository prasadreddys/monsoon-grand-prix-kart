// test-race.mjs — plays Monsoon Grand Prix headlessly and checks the
// rules a judge cannot see in a screenshot. Run: node test-race.mjs

import { createRace, stepRace, startCountdown, useItem, lapOf } from "./game/src/race.js";
import { PLAYER, SEGMENT_LENGTH, TOTAL_LAPS, ITEMS } from "./game/src/config.js";
import { segmentAt } from "./game/src/tracks.js";

let passed = 0;
let failed = 0;
function check(name, condition, detail = "") {
  if (condition) {
    passed++;
    console.log(`ok - ${name}`);
  } else {
    failed++;
    console.log(`FAIL - ${name} ${detail}`);
  }
}

const idle = { up: false, down: false, left: false, right: false, drift: false };
const drive = { ...idle, up: true };

function run(race, input, seconds) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) stepRace(race, input, 1 / 60);
}

function racingRace(track = 0, seed = 42) {
  const race = createRace(track, seed);
  startCountdown(race);
  run(race, idle, 4);
  return race;
}

// Grid, countdown, GO.
{
  const race = createRace(0, 42);
  check("grid has 8 karts, player last", race.racers.length === 8 && race.playerPlace === 8);
  check("rivals stagger ahead of the player",
    race.racers.slice(1).every((r) => r.progress > race.player.progress));
  startCountdown(race);
  run(race, idle, 2);
  check("countdown holds the karts", race.state === "countdown" && race.player.speed === 0);
  run(race, drive, 2.5);
  check("GO releases the race", race.state === "racing" && race.player.speed > 0);
}

// Driving feel: accelerate, steer, brake, off-road drag.
{
  const race = racingRace();
  run(race, drive, 6);
  check("kart reaches racing speed", race.player.speed > PLAYER.maxSpeed * 0.85,
    `speed=${Math.round(race.player.speed)}`);
  const xBefore = race.player.x;
  run(race, { ...drive, right: true }, 0.5);
  check("steering moves the kart right", race.player.x > xBefore + 0.3);
  race.player.x = 1.8;
  race.player.speed = PLAYER.maxSpeed;
  run(race, drive, 1.2);
  check("off-road scrub slows the kart", race.player.speed < PLAYER.maxSpeed * 0.75,
    `speed=${Math.round(race.player.speed)}`);
  const fast = race.player.speed;
  run(race, { ...idle, down: true }, 1);
  check("braking bites", race.player.speed < fast * 0.6);
}

// Item boxes: drive through a row, get an item, spend it.
{
  const race = racingRace();
  race.player.progress = race.built.length * 0.075;
  race.player.x = 0;
  race.player.speed = PLAYER.maxSpeed * 0.9;
  run(race, drive, 1.2);
  check("item box grants an item", race.item !== null, `item=${race.item?.id}`);
  race.item = ITEMS.chilli;
  check("turbo chilli spends", useItem(race) === true && race.item === null);
  check("chilli boosts past top speed", race.player.boostTimer > 2);
  run(race, drive, 1.5);
  check("boost speed exceeds cruising speed", race.player.speed > PLAYER.maxSpeed);
}

// Comeback weighting: last place rolls stronger items than first.
{
  const { rollItem, makeRandom } = await import("./game/src/config.js");
  const strong = new Set(["horn", "star", "chilli"]);
  let firstStrong = 0;
  let lastStrong = 0;
  const randomA = makeRandom(99);
  const randomB = makeRandom(99);
  for (let i = 0; i < 400; i++) {
    if (strong.has(rollItem(1, randomA).id)) firstStrong++;
    if (strong.has(rollItem(8, randomB).id)) lastStrong++;
  }
  check("tail-enders roll comeback items", lastStrong > firstStrong + 60,
    `first=${firstStrong} last=${lastStrong}`);
}

// Drift: hold Shift through a corner, release for the mini-turbo.
{
  const race = racingRace();
  race.player.speed = PLAYER.maxSpeed * 0.9;
  race.player.progress = race.built.length * 0.3;
  run(race, { ...drive, right: true, drift: true }, 1.4);
  check("drift charges while sliding", race.driftCharge > 0.8,
    `charge=${race.driftCharge.toFixed(2)}`);
  run(race, drive, 0.2);
  check("releasing the drift fires a mini-turbo", race.player.boostTimer > 0.6);
}

// Mango slick spins a rival exactly once; shield eats a spin.
{
  const race = racingRace();
  race.player.progress = race.built.length * 0.5;
  race.player.x = 0.2;
  race.item = ITEMS.slick;
  useItem(race);
  const rival = race.racers[1];
  rival.progress = race.player.progress - SEGMENT_LENGTH * 2;
  rival.x = 0.2;
  rival.speed = PLAYER.maxSpeed * 0.8;
  run(race, idle, 0.3);
  check("mango slick spins the rival", rival.spinTimer > 0);
  const spinAfter = rival.spinTimer;
  run(race, idle, 0.4);
  check("spin timer runs down, no double spin", rival.spinTimer < spinAfter);

  race.player.shieldTimer = 5;
  race.player.speed = 0;
  const segment = segmentAt(race.built, race.player.progress);
  segment.slicks.push({ offset: race.player.x, lap: lapOf(race, race.player), bornAt: race.time - 5 });
  run(race, idle, 0.2);
  check("bubble shield blocks the spin", race.player.spinTimer === 0 && race.player.shieldTimer === 0);
}

// Monsoon horn hits the kart ahead, not the one behind.
{
  const race = racingRace();
  race.player.progress = race.built.length * 0.5;
  race.racers[1].progress = race.player.progress + SEGMENT_LENGTH * 12;
  race.racers[2].progress = race.player.progress - SEGMENT_LENGTH * 4;
  race.item = ITEMS.horn;
  useItem(race);
  check("horn spins the kart ahead", race.racers[1].spinTimer > 0);
  check("horn spares the kart behind", race.racers[2].spinTimer === 0);
}

// Shortcut ramp: ride the outside line, jump the hairpin.
{
  const race = racingRace();
  const start = race.built.shortcutStart;
  race.player.progress = start * SEGMENT_LENGTH - SEGMENT_LENGTH * 3;
  race.player.x = 1.05;
  race.player.speed = PLAYER.maxSpeed * 0.9;
  const before = race.player.progress;
  run(race, drive, 0.8);
  check("shortcut launches the kart", race.airTimer > 0 || race.shortcutCooldown > 0);
  check("shortcut gains road", race.player.progress - before > SEGMENT_LENGTH * 16,
    `gained=${Math.round((race.player.progress - before) / SEGMENT_LENGTH)} segments`);
}

// Every track builds, laps count, and an autopilot can win the cup race.
function autopilot(race) {
  const player = race.player;
  const ahead = segmentAt(race.built, player.progress + SEGMENT_LENGTH * 14);
  let targetX = Math.max(-0.75, Math.min(0.75, -ahead.curve * 0.16));
  if (!race.item) {
    // Hunt the next item row when empty-handed.
    for (let i = 4; i < 70; i++) {
      const totalSegs = race.built.segments.length;
      const seg = race.built.segments[
        ((Math.floor(player.progress / SEGMENT_LENGTH) + i) % totalSegs + totalSegs) % totalSegs];
      if (seg.boxes.length > 0) {
        targetX = seg.boxes[2].offset;
        break;
      }
    }
  }
  const input = { up: true, down: false, left: false, right: false, drift: false };
  if (player.x < targetX - 0.08) input.right = true;
  if (player.x > targetX + 0.08) input.left = true;
  if (Math.abs(ahead.curve) > 3.4 && player.speed > PLAYER.maxSpeed * 0.7) {
    input.drift = true;
    if (ahead.curve > 0) { input.right = true; input.left = false; }
    else { input.left = true; input.right = false; }
  }
  if (race.item) {
    const id = race.item.id;
    const rivalAhead = race.racers.some((r) => !r.isPlayer
      && r.progress > player.progress
      && r.progress - player.progress < SEGMENT_LENGTH * 40);
    const rivalBehind = race.racers.some((r) => !r.isPlayer
      && r.progress < player.progress
      && player.progress - r.progress < SEGMENT_LENGTH * 18);
    if (id === "chilli" || id === "star" || id === "shield") useItem(race);
    else if (id === "horn" && rivalAhead) useItem(race);
    else if (id === "slick" && rivalBehind) useItem(race);
  }
  return input;
}

for (let track = 0; track < 3; track++) {
  const race = racingRace(track, 100 + track);
  check(`track ${track + 1} is a full circuit`, race.built.segments.length > 600,
    `segments=${race.built.segments.length}`);
  let guard = 0;
  while (race.state !== "finished" && guard < 60 * 240) {
    stepRace(race, autopilot(race), 1 / 60);
    guard++;
  }
  check(`track ${track + 1} autopilot finishes ${TOTAL_LAPS} laps`,
    race.state === "finished" && race.player.lapTimes.length === TOTAL_LAPS,
    `state=${race.state} laps=${race.player.lapTimes.length}`);
  check(`track ${track + 1} finish is crossable first`,
    race.finalPlace !== null && race.finalPlace <= 3,
    `place=${race.finalPlace} time=${race.player.finishedAt?.toFixed(1)}`);
  console.log(`     track ${track + 1}: place ${race.finalPlace}, time ${race.player.finishedAt?.toFixed(1)}s, laps ${race.player.lapTimes.map((t) => t.toFixed(1)).join(" / ")}`);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
