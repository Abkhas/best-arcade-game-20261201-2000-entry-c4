// VOIDSLING V — ECHO. Game state. One job: the run's numbers, the ECHO
// resonance chain, and the ledger. The frozen SAVE_STATE is the single
// state every shot and the dossier share.
//
// Save state (one state, all four shots): WAVE 4 "ECHO STORM", SCORE
// 33,150, BEST 35,400, RUNS 42, LIVES 7, SHARDS 47, HULL 69%, ECHO 73%,
// x10, BOSS HP 3/5, timer 0:58.
// Boss state machine: PULL → SPIN → DEVOUR. Max chain x16.
// ECHO interlock: ECHO rings on slingshots, fade, burst clears rocks.
// Cover rule: the cover shows the threat live on screen. Game-over lines:
// "THE PLANET TOOK EMBER" — the planet death line.

import {
  BOSS_HP_MAX,
  ECHO_BURST_HULL_COST,
  ECHO_BURST_MIN_CHARGE,
  ECHO_BURST_RADIUS,
  ECHO_BURST_SCORE_PER_ROCK,
  ECHO_CHARGE_MAX,
  ECHO_CHARGE_MIN,
  ECHO_DECAY_PER_SECOND,
  ECHO_FADE_SECONDS,
  ECHO_MAX,
  ECHO_REENTRY_BONUS,
  ECHO_REENTRY_MULTIPLIER,
  ECHO_RING_RADIUS,
  HULL_MAX,
  MULTIPLIER_MAX,
  WAVE_DURATION_SECONDS,
  WAVE_NAMES,
} from "./config.js";
import type { Planet } from "./planets.js";

// Re-exported so renderers can read the echo fade from the state module.
export { ECHO_FADE_SECONDS };

// The frozen save state, literal. WAVE 4 ECHO STORM, SCORE 33150,
// BEST 35400, RUNS 42, LIVES 7, SHARDS 47, HULL 69, ECHO 73, x10,
// BOSS HP 3/5, waveTimer 58.
export const SAVE_STATE = {
  wave: 4,
  waveName: "ECHO STORM",
  score: 33150,
  best: 35400,
  runs: 42,
  lives: 7,
  shards: 47,
  hull: 69,
  hullMax: 100,
  echo: 73,
  echoMax: 100,
  multiplier: 10,
  waveTimer: 58,
  waveDuration: 60,
  bossHp: 3,
  bossHpMax: 5,
  maxChain: 10,
} as const;

export interface EchoRing {
  x: number;
  y: number;
  radius: number;
  age: number;
  life: number;
  consumed?: boolean;
}

export interface Comet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  invuln: number;
  trail: Array<{ x: number; y: number; age: number }>;
}

export interface Boss {
  name: string;
  x: number;
  y: number;
  hp: number;
  hpMax: number;
  state: "PULL" | "SPIN" | "DEVOUR";
  stateTimer: number;
  ring: number;
  timer?: number;
  radius?: number;
}

export interface Rock {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  spin: number;
}

export interface Shard {
  x: number;
  y: number;
  radius?: number;
  value: number;
  pulse: number;
}

export interface LedgerLine {
  label: string;
  value: number;
}

export interface SaveState {
  wave: number;
  waveName: string;
  score: number;
  best: number;
  runs: number;
  lives: number;
  shards: number;
  hull: number;
  hullMax: number;
  echo: number;
  echoMax: number;
  multiplier: number;
  waveTimer: number;
  waveDuration: number;
  bossHp: number;
  bossHpMax: number;
  maxChain: number;
}

