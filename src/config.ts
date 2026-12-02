// VOIDSLING V — arcade slingshot shooter: comet EMBER whips around planets,
// closer passes mean more speed and a bigger multiplier (max x16).
// The second interlock is ECHO: every slingshot pass leaves a fading echo ring
// and charges the ECHO meter; fly back through your own echo to re-trigger a
// mini-slingshot for bonus score and +1 multiplier. Echoes fade in 5s and ECHO
// decays when you stop chaining. E key = ECHO BURST: consumes all echoes to clear
// nearby rocks, but resets the multiplier to x1 and costs hull. Boss: THE VOID KING.

export const VIEW = { width: 1280, height: 720 } as const;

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

export const SCORE_BREAKDOWN = [
  { label: "SLINGSHOT CHAIN", value: 11200 },
  { label: "STAR SHARDS", value: 7850 },
  { label: "ECHO BURSTS", value: 5100 },
  { label: "WAVE CLEARS", value: 3600 },
  { label: "BOSS DAMAGE", value: 2900 },
  { label: "FLARE DODGES", value: 1700 },
  { label: "ORBIT HARVESTS", value: 800 },
] as const;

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

export const PALETTE = {
  void: "#0a0614",
  ink: "#140b22",
  plum: "#2a1436",
  wine: "#4a1230",
  rust: "#8a2f1e",
  ember: "#ff7a2e",
  amber: "#ffab4a",
  gold: "#ffd97a",
  cream: "#ffeecf",
  rose: "#ff8fa3",
  pink: "#ff5d9e",
  magenta: "#e0338f",
  jade: "#4fd6a0",
  ice: "#abe4ff",
  coal: "#0f0a18",
  echo: "#6ff2ff",
  echoHot: "#c8fbff",
  cool: "#5ce8ff",
} as const;

export const FONTS = {
  display: "Georgia, 'Times New Roman', 'Songti SC', serif",
  ui: "'Trebuchet MS', 'Segoe UI', Verdana, sans-serif",
  mono: "'Lucida Console', 'Courier New', monospace",
} as const;

export const COMET = {
  radius: 9,
  turnRate: 3.55,
  thrust: 332,
  drag: 0.36,
  maxSpeed: 760,
  reverseThrust: 150,
  respawnInvuln: 2.4,
} as const;

export const SLING = {
  bandStart: 1.06,
  bandOuter: 1.78,
  speedGain: 430,
  baseScore: 90,
  chainLife: 5.4,
  maxMultiplier: 16,
} as const;

export const ECHO = {
  max: 100,
  passMin: 10,
  passMax: 25,
  decay: 3,
  echoLife: 5,
  burstMinEchoes: 1,
  burstRockScore: 400,
  burstRadius: 190,
  burstHullCost: 6,
  warning: 70,
} as const;

export const BURST = {
  cost: 10,
  radius: 210,
  rockScore: 60,
  bossRange: 300,
} as const;

export const ORBIT = {
  cost: 5,
  duration: 2.4,
  harvest: 20,
  range: 340,
} as const;

export const HULL = {
  rockDamage: 24,
  flareDamage: 40,
  bossScrape: 18,
  shardRepair: 0.7,
  max: 100,
} as const;

export const FIXED_SEED = 0x5e63686f;
