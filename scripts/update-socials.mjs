// Met à jour data/socials.json (chiffres publics Twitch et TikTok) pour le kit partenaires.
// Si une source ne répond pas, l'ancienne valeur est gardée.
import { readFile, writeFile } from 'node:fs/promises';

const OUT = new URL('../data/socials.json', import.meta.url);
const prev = JSON.parse(await readFile(OUT, 'utf8').catch(() => '{}'));
const next = structuredClone(prev);
next.twitch ??= {}; next.tiktok ??= {};
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

try {
  const t = (await (await fetch('https://decapi.me/twitch/followcount/missouille57')).text()).trim();
  if (/^\d+$/.test(t)) next.twitch.followers = Number(t);
} catch (e) { console.warn('twitch :', e.message); }

try {
  const html = await (await fetch('https://www.tiktok.com/@26h05_', { headers: { 'User-Agent': UA } })).text();
  const m = html.match(/"stats":\{"followerCount":(\d+),"followingCount":\d+,"heart":(\d+),"heartCount":\d+,"videoCount":(\d+)/);
  if (m) Object.assign(next.tiktok, { followers: +m[1], likes: +m[2], videos: +m[3] });
  else console.warn('tiktok : chiffres introuvables, anciens gardés');
} catch (e) { console.warn('tiktok :', e.message); }

const same = JSON.stringify({ ...next, updated_at: 0 }) === JSON.stringify({ ...prev, updated_at: 0 });
if (same) { console.log('Réseaux : rien de nouveau.'); process.exit(0); }
next.updated_at = new Date().toISOString();
await writeFile(OUT, JSON.stringify(next, null, 2) + '\n');
console.log('Réseaux :', JSON.stringify(next));
