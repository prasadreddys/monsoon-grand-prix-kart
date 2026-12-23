// tracks.js — three original circuits: their shape, colours and furniture.

import { SEGMENT_LENGTH, makeRandom } from "./config.js";

export const TRACKS = [
  {
    id: "harbour",
    name: "NEON HARBOUR",
    cup: "Monsoon Grand Prix · Race 1",
    tagline: "Sunset straights, crane shadows, a pier shortcut for the brave.",
    skyTop: "#2b1055",
    skyMid: "#7597de",
    skyLow: "#ff9a5a",
    sun: "#ffd166",
    far: "#3b2a63",
    near: "#241640",
    groundA: "#14665a",
    groundB: "#0f574e",
    roadA: "#3d3a52",
    roadB: "#35324a",
    rumbleA: "#ff4d6d",
    rumbleB: "#fff6e8",
    lane: "#ffe9a8",
    edge: "#2ee6ff",
    fog: "#7a5aa8",
    scenery: ["lantern", "palm", "billboard", "crate", "lantern", "palm"],
    sections: [
      [28, 28, 28, 0, 0], [24, 24, 24, 1.6, 12], [20, 20, 20, -2.4, -8],
      [30, 30, 30, 0, 18], [22, 22, 22, 3.2, 6], [18, 18, 18, -3.8, -14],
      [26, 26, 26, 1.2, 0], [20, 20, 20, 4.4, 10], [24, 24, 24, -1.8, -18],
      [28, 28, 28, 0, 4], [20, 20, 20, -4.2, 8], [22, 22, 22, 2.6, -6],
    ],
    shortcutAt: 0.46,
    map: [[0.50,0.92],[0.78,0.86],[0.92,0.62],[0.80,0.40],[0.92,0.18],[0.62,0.06],[0.38,0.18],[0.14,0.10],[0.06,0.36],[0.24,0.54],[0.10,0.76],[0.30,0.90]],
  },
  {
    id: "canyon",
    name: "LANTERN CANYON",
    cup: "Monsoon Grand Prix · Race 2",
    tagline: "Dusk switchbacks under stone arches. Drift early, boost out.",
    skyTop: "#1d1145",
    skyMid: "#8e4a7a",
    skyLow: "#ff7b54",
    sun: "#ffb26b",
    far: "#5b2a4a",
    near: "#3a1c33",
    groundA: "#9a5a35",
    groundB: "#8a4f2e",
    roadA: "#4a3a44",
    roadB: "#42333e",
    rumbleA: "#ffd166",
    rumbleB: "#7a2e2e",
    lane: "#fff1cf",
    edge: "#ffb26b",
    fog: "#8e5a6a",
    scenery: ["rock", "lantern", "cactus", "arch", "rock", "lantern"],
    sections: [
      [22, 22, 22, 0, 10], [18, 18, 18, -3.4, 16], [18, 18, 18, 3.8, -10],
      [24, 24, 24, 0, -20], [16, 16, 16, 5.2, 8], [20, 20, 20, -4.6, 14],
      [26, 26, 26, 1.4, -6], [18, 18, 18, -5.4, 4], [22, 22, 22, 2.2, 18],
      [20, 20, 20, 0, -12], [18, 18, 18, 4.6, -4], [24, 24, 24, -2.0, 6],
    ],
    shortcutAt: 0.58,
    map: [[0.46,0.94],[0.72,0.80],[0.54,0.62],[0.84,0.46],[0.70,0.24],[0.88,0.08],[0.52,0.04],[0.30,0.22],[0.08,0.16],[0.16,0.44],[0.04,0.70],[0.26,0.86]],
  },
  {
    id: "alpine",
    name: "AURORA ALPINE",
    cup: "Monsoon Grand Prix · Race 3",
    tagline: "Night snow, pine forests and ribbons of green fire overhead.",
    skyTop: "#050b2e",
    skyMid: "#123a6d",
    skyLow: "#1f7a8c",
    sun: "#e8fbff",
    far: "#16324f",
    near: "#0d2138",
    groundA: "#dceef7",
    groundB: "#c9e2f2",
    roadA: "#33415e",
    roadB: "#2c3852",
    rumbleA: "#2ee6a8",
    rumbleB: "#ffffff",
    lane: "#bffbff",
    edge: "#2ee6a8",
    fog: "#2a4a6d",
    scenery: ["pine", "snowman", "lantern", "pine", "rock", "pine"],
    sections: [
      [26, 26, 26, 0, -6], [22, 22, 22, 2.2, 20], [20, 20, 20, -3.0, 10],
      [28, 28, 28, 0, -22], [20, 20, 20, 4.0, 4], [18, 18, 18, -4.4, 16],
      [24, 24, 24, 1.0, -8], [20, 20, 20, -2.6, -16], [22, 22, 22, 3.4, 12],
      [26, 26, 26, 0, 6], [20, 20, 20, -3.6, -4], [22, 22, 22, 1.8, -10],
    ],
    shortcutAt: 0.34,
    map: [[0.52,0.94],[0.84,0.84],[0.90,0.54],[0.66,0.42],[0.78,0.16],[0.46,0.06],[0.24,0.24],[0.06,0.12],[0.10,0.42],[0.30,0.58],[0.14,0.80],[0.34,0.90]],
  },
];

