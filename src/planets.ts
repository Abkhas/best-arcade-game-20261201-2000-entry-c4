// VOIDSLING V — ECHO. Planet definitions and slingshot physics.
// One job: the bodies EMBER slingshots around, and what a pass does.
// Touching a planet ends the run — the planet death line.

import {
  ECHO_CHARGE_MAX,
  ECHO_CHARGE_MIN,
  ECHO_DECAY_PER_SECOND,
  ECHO_MAX,
  FIELD_MAX_X,
  FIELD_MAX_Y,
  FIELD_MIN_X,
  FIELD_MIN_Y,
  MULTIPLIER_MAX,
  SLINGSHOT_CLOSE_BONUS,
  WORLD_H,
  WORLD_W,
} from "./config.js";
import type { GameState } from "./state.js";

export interface Planet {
  name: string;
  x: number;
  y: number;
  radius: number;
  color: string;
  colorDark: string;
  gravity: number;
  hue: string;
  ring: number;
  ringHue: string;
  ringColor: string;
  label: string;
}

// Five bold planets, spread across the 1280x720 field so a slingshot
// chain always has a next body. VESPER and ORPHEUS anchor the cover.
// `ring` is the ring orbit radius (0 = no ring); `hue` is the shading
// colour, `ringHue` the ring colour.
export const PLANETS: Planet[] = [
  {
    name: "VESPER",
    x: Math.round(WORLD_W * 0.24),
    y: Math.round(WORLD_H * 0.62),
    radius: 64,
    color: "#e8590c",
    colorDark: "#7a2d05",
    gravity: 900,
    hue: "#e8590c",
    ring: 0,
    ringHue: "#e8590c",
    ringColor: "#e8590c",
    label: "VESPER",
  },
  {
    name: "ORPHEUS",
    x: Math.round(WORLD_W * 0.72),
    y: Math.round(WORLD_H * 0.3),
    radius: 52,
    color: "#f06595",
    colorDark: "#8a2b52",
    gravity: 760,
    hue: "#f06595",
    ring: 78,
    ringHue: "#f8c1d9",
    ringColor: "#f8c1d9",
    label: "ORPHEUS",
  },
  {
    name: "HALCYON",
    x: Math.round(WORLD_W * 0.52),
    y: Math.round(WORLD_H * 0.78),
    radius: 44,
    color: "#4dabf7",
    colorDark: "#1c4d80",
    gravity: 620,
    hue: "#4dabf7",
    ring: 0,
    ringHue: "#4dabf7",
    ringColor: "#4dabf7",
    label: "HALCYON",
  },
  {
    name: "EMBERWATCH",
    x: Math.round(WORLD_W * 0.86),
    y: Math.round(WORLD_H * 0.68),
    radius: 38,
    color: "#ffd43b",
    colorDark: "#8a6d00",
    gravity: 540,
    hue: "#ffd43b",
    ring: 58,
    ringHue: "#ffe98a",
    ringColor: "#ffe98a",
    label: "EMBERWATCH",
  },
  {
    name: "PALE GATE",
    x: Math.round(WORLD_W * 0.08),
    y: Math.round(WORLD_H * 0.22),
    radius: 30,
    color: "#b197fc",
    colorDark: "#5a3d99",
    gravity: 430,
    hue: "#b197fc",
    ring: 0,
    ringHue: "#b197fc",
    ringColor: "#b197fc",
    label: "PALE GATE",
  },
];

export const PLANET_COUNT = PLANETS.length;

// Planets for a wave. Early waves use the inner three; later waves bring
// in EMBERWATCH and PALE GATE so the chain keeps stretching.
export function createPlanetsForWave(wave: number, _seed = 1337): Planet[] {
  if (wave <= 2) return PLANETS.slice(0, 3);
  if (wave <= 5) return PLANETS.slice(0, 4);
  return PLANETS.slice();
}

export function planetByName(name: string): Planet | undefined {
  const upper = name.toUpperCase();
  for (const planet of PLANETS) {
    if (planet.name === upper) return planet;
  }
  return undefined;
}

// The closest planet to a point, and how close the pass is.
export function closestPlanet(
  x: number,
  y: number,
): { planet: Planet; dist: number; edge: number } | null {
  let best: Planet | null = null;
  let bestEdge = Infinity;
  let bestDist = Infinity;
  for (const planet of PLANETS) {
    const dx = x - planet.x;
    const dy = y - planet.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const edge = dist - planet.radius;
    if (edge < bestEdge) {
      best = planet;
      bestEdge = edge;
      bestDist = dist;
    }
  }
  if (best === null) return null;
  return { planet: best, dist: bestDist, edge: bestEdge };
}

