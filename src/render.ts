// VOIDSLING V — Canvas 2D renderer.
//
// Warm nebula, bold planets, a bright comet tail, and cyan echo rings
// the eye can follow. The HUD is kept tight: score and wave up top,
// the ECHO bar with its number down low, the boss band in its own
// strip so it never collides with the playfield labels.

import { ECHO_FADE_SECONDS } from "./state.js";
import type { GameState, EchoRing } from "./state.js";

const W = 1280;
const H = 720;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function drawNebula(ctx: CanvasRenderingContext2D, state: GameState): void {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#160a2e");
  sky.addColorStop(0.45, "#4a1548");
  sky.addColorStop(0.75, "#8c2f4e");
  sky.addColorStop(1, "#c65a2e");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Warm glow blobs.
  const blobs: Array<[number, number, number, string]> = [
    [220, 180, 260, "#ff7a3c"],
    [1060, 140, 220, "#ff5e7a"],
    [640, 620, 300, "#ff9a3c"],
    [980, 480, 180, "#c86bff"],
  ];
  for (const [x, y, r, color] of blobs) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, hexToRgba(color, 0.32));
    g.addColorStop(1, hexToRgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Deterministic stars.
  const rand = mulberry32(state.seed ^ 0x9e3779b9);
  for (let i = 0; i < 190; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = 0.6 + rand() * 1.7;
    const a = 0.35 + rand() * 0.6;
    ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlanets(ctx: CanvasRenderingContext2D, state: GameState): void {
  for (const planet of state.planets) {
    // Gravity ring.
    ctx.strokeStyle = hexToRgba(planet.ringHue, 0.5);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius + planet.ring, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = hexToRgba(planet.ringHue, 0.18);
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius + planet.ring + 14, 0, Math.PI * 2);
    ctx.stroke();

    // Body: layered discs for a shaded sphere.
    const body = ctx.createRadialGradient(
      planet.x - planet.radius * 0.35,
      planet.y - planet.radius * 0.4,
      planet.radius * 0.1,
      planet.x,
      planet.y,
      planet.radius,
    );
    body.addColorStop(0, "#ffffff");
    body.addColorStop(0.25, planet.hue);
    body.addColorStop(1, "#1a0b1e");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
    ctx.fill();

    // Rim light.
    ctx.strokeStyle = hexToRgba("#ffffff", 0.55);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius - 1, Math.PI * 1.05, Math.PI * 1.75);
    ctx.stroke();

    // Name label, clear of the body.
    ctx.fillStyle = "#ffe9c9";
    ctx.font = "700 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(planet.name, planet.x, planet.y + planet.radius + 30);
  }
}

