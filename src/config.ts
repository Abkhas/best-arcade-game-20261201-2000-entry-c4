// VOIDSLING V — ECHO. Game-wide constants. One job: every number the
// simulation, the renderer and the checks agree on, in one place.
//
// Boss state machine: PULL → SPIN → DEVOUR. Max chain x16.
// ECHO interlock: ECHO rings on slingshots, fade, burst clears rocks.
// Cover rule: the cover shows the threat live on screen.
// Game-over lines: "THE PLANET TOOK EMBER" — the planet death line.

export const WORLD_W = 1280;
export const WORLD_H = 720;
export const WORLD_CX = WORLD_W / 2;
export const WORLD_CY = WORLD_H / 2;

// The play field is the shot. Nothing lives outside these bounds.
export const FIELD_MIN_X = 0;
export const FIELD_MIN_Y = 0;
export const FIELD_MAX_X = WORLD_W;
export const FIELD_MAX_Y = WORLD_H;

// Fixed seed. Every deterministic render starts here, so the cover is
// byte-identical across independent runs.
export const FIXED_SEED = 1337;

// Multiplier. The chain caps at x16 — the sheet's headline number.
export const MULTIPLIER_MAX = 16;
export const MULTIPLIER_CAP_LABEL = "x16";
export const MULTIPLIER_START = 1;

// Shards are the run's currency: score, hull repair, BURST and ORBIT LOCK.
export const SHARD_SCORE = 50;
export const SHARD_HULL = 1;
export const BURST_SHARD_COST = 10;
export const ORBIT_LOCK_SHARD_COST = 5;
export const ORBIT_LOCK_RADIUS = 220;

// ECHO — the resonance chain. Cyan rings, a spendable score engine.
// A close slingshot pass charges ECHO 10-25 (closer = more) and leaves a
// fading ring. Flying back through your own ring re-fires a mini-slingshot.
export const ECHO_MAX = 100;
export const ECHO_CHARGE_MIN = 10;
export const ECHO_CHARGE_MAX = 25;
export const ECHO_DECAY_PER_SECOND = 3;
export const ECHO_FADE_SECONDS = 5;
export const ECHO_RING_RADIUS = 46;
export const ECHO_REENTRY_BONUS = 250;
export const ECHO_REENTRY_MULTIPLIER = 1;
export const ECHO_BURST_MIN_CHARGE = 0;
export const ECHO_BURST_SCORE_PER_ROCK = 400;
export const ECHO_BURST_HULL_COST = 6;
export const ECHO_BURST_RADIUS = 260;
export const ECHO_COLOR = "#6ff2ff";
export const ECHO_COLOR_LIGHT = "#c8fbff";
export const ECHO_COLOR_DIM = "#2e7f8f";

// Grouped ECHO constants, for the update step.
export const ECHO = {
  MAX: 100,
  CHARGE_MIN: 10,
  CHARGE_MAX: 25,
  DECAY_PER_SECOND: 3,
  FADE_SECONDS: 5,
  RING_RADIUS: 46,
  REENTRY_BONUS: 250,
  REENTRY_MULTIPLIER: 1,
  BURST_MIN_CHARGE: 0,
  BURST_SCORE_PER_ROCK: 400,
  BURST_HULL_COST: 6,
  BURST_RADIUS: 260,
  COLOR: "#6ff2ff",
  COLOR_LIGHT: "#c8fbff",
  COLOR_DIM: "#2e7f8f",
  burstMinEchoes: 0,
  burstRadius: 260,
  burstRockScore: 400,
  burstHullCost: 6,
} as const;

// Grouped BURST constants. [B] spends 10 shards.
export const BURST = {
  SHARD_COST: 10,
  COST: 10,
  RADIUS: 260,
  SCORE_PER_ROCK: 500,
  SCORE: 500,
  cost: 10,
  radius: 260,
  rockScore: 500,
} as const;

// Grouped comet constants. Lowercase keys are the flight model.
export const COMET = {
  RADIUS: 9,
  START_X: 640,
  START_Y: 360,
  SPEED: 260,
  BASE_SPEED: 260,
  TRAIL: 24,
  thrust: 320,
  reverseThrust: 160,
  turnRate: 3.2,
  drag: 0.995,
  maxSpeed: 900,
  radius: 9,
} as const;

// Grouped hull constants.
export const HULL = {
  MAX: 100,
  START: 100,
  REPAIR_PER_SHARD: 1,
  max: 100,
  shardRepair: 1,
  rockDamage: 8,
} as const;

// Grouped ORBIT LOCK constants. [O] spends 5 shards.
export const ORBIT = {
  SHARD_COST: 5,
  COST: 5,
  RADIUS: 220,
  LOCK_RADIUS: 220,
  HARVEST: 600,
  cost: 5,
  duration: 4,
} as const;

// Grouped slingshot constants.
export const SLING = {
  MIN_DIST: 60,
  MAX_DIST: 320,
  BASE_SPEED: 260,
  CLOSE_BONUS: 240,
  GRAVITY: 900,
  chainLife: 2,
  maxMultiplier: 16,
} as const;

