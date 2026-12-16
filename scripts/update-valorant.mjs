// Met à jour data/valorant.json depuis l'API HenrikDev.
// Lancé automatiquement par GitHub Actions (.github/workflows/update-stats.yml).
// La clé est lue dans la variable d'environnement HENRIK_API_KEY, jamais écrite dans le site.
// Test en local :  $env:HENRIK_API_KEY="..." ; node scripts/update-valorant.mjs

import { readFile, writeFile } from 'node:fs/promises';

const KEY = process.env.HENRIK_API_KEY;
const NAME = process.env.VAL_NAME || 'WhiteWhistle';
const TAG = process.env.VAL_TAG || 'OZEN';
const REGION = process.env.VAL_REGION || 'eu';
const PLATFORM = 'pc';
const OUT = new URL('../data/valorant.json', import.meta.url);
const API = 'https://api.henrikdev.xyz/valorant';

if (!KEY) { console.error('HENRIK_API_KEY manquante'); process.exit(1); }

async function get(path) {
  const r = await fetch(API + path, { headers: { Authorization: KEY, Accept: 'application/json' } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${path} -> ${r.status} ${j?.errors?.[0]?.message || ''}`);
  return j.data;
}

const enc = encodeURIComponent;
const me = p => (p.name || '').toLowerCase() === NAME.toLowerCase() && (p.tag || '').toLowerCase() === TAG.toLowerCase();

// Accepte le format v4 (players[], teams[]) et le format v3 (players.all_players, teams.red/blue).
function normalize(m) {
  const md = m.metadata || {};
  const players = Array.isArray(m.players) ? m.players : (m.players?.all_players || []);
  const p = players.find(me);
  if (!p) return null;

  const teamId = p.team_id ?? p.team;
  let won = 0, lost = 0, hasWon = null;
  if (Array.isArray(m.teams)) {
    const t = m.teams.find(t => (t.team_id || '').toLowerCase() === String(teamId).toLowerCase());
    if (t) { won = t.rounds?.won ?? 0; lost = t.rounds?.lost ?? 0; hasWon = t.won; }
  } else if (m.teams) {
    const t = m.teams[String(teamId).toLowerCase()];
    if (t) { won = t.rounds_won ?? 0; lost = t.rounds_lost ?? 0; hasWon = t.has_won; }
  }
  const rounds = won + lost || md.rounds_played || 0;
  const st = p.stats || {};
  const result = won === lost && rounds ? 'D' : hasWon ? 'W' : 'L';
  const agent = p.agent?.name || p.character || '';
  const agentId = p.agent?.id || p.assets?.agent?.id || '';
  const map = md.map?.name || md.map || '';
  const mode = md.queue?.name || md.mode || '';
  const date = md.started_at || (md.game_start ? new Date(md.game_start * 1000).toISOString() : null);

  return {
    id: md.match_id || md.matchid,
    map, mode, agent, agent_id: agentId,
    result: rounds ? result : null,
    score: rounds ? `${won}-${lost}` : '',
    k: st.kills ?? null, d: st.deaths ?? null, a: st.assists ?? null,
    acs: rounds && st.score != null ? Math.round(st.score / rounds) : null,
    date,
  };
}

async function matches(mode, size) {
  const data = await get(`/v4/matches/${REGION}/${PLATFORM}/${enc(NAME)}/${enc(TAG)}?mode=${mode}&size=${size}`);
  return (data || []).map(normalize).filter(Boolean).slice(0, size);
}

const prev = JSON.parse(await readFile(OUT, 'utf8').catch(() => '{}'));
const next = { ...prev, player: { name: NAME, tag: TAG } };
delete next.source;
let okCount = 0;

try {
  const mmr = await get(`/v3/mmr/${REGION}/${PLATFORM}/${enc(NAME)}/${enc(TAG)}`);
  next.rank = {
    current: {
      tier: mmr.current?.tier?.id, name: mmr.current?.tier?.name,
      rr: mmr.current?.rr, last_change: mmr.current?.last_change,
    },
    peak: mmr.peak?.tier ? {
      tier: mmr.peak.tier.id, name: mmr.peak.tier.name,
      season: (mmr.peak.season?.short || '').toUpperCase().replace(/^E(\d+)A(\d+)$/, 'E$1 A$2'),
    } : prev.rank?.peak,
  };
  okCount++;
} catch (e) { console.warn('rang :', e.message); }

try { next.ranked = await matches('competitive', 5); okCount++; } catch (e) { console.warn('rankeds :', e.message); }
try { next.customs = await matches('custom', 3); okCount++; } catch (e) { console.warn('customs :', e.message); }

/* ---------- historique du rang (data/history.json) ----------
   L'API ne garde que les dernières parties : on fusionne avec ce qu'on a déjà,
   pour que la courbe s'allonge avec le temps. */
const HIST = new URL('../data/history.json', import.meta.url);
const prevHist = JSON.parse(await readFile(HIST, 'utf8').catch(() => '[]'));
const elo = (tier, rr) => (tier >= 24 ? 2100 + rr : (tier - 3) * 100 + rr);

async function mmrHistory() {
  try {
    const d = await get(`/v2/mmr-history/${REGION}/${PLATFORM}/${enc(NAME)}/${enc(TAG)}`);
    const list = Array.isArray(d) ? d : d?.history || [];
    return list.map(h => ({
      id: h.match_id, date: h.date,
      tier: h.tier?.id ?? h.currenttier, rr: h.rr ?? h.ranking_in_tier,
      change: h.last_change ?? h.mmr_change_to_last_game, elo: h.elo, map: h.map?.name || '',
    }));
  } catch (e) {
    console.warn('historique v2 :', e.message);
    const d = await get(`/v1/mmr-history/${REGION}/${enc(NAME)}/${enc(TAG)}`);
    return (d || []).map(h => ({
      id: h.match_id, date: h.date_raw ? new Date(h.date_raw * 1000).toISOString() : h.date,
      tier: h.currenttier, rr: h.ranking_in_tier, change: h.mmr_change_to_last_game, elo: h.elo, map: h.map?.name || '',
    }));
  }
}

let hist = prevHist;
try {
  const fresh = (await mmrHistory()).filter(h => h.date && h.tier != null && h.rr != null);
  const byKey = new Map(prevHist.map(h => [h.id || h.date, h]));
  for (const h of fresh) byKey.set(h.id || h.date, { ...h, elo: h.elo ?? elo(h.tier, h.rr) });
  hist = [...byKey.values()].sort((a, b) => new Date(a.date) - new Date(b.date)).slice(-300);
} catch (e) { console.warn('historique :', e.message); }
const histChanged = JSON.stringify(hist) !== JSON.stringify(prevHist);
if (histChanged) { await writeFile(HIST, JSON.stringify(hist) + '\n'); console.log(`Historique : ${hist.length} parties`); }

if (!okCount) { console.error('Aucune donnée récupérée, fichier inchangé.'); process.exit(histChanged ? 0 : 1); }

// La date ne change que si les stats ont changé : pas de commit inutile toutes les 30 min.
const strip = o => JSON.stringify({ ...o, updated_at: undefined, source: undefined });
if (strip(next) === strip(prev)) { console.log('Rien de nouveau.'); process.exit(0); }
next.updated_at = new Date().toISOString();
await writeFile(OUT, JSON.stringify(next, null, 2) + '\n');
console.log(`OK : ${next.rank?.current?.name ?? '?'} ${next.rank?.current?.rr ?? ''} RR, ${next.ranked?.length ?? 0} rankeds, ${next.customs?.length ?? 0} customs`);
