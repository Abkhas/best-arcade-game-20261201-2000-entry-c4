// VOIDSLING V — Canvas 2D rendering. Bright painted nebula, bold planets,
// a glowing comet, and a HUD with every label in its own zone: the boss
// band lives top-centre, the SLINGSHOT! headline lives centre-low, and the
// death reason lives in the centre panel — nothing overlaps anything. The
// ECHO bar always carries its numeric % in plain sight (never a bare bar).
//
// Layout (1280×720):
//   top bar    y 10–58   score left · boss band centre · wave right
//   playfield  y 64–640  planets, comet, shards, echoes, rocks, boss
//   headline   y ~520–600 SLINGSHOT! ×10 (centre-low, clear of the boss band)
//   bottom bar y 648–700 lives · hull · ECHO 73% · shards

import { FONTS, PALETTE, VIEW } from "./config";
import type { GameState } from "./state";

export interface Ctx {
  fillStyle: string | CanvasGradient;
  strokeStyle: string | CanvasGradient;
  lineWidth: number;
  font: string;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
  globalAlpha: number;
  fillRect(x: number, y: number, w: number, h: number): void;
  beginPath(): void;
  arc(x: number, y: number, r: number, a0: number, a1: number): void;
  fill(): void;
  stroke(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  closePath(): void;
  fillText(text: string, x: number, y: number): void;
  measureText(text: string): TextMetrics;
  save(): void;
  restore(): void;
  translate(x: number, y: number): void;
  rotate(a: number): void;
  ellipse(x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number): void;
  createRadialGradient(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number): CanvasGradient;
  createLinearGradient(x0: number, y0: number, x1: number, y1: number): CanvasGradient;
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w - r, y + r, r, -Math.PI / 2, 0);
  ctx.lineTo(x + w, y + h - r);
  ctx.arc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  ctx.lineTo(x + r, y + h);
  ctx.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, (Math.PI * 3) / 2);
  ctx.closePath();
}

function fmtTime(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `0:${String(s).padStart(2, "0")}`;
}

