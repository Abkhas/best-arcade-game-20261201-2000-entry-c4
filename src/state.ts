// VOIDSLING V — shared game state, save ledger, and state factory.
// All persistent values originate from SAVE_STATE in ./config.

import { SAVE_STATE } from "./config";

export interface Comet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  invuln: number;
  trail: { x: number; y: number; age: number }[];
}

export interface Planet {
  name: string;
  x: number;
  y: number;
  radius: number;
  ring: number;
  hue: string;
  ringHue: string;
  spin: number;
}

export interface Shard {
  x: number;
  y: number;
  value: number;
  pulse: number;
}

export interface Rock {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  spin: number;
}

export interface Echo {
  x: number;
  y: number;
  radius: number;
  age: number;
  life: number;
}

export type BossState = "PULL" | "SPIN" | "DEVOUR";

export interface Boss {
  name: string;
  x: number;
  y: number;
  hp: number;
  hpMax: number;
  state: BossState;
  stateTimer: number;
  ring: number;
}

export interface GameState {
  wave: number;
  waveName: string;
  score: number;
  best: number;
  runs: number;
  lives: number;
  shards: number;
  hull: number;
  echo: number;
  multiplier: number;
  chainTimer: number;
  waveTimer: number;
  waveDuration: number;
  time: number;
  echoFlash: number;
  comet: Comet;
  planets: Planet[];
  shardsOnField: Shard[];
  rocks: Rock[];
  echoes: Echo[];
  boss: Boss | null;
  bossSlain: boolean;
  gameOver: boolean;
  deathReason: string;
  maxChain: number;
  echoBursts: number;
}

export function frozenSave(): typeof SAVE_STATE {
  return SAVE_STATE;
}

export function createState(seed: number): GameState {
  void seed;

  return {
    wave: SAVE_STATE.wave,
    waveName: SAVE_STATE.waveName,
    score: SAVE_STATE.score,
    best: SAVE_STATE.best,
    runs: SAVE_STATE.runs,
    lives: SAVE_STATE.lives,
    shards: SAVE_STATE.shards,
    hull: SAVE_STATE.hull,
    echo: SAVE_STATE.echo,
    multiplier: SAVE_STATE.multiplier,
    chainTimer: 3.2,
    waveTimer: SAVE_STATE.waveTimer,
    waveDuration: SAVE_STATE.waveDuration,
    time: 0,
    echoFlash: 0,
    comet: {
      x: 640,
      y: 470,
      vx: 0,
      vy: -40,
      angle: -Math.PI / 2,
      invuln: 0,
      trail: [],
    },
    planets: [],
    shardsOnField: [],
    rocks: [],
    echoes: [],
    boss: {
      name: "THE VOID KING",
      x: 640,
      y: 150,
      hp: SAVE_STATE.bossHp,
      hpMax: SAVE_STATE.bossHpMax,
      state: "PULL",
      stateTimer: 4,
      ring: 74,
    },
    bossSlain: false,
    gameOver: false,
    deathReason: "",
    maxChain: SAVE_STATE.maxChain,
    echoBursts: 0,
  };
}

export function ledgerLines(): { label: string; value: number }[] {
  return [
    { label: "SLINGSHOT CHAIN", value: 11200 },
    { label: "STAR SHARDS", value: 7850 },
    { label: "ECHO BURSTS", value: 5100 },
    { label: "WAVE CLEARS", value: 3600 },
    { label: "BOSS DAMAGE", value: 2900 },
    { label: "FLARE DODGES", value: 1700 },
    { label: "ORBIT HARVESTS", value: 800 },
  ];
}

export function ledgerTotal(): number {
  return ledgerLines().reduce((sum, line) => sum + line.value, 0);
}

export function sameSave(a: unknown, b: unknown): boolean {
  if (typeof a !== "object" || a === null) return false;
  if (typeof b !== "object" || b === null) return false;

  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = [
    "wave",
    "score",
    "best",
    "runs",
    "lives",
    "shards",
    "hull",
    "echo",
    "multiplier",
    "bossHp",
  ];

  return keys.every((key) => left[key] === right[key]);
}

export function saveOf(state: GameState): Record<string, number | string> {
  return {
    wave: state.wave,
    waveName: state.waveName,
    score: state.score,
    best: state.best,
    runs: state.runs,
    lives: state.lives,
    shards: state.shards,
    hull: state.hull,
    hullMax: 100,
    echo: state.echo,
    echoMax: 100,
    multiplier: state.multiplier,
    waveTimer: state.waveTimer,
    waveDuration: state.waveDuration,
    bossHp: state.boss ? state.boss.hp : 0,
    bossHpMax: state.boss ? state.boss.hpMax : 5,
    maxChain: state.maxChain,
  };
}