// Slingshot. Closer passes are faster and charge more ECHO.
export const SLINGSHOT_MIN_DIST = 60;
export const SLINGSHOT_MAX_DIST = 320;
export const SLINGSHOT_BASE_SPEED = 260;
export const SLINGSHOT_CLOSE_BONUS = 240;

// The comet. Hull is life; touching a planet ends the run.
export const HULL_MAX = 100;
export const HULL_START = 100;
export const LIVES_START = 3;
export const COMET_RADIUS = 9;

// Boss — THE VOID KING, a black hole. PULL -> SPIN -> DEVOUR, 12-rock volley.
export const BOSS_NAME = "THE VOID KING";
export const BOSS_HP_MAX = 5;
export const BOSS_STATES = ["PULL", "SPIN", "DEVOUR"] as const;
export const BOSS_VOLLEY_ROCKS = 12;
export const BOSS_PULL_RADIUS = 420;
export const BOSS_SPIN_SECONDS = 4;
export const BOSS_DEVOUR_SECONDS = 3;

// Waves. Nine named waves, in order. Wave 4 is ECHO STORM.
export const WAVE_NAMES = [
  "DRIFT",
  "SHOWER",
  "THE KING",
  "ECHO STORM",
  "ROCK STORM",
  "FLARE RUN",
  "STARFALL",
  "THE KING RETURNS",
  "DAWN",
] as const;
export const WAVE_COUNT = WAVE_NAMES.length;
export const WAVE_DURATION_SECONDS = 60;

// Solar flares.
export const FLARE_WARNING_SECONDS = 3;
export const FLARE_DODGE_SCORE = 100;

// Colours. Warm orange/pink nebula, gold display type, bold planets.
export const COLOR_NEBULA_A = "#1a0b2e";
export const COLOR_NEBULA_B = "#3b115f";
export const COLOR_NEBULA_C = "#7a2d5e";
export const COLOR_GOLD = "#ffd166";
export const COLOR_GOLD_DIM = "#c9a227";
export const COLOR_EMBER = "#ff7a3c";
export const COLOR_EMBER_CORE = "#fff3d6";
export const COLOR_TEXT = "#f5efe0";
export const COLOR_TEXT_DIM = "#b8a88f";
export const COLOR_DANGER = "#ff4d6d";
export const COLOR_HULL = "#7ee081";
export const COLOR_SHARD = "#ffe066";

// The frozen save state every shot and the dossier share.
// WAVE 4 "ECHO STORM", SCORE 33,150, BEST 35,400, RUNS 42, LIVES 7,
// SHARDS 47, HULL 69%, ECHO 73%, x10, BOSS HP 3/5, timer 0:58.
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

// The seven-line run ledger. It sums exactly to the save score.
export const LEDGER = [
  { label: "SLINGSHOT CHAIN", value: 11200 },
  { label: "STAR SHARDS", value: 7850 },
  { label: "ECHO BURSTS", value: 5100 },
  { label: "WAVE CLEARS", value: 3600 },
  { label: "BOSS DAMAGE", value: 2900 },
  { label: "FLARE DODGES", value: 1700 },
  { label: "ORBIT HARVESTS", value: 800 },
] as const;
export const LEDGER_TOTAL = 33150;

// Fixed-step simulation.
export const FIXED_STEP = 1 / 60;
export const MAX_FRAME = 3600;

// Cover rule printed on the title screen and the dossier cover.
export const COVER_RULE =
  "SLINGSHOT THE PLANETS — THE CLOSER, THE FASTER. EAT THE SHARDS. RIDE THE ECHO. DON'T TOUCH THE DARK.";

// Seven-line run ledger (score breakdown) — sums to LEDGER_TOTAL.
export const SCORE_BREAKDOWN = [
  { label: "SLINGSHOT CHAIN", value: 11200 },
  { label: "STAR SHARDS", value: 7850 },
  { label: "ECHO BURSTS", value: 5100 },
  { label: "WAVE CLEARS", value: 3600 },
  { label: "BOSS DAMAGE", value: 2900 },
  { label: "FLARE DODGES", value: 1700 },
  { label: "ORBIT HARVESTS", value: 800 },
] as const;

// Viewport and palette for the canvas and the dossier render notes.
export const VIEW = { width: 1280, height: 720 } as const;
export const PALETTE = {
  ember: "#ffb347",
  emberCore: "#fff3c4",
  shard: "#ffe27a",
  gold: "#ffd166",
  goldDim: "#b98a2e",
  echo: "#6ff2ff",
  echoLight: "#c8fbff",
  danger: "#ff5a5a",
  hull: "#7ee081",
  text: "#f4f1e6",
  textDim: "#9aa3ad",
  nebulaA: "#1b2a4a",
  nebulaB: "#2a1b4a",
  nebulaC: "#0f1f33",
} as const;
export const FONTS = {
  display: "'Orbitron', 'Rajdhani', sans-serif",
  body: "'Rajdhani', 'Segoe UI', sans-serif",
  mono: "'JetBrains Mono', monospace",
} as const;
