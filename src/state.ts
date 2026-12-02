// VOIDSLING V — game state and the ECHO resonance chain.
//
// EMBER slingshots planets. A close pass leaves a fading cyan echo ring
// on the field and charges the ECHO meter. Flying back through your own
// echo re-fires a mini-slingshot for bonus score and +1 multiplier.
// Spending every live echo with [E] clears the rocks near them, but
// resets the chain to x1 and burns 6 hull. The gamble is positional:
// the rings sit where you already flew, right next to the planets,
// so chasing them risks the same death you just dodged.

export const MAX_MULTIPLIER = 16;
export const HULL_MAX = 100;
export const ECHO_MAX = 100;
export const ECHO_FADE_SECONDS = 5;
export const ECHO_DECAY_PER_SECOND = 3;
export const ECHO_CHARGE_MIN = 10;
export const ECHO_CHARGE_MAX = 25;
export const ECHO_BURST_SCORE_PER_ROCK = 400;
export const ECHO_BURST_HULL_COST = 6;
export const ECHO_BURST_MIN_ECHOES = 1;
export const BURST_SHARD_COST = 10;
export const BURST_CLEAR_RADIUS = 210;
export const ORBIT_LOCK_SHARD_COST = 5;
export const ORBIT_LOCK_HARVEST = 20;
export const ORBIT_LOCK_SECONDS = 2.4;
export const BOSS_HP_MAX = 5;
export const BOSS_VOLLEY_ROCKS = 12;
export const WAVE_DURATION = 60;
export const FIXED_STEP = 1 / 60;

export type Vec = { x: number; y: number };

export type BossPhase = "PULL" | "SPIN" | "DEVOUR";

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
  value: number;
  pulse: number;
}

export interface EchoRing {
  x: number;
  y: number;
  radius: number;
  age: number;
  life: number;
}

export interface LedgerEntry {
  label: string;
  value: number;
}

export interface TrailPoint {
  x: number;
  y: number;
  age: number;
}

export interface Comet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  invuln: number;
  trail: TrailPoint[];
}

export interface Boss {
  name: string;
  x: number;
  y: number;
  radius?: number;
  hp: number;
  hpMax: number;
  state: BossPhase;
  stateTimer: number;
  ring: number;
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
  maxChain: number;
  waveTimer: number;
  waveDuration: number;
  bossHp: number;
  bossHpMax: number;
  bossPhase: BossPhase;
  bossPhaseTimer: number;
  time: number;
  seed: number;
  comet: Comet;
  boss: Boss;
  planets: Planet[];
  rocks: Rock[];
  shardsOnField: Shard[];
  echoes: EchoRing[];
  ledger: LedgerEntry[];
  over: boolean;
  gameOver: boolean;
  bossSlain: boolean;
  won: boolean;
  deathReason: string;
  echoFlash: number;
  echoBursts: number;
  chainTimer: number;
  orbitLocked: boolean;
  orbitLockTimer: number;
  invulnerableTimer: number;
  chainCount: number;
  lastSlingshotAt: number;
  flareTimer: number;
  flareWarning: boolean;
}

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
];