export interface GameState {
  seed: number;
  wave: number;
  waveName: string;
  score: number;
  best: number;
  runs: number;
  lives: number;
  shards: number;
  hull: number;
  echo: number;
  echoMax: number;
  multiplier: number;
  chain: number;
  maxChain: number;
  chainTimer: number;
  waveTimer: number;
  time: number;
  comet: Comet;
  planets: Planet[];
  echoes: EchoRing[];
  rocks: Rock[];
  shardsOnField: Shard[];
  boss: Boss;
  bossHp: number;
  bossHpMax: number;
  bossSlain: boolean;
  bossState: "PULL" | "SPIN" | "DEVOUR";
  flareWarning: number;
  echoFlash: number;
  echoBursts: number;
  ledger: LedgerLine[];
  over: boolean;
  gameOver: boolean;
  deathReason: string;
  deathLine: string;
}

// The seven-line run ledger, literal. It sums exactly to 33,150:
// SLINGSHOT CHAIN 11200, STAR SHARDS 7850, ECHO BURSTS 5100,
// WAVE CLEARS 3600, BOSS DAMAGE 2900, FLARE DODGES 1700,
// ORBIT HARVESTS 800 = 33150.
export const LEDGER_LINES: LedgerLine[] = [
  { label: "SLINGSHOT CHAIN", value: 11200 },
  { label: "STAR SHARDS", value: 7850 },
  { label: "ECHO BURSTS", value: 5100 },
  { label: "WAVE CLEARS", value: 3600 },
  { label: "BOSS DAMAGE", value: 2900 },
  { label: "FLARE DODGES", value: 1700 },
  { label: "ORBIT HARVESTS", value: 800 },
];

export function ledgerTotal(lines: LedgerLine[]): number {
  let total = 0;
  for (const line of lines) total += line.value;
  return total;
}

export function ledgerMatchesSave(lines: LedgerLine[]): boolean {
  return ledgerTotal(lines) === SAVE_STATE.score;
}

function makeComet(): Comet {
  return {
    x: 640,
    y: 360,
    vx: 0,
    vy: -220,
    angle: -Math.PI / 2,
    radius: 9,
    invuln: 0,
    trail: [],
  };
}

function makeBoss(): Boss {
  return {
    name: "THE VOID KING",
    x: 640,
    y: 120,
    hp: BOSS_HP_MAX,
    hpMax: BOSS_HP_MAX,
    state: "PULL",
    stateTimer: 0,
    ring: 64,
    timer: 0,
    radius: 46,
  };
}

export function createState(seed = 1337, wave = 1): GameState {
  const waveName = WAVE_NAMES[Math.max(0, Math.min(WAVE_NAMES.length - 1, wave - 1))];
  return {
    seed,
    wave,
    waveName,
    score: 0,
    best: SAVE_STATE.best,
    runs: SAVE_STATE.runs,
    lives: 3,
    shards: 0,
    hull: HULL_MAX,
    echo: 0,
    echoMax: ECHO_MAX,
    multiplier: 1,
    chain: 0,
    maxChain: 0,
    chainTimer: 0,
    waveTimer: WAVE_DURATION_SECONDS,
    time: 0,
    comet: makeComet(),
    planets: [],
    echoes: [],
    rocks: [],
    shardsOnField: [],
    boss: makeBoss(),
    bossHp: BOSS_HP_MAX,
    bossHpMax: BOSS_HP_MAX,
    bossSlain: false,
    bossState: "PULL",
    flareWarning: 0,
    echoFlash: 0,
    echoBursts: 0,
    ledger: LEDGER_LINES.map((line) => ({ ...line, value: 0 })),
    over: false,
    gameOver: false,
    deathReason: "",
    deathLine: "",
  };
}

export function createInitialState(): GameState {
  return createState(1337);
}

