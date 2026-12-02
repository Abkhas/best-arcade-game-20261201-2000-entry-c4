// VOIDSLING V — simulation step: thrust, steering, slingshot, echoes, shards,
// rocks, hull, the boss, and the four player actions (BURST / ORBIT / ECHO / R).

import { BURST, COMET, ECHO, HULL, ORBIT, SLING } from "./config";
import {
  applySlingshot,
  clampToView,
  decayChain,
  decayEcho,
  echoBoost,
} from "./planets";
import { burstHitsBoss, damageBoss, updateBoss } from "./boss";
import type { GameState } from "./state";
import type { Input } from "./input";

let enteredBand = false;

export function step(state: GameState, input: Input, dt: number): void {
  if (state.gameOver) return;
  state.time += dt;
  state.waveTimer = Math.max(0, state.waveTimer - dt);
  if (state.echoFlash > 0) state.echoFlash = Math.max(0, state.echoFlash - dt * 2);

  const c = state.comet;
  if (input.up) {
    c.vx += Math.cos(c.angle) * COMET.thrust * dt;
    c.vy += Math.sin(c.angle) * COMET.thrust * dt;
  }
  if (input.down) {
    c.vx -= Math.cos(c.angle) * COMET.reverseThrust * dt;
    c.vy -= Math.sin(c.angle) * COMET.reverseThrust * dt;
  }
  if (input.left) c.angle -= COMET.turnRate * dt;
  if (input.right) c.angle += COMET.turnRate * dt;

  const drag = Math.max(0, 1 - COMET.drag * dt);
  c.vx *= drag;
  c.vy *= drag;
  const speed = Math.hypot(c.vx, c.vy);
  if (speed > COMET.maxSpeed) {
    c.vx = (c.vx / speed) * COMET.maxSpeed;
    c.vy = (c.vy / speed) * COMET.maxSpeed;
  }
  c.x += c.vx * dt;
  c.y += c.vy * dt;

  const chaining = applySlingshot(state, dt);
  if (chaining) {
    state.chainTimer = SLING.chainLife;
    if (!enteredBand && state.multiplier < SLING.maxMultiplier) {
      state.multiplier += 1;
      state.maxChain = Math.max(state.maxChain, state.multiplier);
    }
    enteredBand = true;
  } else {
    enteredBand = false;
  }
  decayChain(state, dt);
  decayEcho(state, dt, chaining);

  // Echo trigger: fly through your own echo to re-fire a mini-slingshot.
  for (let i = state.echoes.length - 1; i >= 0; i--) {
    const e = state.echoes[i];
    if (Math.hypot(c.x - e.x, c.y - e.y) <= e.radius + 14) {
      state.echoes.splice(i, 1);
      state.score += 150 * state.multiplier * echoBoost(state);
      if (state.multiplier < SLING.maxMultiplier) {
        state.multiplier += 1;
        state.maxChain = Math.max(state.maxChain, state.multiplier);
      }
      state.chainTimer = SLING.chainLife;
    }
  }

  // Shards: score, hull repair, and the burst currency in one pickup.
  for (let i = state.shardsOnField.length - 1; i >= 0; i--) {
    const s = state.shardsOnField[i];
    if (Math.hypot(c.x - s.x, c.y - s.y) <= 26) {
      state.shardsOnField.splice(i, 1);
      state.shards += 1;
      state.hull = Math.min(HULL.max, state.hull + HULL.shardRepair);
      state.score += s.value * state.multiplier * echoBoost(state);
    }
  }

  // Rocks drift; a hit costs hull and a brief invulnerability window.
  for (let i = state.rocks.length - 1; i >= 0; i--) {
    const r = state.rocks[i];
    r.x += r.vx * dt;
    r.y += r.vy * dt;
    r.spin += dt;
    if (r.x < -40 || r.x > 1320 || r.y < -40 || r.y > 760) {
      state.rocks.splice(i, 1);
      continue;
    }
    if (c.invuln <= 0 && Math.hypot(c.x - r.x, c.y - r.y) < r.radius + COMET.radius) {
      state.rocks.splice(i, 1);
      state.hull -= HULL.rockDamage;
      c.invuln = 1.2;
      if (state.hull <= 0) {
        state.hull = 0;
        state.gameOver = true;
        state.deathReason = "HULL BREACH";
        return;
      }
    }
  }

  // Touching a planet is fatal.
  if (c.invuln <= 0) {
    for (const p of state.planets) {
      if (Math.hypot(c.x - p.x, c.y - p.y) < p.radius * 0.98) {
        state.gameOver = true;
        state.deathReason = "THE PLANET TOOK EMBER";
        return;
      }
    }
  }
  if (c.invuln > 0) c.invuln = Math.max(0, c.invuln - dt);

  // Trail: newest first, capped, aged out.
  c.trail.unshift({ x: c.x, y: c.y, age: 0 });
  if (c.trail.length > 18) c.trail.pop();
  for (const t of c.trail) t.age += dt;

  updateBoss(state, dt);
  clampToView(state);
  state.score = Math.floor(state.score);
}

export function doBurst(state: GameState): boolean {
  if (state.gameOver || state.shards < BURST.cost) return false;
  state.shards -= BURST.cost;
  const c = state.comet;
  let cleared = 0;
  for (let i = state.rocks.length - 1; i >= 0; i--) {
    const r = state.rocks[i];
    if (Math.hypot(c.x - r.x, c.y - r.y) <= BURST.radius) {
      state.rocks.splice(i, 1);
      cleared += 1;
    }
  }
  state.score += cleared * BURST.rockScore;
  if (burstHitsBoss(state, BURST.radius)) damageBoss(state, 1);
  return true;
}

export function doOrbitLock(state: GameState): boolean {
  if (state.gameOver || state.shards < ORBIT.cost) return false;
  state.shards -= ORBIT.cost;
  state.comet.invuln = Math.max(state.comet.invuln, ORBIT.duration);
  state.score += 200;
  return true;
}

export function doEchoBurst(state: GameState): boolean {
  if (state.gameOver || state.echoes.length < ECHO.burstMinEchoes) return false;
  let cleared = 0;
  for (const e of state.echoes) {
    for (let i = state.rocks.length - 1; i >= 0; i--) {
      const r = state.rocks[i];
      if (Math.hypot(e.x - r.x, e.y - r.y) <= ECHO.burstRadius) {
        state.rocks.splice(i, 1);
        cleared += 1;
      }
    }
  }
  state.score += cleared * ECHO.burstRockScore;
  state.echoes = [];
  state.multiplier = 1;
  state.hull = Math.max(0, state.hull - ECHO.burstHullCost);
  state.echoFlash = 1;
  state.echoBursts += 1;
  if (state.hull <= 0) {
    state.gameOver = true;
    state.deathReason = "ECHO BURNOUT";
  }
  return true;
}