export function makeLedger(): LedgerEntry[] {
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

export function ledgerTotal(ledger: LedgerEntry[]): number {
  let total = 0;
  for (const entry of ledger) total += entry.value;
  return total;
}

export function totalLedger(ledger: LedgerEntry[]): number {
  return ledgerTotal(ledger);
}

export const SAVE_STATE: SaveState = {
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
};

export function createSaveState(): SaveState {
  return { ...SAVE_STATE };
}

export function defaultPlanets(): Planet[] {
  return [
    { name: "VESPER", x: 340, y: 430, radius: 86, ring: 26, hue: "#ff8a3c", ringHue: "#ffd166", spin: 0.2 },
    { name: "ORPHEUS", x: 880, y: 260, radius: 62, ring: 26, hue: "#ff5e7a", ringHue: "#ffb3c1", spin: -0.15 },
    { name: "HALCYON", x: 1010, y: 560, radius: 44, ring: 26, hue: "#ffc46b", ringHue: "#ffe9a8", spin: 0.3 },
  ];
}

export function createGameState(seed = 1583573103): GameState {
  const save = createSaveState();
  return {
    wave: 1,
    waveName: WAVE_NAMES[0],
    score: 0,
    best: save.best,
    runs: save.runs,
    lives: 7,
    shards: 0,
    hull: HULL_MAX,
    hullMax: HULL_MAX,
    echo: 0,
    echoMax: ECHO_MAX,
    multiplier: 1,
    maxChain: 1,
    waveTimer: WAVE_DURATION,
    waveDuration: WAVE_DURATION,
    bossHp: BOSS_HP_MAX,
    bossHpMax: BOSS_HP_MAX,
    bossPhase: "PULL",
    bossPhaseTimer: 0,
    time: 0,
    seed,
    comet: { x: 150, y: 360, vx: 60, vy: -20, angle: 0, radius: 12, invuln: 0, trail: [] },
    boss: { name: "THE VOID KING", x: 640, y: 110, radius: 54, hp: BOSS_HP_MAX, hpMax: BOSS_HP_MAX, state: "PULL", stateTimer: 0, ring: 68 },
    planets: defaultPlanets(),
    rocks: [],
    shardsOnField: [],
    echoes: [],
    ledger: makeLedger(),
    over: false,
    gameOver: false,
    bossSlain: false,
    won: false,
    deathReason: "",
    echoFlash: 0,
    echoBursts: 0,
    chainTimer: 0,
    orbitLocked: false,
    orbitLockTimer: 0,
    invulnerableTimer: 0,
    chainCount: 0,
    lastSlingshotAt: -999,
    flareTimer: 0,
    flareWarning: false,
  };
}

export function createState(seed = 1583573103): GameState {
  return createGameState(seed);
}

export function initialState(seed = 1583573103): GameState {
  return createGameState(seed);
}

export function createInitialState(seed = 1583573103): GameState {
  return createGameState(seed);
}

export function newGame(seed = 1583573103): GameState {
  return createGameState(seed);
}

export function clamp(value: number, lo: number, hi: number): number {
  return Math.min(Math.max(value, lo), hi);
}

export function addScore(state: GameState, amount: number): void {
  state.score += amount;
  if (state.score > state.best) state.best = state.score;
}

export function damageHull(state: GameState, amount: number): void {
  if (state.invulnerableTimer > 0 || state.orbitLocked) return;
  state.hull = Math.max(0, state.hull - amount);
  if (state.hull <= 0) {
    state.lives -= 1;
    if (state.lives <= 0) {
      state.over = true;
      state.gameOver = true;
      if (!state.deathReason) state.deathReason = "THE PLANET TOOK EMBER";
    } else {
      state.hull = HULL_MAX;
      state.comet.x = 150;
      state.comet.y = 360;
      state.comet.vx = 60;
      state.comet.vy = -20;
      state.invulnerableTimer = 2;
    }
  }
}

export function repairHull(state: GameState, amount: number): void {
  state.hull = Math.min(state.hullMax, state.hull + amount);
}

export function healHull(state: GameState, amount: number): void {
  repairHull(state, amount);
}

export function chargeEcho(state: GameState, closeness: number): number {
  const clamped = clamp(closeness, 0, 1);
  const gained = ECHO_CHARGE_MIN + (ECHO_CHARGE_MAX - ECHO_CHARGE_MIN) * clamped;
  state.echo = clamp(state.echo + gained, 0, state.echoMax);
  return gained;
}

export function addEcho(state: GameState, closeness: number): number {
  return chargeEcho(state, closeness);
}

export function decayEcho(state: GameState, dt: number, chaining = false): void {
  if (chaining) return;
  state.echo = Math.max(0, state.echo - ECHO_DECAY_PER_SECOND * dt);
}

export function addEchoRing(state: GameState, x: number, y: number): EchoRing {
  const ring: EchoRing = { x, y, radius: 26, age: 0, life: ECHO_FADE_SECONDS };
  state.echoes.push(ring);
  return ring;
}

export function updateEchoes(state: GameState, dt: number): void {
  for (const ring of state.echoes) {
    ring.age += dt;
    ring.life = Math.max(0, ring.life - dt);
  }
  state.echoes = state.echoes.filter((ring) => ring.life > 0);
}

export function ageEchoes(state: GameState, dt: number): void {
  updateEchoes(state, dt);
}

export function collectEcho(state: GameState, ring: EchoRing): void {
  const index = state.echoes.indexOf(ring);
  if (index >= 0) state.echoes.splice(index, 1);
  const bonus = 250 * state.multiplier;
  state.echoFlash = 0.3;
  addScore(state, bonus);
  state.multiplier = Math.min(MAX_MULTIPLIER, state.multiplier + 1);
  if (state.multiplier > state.maxChain) state.maxChain = state.multiplier;
}

export function echoBurst(state: GameState): number {
  if (state.echoes.length < ECHO_BURST_MIN_ECHOES) return 0;
  let cleared = 0;
  const remaining: Rock[] = [];
  for (const rock of state.rocks) {
    let hit = false;
    for (const ring of state.echoes) {
      const dx = rock.x - ring.x;
      const dy = rock.y - ring.y;
      if (dx * dx + dy * dy < 210 * 210) {
        hit = true;
        break;
      }
    }
    if (hit) cleared += 1;
    else remaining.push(rock);
  }
  state.rocks = remaining;
  state.echoes = [];
  state.echoBursts += 1;
  const gained = cleared * ECHO_BURST_SCORE_PER_ROCK;
  addScore(state, gained);
  state.multiplier = 1;
  state.chainCount = 0;
  damageHull(state, ECHO_BURST_HULL_COST);
  return gained;
}

export function burstEcho(state: GameState): number {
  return echoBurst(state);
}

export function burstClear(state: GameState): number {
  if (state.shards < BURST_SHARD_COST) return 0;
  state.shards -= BURST_SHARD_COST;
  let cleared = 0;
  const remaining: Rock[] = [];
  for (const rock of state.rocks) {
    const dx = rock.x - state.comet.x;
    const dy = rock.y - state.comet.y;
    if (dx * dx + dy * dy < BURST_CLEAR_RADIUS * BURST_CLEAR_RADIUS) cleared += 1;
    else remaining.push(rock);
  }
  state.rocks = remaining;
  return cleared;
}

export function orbitLock(state: GameState): boolean {
  if (state.shards < ORBIT_LOCK_SHARD_COST || state.orbitLocked) return false;
  state.shards -= ORBIT_LOCK_SHARD_COST;
  state.orbitLocked = true;
  state.orbitLockTimer = ORBIT_LOCK_SECONDS;
  state.invulnerableTimer = ORBIT_LOCK_SECONDS;
  return true;
}

export function saveStateOf(state: GameState): SaveState {
  return {
    wave: state.wave,
    waveName: state.waveName,
    score: state.score,
    best: state.best,
    runs: state.runs,
    lives: state.lives,
    shards: state.shards,
    hull: state.hull,
    hullMax: state.hullMax,
    echo: Math.round(state.echo),
    echoMax: state.echoMax,
    multiplier: state.multiplier,
    waveTimer: Math.ceil(state.waveTimer),
    waveDuration: state.waveDuration,
    bossHp: state.bossHp,
    bossHpMax: state.bossHpMax,
    maxChain: state.maxChain,
  };
}

export function toSaveState(state: GameState): SaveState {
  return saveStateOf(state);
}