// Restore the frozen save state into a live state, for the shots.
export function stateFromSave(): GameState {
  const state = createState(1337, SAVE_STATE.wave);
  state.score = SAVE_STATE.score;
  state.best = SAVE_STATE.best;
  state.runs = SAVE_STATE.runs;
  state.lives = SAVE_STATE.lives;
  state.shards = SAVE_STATE.shards;
  state.hull = SAVE_STATE.hull;
  state.echo = SAVE_STATE.echo;
  state.multiplier = SAVE_STATE.multiplier;
  state.maxChain = SAVE_STATE.maxChain;
  state.chain = SAVE_STATE.maxChain;
  state.chainTimer = 2;
  state.waveTimer = SAVE_STATE.waveTimer;
  state.bossHp = SAVE_STATE.bossHp;
  state.boss.hp = SAVE_STATE.bossHp;
  state.ledger = LEDGER_LINES.map((line) => ({ ...line }));
  return state;
}

// ECHO charge. A close slingshot pass charges 10-25 (closer = more).
export function echoChargeForPass(edge: number, radius: number): number {
  const closeness = Math.max(0, Math.min(1, 1 - edge / (radius * 1.6)));
  const charge = ECHO_CHARGE_MIN + closeness * (ECHO_CHARGE_MAX - ECHO_CHARGE_MIN);
  return Math.round(charge);
}

export function chargeEcho(state: GameState, amount: number): void {
  state.echo = Math.max(0, Math.min(ECHO_MAX, state.echo + amount));
}

// ECHO decays -3/s when not chaining.
export function decayEcho(state: GameState, dt: number, chaining: boolean): void {
  if (chaining) return;
  state.echo = Math.max(0, state.echo - ECHO_DECAY_PER_SECOND * dt);
}

// A close pass leaves a fading cyan echo ring on the field.
// ECHO rings on slingshots, fade, burst clears rocks.
export function addEchoRing(
  state: GameState,
  x = state.comet.x,
  y = state.comet.y,
): EchoRing {
  const ring: EchoRing = {
    x,
    y,
    radius: ECHO_RING_RADIUS,
    age: 0,
    life: ECHO_FADE_SECONDS,
    consumed: false,
  };
  state.echoes.push(ring);
  return ring;
}

// Rings fade in 5 seconds. Hoarded echoes are wasted echoes.
export function ageRings(state: GameState, dt: number): void {
  for (const ring of state.echoes) ring.age += dt;
  state.echoes = state.echoes.filter((ring) => ring.age < ring.life && !ring.consumed);
}

// Flying back through your own echo re-fires a mini-slingshot:
// bonus score and +1 multiplier, echo consumed.
export function reenterEcho(
  state: GameState,
  x = state.comet.x,
  y = state.comet.y,
): EchoRing | null {
  for (const ring of state.echoes) {
    if (ring.consumed) continue;
    const dx = x - ring.x;
    const dy = y - ring.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist <= ring.radius) {
      ring.consumed = true;
      const gained = Math.round(ECHO_REENTRY_BONUS * (1 + state.echo / ECHO_MAX));
      state.score += gained;
      state.multiplier = Math.min(
        MULTIPLIER_MAX,
        state.multiplier + ECHO_REENTRY_MULTIPLIER,
      );
      state.chain += 1;
      state.maxChain = Math.max(state.maxChain, state.chain);
      state.echoFlash = 1;
      addLedger(state, "ECHO BURSTS", gained);
      return ring;
    }
  }
  return null;
}

// ECHO BURST spends every live echo to clear nearby rocks.
// +400 per rock, multiplier resets to x1, costs 6 hull.
export function echoBurst(
  state: GameState,
  rocks: Rock[],
): { cleared: number; gained: number } {
  const live = state.echoes.filter((ring) => !ring.consumed && ring.age < ring.life);
  if (live.length === 0 && state.echo < ECHO_BURST_MIN_CHARGE) {
    return { cleared: 0, gained: 0 };
  }
  let cleared = 0;
  for (const ring of live) {
    for (const rock of rocks) {
      const dx = rock.x - ring.x;
      const dy = rock.y - ring.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= ECHO_BURST_RADIUS) cleared += 1;
    }
    ring.consumed = true;
  }
  const gained = cleared * ECHO_BURST_SCORE_PER_ROCK;
  state.score += gained;
  state.multiplier = 1;
  state.chain = 0;
  state.hull = Math.max(0, state.hull - ECHO_BURST_HULL_COST);
  state.echo = 0;
  state.echoFlash = 1;
  state.echoBursts += 1;
  state.echoes = state.echoes.filter((ring) => !ring.consumed);
  if (gained > 0) addLedger(state, "ECHO BURSTS", gained);
  return { cleared, gained };
}

