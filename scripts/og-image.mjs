// Génère og.png (1200 x 630) : l'aperçu affiché quand le lien du site est partagé
// sur Discord, X, etc. Refait seulement quand le rang change.
// Utilise Chrome (ou Edge) en mode headless : variable CHROME, sinon google-chrome.
// En local :  $env:CHROME="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"; node scripts/og-image.mjs --force

import { readFile, writeFile, mkdtemp } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url);
const data = JSON.parse(await readFile(new URL('data/valorant.json', root), 'utf8'));
const stampFile = new URL('data/og.json', root);
const stamp = JSON.parse(await readFile(stampFile, 'utf8').catch(() => '{}'));

const cur = data.rank?.current || {};
const peak = data.rank?.peak || {};
const key = `${cur.tier}|${peak.tier}|v1`;
if (stamp.key === key && !process.argv.includes('--force')) { console.log('Aperçu à jour.'); process.exit(0); }

const FR = { Iron: 'Fer', Silver: 'Argent', Gold: 'Or', Platinum: 'Platine', Diamond: 'Diamant', Immortal: 'Immortel' };
const fr = n => (n || '').replace(/^[A-Za-z]+/, w => FR[w] || w);
const icon = t => `https://media.valorant-api.com/competitivetiers/03621f52-342b-cf4e-4f86-9350a49c6d04/${t}/largeicon.png`;
const portrait = 'data:image/jpeg;base64,' + (await readFile(new URL('img/portrait.jpg', root))).toString('base64');

const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Space+Grotesk:wght@400;500;700&family=Space+Mono&display=block" rel="stylesheet">
<style>
:root { --ink:#050505; --ink2:#0d0d0e; --paper:#f4f4f2; --dim:#9a9a9a; --line:rgba(244,244,242,.55); }
* { box-sizing: border-box; margin: 0; }
html, body { width: 1200px; height: 630px; overflow: hidden; background: var(--ink); color: var(--paper); font-family: "Space Grotesk", sans-serif; }
body { display: grid; grid-template-columns: 410px 1fr; gap: 56px; padding: 52px 64px 52px 56px;
  background: radial-gradient(70% 90% at 85% 10%, rgba(244,244,242,.08), transparent 60%), var(--ink); }
.cam { border: 2px solid var(--paper); border-radius: 14px; overflow: hidden; box-shadow: 0 0 28px rgba(244,244,242,.35); display: grid; grid-template-rows: auto 1fr; }
.bar { display: flex; justify-content: space-between; padding: 8px 14px; background: var(--paper); color: var(--ink); font: 15px "Space Mono", monospace; }
.cam img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 30%; filter: contrast(1.08) brightness(1.35) saturate(1.1); }
.txt { display: grid; align-content: center; gap: 26px; }
h1 { font-family: Archivo; font-weight: 900; font-stretch: 125%; text-transform: uppercase; line-height: .98; font-size: 104px; }
h1 span { display: block; }
.o { color: transparent; -webkit-text-stroke: 2.5px var(--paper); }
.s { text-shadow: 0 0 26px rgba(244,244,242,.45); }
.sub { font-size: 28px; color: #d6d6d4; }
.rank { display: flex; gap: 22px; align-items: center; padding: 14px 28px 14px 16px; border: 1px solid var(--line); border-radius: 999px; width: max-content; background: rgba(5,5,5,.6); }
.rank img { width: 64px; height: 64px; }
.rank b { display: block; font-family: Archivo; font-stretch: 125%; font-weight: 900; text-transform: uppercase; font-size: 30px; line-height: 1.1; }
.rank small { font-size: 19px; color: var(--dim); }
.url { font: 19px "Space Mono", monospace; color: var(--dim); }
</style></head><body>
<div class="cam"><div class="bar"><span>cam.exe / active</span><span>×</span></div><img src="${portrait}" alt=""></div>
<div class="txt">
  <h1><span class="s">White</span><span class="o">Whistle</span></h1>
  <p class="sub">Joueuse Valorant, Controller</p>
  <div class="rank"><img src="${icon(cur.tier ?? 21)}" alt=""><div><b>${fr(cur.name) || 'Ascendant 1'}</b><small>Peak ${fr(peak.name) || 'Immortel 3'}</small></div></div>
  <p class="url">missa57hue.github.io</p>
</div>
</body></html>`;

const dir = await mkdtemp(join(tmpdir(), 'og-'));
const page = join(dir, 'card.html');
await writeFile(page, html);
const out = fileURLToPath(new URL('og.png', root));
execFileSync(process.env.CHROME || 'google-chrome', [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1',
  '--window-size=1200,630', '--virtual-time-budget=10000', `--screenshot=${out}`, pathToFileURL(page).href,
], { stdio: 'inherit' });
await writeFile(stampFile, JSON.stringify({ key }) + '\n');
console.log('og.png régénéré :', key);
