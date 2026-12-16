/* A Golfing Experience — version « en direct ».
   Se charge juste après assets/store.js. Sans effet en mode démo (données dans le navigateur).
   En direct, le site, l'espace client, l'admin et Claude (serveur MCP) partagent la même base :
   une facture modifiée dans Claude apparaît aussitôt dans l'espace client, et inversement.
   Activer : ouvrir la page avec ?live=<clé du site> (mémorisé dans ce navigateur),
   ou définir window.AGE_LIVE = { key: '…' } avant ce fichier. Revenir à la démo : ?demo
   Aucune clé n'est écrite dans ce fichier. */
(function () {
  const A = window.AGE;
  if (!A) return;
  let ls = null; try { ls = window.localStorage } catch (e) {}
  const params = new URLSearchParams(location.search || location.hash.replace(/^#/, '?'));
  // ?demo ne fait que passer CET onglet en démo (store.js, mode par onglet) : la clé live est gardée pour les autres onglets.
  if (params.get('live')) ls && ls.setItem('age.live.key', params.get('live'));
  const CFG = Object.assign({
    api: 'https://sdeaihcpcqbqxrrbrxmx.supabase.co/functions/v1/agolfing-mcp/api',
    key: ls && ls.getItem('age.live.key'),
  }, window.AGE_LIVE || {});
  // En direct seulement en version « Réel » du site (ou à l'ouverture d'un lien ?live=…) ;
  // le bouton Démo du Studio repasse en démonstration sans oublier la clé.
  const mode = A.mode ? A.mode() : 'live';
  if (CFG.key && params.get('live') && mode !== 'live' && A.setMode) { A.live = { on: false, wanted: true }; A.setMode('live'); return }
  A.live = { on: false, wanted: !!CFG.key && mode === 'live' };
  if (!A.live.wanted) return;

  const url = (p) => `${CFG.api}/${p}?key=${encodeURIComponent(CFG.key)}`;
  const ENT = ['offers', 'clients', 'trips', 'emails'];
  const snap = {};
  let acts = new Set();
  let snapContent = '{}';
  let applying = false, pushing = Promise.resolve(), timer = null, rt = null;
  const keyAct = (a) => a.at + '|' + a.text;
  const strip = (o) => { const c = Object.assign({}, o); delete c.pw; return c };

  function remember(state) {
    for (const k of ENT) { snap[k] = {}; for (const x of state[k] || []) snap[k][x.id] = JSON.stringify(strip(x)) }
    acts = new Set((state.activity || []).map(keyAct));
    snapContent = JSON.stringify(state.content || {});
  }
  function apply(remote) {
    const s = A.st(), session = s.session;
    for (const k of ['offers', 'clients', 'trips', 'emails', 'activity', 'seq']) s[k] = remote[k];
    s.content = remote.content || {};
    // structure du site pilotée par Claude (MCP) : lue par A.dests, A.rubs, A.pages, A.menu
    s.destinations = Array.isArray(remote.destinations) ? remote.destinations : [];
    s.rubriques = Array.isArray(remote.rubriques) ? remote.rubriques : [];
    s.pages = Array.isArray(remote.pages) ? remote.pages : [];
    s.menus = remote.menus && typeof remote.menus === 'object' ? remote.menus : {};
    s.session = session && remote.clients.some((c) => c.id === session) ? session : null;
    remember(remote);
    applying = true; try { A.save() } finally { applying = false }
  }
  async function pull(flash) {
    const r = await fetch(url('state'), { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const remote = await r.json();
    if (remote.realtime) rt = remote.realtime;
    await pushing;
    apply(remote);
    if (flash) badge('Mis à jour à l\'instant', true);
  }

  // Envoie au serveur ce qui a changé ici (inscription, signature, paiement, message, admin…)
  function diff() {
    const s = A.st(), out = {};
    let n = 0;
    for (const k of ENT) {
      const ch = (s[k] || []).filter((x) => snap[k][x.id] !== JSON.stringify(strip(x)));
      if (ch.length) { out[k] = ch; n += ch.length; for (const x of ch) snap[k][x.id] = JSON.stringify(strip(x)) }
    }
    const ids = new Set((s.offers || []).map((o) => o.id));
    const del = Object.keys(snap.offers || {}).filter((id) => !ids.has(id));
    if (del.length) { out.deleteOffers = del; n += del.length; del.forEach((id) => delete snap.offers[id]) }
    const na = (s.activity || []).filter((a) => !acts.has(keyAct(a)));
    if (na.length) { out.activity = na.slice().reverse(); n += na.length; na.forEach((a) => acts.add(keyAct(a))) }
    // textes du site modifiés dans le Studio : envoyés clé par clé (null = texte d'origine)
    const cur = s.content || {}, was = JSON.parse(snapContent);
    const cc = {};
    for (const k of new Set([...Object.keys(cur), ...Object.keys(was)])) if (JSON.stringify(cur[k]) !== JSON.stringify(was[k])) cc[k] = k in cur ? cur[k] : null;
    if (Object.keys(cc).length) { out.content = cc; n++; snapContent = JSON.stringify(cur) }
    if (!n) return;
    const body = JSON.stringify(out);
    (out.clients || []).forEach((c) => { const x = A.client(c.id); if (x) delete x.pw });
    pushing = pushing.then(() => fetch(url('sync'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }))
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status) })
      .catch((e) => { console.warn('[AGE] synchro impossible', e); badge('Hors ligne, nouvel essai…'); setTimeout(() => pull().catch(() => {}), 3000) });
  }

  // Connexion des clients : vérifiée par le serveur (mot de passe haché, jamais gardé ici)
  const localLogin = A.login;
  A.login = function (email, pw) {
    try {
      const x = new XMLHttpRequest();
      x.open('POST', url('login'), false);
      x.setRequestHeader('Content-Type', 'application/json');
      x.send(JSON.stringify({ email, pw }));
      const r = JSON.parse(x.responseText);
      if (r.err) return r;
      const s = A.st();
      if (!s.clients.some((c) => c.id === r.ok.id)) s.clients.push(r.ok);
      s.session = r.ok.id; applying = true; try { A.save() } finally { applying = false }
      return { ok: A.client(r.ok.id) };
    } catch (e) { return localLogin.call(A, email, pw) }
  };
  A.reset = function () { fetch(url('reset'), { method: 'POST' }).then(() => pull(true)) };

  // Temps réel : canal public Supabase « agolfing » (un simple signal, aucune donnée ne transite)
  function realtime() {
    if (!rt || !rt.ws || !rt.anon) return;
    let ws, hb, ref = 0;
    const send = (m) => ws && ws.readyState === 1 && ws.send(JSON.stringify(Object.assign({ ref: String(++ref) }, m)));
    const open = () => {
      try { ws = new WebSocket(`${rt.ws}?apikey=${rt.anon}&vsn=1.0.0`) } catch (e) { return }
      ws.onopen = () => {
        send({ topic: 'realtime:agolfing', event: 'phx_join', join_ref: '1', payload: { config: { broadcast: { self: false }, presence: { key: '' }, postgres_changes: [], private: false }, access_token: rt.anon } });
        hb = setInterval(() => send({ topic: 'phoenix', event: 'heartbeat', payload: {} }), 25000);
      };
      ws.onmessage = (ev) => {
        let m; try { m = JSON.parse(ev.data) } catch (e) { return }
        if (m.event === 'broadcast') { clearTimeout(timer); timer = setTimeout(() => pull(true).catch(() => {}), 250) }
      };
      ws.onclose = () => { clearInterval(hb); setTimeout(open, 3000) };
    };
    open();
  }

  // Témoin « En direct »
  let el;
  function badge(text, pulse) {
    if (!document.body) return;
    if (!el) {
      el = document.createElement('div');
      el.id = 'age-live';
      el.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:2147483000;display:flex;align-items:center;gap:8px;padding:8px 14px 8px 12px;border-radius:99px;background:rgba(4,38,98,.92);color:#fff;font:700 12px/1 Lato,Helvetica,Arial,sans-serif;letter-spacing:.04em;box-shadow:0 10px 30px -12px rgba(2,26,71,.6);backdrop-filter:blur(8px);transition:transform .4s cubic-bezier(.2,.8,.2,1),background .4s;pointer-events:none';
      el.innerHTML = '<i style="width:8px;height:8px;border-radius:50%;background:#35d39a;animation:agepulse 2s infinite"></i><span></span>';
      const st = document.createElement('style');
      st.textContent = '@keyframes agepulse{0%{box-shadow:0 0 0 0 rgba(53,211,154,.7)}70%{box-shadow:0 0 0 8px rgba(53,211,154,0)}100%{box-shadow:0 0 0 0 rgba(53,211,154,0)}}';
      document.head.appendChild(st); document.body.appendChild(el);
    }
    el.querySelector('span').textContent = text;
    if (pulse) { el.style.transform = 'scale(1.08)'; el.style.background = '#1652a8'; setTimeout(() => { el.style.transform = ''; el.style.background = 'rgba(4,38,98,.92)'; el.querySelector('span').textContent = 'En direct' }, 1600) }
  }

  A.on(() => { if (!applying && A.live.on) diff() });
  pull().then(() => {
    A.live.on = true;
    const show = () => badge('En direct');
    document.body ? show() : addEventListener('DOMContentLoaded', show);
    realtime();
    setInterval(() => { if (document.visibilityState === 'visible') pull().catch(() => {}) }, 20000);
    addEventListener('focus', () => pull().catch(() => {}));
  }).catch((e) => console.warn('[AGE] mode en direct indisponible, démo locale conservée', e));
})();