function drawEchoRings(ctx: CanvasRenderingContext2D, state: GameState): void {
  for (const ring of state.echoes) {
    const life = ring.life / ECHO_FADE_SECONDS;
    const alpha = Math.max(0, life);
    ctx.strokeStyle = `rgba(111,242,255,${(0.9 * alpha).toFixed(2)})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius + ring.age * 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(200,251,255,${(0.45 * alpha).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius + ring.age * 6 + 7, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawRocks(ctx: CanvasRenderingContext2D, state: GameState): void {
  for (const rock of state.rocks) {
    ctx.fillStyle = "#8d8578";
    ctx.strokeStyle = "#5a5348";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(rock.x, rock.y, rock.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#b8b0a0";
    ctx.beginPath();
    ctx.arc(rock.x - rock.radius * 0.3, rock.y - rock.radius * 0.35, rock.radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawShards(ctx: CanvasRenderingContext2D, state: GameState): void {
  for (const shard of state.shardsOnField) {
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(-6, -6, 12, 12);
    ctx.strokeStyle = "#fff3c4";
    ctx.lineWidth = 2;
    ctx.strokeRect(-6, -6, 12, 12);
    ctx.restore();
  }
}

function drawComet(ctx: CanvasRenderingContext2D, state: GameState): void {
  const c = state.comet;
  // Tail: fading line back along the velocity.
  const tailLen = 90;
  const tx = c.x - Math.cos(c.angle) * tailLen;
  const ty = c.y - Math.sin(c.angle) * tailLen;
  const tail = ctx.createLinearGradient(c.x, c.y, tx, ty);
  tail.addColorStop(0, "rgba(255,190,90,0.9)");
  tail.addColorStop(1, "rgba(255,120,60,0)");
  ctx.strokeStyle = tail;
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(c.x, c.y);
  ctx.lineTo(tx, ty);
  ctx.stroke();

  // Glow + core.
  const glow = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, 34);
  glow.addColorStop(0, "rgba(255,240,200,0.95)");
  glow.addColorStop(0.4, "rgba(255,160,60,0.55)");
  glow.addColorStop(1, "rgba(255,120,60,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(c.x, c.y, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff7e0";
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawBoss(ctx: CanvasRenderingContext2D, state: GameState): void {
  const b = state.boss;
  const holeR = b.radius ?? 54;
  const ringR = Math.max(holeR + 14, b.ring);
  // Accretion ring.
  ctx.strokeStyle = "rgba(255,140,60,0.85)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(b.x, b.y, ringR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,220,150,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(b.x, b.y, ringR + 10, 0, Math.PI * 2);
  ctx.stroke();
  // Event horizon.
  ctx.fillStyle = "#000000";
  ctx.beginPath();
  ctx.arc(b.x, b.y, holeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ff8a3c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(b.x, b.y, holeR, 0, Math.PI * 2);
  ctx.stroke();

  // Boss band: own strip at the top centre.
  const bandX = W / 2 - 210;
  const bandY = 12;
  ctx.fillStyle = "rgba(10,6,20,0.72)";
  ctx.beginPath();
  ctx.roundRect(bandX, bandY, 420, 44, 10);
  ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.font = "700 18px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("THE VOID KING", W / 2, bandY + 20);
  // HP pips.
  for (let i = 0; i < b.hpMax; i++) {
    ctx.fillStyle = i < b.hp ? "#ff5e7a" : "rgba(255,255,255,0.22)";
    ctx.beginPath();
    ctx.arc(W / 2 - 44 + i * 22, bandY + 34, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#c8fbff";
  ctx.font = "700 13px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(b.state, bandX + 12, bandY + 20);
}

function drawHud(ctx: CanvasRenderingContext2D, state: GameState): void {
  ctx.textAlign = "left";
  // Score, top left.
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 30px sans-serif";
  ctx.fillText(`SCORE ${state.score.toLocaleString("en-US")}`, 24, 44);
  ctx.fillStyle = "#ffd166";
  ctx.font = "700 16px sans-serif";
  ctx.fillText(`BEST ${state.best.toLocaleString("en-US")}`, 24, 68);

  // Wave + timer, top right.
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 22px sans-serif";
  ctx.fillText(`WAVE ${state.wave} · ${state.waveName}`, W - 24, 40);
  const mm = Math.floor(state.waveTimer / 60);
  const ss = Math.floor(state.waveTimer % 60);
  ctx.fillStyle = "#ffd166";
  ctx.font = "700 18px sans-serif";
  ctx.fillText(`${mm}:${ss.toString().padStart(2, "0")}`, W - 24, 66);

  // Multiplier headline, centre low.
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd166";
  ctx.font = "800 44px sans-serif";
  ctx.fillText(`SLINGSHOT! ×${state.multiplier}`, W / 2, H - 108);

  // ECHO bar, bottom left.
  const barX = 24;
  const barY = H - 64;
  const barW = 260;
  const barH = 20;
  ctx.fillStyle = "rgba(10,6,20,0.72)";
  ctx.beginPath();
  ctx.roundRect(barX - 8, barY - 26, barW + 16, 52, 10);
  ctx.fill();
  ctx.fillStyle = "#c8fbff";
  ctx.font = "700 15px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`ECHO ${Math.round(state.echo)}%`, barX, barY - 6);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 6);
  ctx.fill();
  ctx.fillStyle = "#6ff2ff";
  ctx.beginPath();
  ctx.roundRect(barX, barY, Math.max(8, (barW * state.echo) / state.echoMax), barH, 6);
  ctx.fill();
  ctx.fillStyle = "#c8fbff";
  ctx.font = "700 13px sans-serif";
  ctx.fillText("[E] ECHO BURST", barX, barY + barH + 16);

  // Vitals, bottom right.
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 17px sans-serif";
  ctx.fillText(`SHARDS ${state.shards}   HULL ${state.hull}%   LIVES ${state.lives}`, W - 24, H - 34);
  ctx.fillStyle = "#ffd166";
  ctx.font = "700 14px sans-serif";
  ctx.fillText("[B] BURST 10   [O] ORBIT LOCK 5", W - 24, H - 12);

  // Flare warning.
  if (state.flareWarning) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#ff5e7a";
    ctx.font = "800 22px sans-serif";
    ctx.fillText("⚠ SOLAR FLARE INCOMING ⚠", W / 2, 84);
  }
}

function drawGameOver(ctx: CanvasRenderingContext2D, state: GameState): void {
  ctx.fillStyle = "rgba(8,4,18,0.78)";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ff5e7a";
  ctx.font = "800 46px sans-serif";
  ctx.fillText(state.deathReason || "THE PLANET TOOK EMBER", W / 2, 120);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 30px sans-serif";
  ctx.fillText(`FINAL SCORE ${state.score.toLocaleString("en-US")}`, W / 2, 176);
  // Ledger.
  ctx.font = "700 19px sans-serif";
  let y = 224;
  for (const entry of state.ledger) {
    ctx.fillStyle = "#ffd166";
    ctx.textAlign = "left";
    ctx.fillText(entry.label, W / 2 - 260, y);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "right";
    ctx.fillText(entry.value.toLocaleString("en-US"), W / 2 + 260, y);
    y += 30;
  }
  ctx.fillStyle = "#c8fbff";
  ctx.font = "700 20px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    `BOSS ALIVE: THE VOID KING · HP ${state.bossHp}/${state.bossHpMax} · MAX CHAIN ×${state.maxChain}`,
    W / 2,
    y + 22,
  );
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 18px sans-serif";
  ctx.fillText(`RUNS ${state.runs} · BEST ${state.best.toLocaleString("en-US")} · PRESS R TO FLY AGAIN`, W / 2, y + 58);
}

export function render(ctx: CanvasRenderingContext2D, state: GameState): void {
  drawNebula(ctx, state);
  drawPlanets(ctx, state);
  drawEchoRings(ctx, state);
  drawRocks(ctx, state);
  drawShards(ctx, state);
  drawComet(ctx, state);
  drawBoss(ctx, state);
  drawHud(ctx, state);
  if (state.over) drawGameOver(ctx, state);
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  _now?: unknown,
): void {
  render(ctx, state);
}

export function drawHeadline(
  ctx: CanvasRenderingContext2D,
  text: string | GameState,
  y = H - 108,
): void {
  const line = typeof text === "string" ? text : `SLINGSHOT! ×${text.multiplier}`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd166";
  ctx.font = "800 44px sans-serif";
  ctx.fillText(line, W / 2, y);
}

export function drawGame(ctx: CanvasRenderingContext2D, state: GameState): void {
  render(ctx, state);
}

export function renderGame(ctx: CanvasRenderingContext2D, state: GameState): void {
  render(ctx, state);
}

export function draw(ctx: CanvasRenderingContext2D, state: GameState): void {
  render(ctx, state);
}

export type { EchoRing };
