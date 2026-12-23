// config.js — every tuning number, racer and item in one place.

export const VIEW = { width: 1280, height: 720 };
export const SEGMENT_LENGTH = 200;
export const ROAD_WIDTH = 2150;
export const CAMERA_HEIGHT = 1180;
export const CAMERA_DEPTH = 0.86;
export const DRAW_DISTANCE = 96;
export const FOG_DENSITY = 4.6;
export const TOTAL_LAPS = 3;
export const RACER_COUNT = 8;

export const PLAYER = {
  maxSpeed: SEGMENT_LENGTH * 62,
  boostSpeed: SEGMENT_LENGTH * 82,
  accel: SEGMENT_LENGTH * 26,
  brake: SEGMENT_LENGTH * 55,
  coast: SEGMENT_LENGTH * 9,
  offRoadLimit: SEGMENT_LENGTH * 24,
  offRoadDecel: SEGMENT_LENGTH * 48,
  steerRate: 2.35,
  driftSteerRate: 3.1,
  centrifugal: 0.31,
};

export const RACERS = [
  { name: "YOU", color: "#ffcf3f", accent: "#173a8f", helmet: "#ffcf3f", number: 7 },
  { name: "ZARA", color: "#ff4d6d", accent: "#ffffff", helmet: "#ff4d6d", number: 3 },
  { name: "BOLT", color: "#2ec4ff", accent: "#0b2a4a", helmet: "#2ec4ff", number: 9 },
  { name: "MISO", color: "#7be495", accent: "#14532d", helmet: "#fff3d6", number: 5 },
  { name: "KITE", color: "#b388ff", accent: "#2a1454", helmet: "#b388ff", number: 8 },
  { name: "NOVA", color: "#ff8a3d", accent: "#571f00", helmet: "#ffffff", number: 2 },
  { name: "PICO", color: "#4dd0c4", accent: "#063f3a", helmet: "#4dd0c4", number: 6 },
  { name: "LUNA", color: "#f6f0ff", accent: "#6d28d9", helmet: "#312e81", number: 4 },
];

// Items are weighted by race position: leaders get defence, tail-enders
// get the comeback tools. That one table is the whole rubber-band economy.
export const ITEMS = {
  chilli: {
    id: "chilli",
    name: "TURBO CHILLI",
    blurb: "2.6s of flame boost",
    color: "#ff5722",
    glyph: "🌶",
  },
  shield: {
    id: "shield",
    name: "BUBBLE SHIELD",
    blurb: "Blocks one spin",
    color: "#39c2ff",
    glyph: "◯",
  },
  slick: {
    id: "slick",
    name: "MANGO SLICK",
    blurb: "Drop it behind you",
    color: "#ffb300",
    glyph: "◆",
  },
  horn: {
    id: "horn",
    name: "MONSOON HORN",
    blurb: "Spins the kart ahead",
    color: "#b388ff",
    glyph: "♪",
  },
  star: {
    id: "star",
    name: "STARFRUIT SURGE",
    blurb: "Fast, glowing, untouchable",
    color: "#ffe14d",
    glyph: "★",
  },
};

export function itemWeightsForPosition(position) {
  if (position <= 1) return { shield: 42, slick: 34, chilli: 18, horn: 6, star: 0 };
  if (position <= 3) return { shield: 24, slick: 22, chilli: 34, horn: 16, star: 4 };
  if (position <= 5) return { shield: 14, slick: 14, chilli: 38, horn: 24, star: 10 };
  return { shield: 8, slick: 8, chilli: 34, horn: 28, star: 22 };
}

export function rollItem(position, random) {
  const weights = itemWeightsForPosition(position);
  let total = 0;
  for (const key of Object.keys(weights)) total += weights[key];
  let pick = random() * total;
  for (const key of Object.keys(weights)) {
    pick -= weights[key];
    if (pick <= 0) return ITEMS[key];
  }
  return ITEMS.chilli;
}

// A tiny seeded generator so screenshot states and tests are repeatable.
export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) % 100000) / 100000;
  };
}

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00.0";
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return `${minutes}:${rest.toFixed(1).padStart(4, "0")}`;
}

export function ordinal(place) {
  if (place === 1) return "1ST";
  if (place === 2) return "2ND";
  if (place === 3) return "3RD";
  return `${place}TH`;
}
