import { ECHO, SLING, VIEW } from "./config";
import { Rand } from "./rng";
import type { GameState, Planet } from "./state";

let slinging = false;

export function createPlanetsForWave(wave: number, seed: number): Planet[] {
  const rand = new Rand(seed ^ (wave * 2654435761));
  const spin = () => (rand.next() * 2 - 1) * 0.6;
  return [
    {
      name: "VESPER",
      x: 560,
      y: 330,
      radius: 74,
      ring: 118,
      hue: "#c96a2e",
      ringHue: "#ffb648",
      spin: spin(),
    },
    {
      name: "ORPHEUS",
      x: 920,
      y: 210,
      radius: 58,
      ring: 96,
      hue: "#7a4a9e",
      ringHue: "#dd55ff",
      spin: spin(),
    },
    {
      name: "LYRA",
      x: 300,
      y: 540,
      radius: 46,
      ring: 78,
      hue: "#2e7a8a",
      ringHue: "#5ce8ff",
      spin: spin(),
    },
  ];
}

export function applySlingshot(state: GameState, dt: number): boolean {
  const c = state.comet;
  let hit = false;
  let closest = 0;

  for (const p of state.planets) {
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    const inner = p.radius * SLING.bandStart;
    const outer = p.radius * SLING.bandOuter;
    if (d < inner || d > outer) continue;

    const span = Math.max(1e-6, outer - inner);
    const t = (outer - d) / span;
    const closeness = 0.35 + 0.65 * t;

    const speed = Math.hypot(c.vx, c.vy) || 1;
    const gain = SLING.speedGain * dt * closeness;
    c.vx += (c.vx / speed) * gain;
    c.vy += (c.vy / speed) * gain;

    state.score += SLING.baseScore * state.multiplier * dt * 2;
    hit = true;
    if (closeness > closest) closest = closeness;
  }

  if (hit && !slinging) {
    const charge = ECHO.passMin + (ECHO.passMax - ECHO.passMin) * closest;
    state.echo = Math.min(ECHO.max, state.echo + charge);
    state.echoes.push({ x: c.x, y: c.y, radius: 26, age: 0, life: ECHO.echoLife });
  }

  slinging = hit;
  return hit;
}

export function decayChain(state: GameState, dt: number): void {
  state.chainTimer -= dt;
  if (state.chainTimer <= 0 && state.multiplier > 1) {
    state.multiplier -= 1;
    state.chainTimer = SLING.chainLife;
  }
}

export function decayEcho(state: GameState, dt: number, chaining: boolean): void {
  if (!chaining) state.echo = Math.max(0, state.echo - ECHO.decay * dt);
  for (const e of state.echoes) e.age += dt;
  state.echoes = state.echoes.filter((e) => e.age < e.life);
}

export function echoBoost(state: GameState): number {
  return 1 + state.echo / 100;
}

export function clampToView(state: GameState): void {
  const w = VIEW.width;
  const h = VIEW.height;
  const c = state.comet;
  c.x = ((c.x % w) + w) % w;
  c.y = ((c.y % h) + h) % h;
  for (const t of c.trail) {
    if (t.age < 0) t.age = 0;
    if (t.age > 1.2) t.age = 1.2;
  }
}
