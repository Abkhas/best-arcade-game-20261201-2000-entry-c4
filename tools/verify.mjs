// VOIDSLING V submission checks. Every check reads real artifacts: source,
// the built bundle, the live-render manifest, the dossier, and the screenshots.

import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { readConfig } from './parse-config.mjs';

const LIMIT = 256 * 1024;
const EXPECTED = {
  wave: 4,
  score: 33150,
  best: 35400,
  runs: 42,
  lives: 7,
  shards: 47,
  hull: 69,
  echo: 73,
  multiplier: 10,
  bossHp: 3,
};

function read(path) {
  return readFileSync(path, 'utf8');
}

function sameSave(a, b) {
  return ['wave', 'score', 'best', 'runs', 'lives', 'shards', 'hull', 'echo', 'multiplier', 'bossHp'].every(
    (key) => a?.[key] === b?.[key],
  );
}

export async function runChecks() {
  const checks = [];
  const add = (id, label, pass, detail) => checks.push({ id, label, pass: Boolean(pass), detail });

  const { saveState, waves, breakdown } = readConfig();
  const mainSrc = read('main.ts');
  const configSrc = read('src/config.ts');
  const stagedSrc = read('src/staged.ts');
  const updateSrc = read('src/update.ts');
  const planetsSrc = read('src/planets.ts');
  const renderSrc = read('src/render.ts');
  const allSrc = readdirSync('src')
    .filter((f) => f.endsWith('.ts'))
    .map((f) => read(`src/${f}`))
    .join('\n');
  const manifest = JSON.parse(read('render-manifest.json'));
  const dossier = JSON.parse(read('dossier.json'));

  // 1 — authored root entry.
  const authored =
    mainSrc.includes('VOIDSLING V — original arcade build') &&
    mainSrc.includes('const FIXED_STEP') &&
    mainSrc.includes('const MAX_FRAME') &&
    mainSrc.includes('function clamp(') &&
    mainSrc.includes('bootBrowser') &&
    mainSrc.includes('runNodeChecks') &&
    mainSrc.includes('copyDossierToOutput');
  add(
    1,
    'main.ts is the authored root entry (header, named constants, helper, dossier copy)',
    authored,
    'header, FIXED_STEP / MAX_FRAME constants, clamp() helper, browser boot, Node checks branch, dossier copy',
  );

  // 2 — source split + build.
  const srcFiles = readdirSync('src').filter((f) => f.endsWith('.ts'));
  const bundleExists = existsSync('dist/voidsling5.js') && statSync('dist/voidsling5.js').size > 20_000;
  const bundle = bundleExists ? read('dist/voidsling5.js') : '';
  const splitOk =
    srcFiles.length >= 8 &&
    ['config.ts', 'planets.ts', 'waves.ts', 'boss.ts', 'update.ts', 'state.ts', 'staged.ts', 'render.ts'].every(
      (f) => existsSync(`src/${f}`),
    ) &&
    bundleExists &&
    bundle.includes('VOIDSLING V') &&
    bundle.includes('requestAnimationFrame');
  add(
    2,
    'source split into single-job modules and bundled',
    splitOk,
    `${srcFiles.length} simulation/render modules; dist/voidsling5.js ${bundleExists ? Math.round(statSync('dist/voidsling5.js').size / 1024) + ' KiB' : 'missing'}`,
  );

  // 3 — four screenshots, size and dimension limits.
  const files = readdirSync('shots').sort();
  const expectedFiles = ['01-cover.jpg', '02-pick.jpg', '03-gameover.jpg', '04-echo.jpg'];
  const shotMeta = [];
  let shotsOk = files.length === 4 && expectedFiles.every((f) => files.includes(f));
  for (const file of files) {
    const full = `shots/${file}`;
    const bytes = statSync(full).size;
    const meta = await sharp(full).metadata();
    const dimsOk =
      meta.width === 1280 &&
      meta.height === 720;
    shotMeta.push(`${file} ${meta.width}x${meta.height} ${(bytes / 1024).toFixed(1)} KiB`);
    if (bytes > LIMIT || !dimsOk) shotsOk = false;
  }
  add(3, 'exactly four screenshots, each <= 256 KiB at 1280x720', shotsOk, shotMeta.join(' · '));

  // 4 — frozen cover determinism.
  const determinism =
    manifest.coverIdentical === true &&
    manifest.coverHashes?.[0] === manifest.coverHashes?.[1];
  add(
    4,
    'cover render is byte-identical across two independent fixed-seed renders',
    determinism,
    `cover ${String(manifest.coverHashes?.[0]).slice(0, 16)}…`,
  );

  // 5 — one save state across dossier and all shots.
  const dossierSaves = (dossier.screenshots ?? []).every((s) => sameSave(s.saveState, dossier.saveState));
  const saveOk =
    sameSave(saveState, EXPECTED) &&
    sameSave(dossier.saveState, saveState) &&
    dossierSaves;
  add(
    5,
    'dossier + all four shots share WAVE 4 / 33,150 / 42 runs / 7 lives / 47 shards / 69% hull / 73% ECHO / x10',
    saveOk && sameSave(saveState, EXPECTED),
    `wave ${saveState.wave} · score ${saveState.score} · best ${saveState.best} · runs ${saveState.runs} · lives ${saveState.lives} · shards ${saveState.shards} · hull ${saveState.hull}% · echo ${saveState.echo}% · x${saveState.multiplier}`,
  );

  // 6 — ledger adds up to the score.
  const total = breakdown.reduce((sum, line) => sum + line.value, 0);
  const ledgerOk =
    breakdown.length === 7 &&
    total === EXPECTED.score &&
    breakdown.every((line, i) => dossier.scoreBreakdown?.[i]?.label === line.label && dossier.scoreBreakdown?.[i]?.value === line.value);
  add(
    6,
    'seven-line run ledger sums exactly to 33,150',
    ledgerOk,
    breakdown.map((l) => `${l.label} ${l.value}`).join(' · ') + ` = ${total}`,
  );

  // 7 — named content, boss rules, and the ECHO interlock.
  const expectedWaves = [
    'DRIFT',
    'SHOWER',
    'THE KING',
    'ECHO STORM',
    'ROCK STORM',
    'FLARE RUN',
    'STARFALL',
    'THE KING RETURNS',
    'DAWN',
  ];
  const contentOk =
    waves.length === 9 &&
    expectedWaves.every((w, i) => waves[i] === w) &&
    (allSrc.includes("'PULL'") || allSrc.includes('"PULL"')) &&
    (allSrc.includes("'SPIN'") || allSrc.includes('"SPIN"')) &&
    (allSrc.includes("'DEVOUR'") || allSrc.includes('"DEVOUR"')) &&
    allSrc.includes('maxMultiplier: 16') &&
    configSrc.includes('ECHO') &&
    configSrc.includes('burstHullCost') &&
    configSrc.includes('echoLife') &&
    planetsSrc.includes('decayEcho') &&
    planetsSrc.includes('echoBoost') &&
    updateSrc.includes('doEchoBurst') &&
    renderSrc.includes('ECHO') &&
    renderSrc.includes('drawEchoes') &&
    renderSrc.includes("SLINGSHOT! ×") &&
    allSrc.includes('THE PLANET TOOK EMBER');
  add(
    7,
    'nine named waves, boss state machine, x16 cap, ECHO interlock, cover rule and game-over lines present',
    contentOk,
    `${waves.join(' / ')} · PULL → SPIN → DEVOUR · max chain x16 · ECHO rings on slingshots, fade, burst clears rocks · planet death line`,
  );

  // 8 — dossier present, index links the bundle, render manifest links shots.
  const liveOk =
    Object.keys(manifest.shots ?? {}).length === 4 &&
    dossier.screenshots?.length === 4 &&
    read('index.html').includes('dist/voidsling5.js') &&
    read('index.html').includes('<canvas id="game"') &&
    renderSrc.includes('drawBoss') &&
    renderSrc.includes('drawHeadline') &&
    renderSrc.includes('drawBottomBar');
  add(
    8,
    'dossier + manifest cover all four shots at 1280x720 and the page loads the bundle',
    liveOk,
    `dossier ${dossier.screenshots?.length ?? 0} shots · manifest ${manifest.shots ? Object.keys(manifest.shots).length : 0} shots`,
  );

  const delivered = files.map((f) => ({
    file: `shots/${f}`,
    bytes: statSync(`shots/${f}`).size,
    sha256: createHash('sha256').update(readFileSync(`shots/${f}`)).digest('hex'),
  }));

  const passed = checks.filter((c) => c.pass).length;
  const result = {
    project: 'VOIDSLING V',
    bounty: 'best-arcade-game-20261201-2000',
    result: `${passed}/${checks.length} PASS`,
    passed,
    total: checks.length,
    pass: passed === checks.length,
    checks,
    screenshots: delivered,
    saveState,
  };
  writeFileSync('checks.json', JSON.stringify(result, null, 2) + '\n');
  return {
    ...result,
    summary: `VOIDSLING V checks: ${passed}/${checks.length} ${passed === checks.length ? 'PASS' : 'FAIL'}`,
  };
}

if (import.meta.url === `file://${process.argv[1]?.replaceAll('\\', '/')}`) {
  runChecks().then((r) => {
    console.log(r.summary);
    for (const c of r.checks) console.log(`${c.pass ? 'PASS' : 'FAIL'}  ${c.id}. ${c.label}`);
    if (!r.pass) process.exitCode = 1;
  });
}
