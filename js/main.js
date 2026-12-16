/* WhiteWhistle : script du site */
(() => {
  'use strict';

  // Adresse du relais qui envoie les messages du formulaire sur Discord.
  // Vide = formulaire pas encore branché.
  const CONTACT_ENDPOINT = 'https://contact-missa.whitewhistle.workers.dev';

  const TIER_ICON = (id, size = 'largeicon') =>
    `https://media.valorant-api.com/competitivetiers/03621f52-342b-cf4e-4f86-9350a49c6d04/${id}/${size}.png`;
  const AGENT_ICON = id => `https://media.valorant-api.com/agents/${id}/displayicon.png`;
  const FR = { Iron: 'Fer', Bronze: 'Bronze', Silver: 'Argent', Gold: 'Or', Platinum: 'Platine', Diamond: 'Diamant',
    Ascendant: 'Ascendant', Immortal: 'Immortel', Radiant: 'Radiant', Unrated: 'Non classé', Unranked: 'Non classé' };
  const tr = n => (n ? n.replace(/^[A-Za-z]+/, w => FR[w] || w) : '');
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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
  window.addEventListener('resize', () => { clearTimeout(topoTimer); topoTimer = setTimeout(drawTopo, 200); });
  drawTopo();

  /* ---------- stats Valorant ---------- */
  const fmtDate = iso => {
    if (!iso) return '';
    const d = new Date(iso), diff = (Date.now() - d) / 36e5;
    if (diff < 1) return 'il y a moins d\'une heure';
    if (diff < 24) return `il y a ${Math.round(diff)} h`;
    if (diff < 48) return 'hier';
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  };

  function matchRow(m) {
    const res = m.result || 'D';
    const label = { W: 'Victoire', L: 'Défaite', D: 'Égalité' }[res];
    const agent = m.agent_id
      ? `<img class="agent" src="${AGENT_ICON(esc(m.agent_id))}" alt="${esc(m.agent)}" width="40" height="40" loading="lazy">`
      : `<span class="agent" aria-hidden="true"></span>`;
    const sub = [m.agent, m.mode && m.mode !== 'Competitive' ? m.mode : '', fmtDate(m.date)].filter(Boolean).join(', ');
    const kda = m.k != null ? `${m.k} / ${m.d} / ${m.a}` : '';
    return `<li class="match">
      <span class="res res-${res}" title="${label}">${res === 'W' ? 'V' : res === 'L' ? 'D' : 'N'}</span>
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
    renderList($('ranked-list'), d.ranked, 'Pas de ranked récente.');
    renderList($('custom-list'), d.customs, 'Pas de custom récente.');

    if (d.updated_at) {
      $('updated').textContent = 'mis à jour ' + fmtDate(d.updated_at).replace(/^il y a /, 'il y a ');
    }
  }

  fetch('data/valorant.json', { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
    .then(renderStats)
    .catch(() => {
      renderList($('ranked-list'), [], 'Stats indisponibles pour le moment.');
      renderList($('custom-list'), [], 'Stats indisponibles pour le moment.');
    });

  /* ---------- compétitions (data/events.json) ---------- */
  fetch('data/events.json', { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : Promise.reject()))
    .then(list => {
      if (!Array.isArray(list) || !list.length) return;
      $('events').innerHTML = list.map(e => `<li class="event">
        <p class="event-date">${esc(e.date)}</p>
        <div>
          <h3 class="event-name">${e.link ? `<a class="link" href="${esc(e.link)}" target="_blank" rel="noopener">${esc(e.name)}</a>` : esc(e.name)}</h3>
          ${e.details ? `<p class="dim">${esc(e.details)}</p>` : ''}
          ${e.result ? `<span class="event-res">${esc(e.result)}</span>` : ''}
        </div>
      </li>`).join('');
    })
    .catch(() => {});

  /* ---------- copier ---------- */
  const copy = async (text, labelEl, done) => {
    try { await navigator.clipboard.writeText(text); } catch { return; }
    const old = labelEl.textContent;
    labelEl.textContent = done;
    setTimeout(() => { labelEl.textContent = old; }, 1600);
  };
  document.querySelectorAll('[data-copy]').forEach(b =>
    b.addEventListener('click', () => copy($(b.dataset.copy).textContent, b, 'Copié')));
  document.querySelectorAll('[data-copy-text]').forEach(b =>
    b.addEventListener('click', () => copy(b.dataset.copyText, b.querySelector('[data-copy-label]'), 'Pseudo copié')));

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
    if (!ok) { status.textContent = 'Il manque un champ.'; return; }
    if (form.website.value) return; // robot
    if (!CONTACT_ENDPOINT) {
      status.textContent = 'Le formulaire arrive bientôt. En attendant, écris-moi sur Discord : missa57.';
      return;
    }
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    status.textContent = 'Envoi…';
    try {
      const r = await fetch(CONTACT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (!r.ok) throw new Error();
      form.reset();
      status.textContent = 'Message envoyé, je te réponds vite.';
    } catch {
      status.textContent = 'L\'envoi a échoué. Réessaie, ou écris-moi sur Discord : missa57.';
    } finally {
      btn.disabled = false;
    }
  });
})();
