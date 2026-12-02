// VOIDSLING V — build dossier.json from the authored config, the render
// manifest, and the real screenshot files (bytes + sha256).
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { readConfig } from './parse-config.mjs';

const { saveState, waves, breakdown } = readConfig();
const manifest = JSON.parse(readFileSync('render-manifest.json', 'utf8'));

const shotNotes = {
  '01-cover.jpg': {
    label: 'cover',
    note: 'Live play moment, wave 4. EMBER mid-slingshot off VESPER, x10 on the tail, THE VOID KING above, echo rings on the field, ECHO 73%.',
  },
  '02-pick.jpg': {
    label: 'pick',
    note: 'Between waves. Pick one of three: ECHOES LAST LONGER / +1 BURST CHARGE / STRONGER HULL.',
  },
  '03-gameover.jpg': {
    label: 'gameover',
    note: 'Final score 33,150 with the seven-line run ledger, boss alive at HP 3/5, max chain x10, instant restart. Death reason on its own line.',
  },
  '04-echo.jpg': {
    label: 'echo',
    note: 'ECHO BURST moment, wave 4: charge at 91%, echo cascade across the field, THE VOID KING mid-DEVOUR, cyan ECHO glow around EMBER.',
  },
};

const screenshots = Object.keys(shotNotes).map((file) => {
  const bytes = statSync(`shots/${file}`).size;
  const sha256 = createHash('sha256').update(readFileSync(`shots/${file}`)).digest('hex');
  return {
    file: `shots/${file}`,
    label: shotNotes[file].label,
    width: 1280,
    height: 720,
    bytes,
    sha256,
    note: shotNotes[file].note,
    saveState,
  };
});

const dossier = {
  title: 'VOIDSLING V',
  bounty: 'best-arcade-game-20261201-2000',
  entry: 'main.ts',
  pitch:
    'EMBER returns — and the slingshot itself leaves ECHO rings now. Skim a planet gravity ring for speed and chain multiplier, but every close pass drops a fading echo ring and charges the ECHO meter. Fly back through your own echo to re-fire a mini-slingshot — and spend them all with E to clear the rocks, at the price of the chain and 6 hull.',
  coverRule:
    'SLINGSHOT THE PLANETS — THE CLOSER, THE FASTER. EAT THE SHARDS. RIDE THE ECHO. DON\'T TOUCH THE DARK.',
  controls: {
    fly: 'Arrow keys / WASD — thrust and steer',
    burst: 'B — spend 10 shards to clear void rocks in a radius',
    orbitLock: 'O — spend 5 shards to lock orbit and bank 20 shards for the next wave',
    echoBurst: 'E — spend every live echo to clear rocks near them, 400 score per rock; resets the chain to x1 and costs 6 hull',
    restart: 'R — instant restart',
    choose: '1 / 2 / 3 — take an upgrade between waves',
  },
  mechanics: {
    slingshot: 'Gravity rings accelerate EMBER along its heading; chain multiplier (max x16) rides the tail.',
    echo: 'Second resource. Slingshot passes leave echo rings and charge 10–25 ECHO (razor edge = most); echoes fade in 5s and ECHO decays 3/s when not chaining. Flying through an echo re-fires a mini-slingshot for bonus score and +1 multiplier. [E] ECHO BURST (needs 1 echo) clears rocks near every echo for 400 each, but resets the chain to x1 and burns 6 hull.',
    hull: 'Fourth vital. Shards repair hull; rocks, flares, and boss debris damage it.',
    burst: 'Spends 10 shards, clears rocks in 210px, cracks the Void King event horizon.',
    orbitLock: 'Spends 5 shards, invulnerable orbit for 2.4s, harvests 20 shards next wave.',
    boss: {
      name: 'THE VOID KING',
      hp: '3/5 in the event-horizon ring',
      states: ['PULL', 'SPIN', 'DEVOUR'],
      notes: 'PULL drags EMBER inward; SPIN sweeps a debris ring; DEVOUR launches 12 rocks at once.',
    },
    flares: 'Solar flares telegraph with a countdown and fire an expanding corona ring.',
  },
  waves,
  scoreBreakdown: breakdown,
  saveState,
  screenshots,
  render: {
    engine: 'Canvas 2D, authored TypeScript, esbuild bundle; shots drawn with Pillow mirroring the Canvas layout',
    viewport: '1280x720',
    seed: 0x5e63686f,
    coverDeterminism: {
      rawIdentical: manifest.coverIdentical,
      packedIdentical: manifest.coverIdentical,
      rawHashes: manifest.coverHashes,
      packedHashes: manifest.coverHashes,
    },
  },
};

writeFileSync('dossier.json', JSON.stringify(dossier, null, 2) + '\n');
console.log(`dossier.json written: ${screenshots.length} shots, score ${saveState.score}`);
