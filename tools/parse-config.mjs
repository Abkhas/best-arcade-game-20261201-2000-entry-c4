// VOIDSLING V — read the authored numbers out of src/config.ts without
// a TypeScript toolchain, for the Node tools (verify / dossier).
// The config uses double-quoted strings, so the matchers below accept them.
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/config.ts', import.meta.url), 'utf8');

function numAfter(key) {
  const m = src.match(new RegExp(`${key}:\\s*(-?[\\d.]+)`));
  return m ? Number(m[1]) : null;
}

function strAfter(key) {
  const m = src.match(new RegExp(`${key}:\\s*"([^"]*)"`));
  return m ? m[1] : null;
}

function parseBreakdown() {
  const block = src.match(/SCORE_BREAKDOWN = \[([\s\S]*?)\] as const/);
  if (!block) return [];
  return [...block[1].matchAll(/\{\s*label:\s*"([^"]+)"\s*,\s*value:\s*(\d+)\s*\}/g)].map((m) => ({
    label: m[1],
    value: Number(m[2]),
  }));
}

function parseWaves() {
  const block = src.match(/WAVE_NAMES = \[([\s\S]*?)\] as const/);
  if (!block) return [];
  return [...block[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

export function readConfig() {
  const saveState = {
    wave: numAfter('wave'),
    waveName: strAfter('waveName'),
    score: numAfter('score'),
    best: numAfter('best'),
    runs: numAfter('runs'),
    lives: numAfter('lives'),
    shards: numAfter('shards'),
    hull: numAfter('hull'),
    hullMax: numAfter('hullMax'),
    echo: numAfter('echo'),
    echoMax: numAfter('echoMax'),
    multiplier: numAfter('multiplier'),
    waveTimer: numAfter('waveTimer'),
    waveDuration: numAfter('waveDuration'),
    bossHp: numAfter('bossHp'),
    bossHpMax: numAfter('bossHpMax'),
    maxChain: numAfter('maxChain'),
  };
  return {
    saveState,
    waves: parseWaves(),
    breakdown: parseBreakdown(),
  };
}