function easeIn(a, b, t) { return a + (b - a) * t * t; }
function easeInOut(a, b, t) { return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5); }

function lastY(segments) {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    p1: { world: { x: 0, y: lastY(segments), z: n * SEGMENT_LENGTH }, camera: {}, screen: {} },
    p2: { world: { x: 0, y, z: (n + 1) * SEGMENT_LENGTH }, camera: {}, screen: {} },
    sprites: [],
    boxes: [],
    slicks: [],
    boostPad: false,
    shortcut: false,
    fog: 0,
    clip: 0,
    looped: false,
  });
}

function addRoad(segments, enter, hold, leave, curve, height) {
  const startY = lastY(segments);
  const endY = startY + height * SEGMENT_LENGTH;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) {
    addSegment(segments, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  }
  for (let n = 0; n < hold; n++) {
    addSegment(segments, curve, easeInOut(startY, endY, (enter + n) / total));
  }
  for (let n = 0; n < leave; n++) {
    addSegment(segments, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
  }
}

// Builds one circuit: road shape, roadside furniture, item-box rows,
// boost pads and the signed shortcut ramp. Pure data, no drawing here.
export function buildTrack(trackIndex) {
  const track = TRACKS[trackIndex];
  const segments = [];
  for (const [enter, hold, leave, curve, height] of track.sections) {
    addRoad(segments, enter, hold, leave, curve, height);
  }
  // Flatten back to the start line so the loop joins cleanly.
  const drop = lastY(segments);
  const tail = 24;
  for (let n = 0; n < tail; n++) {
    addSegment(segments, 0, easeInOut(drop, 0, (n + 1) / tail));
  }

  const random = makeRandom(1234 + trackIndex * 777);
  const total = segments.length;
  for (let i = 0; i < total; i++) {
    const segment = segments[i];
    if (i % 6 === 0) {
      const kind = track.scenery[Math.floor(random() * track.scenery.length)];
      segment.sprites.push({ kind, offset: -2.6 - random() * 2.4, scale: 0.9 + random() * 0.7 });
    }
    if (i % 6 === 3) {
      const kind = track.scenery[Math.floor(random() * track.scenery.length)];
      segment.sprites.push({ kind, offset: 2.6 + random() * 2.4, scale: 0.9 + random() * 0.7 });
    }
    if (i % 54 === 30) {
      segment.sprites.push({ kind: "banner", offset: 0, scale: 1 });
    }
  }

  // Item rows: five boxes across the road, again and again around the lap.
  const boxRows = [0.08, 0.24, 0.40, 0.56, 0.72, 0.88];
  for (const fraction of boxRows) {
    const at = Math.floor(total * fraction);
    for (const offset of [-0.72, -0.36, 0, 0.36, 0.72]) {
      segments[at].boxes.push({ offset, takenLap: -1, spin: random() * 6.28 });
    }
  }
  // Boost pads sit on corner exits, where a good line earns them.
  for (const fraction of [0.17, 0.33, 0.63, 0.80]) {
    const at = Math.floor(total * fraction);
    segments[at].boostPad = true;
    segments[at].padOffset = fraction > 0.5 ? -0.45 : 0.45;
  }
  // The shortcut: a signed ramp on the outside. Riding it jumps the
  // hairpin and lands you a few kart-lengths up the road.
  const shortcutStart = Math.floor(total * track.shortcutAt);
  for (let i = 0; i < 10; i++) segments[(shortcutStart + i) % total].shortcut = true;
  segments[shortcutStart].sprites.push({ kind: "shortcutSign", offset: 1.9, scale: 1.15 });

  return {
    track,
    segments,
    length: total * SEGMENT_LENGTH,
    shortcutStart,
  };
}

export function segmentAt(built, z) {
  const total = built.segments.length;
  const index = Math.floor(z / SEGMENT_LENGTH) % total;
  return built.segments[(index + total) % total];
}
