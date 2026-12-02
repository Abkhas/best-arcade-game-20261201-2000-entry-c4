import { Rand } from "./rng";
import type { Boss, GameState } from "./state";

const DURATION: Record<string, number> = { PULL: 4, SPIN: 3, DEVOUR: 5 };

// Tracks whether the current DEVOUR phase has already fired its volley.
let volleyFired = false;

export function createBoss(wave: number, seed: number): Boss {
  const rand = new Rand(seed);
  const jitter = rand.next() * 40 - 20; // tiny +-20 px jitter
  return {
    name: "THE VOID KING",
    x: 640 + jitter,
    y: 150,
    hp: 3,
    hpMax: 5,
    state: "PULL",
    stateTimer: 4,
    ring: 74,
  };
}

export function updateBoss(state: GameState, dt: number): void {
  const boss = state.boss;
  if (!boss || state.bossSlain) return;

  boss.stateTimer -= dt;
  if (boss.stateTimer <= 0) {
    if (boss.state === "DEVOUR") volleyFired = false;
    const next = boss.state === "PULL" ? "SPIN" : boss.state === "SPIN" ? "DEVOUR" : "PULL";
    boss.state = next;
    boss.stateTimer = DURATION[next];
  }

  if (boss.state === "PULL") {
    const comet = state.comet;
    if (comet) {
      const dx = boss.x - comet.x;
      const dy = boss.y - comet.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.0001) {
        const scale = Math.max(0, Math.min(1, 1 - dist / 600));
        const accel = 90 * scale;
        comet.vx += (dx / dist) * accel * dt;
        comet.vy += (dy / dist) * accel * dt;
      }
    }
  } else if (boss.state === "SPIN") {
    // Debris ring rotates; purely visual, drawn by the renderer — the ring
    // radius itself never changes.
  } else if (boss.state === "DEVOUR" && !volleyFired) {
    launchVolley(state);
    volleyFired = true;
  }
}

function launchVolley(state: GameState): void {
  const boss = state.boss;
  if (!boss) return;
  for (let i = 0; i < 12; i++) {
    if (state.rocks.length >= 40) break;
    const angle = i * ((Math.PI * 2) / 12);
    state.rocks.push({
      x: boss.x,
      y: boss.y,
      vx: Math.cos(angle) * 260,
      vy: Math.sin(angle) * 260,
      radius: 9,
      spin: 0,
    });
  }
}

export function burstHitsBoss(state: GameState, radius: number): boolean {
  const boss = state.boss;
  if (!boss || state.bossSlain) return false;
  const comet = state.comet;
  if (!comet) return false;
  const dist = Math.hypot(comet.x - boss.x, comet.y - boss.y);
  return dist <= radius + 60;
}

export function damageBoss(state: GameState, amount: number): void {
  const boss = state.boss;
  if (!boss || state.bossSlain) return;
  boss.hp = Math.max(0, boss.hp - amount);
  if (boss.hp <= 0) {
    state.bossSlain = true;
    state.score += 5000;
  }
}
