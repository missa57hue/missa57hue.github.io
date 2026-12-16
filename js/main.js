/* WhiteWhistle : script du site */
(() => {
  'use strict';

  // Adresse du relais qui envoie les messages du formulaire sur Discord.
  // Vide = formulaire pas encore branché.
  const CONTACT_ENDPOINT = 'https://contact-missa.whitewhistle.workers.dev';

  // Adresse du relais qui dit si la chaîne Twitch est en live.
  const LIVE_ENDPOINT = 'https://contact-missa.whitewhistle.workers.dev/live';

  const TIER_ICON = (id, size = 'largeicon') =>
    `https://media.valorant-api.com/competitivetiers/03621f52-342b-cf4e-4f86-9350a49c6d04/${id}/${size}.png`;
  const AGENT_ICON = id => `https://media.valorant-api.com/agents/${id}/displayicon.png`;
  const FR = { Iron: 'Fer', Bronze: 'Bronze', Silver: 'Argent', Gold: 'Or', Platinum: 'Platine', Diamond: 'Diamant',
    Ascendant: 'Ascendant', Immortal: 'Immortel', Radiant: 'Radiant', Unrated: 'Non classé', Unranked: 'Non classé' };
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- langue (FR par défaut, EN pour les équipes étrangères) ---------- */
  const EN = {
    skip: 'Skip to content', live: 'Live on Twitch', 'nav.profil': 'Profile', 'nav.compet': 'Competition',
    'contact.btn': 'Contact me', lede: 'Controller, peak Immortal 3. Looking for a Game Changers team.',
    stream: 'Watch the stream', 'rank.current': 'Current rank',
    bio1: "I'm Missa, WhiteWhistle in game. I play Controller: Clove, Astra and Omen are my agents. My peak rank is Immortal 3, reached in Episode 9.",
    bio2: "I have Premier experience and played Gamers Assembly 2026 with Claw's Artemis. Calm and focused, with good comms. I'm looking for a Game Changers team, and I'm open to mixed line-ups.",
    'f.role': 'Role', 'f.peak': 'Immortal 3', 'f.age': 'Age', 'f.agev': '27', 'f.region': 'Region', 'f.regionv': 'France, EU servers',
    'f.lang': 'Languages', 'f.langv': 'French, comms in English', 'f.status': 'Status', 'f.statusv': 'In try-outs, open to offers',
    'stats.title': 'Live stats', 'stats.auto': 'updated automatically', tracker: 'Full profile on tracker.gg',
    ranked: 'Recent ranked', customs: 'Recent customs', 'curve.title': 'Rank progression',
    'tier.title': 'My tier list', 'tier.sub': 'My agent ranking, from S to D. Controllers on top, no surprise.',
    'clips.all': 'All my TikToks',
    'g.mouse': 'Mouse', 'g.kb': 'Keyboard', 'g.head': 'Headset', 'g.screen': 'Monitor', 'g.pcv': 'Ryzen 7 5700, RTX 4060, 32 GB',
    's.sens': 'Sensitivity', 's.res': 'Resolution', 's.hz': 'Refresh rate', 's.xhair': 'Crosshair', copy: 'Copy',
    'c.intro': 'Recruitment, try-out, scrim or partnership: leave a message, it goes straight to my Discord.',
    'c.server': 'Discord server', 'c.join': 'Join', 'c.copyname': 'missa57, copy', 'c.name': 'Your name or team',
    'c.reply': 'Where to reply', 'c.replyph': 'Discord or email', 'c.type': 'Subject', 'o.recruit': 'Recruitment / try-out',
    'o.partner': 'Partnership / sponsor', 'o.other': 'Other', 'c.send': 'Send',
    'kit.link': 'Partner kit', 'kit.linksub': 'Figures and formats', 'kit.title': 'Partner kit',
    'kit.lede': 'Valorant Controller player, peak Immortal 3, competing (Gamers Assembly 2026). I stream on Twitch and post my clips on TikTok.',
    'kit.followers': 'followers', 'kit.twsub': 'Affiliate, channel created in 2020', 'kit.likes': 'likes', 'kit.videos': 'videos',
    'kit.audience': 'Content', 'kit.audiencev': 'Competitive Valorant, clips, high-elo ranked', 'kit.lang': 'Language', 'kit.langv': 'French',
    'kit.formats': 'Formats', 'kit.formatsv': "Stream, TikTok, tournaments: let's talk about it", 'kit.cta': 'Offer a partnership',
    footer: 'Stats from the HenrikDev API, updated automatically. Valorant is a trademark of Riot Games; this site is not affiliated with Riot Games.',
  };
  const CLIPS_EN = {
    '7447511566473268502': 'The 1v5 with my duo hyping', '7470798543444413698': 'One year of progress',
    '7435713377189547296': 'Vyse pick on Sunset', '7708003489342885142': 'No time to breathe',
    '7708002902815542550': 'Pistol round? Handled.', '7707630961680338198': 'They thought they had me',
    '7707630368739970326': "GG, we're going home",
  };
  const T = {
    fr: { loading: 'Chargement…', noRanked: 'Pas de ranked récente.', noCustom: 'Pas de custom récente.',
      unavailable: 'Stats indisponibles pour le moment.', updated: 'mis à jour ', hour: 'il y a moins d\'une heure',
      hours: h => `il y a ${h} h`, yesterday: 'hier', res: { W: 'Victoire', L: 'Défaite', D: 'Égalité' }, letter: { W: 'V', L: 'D', D: 'N' },
      copied: 'Copié', nameCopied: 'Pseudo copié', missing: 'Il manque un champ.', sending: 'Envoi…',
      sent: 'Message envoyé, je te réponds vite.', failed: 'L\'envoi a échoué. Réessaie, ou écris-moi sur Discord : missa57.',
      watchLive: 'Regarder le live', curve: (d, n) => `${d >= 0 ? '+' : ''}${d} RR sur les ${n} dernières parties`,
      langBtn: ['EN', 'Read in English'], title: 'WhiteWhistle · Joueuse Valorant' },
    en: { loading: 'Loading…', noRanked: 'No recent ranked game.', noCustom: 'No recent custom game.',
      unavailable: 'Stats unavailable right now.', updated: 'updated ', hour: 'less than an hour ago',
      hours: h => `${h} h ago`, yesterday: 'yesterday', res: { W: 'Win', L: 'Loss', D: 'Draw' }, letter: { W: 'W', L: 'L', D: 'D' },
      copied: 'Copied', nameCopied: 'Name copied', missing: 'A field is missing.', sending: 'Sending…',
      sent: "Message sent, I'll get back to you soon.", failed: 'Sending failed. Try again, or message me on Discord: missa57.',
      watchLive: 'Watch live', curve: (d, n) => `${d >= 0 ? '+' : ''}${d} RR over the last ${n} games`,
      langBtn: ['FR', 'Lire en français'], title: 'WhiteWhistle · Valorant player' },
  };
  const params = new URLSearchParams(location.search);
  let lang = params.get('lang') || localStorage.getItem('lang') || (/^fr/i.test(navigator.language || 'fr') ? 'fr' : 'en');
  if (!T[lang]) lang = 'fr';
  const t = () => T[lang];
  const tr = n => (n ? (lang === 'fr' ? n.replace(/^[A-Za-z]+/, w => FR[w] || w) : n) : '');

  const i18nEls = [...document.querySelectorAll('[data-i18n]')].map(el => ({ el, key: el.dataset.i18n, fr: el.innerHTML }));
  const phEls = [...document.querySelectorAll('[data-i18n-ph]')].map(el => ({ el, key: el.dataset.i18nPh, fr: el.placeholder }));
  const clipEls = [...document.querySelectorAll('.clip[data-id] .clip-cap')].map(el => ({ el, id: el.parentElement.dataset.id, fr: el.textContent }));
  const rerender = [];

  function applyLang() {
    document.documentElement.lang = lang;
    document.title = t().title;
    i18nEls.forEach(({ el, key, fr }) => { el.innerHTML = lang === 'en' && EN[key] ? EN[key] : fr; });
    phEls.forEach(({ el, key, fr }) => { el.placeholder = lang === 'en' && EN[key] ? EN[key] : fr; });
    clipEls.forEach(({ el, id, fr }) => { el.textContent = lang === 'en' && CLIPS_EN[id] ? CLIPS_EN[id] : fr; });
    const b = $('lang-btn');
    if (b) { b.textContent = t().langBtn[0]; b.setAttribute('aria-label', t().langBtn[1]); b.hidden = false; }
    rerender.forEach(fn => fn());
  }
  $('lang-btn')?.addEventListener('click', () => {
    lang = lang === 'fr' ? 'en' : 'fr';
    localStorage.setItem('lang', lang);
    const u = new URL(location.href);
    if (lang === 'en') u.searchParams.set('lang', 'en'); else u.searchParams.delete('lang');
    history.replaceState(null, '', u);
    applyLang();
  });

  /* ---------- lignes topographiques ---------- */
  function drawTopo() {
    const cv = $('topo');
    if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    cv.width = w * dpr; cv.height = h * dpr;
    const ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr);

    // bruit de valeur lissé, graine fixe pour un dessin stable
    const P = new Uint8Array(512);
    let s = 57;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const base = Array.from({ length: 256 }, (_, i) => i).sort(() => rnd() - 0.5);
    for (let i = 0; i < 512; i++) P[i] = base[i & 255];
    const fade = t => t * t * (3 - 2 * t);
    const val = (x, y) => P[P[x & 255] + (y & 255)] / 255;
    const noise = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const a = val(xi, yi), b = val(xi + 1, yi), c = val(xi, yi + 1), d = val(xi + 1, yi + 1);
      const u = fade(xf), v = fade(yf);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
    const fbm = (x, y) => noise(x, y) * 0.6 + noise(x * 2.1, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3) * 0.12;

    const cell = 7, cols = Math.ceil(w / cell) + 1, rows = Math.ceil(h / cell) + 1, sc = 0.0042;
    const f = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) f[j * cols + i] = fbm(i * cell * sc, j * cell * sc);

    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--paper') || '#fff';
    ctx.globalAlpha = 0.62;
    ctx.lineWidth = 1.1;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 4;
    const lerp = (a, b, l) => (l - a) / (b - a);
    for (let l = 0.2; l < 0.85; l += 0.035) {
      ctx.beginPath();
      for (let j = 0; j < rows - 1; j++) {
        for (let i = 0; i < cols - 1; i++) {
          const a = f[j * cols + i], b = f[j * cols + i + 1], c = f[(j + 1) * cols + i + 1], d = f[(j + 1) * cols + i];
          const idx = (a > l) | ((b > l) << 1) | ((c > l) << 2) | ((d > l) << 3);
          if (idx === 0 || idx === 15) continue;
          const x = i * cell, y = j * cell;
          const T = [x + cell * lerp(a, b, l), y], R = [x + cell, y + cell * lerp(b, c, l)],
                B = [x + cell * lerp(d, c, l), y + cell], L = [x, y + cell * lerp(a, d, l)];
          const seg = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
          switch (idx) {
            case 1: case 14: seg(L, T); break;
            case 2: case 13: seg(T, R); break;
            case 3: case 12: seg(L, R); break;
            case 4: case 11: seg(R, B); break;
            case 5: seg(L, T); seg(R, B); break;
            case 6: case 9: seg(T, B); break;
            case 7: case 8: seg(L, B); break;
            case 10: seg(T, R); seg(L, B); break;
          }
        }
      }
      ctx.stroke();
    }
  }
  let topoTimer;
  window.addEventListener('resize', () => { clearTimeout(topoTimer); topoTimer = setTimeout(() => { drawTopo(); drawCurve(); }, 200); });
  drawTopo();

  /* ---------- stats Valorant ---------- */
  const shortDate = iso => new Date(iso).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short' });
  const fmtDate = iso => {
    if (!iso) return '';
    const d = new Date(iso), diff = (Date.now() - d) / 36e5;
    if (diff < 1) return t().hour;
    if (diff < 24) return t().hours(Math.round(diff));
    if (diff < 48) return t().yesterday;
    return shortDate(iso);
  };

  function matchRow(m) {
    const res = m.result || 'D';
    const label = t().res[res];
    const agent = m.agent_id
      ? `<img class="agent" src="${AGENT_ICON(esc(m.agent_id))}" alt="${esc(m.agent)}" width="40" height="40" loading="lazy">`
      : `<span class="agent" aria-hidden="true"></span>`;
    const sub = [m.agent, m.mode && m.mode !== 'Competitive' ? m.mode : '', fmtDate(m.date)].filter(Boolean).join(', ');
    const kda = m.k != null ? `${m.k} / ${m.d} / ${m.a}` : '';
    return `<li class="match">
      <span class="res res-${res}" title="${label}" aria-label="${label}">${t().letter[res]}</span>
      ${agent}
      <span class="m-main"><span class="m-map">${esc(m.map)}</span><span class="m-sub">${esc(sub)}</span></span>
      <span class="m-score">${esc(m.score || '')}</span>
      <span class="m-kda">${esc(kda)}${m.acs ? `<br>${esc(m.acs)} ACS` : ''}</span>
    </li>`;
  }

  function renderList(el, list, emptyText) {
    if (!el) return;
    el.innerHTML = list && list.length ? list.map(matchRow).join('') : `<li class="match-empty">${emptyText}</li>`;
  }

  function renderStats(d) {
    const cur = d.rank && d.rank.current;
    if (cur && cur.tier != null) {
      const name = tr(cur.name);
      $('rank-icon').src = TIER_ICON(cur.tier);
      $('rank-name').textContent = name;
      $('hero-rank-icon').src = TIER_ICON(cur.tier, 'smallicon');
      $('hero-rank-name').textContent = name;
      $('rank-rr').textContent = cur.rr ?? 0;
      const delta = $('rank-delta');
      if (cur.last_change) {
        delta.textContent = (cur.last_change > 0 ? '+' : '') + cur.last_change;
        delta.className = 'delta ' + (cur.last_change > 0 ? 'up' : 'down');
      }
      const pct = cur.tier >= 24 ? 1 : Math.min(Math.max(cur.rr || 0, 0), 100) / 100;
      requestAnimationFrame(() => { $('rr-fill').style.transform = `scaleX(${pct})`; });
    }
    const peak = d.rank && d.rank.peak;
    if (peak && peak.tier != null) {
      $('peak-icon').src = TIER_ICON(peak.tier, 'smallicon');
      $('peak-name').textContent = tr(peak.name);
      $('peak-season').textContent = peak.season || '';
    }
    renderList($('ranked-list'), d.ranked, t().noRanked);
    renderList($('custom-list'), d.customs, t().noCustom);

    if (d.updated_at) $('updated').textContent = t().updated + fmtDate(d.updated_at);
  }

  let stats = null;
  rerender.push(() => {
    if (stats) renderStats(stats);
    else if (stats === false) {
      renderList($('ranked-list'), [], t().unavailable);
      renderList($('custom-list'), [], t().unavailable);
    }
  });
  fetch('data/valorant.json', { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
    .then(d => { stats = d; renderStats(d); })
    .catch(() => { stats = false; rerender[0](); });

  /* ---------- courbe du rang (data/history.json) ---------- */
  const SVGNS = 'http://www.w3.org/2000/svg';
  let rankHist = null;
  function drawCurve() {
    const box = $('curve-box');
    if (!box || !rankHist) return;
    const pts = rankHist.slice(-60);
    const W = box.clientWidth, H = 240, L = 46, R = 14, Tp = 14, B = 28;
    if (!W) return;
    const elos = pts.map(p => p.elo);
    let lo = Math.floor(Math.min(...elos) / 100) * 100, hi = Math.ceil(Math.max(...elos) / 100) * 100;
    if (hi - lo < 200) { lo -= 100; hi = lo + 300; }
    if (hi === Math.max(...elos)) hi += 100;
    const x = i => L + (pts.length === 1 ? 0 : (i * (W - L - R)) / (pts.length - 1));
    const y = e => Tp + ((hi - e) * (H - Tp - B)) / (hi - lo);

    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', $('curve-sum').textContent);
    const el = (tag, attrs, parent = svg) => {
      const n = document.createElementNS(SVGNS, tag);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      parent.appendChild(n); return n;
    };
    // une ligne par palier de rang, avec l'icône du rang
    for (let g = lo; g <= hi; g += 100) {
      el('line', { x1: L, x2: W - R, y1: y(g), y2: y(g), class: 'c-grid' });
      const tier = g < 2100 ? g / 100 + 3 : g === 2100 ? 24 : null;
      if (tier != null && tier >= 3 && g < hi) {
        el('image', { href: TIER_ICON(tier, 'smallicon'), x: 6, y: y(g) - ((y(g) - y(g + 100)) / 2) - 14, width: 28, height: 28 });
      }
    }
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.elo).toFixed(1)}`).join('');
    el('path', { d: `${line}L${x(pts.length - 1)},${H - B}L${L},${H - B}Z`, class: 'c-area' });
    el('path', { d: line, class: 'c-line' });
    pts.forEach((p, i) => {
      const c = el('circle', { cx: x(i), cy: y(p.elo), r: 3.5, class: p.change > 0 ? 'c-up' : p.change < 0 ? 'c-down' : 'c-eq' });
      const tt = document.createElementNS(SVGNS, 'title');
      tt.textContent = `${p.map ? p.map + ', ' : ''}${p.change > 0 ? '+' : ''}${p.change ?? 0} RR, ${shortDate(p.date)}`;
      c.appendChild(tt);
    });
    el('text', { x: L, y: H - 8, class: 'c-txt' }).textContent = shortDate(pts[0].date);
    el('text', { x: W - R, y: H - 8, class: 'c-txt', 'text-anchor': 'end' }).textContent = shortDate(pts[pts.length - 1].date);
    box.replaceChildren(svg);
  }
  function renderCurve() {
    if (!rankHist) return;
    const pts = rankHist.slice(-60);
    $('curve-sum').textContent = t().curve(pts[pts.length - 1].elo - pts[0].elo, pts.length);
    drawCurve();
  }
  rerender.push(renderCurve);
  fetch('data/history.json', { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : Promise.reject()))
    .then(list => {
      if (!Array.isArray(list) || list.length < 2) return;
      rankHist = list;
      $('curve').hidden = false;
      renderCurve();
      renderMaps();
    })
    .catch(() => {});

  /* ---------- compétitions (data/events.json) ---------- */
  let events = null;
  function renderEvents() {
    if (!events) return;
    const pick = (e, k) => (lang === 'en' && e[k + '_en']) || e[k];
    $('events').innerHTML = events.map(e => `<li class="event">
        <p class="event-date">${esc(pick(e, 'date'))}</p>
        <div>
          <h3 class="event-name">${e.link ? `<a class="link" href="${esc(e.link)}" target="_blank" rel="noopener">${esc(e.name)}</a>` : esc(e.name)}</h3>
          ${pick(e, 'details') ? `<p class="dim">${esc(pick(e, 'details'))}</p>` : ''}
          ${pick(e, 'result') ? `<span class="event-res">${esc(pick(e, 'result'))}</span>` : ''}
        </div>
      </li>`).join('');
  }
  rerender.push(renderEvents);
  fetch('data/events.json', { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : Promise.reject()))
    .then(list => {
      if (!Array.isArray(list) || !list.length) return;
      events = list;
      renderEvents();
    })
    .catch(() => {});

  /* ---------- badge « en live » ---------- */
  async function checkLive() {
    try {
      const r = await fetch(LIVE_ENDPOINT, { cache: 'no-store' });
      const { live } = await r.json();
      $('live-pill').hidden = !live;
      document.body.classList.toggle('is-live', !!live);
      const sb = $('stream-btn');
      if (sb && live) sb.textContent = t().watchLive;
    } catch { /* hors ligne : on ne montre rien */ }
  }
  rerender.push(() => { if (document.body.classList.contains('is-live')) $('stream-btn').textContent = t().watchLive; });
  checkLive();
  setInterval(checkLive, 120000);

  /* ---------- map pool (calculé depuis data/history.json) ---------- */
  let mapImgs = {};
  function renderMaps() {
    if (!rankHist) return;
    const by = {};
    rankHist.forEach(p => {
      if (!p.map) return;
      const m = (by[p.map] ||= { name: p.map, w: 0, l: 0, d: 0, rr: 0 });
      if (p.change > 0) m.w++; else if (p.change < 0) m.l++; else m.d++;
      m.rr += p.change || 0;
    });
    const list = Object.values(by).map(m => ({ ...m, n: m.w + m.l + m.d, wr: Math.round((m.w / (m.w + m.l + m.d)) * 100) }))
      .sort((a, b) => b.wr - a.wr || b.n - a.n);
    if (!list.length) return;
    const fr = lang === 'fr';
    $('maps-sum').textContent = fr ? `sur mes ${rankHist.length} dernières rankeds` : `from my last ${rankHist.length} ranked games`;
    $('map-grid').innerHTML = list.map(m => {
      const rec = fr ? `${m.w} V, ${m.l} D${m.d ? `, ${m.d} N` : ''}` : `${m.w} W, ${m.l} L${m.d ? `, ${m.d} D` : ''}`;
      const img = mapImgs[m.name.toLowerCase()];
      return `<li class="map-card">
        ${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ''}
        <span class="map-name">${esc(m.name)}</span>
        <span class="map-wr ${m.wr >= 50 ? 'up' : 'down'}">${m.wr} %</span>
        <span class="map-rec">${rec}, <b class="${m.rr >= 0 ? 'pos' : 'neg'}">${m.rr > 0 ? '+' : ''}${m.rr} RR</b></span>
      </li>`;
    }).join('');
    $('maps').hidden = false;
  }
  rerender.push(renderMaps);
  fetch('https://valorant-api.com/v1/maps')
    .then(r => r.json())
    .then(j => {
      (j.data || []).forEach(m => { if (m.listViewIcon) mapImgs[m.displayName.toLowerCase()] = m.listViewIcon; });
      renderMaps();
    })
    .catch(() => {});

  /* ---------- kit partenaires (panneau caché, ouvert au clic ou via #partenaires) ---------- */
  const kit = $('kit');
  const nf = n => Number(n).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB');
  let socials = null;
  const renderKit = () => {
    kit.querySelector('[data-kit-close]').setAttribute('aria-label', lang === 'fr' ? 'Fermer' : 'Close');
    if (!socials) return;
    if (socials.twitch?.followers != null) $('k-tw-f').textContent = nf(socials.twitch.followers);
    if (socials.tiktok?.followers != null) $('k-tt-f').textContent = nf(socials.tiktok.followers);
    if (socials.tiktok?.likes != null) $('k-tt-l').textContent = nf(socials.tiktok.likes);
    if (socials.tiktok?.videos != null) $('k-tt-v').textContent = nf(socials.tiktok.videos);
    if (socials.updated_at) {
      const d = new Date(socials.updated_at).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      $('k-updated').textContent = (lang === 'fr' ? 'chiffres au ' : 'figures as of ') + d;
    }
  };
  rerender.push(renderKit);
  fetch('data/socials.json', { cache: 'no-cache' }).then(r => r.json()).then(d => { socials = d; renderKit(); }).catch(() => {});
  const openKit = () => { if (!kit.open) kit.showModal(); };
  document.querySelectorAll('[data-kit]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); openKit(); history.replaceState(null, '', '#partenaires');
  }));
  kit.addEventListener('close', () => { if (location.hash === '#partenaires') history.replaceState(null, '', location.pathname + location.search); });
  kit.addEventListener('click', e => { if (e.target === kit) kit.close(); });
  kit.querySelector('[data-kit-close]').addEventListener('click', () => kit.close());
  kit.querySelector('[data-kit-contact]').addEventListener('click', () => {
    kit.close();
    $('f-type').value = 'Partenariat / sponsor';
  });
  if (location.hash === '#partenaires') openKit();

  /* ---------- compteur de visites (GoatCounter, compteur public) ---------- */
  let visits = null;
  const renderVisits = () => {
    if (visits == null) return;
    const n = Number(String(visits).replace(/\D/g, ''));
    const fmt = n.toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB');
    $('visits').textContent = lang === 'fr' ? `${fmt} visite${n > 1 ? 's' : ''} sur le site` : `${fmt} visit${n > 1 ? 's' : ''} to this site`;
    $('visits').hidden = false;
  };
  rerender.push(renderVisits);
  fetch('https://whitewhistle.goatcounter.com/counter/TOTAL.json')
    .then(r => (r.ok ? r.json() : Promise.reject()))
    .then(d => { if (d && d.count != null) { visits = d.count; renderVisits(); } })
    .catch(() => {});

  /* ---------- copier ---------- */
  const copy = async (text, labelEl, done) => {
    try { await navigator.clipboard.writeText(text); } catch { return; }
    const old = labelEl.textContent;
    labelEl.textContent = done;
    setTimeout(() => { labelEl.textContent = old; }, 1600);
  };
  document.querySelectorAll('[data-copy]').forEach(b =>
    b.addEventListener('click', () => copy($(b.dataset.copy).textContent, b, t().copied)));
  document.querySelectorAll('[data-copy-text]').forEach(b =>
    b.addEventListener('click', () => copy(b.dataset.copyText, b.querySelector('[data-copy-label]'), t().nameCopied)));

  /* ---------- formulaire de contact ---------- */
  const form = $('contact-form');
  const status = $('form-status');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    let ok = true;
    form.querySelectorAll('[required]').forEach(f => {
      const bad = !f.value.trim();
      f.setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad) ok = false;
    });
    if (!ok) { status.textContent = t().missing; return; }
    if (form.website.value) return; // robot
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    status.textContent = t().sending;
    try {
      const r = await fetch(CONTACT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (!r.ok) throw new Error();
      form.reset();
      status.textContent = t().sent;
    } catch {
      status.textContent = t().failed;
    } finally {
      btn.disabled = false;
    }
  });

  applyLang();
})();
