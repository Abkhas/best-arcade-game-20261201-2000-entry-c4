// VOIDSLING V — staged states for the four screenshots. Every shot shares
// the one frozen save state (wave 4, 33,150, 42 runs, 7 lives, 47 shards,
// 69% hull, 73% ECHO, ×10) — the only thing that changes is the moment.

import { FIXED_SEED, SAVE_STATE } from "./config";
import { createPlanetsForWave } from "./planets";
import { createBoss } from "./boss";
import { createState } from "./state";
import type { GameState } from "./state";
import { Rand } from "./rng";

export type ShotKind = "cover" | "pick" | "gameover" | "echo";

function baseState(): GameState {
  const state = createState(FIXED_SEED);
  state.planets = createPlanetsForWave(4, FIXED_SEED);
  state.boss = createBoss(4, FIXED_SEED);
  // Shards scattered on the field.
  const rng = new Rand(FIXED_SEED + 4242);
  for (let i = 0; i < 16; i++) {
    state.shardsOnField.push({
      x: rng.range(120, 1160),
      y: rng.range(120, 600),
      value: 40,
      pulse: rng.range(0, 6),
    });
  }
  // A few rocks drifting.
  for (let i = 0; i < 5; i++) {
    state.rocks.push({
      x: rng.range(200, 1080),
      y: rng.range(140, 560),
      vx: rng.range(-40, 40),
      vy: rng.range(-30, 30),
      radius: rng.range(8, 13),
      spin: rng.range(-2, 2),
    });
  }
  // Two echo rings from earlier passes, mid-fade.
  state.echoes.push(
    { x: 480, y: 300, radius: 26, age: 1.5, life: 5 },
    { x: 700, y: 420, radius: 26, age: 2.8, life: 5 },
  );
  // Comet mid-slingshot off the first planet, trail behind it.
  const p = state.planets[0];
  state.comet.x = p.x + p.radius * 1.4;
  state.comet.y = p.y - 30;
  state.comet.vx = 420;
  state.comet.vy = -160;
  state.comet.angle = -0.36;
  for (let i = 0; i < 18; i++) {
    state.comet.trail.push({
      x: state.comet.x - i * 16,
      y: state.comet.y + i * 6,
      age: i * 0.06,
    });
  }
  return state;
}

/** The four staged moments. Same save state, different beats. */
export function stageShot(kind: ShotKind): GameState {
  const state = baseState();
  if (kind === "gameover") {
    state.gameOver = true;
    // The run ended on a planet — the King is still alive at HP 3/5, so
    // the panel says so honestly (no "BOSS SLAIN" against a living boss).
    state.deathReason = "THE PLANET TOOK EMBER";
    state.bossSlain = false;
  }
  if (kind === "echo") {
    // The ECHO showcase: charge high, echo cascade, boss mid-DEVOUR.
    state.echo = 91;
    state.echoes.push(
      { x: 350, y: 280, radius: 26, age: 0.4, life: 5 },
      { x: 520, y: 360, radius: 26, age: 0.9, life: 5 },
      { x: 690, y: 300, radius: 26, age: 1.4, life: 5 },
      { x: 860, y: 420, radius: 26, age: 1.9, life: 5 },
    );
    state.shardsOnField.push(
      ...Array.from({ length: 10 }, (_, i) => ({
        x: 300 + i * 70,
        y: 300 + ((i * 37) % 180),
        value: 40,
        pulse: i * 0.6,
      })),
    );
    if (state.boss) {
      state.boss.state = "DEVOUR";
      state.boss.stateTimer = 2.5;
    }
  }
  return state;
}

export function shotSeed(kind: ShotKind): number {
  return FIXED_SEED + kind.length * 131;
}

export function saveStateOf(): typeof SAVE_STATE {
  return SAVE_STATE;
}