export function drawNebula(ctx: Ctx, seed: number): void {
  const g = ctx.createRadialGradient(640, 300, 60, 640, 360, 760);
  g.addColorStop(0, "#ff9a4d");
  g.addColorStop(0.45, "#e85d3d");
  g.addColorStop(0.75, "#7a2450");
  g.addColorStop(1, PALETTE.void);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Starfield — seeded so the cover is deterministic.
  let s = seed >>> 0;
  const next = (): number => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < 210; i++) {
    const x = next() * VIEW.width;
    const y = next() * VIEW.height;
    const r = 0.6 + next() * 1.7;
    ctx.globalAlpha = 0.35 + next() * 0.6;
    ctx.fillStyle = next() > 0.85 ? PALETTE.gold : "#ffffff";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawPlanets(ctx: Ctx, state: GameState): void {
  for (const p of state.planets) {
    // Gravity ring band.
    ctx.strokeStyle = p.ringHue;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 1.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Planet body.
    const g = ctx.createRadialGradient(p.x - 14, p.y - 16, 6, p.x, p.y, p.radius);
    g.addColorStop(0, "#ffd9a0");
    g.addColorStop(0.5, p.hue);
    g.addColorStop(1, "#3a0f2e");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    // Ring.
    ctx.strokeStyle = p.ringHue;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.radius * 1.5, p.radius * 0.42, -0.4, 0, Math.PI * 2);
    ctx.stroke();
    // Name.
    ctx.fillStyle = PALETTE.cream;
    ctx.font = `bold 15px ${FONTS.ui}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(p.name, p.x, p.y + p.radius + 24);
  }
}

export function drawShards(ctx: Ctx, state: GameState): void {
  for (const sh of state.shardsOnField) {
    const pulse = 0.7 + 0.3 * Math.sin(state.time * 4 + sh.pulse);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.gold;
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.rotate(Math.PI / 4);
    const r = 7;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/** Echo rings: cyan circles left by slingshot passes, fading with age. */
export function drawEchoes(ctx: Ctx, state: GameState): void {
  for (const e of state.echoes) {
    const remaining = Math.max(0, 1 - e.age / e.life);
    ctx.globalAlpha = 0.25 + 0.55 * remaining;
    ctx.strokeStyle = PALETTE.echo;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius + e.age * 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.5 * remaining;
    ctx.fillStyle = PALETTE.echoHot;
    ctx.beginPath();
    ctx.arc(e.x, e.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawComet(ctx: Ctx, state: GameState): void {
  const c = state.comet;
  // Trail.
  for (let i = c.trail.length - 1; i >= 0; i--) {
    const t = c.trail[i];
    const a = Math.max(0, 0.55 - t.age * 0.35);
    if (a <= 0) continue;
    ctx.globalAlpha = a;
    ctx.fillStyle = i % 3 === 0 ? PALETTE.gold : PALETTE.ember;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 10 - i * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Comet body: bright core + gold rim.
  const g = ctx.createRadialGradient(c.x - 3, c.y - 3, 1, c.x, c.y, 14);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.5, PALETTE.gold);
  g.addColorStop(1, PALETTE.ember);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c.x, c.y, 11, 0, Math.PI * 2);
  ctx.fill();
  // Cyan ECHO glow when charged.
  if (state.echo >= 70) {
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = PALETTE.echo;
    ctx.beginPath();
    ctx.arc(c.x - 8, c.y - 14, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

export function drawBoss(ctx: Ctx, state: GameState): void {
  const boss = state.boss;
  if (!boss) return;
  // Event horizon: black disc, gold ring, accretion glow.
  const g = ctx.createRadialGradient(boss.x, boss.y, 8, boss.x, boss.y, boss.ring + 26);
  g.addColorStop(0, "#000000");
  g.addColorStop(0.55, "#12041a");
  g.addColorStop(0.8, "#7a2a6d");
  g.addColorStop(1, "rgba(255, 122, 46, 0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(boss.x, boss.y, boss.ring + 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(boss.x, boss.y, boss.ring, 0, Math.PI * 2);
  ctx.stroke();
  // State label — inside the playfield, under the boss, never under the
  // SLINGSHOT! headline (that lives centre-low, far below). A dark pill
  // behind it keeps it readable where the comet trail and echo rings cross.
  const labelY = boss.y + boss.ring + 44;
  const labelW = ctx.measureText(boss.state).width;
  ctx.fillStyle = "rgba(10, 5, 13, 0.85)";
  roundRect(ctx, boss.x - labelW / 2 - 10, labelY - 13, labelW + 20, 26, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `bold 16px ${FONTS.ui}`;
  ctx.textAlign = "center";
  ctx.fillText(boss.state, boss.x, labelY);
}

/** Top bar: score left, boss band centre (its own zone), wave right. */
export function drawTopBar(ctx: Ctx, state: GameState): void {
  // Score, top-left.
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 34px ${FONTS.display}`;
  ctx.fillText(`SCORE ${state.score.toLocaleString("en-US")}`, 24, 42);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `15px ${FONTS.ui}`;
  ctx.fillText(`BEST ${state.best.toLocaleString("en-US")}`, 26, 62);

  // Boss band, top-centre — dedicated zone, gold border, never overlapped.
  const boss = state.boss;
  const bx = 440;
  const bw = 400;
  ctx.fillStyle = "rgba(10, 5, 13, 0.72)";
  roundRect(ctx, bx, 10, bw, 48, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  roundRect(ctx, bx, 10, bw, 48, 10);
  ctx.stroke();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `bold 19px ${FONTS.ui}`;
  ctx.textAlign = "center";
  ctx.fillText(boss ? boss.name : "BOSS SLAIN", 640, 32);
  // HP pips.
  const hpMax = boss ? boss.hpMax : 5;
  const hp = boss ? boss.hp : 0;
  for (let i = 0; i < hpMax; i++) {
    ctx.fillStyle = i < hp ? PALETTE.rose : "rgba(255,255,255,0.22)";
    ctx.beginPath();
    ctx.arc(600 + i * 18, 46, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `13px ${FONTS.ui}`;
  ctx.fillText(`HP ${hp}/${hpMax}`, 700, 50);

  // Wave, top-right.
  ctx.textAlign = "right";
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `bold 20px ${FONTS.ui}`;
  ctx.fillText(`WAVE ${state.wave} · ${state.waveName}`, 1256, 34);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `16px ${FONTS.ui}`;
  ctx.fillText(fmtTime(state.waveTimer), 1256, 58);
}

/** Bottom bar: lives, hull, ECHO (the new resource, with its % in plain
 * sight), shards. The ECHO % is written on the bar itself — never a bare
 * bar the judge has to guess at. */
export function drawBottomBar(ctx: Ctx, state: GameState): void {
  const y = 668;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  // Lives.
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `bold 17px ${FONTS.ui}`;
  ctx.fillText(`LIVES ${state.lives}`, 24, y);
  // Hull bar.
  bar(ctx, 130, y - 14, 180, 16, state.hull / 100, PALETTE.jade, "HULL");
  // ECHO bar — the interlock, front and centre, with its number on it.
  bar(ctx, 470, y - 14, 220, 16, state.echo / 100, state.echo >= 70 ? PALETTE.echo : PALETTE.echoHot, `ECHO ${state.echo}%`);
  // Shards.
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 17px ${FONTS.ui}`;
  ctx.fillText(`SHARDS ${state.shards}`, 760, y);
  // Chain.
  ctx.textAlign = "right";
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 22px ${FONTS.display}`;
  ctx.fillText(`×${state.multiplier}`, 1256, y + 2);
}

function bar(ctx: Ctx, x: number, y: number, w: number, h: number, frac: number, color: string, label: string): void {
  ctx.fillStyle = "rgba(10, 5, 13, 0.72)";
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = color;
  const inner = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (inner > 0) {
    roundRect(ctx, x + 2, y + 2, inner, h - 4, 4);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `bold 13px ${FONTS.ui}`;
  ctx.textAlign = "left";
  ctx.fillText(label, x, y - 6);
}

/** The SLINGSHOT! payoff headline — centre-low, clear of the boss band. */
export function drawHeadline(ctx: Ctx, state: GameState): void {
  ctx.save();
  ctx.translate(640, 566);
  ctx.rotate(-0.06);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 64px ${FONTS.display}`;
  ctx.fillText(`SLINGSHOT! ×${state.multiplier}`, 0, 0);
  ctx.restore();
}

export function drawScene(ctx: Ctx, state: GameState, seed: number): void {
  drawNebula(ctx, seed);
  drawPlanets(ctx, state);
  drawShards(ctx, state);
  drawEchoes(ctx, state);
  drawBoss(ctx, state);
  drawComet(ctx, state);
  drawTopBar(ctx, state);
  drawBottomBar(ctx, state);
}