export function isClosePass(edge: number, radius: number): boolean {
  return edge < radius * 0.6;
}

// Gravity slingshot. The planet bends the comet's velocity; a closer
// pass bends harder and adds speed. Takes the state (uses its comet) or
// a bare comet body. The second argument is a planet or a planet index.
// Returns the speed gained.
export function applySlingshot(
  target: GameState | { x: number; y: number; vx: number; vy: number },
  planet?: Planet | number,
  dt = 1 / 60,
): number {
  const resolved =
    typeof planet === "number" ? PLANETS[planet] : planet;
  if (!resolved) return 0;
  const comet =
    "comet" in target ? (target as GameState).comet : (target as { x: number; y: number; vx: number; vy: number });
  const dx = resolved.x - comet.x;
  const dy = resolved.y - comet.y;
  const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
  const pull = (resolved.gravity / (dist * dist)) * dt;
  const nx = dx / dist;
  const ny = dy / dist;
  const before = Math.sqrt(comet.vx * comet.vx + comet.vy * comet.vy);
  comet.vx += nx * pull * dist;
  comet.vy += ny * pull * dist;
  const edge = dist - resolved.radius;
  if (edge < resolved.radius * 0.6) {
    const boost = SLINGSHOT_CLOSE_BONUS * dt * (1 - edge / (resolved.radius * 0.6));
    const speed = Math.sqrt(comet.vx * comet.vx + comet.vy * comet.vy) || 1;
    comet.vx += (comet.vx / speed) * boost;
    comet.vy += (comet.vy / speed) * boost;
  }
  const after = Math.sqrt(comet.vx * comet.vx + comet.vy * comet.vy);
  return after - before;
}

// Keep a body inside the play field. Accepts a state (clamps its comet)
// or a bare {x, y} point.
export function clampToView(
  target: GameState | { x: number; y: number },
): { x: number; y: number } {
  const body =
    "comet" in target ? (target as GameState).comet : (target as { x: number; y: number });
  body.x = Math.max(FIELD_MIN_X, Math.min(FIELD_MAX_X, body.x));
  body.y = Math.max(FIELD_MIN_Y, Math.min(FIELD_MAX_Y, body.y));
  return body;
}

// The chain (multiplier) decays when the comet stops chaining.
export function decayChain(state: GameState, dt: number, _extra?: unknown): void {
  void _extra;
  if (state.chainTimer > 0) {
    state.chainTimer -= dt;
    return;
  }
  if (state.chain > 0) {
    state.chain = 0;
    state.multiplier = 1;
  }
}

// ECHO decays -3/s when not chaining. The third argument is either a
// chaining flag or a custom decay rate per second.
export function decayEcho(state: GameState, dt: number, chaining?: boolean | number): void {
  let rate = ECHO_DECAY_PER_SECOND;
  let isChaining = state.chainTimer > 0;
  if (typeof chaining === "number") rate = chaining;
  else if (typeof chaining === "boolean") isChaining = chaining;
  if (isChaining) return;
  state.echo = Math.max(0, state.echo - rate * dt);
}

// ECHO boost. A close pass charges ECHO 10-25 (closer = more).
export function echoBoost(state: GameState, edge = 0, radius = 46): number {
  const closeness = Math.max(0, Math.min(1, 1 - edge / (radius * 1.6)));
  const charge = Math.round(
    ECHO_CHARGE_MIN + closeness * (ECHO_CHARGE_MAX - ECHO_CHARGE_MIN),
  );
  state.echo = Math.max(0, Math.min(ECHO_MAX, state.echo + charge));
  if (state.multiplier < MULTIPLIER_MAX) {
    state.multiplier = Math.min(MULTIPLIER_MAX, state.multiplier + 1);
  }
  return charge;
}

// Touching a planet ends the run. The planet death line.
export const PLANET_DEATH_LINE = "THE PLANET TOOK EMBER";

export function touchesPlanet(
  x: number,
  y: number,
  cometRadius: number,
): Planet | null {
  for (const planet of PLANETS) {
    const dx = x - planet.x;
    const dy = y - planet.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist <= planet.radius + cometRadius) return planet;
  }
  return null;
}
