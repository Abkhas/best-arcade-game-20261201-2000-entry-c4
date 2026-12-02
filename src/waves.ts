// VOIDSLING V — wave definitions and the between-wave upgrade choices.

import { WAVE_NAMES } from "./config";

export interface WaveDef {
  wave: number;
  name: string;
  shardRate: number;
  rockRate: number;
  flareEvery: number;
}

export function waveDef(wave: number): WaveDef {
  const idx = Math.min(Math.max(wave - 1, 0), WAVE_NAMES.length - 1);
  return {
    wave,
    name: WAVE_NAMES[idx],
    shardRate: 2 + wave * 0.6,
    rockRate: 0.4 + wave * 0.35,
    flareEvery: Math.max(9, 22 - wave * 1.5),
  };
}

export function allWaveNames(): readonly string[] {
  return WAVE_NAMES;
}

export function upgradeChoices(): { label: string; detail: string }[] {
  return [
    { label: "ECHOES LAST LONGER", detail: "Echo rings live +2s — chase them further" },
    { label: "+1 BURST CHARGE", detail: "One more BURST ready every 10 shards" },
    { label: "STRONGER HULL", detail: "Hull +20 max and full repair now" },
  ];
}