export function addLedger(state: GameState, label: string, value: number): void {
  for (const line of state.ledger) {
    if (line.label === label) {
      line.value += value;
      return;
    }
  }
  state.ledger.push({ label, value });
}

export function addScore(state: GameState, base: number): number {
  const gained = Math.round(base * (1 + state.echo / ECHO_MAX) * state.multiplier);
  state.score += gained;
  return gained;
}

export function damageHull(state: GameState, amount: number): void {
  state.hull = Math.max(0, state.hull - amount);
  if (state.hull <= 0) {
    state.lives -= 1;
    if (state.lives <= 0) {
      state.over = true;
      state.gameOver = true;
      state.deathReason = "THE PLANET TOOK EMBER";
      state.deathLine = "THE PLANET TOOK EMBER";
    } else {
      state.hull = HULL_MAX;
    }
  }
}

// The planet death line. Touching a planet ends the run.
export function killByPlanet(state: GameState): void {
  state.over = true;
  state.gameOver = true;
  state.deathReason = "THE PLANET TOOK EMBER";
  state.deathLine = "THE PLANET TOOK EMBER";
  state.lives = 0;
}

export function saveStateMatches(state: GameState): boolean {
  return (
    state.wave === SAVE_STATE.wave &&
    state.score === SAVE_STATE.score &&
    state.best === SAVE_STATE.best &&
    state.runs === SAVE_STATE.runs &&
    state.lives === SAVE_STATE.lives &&
    state.shards === SAVE_STATE.shards &&
    state.hull === SAVE_STATE.hull &&
    state.echo === SAVE_STATE.echo &&
    state.multiplier === SAVE_STATE.multiplier &&
    state.bossHp === SAVE_STATE.bossHp
  );
}

// Shared constants re-exported for the other modules and the dossier notes.
export {
  WAVE_NAMES,
  HULL_MAX,
  ECHO_MAX,
  ECHO_DECAY_PER_SECOND,
  ECHO_CHARGE_MIN,
  ECHO_CHARGE_MAX,
  ECHO_BURST_SCORE_PER_ROCK,
  ECHO_BURST_HULL_COST,
  BOSS_HP_MAX,
} from "./config.js";
export const WAVE_DURATION = 60;
export const MAX_MULTIPLIER = 16;
export const ECHO_BURST_MIN_ECHOES = 1;
export const BOSS_VOLLEY_ROCKS = 12;
export const BURST_SHARD_COST = 10;
export const BURST_CLEAR_RADIUS = 260;
export const ORBIT_LOCK_SHARD_COST = 5;
export const ORBIT_LOCK_SECONDS = 4;
export const ORBIT_LOCK_HARVEST = 20;
export const FIXED_STEP = 1 / 60;

// Boss phase type: PULL drags EMBER in, SPIN sweeps debris, DEVOUR fires the volley.
export type BossPhase = "PULL" | "SPIN" | "DEVOUR";
export type Vec = { x: number; y: number };
export type TrailPoint = { x: number; y: number; age: number };
export interface LedgerEntry {
  label: string;
  value: number;
}

// Build a fresh ledger (the seven lines) and total it.
export function makeLedger(): LedgerEntry[] {
  return LEDGER_LINES.map((l) => ({ label: l.label, value: l.value }));
}
export function totalLedger(entries: LedgerEntry[]): number {
  return entries.reduce((sum, e) => sum + e.value, 0);
}
