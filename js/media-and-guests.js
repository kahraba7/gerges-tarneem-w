/* ══ MEDIA (guest photos & videos) ══ */
(function () {
  const $ = id => document.getElementById(id), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const API = MediaTools.MEDIA_API.replace(/\/$/, ''), PUB = API + '/f/', PAGE = 60, ZIP_MAX = 400 * 1048576;
  let items = [], total = 0, nextCur = null, sel = new Set(), selMode = false, filter = 'all', busy = false, loadedOnce = false, cur = -1;
  const isVid = m => /^video/.test(m.mime || '') || /\.(mp4|mov|webm|m4v|3gp)$/i.test(m.path);
  const thumbUrl = m => PUB + 't/' + m.path.slice(2).replace(/\.[a-z0-9]+$/, '.jpg'), url = m => PUB + m.path;
  const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const when = iso => { const d = new Date(iso), p = n => String(n).padStart(2, '0'); return d.getDate() + ' ' + MON[d.getMonth()] + ' · ' + p(d.getHours()) + ':' + p(d.getMinutes()); };
  const size = b => !b ? '' : b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  const fname = (m, i) => { const g = (m.guest || 'guest').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 30), d = new Date(m.created_at), p = n => String(n).padStart(2, '0'); return g + '_' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '_' + (i == null ? '' : (i + 1) + '_') + m.path.replace(/\.[a-z0-9]+$/, '').slice(-6) + '.' + m.path.split('.').pop(); };
  const FAV = 'fav-' + WEDDING.slug;
  let favs = new Set(); try { favs = new Set(JSON.parse(localStorage.getItem(FAV)) || []); } catch (e) {}
  const visible = () => items.filter(m => filter === 'all' || (filter === 'fav' ? favs.has(m.path) : (filter === 'video') === isVid(m)));


  async function load(reset) {
    if (busy) return; busy = true; $('m-refresh').disabled = true; $('m-more').disabled = true;
    try {
      const res = await fetch(API + '/api/list?limit=' + PAGE + (!reset && nextCur ? '&cursor=' + encodeURIComponent(nextCur) : ''), { headers: { 'X-Admin-Password': adminPw } });
      if (!res.ok) { const er = new Error('media ' + res.status); er.status = res.status; throw er; }
      const r = await res.json(), got = r.items || []; if (reset) { items = got; sel.clear(); } else { const have = new Set(items.map(x => x.path)); got.forEach(x => { if (!have.has(x.path)) items.push(x); }); }
      nextCur = r.cursor || null; if (reset || r.total != null) total = r.total != null ? r.total : total; if (!nextCur) total = items.length; loadedOnce = true; $('m-err').hidden = true;
    } catch (e) {
      $('m-err').hidden = false; $('m-err').textContent = e.status === 401 ? 'Media server rejected the password — set the Worker secret ADMIN_PASSWORD to the same admin password.' : /REPLACE-ME/.test(API) ? 'Media server not connected yet — set MEDIA_API in media-tools.js to your Cloudflare Worker URL.' : 'Could not load media. Check your connection and tap Refresh.';
    } finally { busy = false; $('m-refresh').disabled = false; $('m-more').disabled = false; render(); }
  }
  function render() {
    const ph = items.filter(m => !isVid(m)).length, vd = items.length - ph, v = visible();
    $('mc-all').textContent = items.length; $('mc-photo').textContent = ph; $('mc-video').textContent = vd; $('mc-fav').textContent = items.filter(m => favs.has(m.path)).length; $('tab-media').textContent = total || items.length;
    $('m-count').textContent = 'Media ' + (items.length < total ? items.length + ' / ' + total : total || items.length);
    $('m-grid').innerHTML = v.length ? v.map(m => {
      const i = items.indexOf(m), vid = isVid(m), on = sel.has(m.path);
      const media = (m.thumb || !vid) ? `<img loading="lazy" decoding="async" alt="" src="${esc(m.thumb ? thumbUrl(m) : url(m))}" onerror="this.style.visibility='hidden'">` : `<video muted playsinline preload="metadata" src="${esc(url(m))}#t=0.1"></video>`;
      return `<div class="m-th${on ? ' on' : ''}" data-i="${i}">${media}${vid ? `<span class="m-play">${IC.play}</span>` : ''}${favs.has(m.path) ? '<span class="m-heart">♥</span>' : ''}<span class="m-chk">${on ? IC.check : ''}</span>${m.guest ? `<span class="m-who">${esc(m.guest)}</span>` : ''}</div>`;
    }).join('') : `<p class="empty">${loadedOnce ? 'No photos or videos yet' : 'Loading…'}</p>`;
    $('m-more').hidden = items.length >= total; $('m-grid').classList.toggle('selmode', selMode); $('m-select').textContent = selMode ? 'Done' : 'Select';
    $('m-bar').hidden = !selMode; $('m-n').textContent = sel.size + ' selected'; $('m-dl').disabled = !sel.size || dlBusy; $('m-favsel').disabled = !sel.size;
    $('m-favsel').textContent = sel.size && items.filter(m => sel.has(m.path)).every(m => favs.has(m.path)) ? '♡ Remove' : '♥ Favorite';
    $('m-dlfav').hidden = filter !== 'fav' || !items.some(m => favs.has(m.path)); $('m-dlfav').disabled = dlBusy;
  }
  /* ── downloads ── */
  let dlBusy = false;
  function saveBlob(b, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
  function saveUrl(m, i) { const a = document.createElement('a'); a.href = url(m) + '?download=' + encodeURIComponent(fname(m, i)); a.download = fname(m, i); document.body.appendChild(a); a.click(); a.remove(); }
  const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = u => { let c = -1; for (let i = 0; i < u.length; i++) c = crcT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  function zip(files) {      // store-only ZIP, no dependencies
    const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
    files.forEach(f => {
      const nm = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length, l = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
      l.setUint32(0, 0x04034b50, true); l.setUint16(4, 20, true); l.setUint16(6, 0x0800, true); l.setUint16(12, 0x21, true); l.setUint32(14, crc, true); l.setUint32(18, sz, true); l.setUint32(22, sz, true); l.setUint16(26, nm.length, true);
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, sz, true); c.setUint32(24, sz, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
      parts.push(l.buffer, nm, f.data); cen.push(c.buffer, nm); off += 30 + nm.length + sz;
    });
    const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cen.reduce((a, b) => a + b.byteLength, 0), true); e.setUint32(16, off, true);
    return new Blob(parts.concat(cen, [e.buffer]), { type: 'application/zip' });
  }
  async function download(list) {
    if (!list.length || dlBusy) return;
    if (list.length === 1) return saveUrl(list[0], null);
    dlBusy = true; $('m-dl').disabled = true; let n = 0, part = 1, batch = [], bytes = 0, failed = 0;
    const flush = () => { if (!batch.length) return; saveBlob(zip(batch), WEDDING.slug + '-memories' + (part > 1 || list.length > batch.length ? '-' + part : '') + '.zip'); part++; batch = []; bytes = 0; };
    try {
      for (const m of list) {
        $('m-dl').textContent = 'Preparing ' + (++n) + ' / ' + list.length + '…';
        let data = null; for (let a = 0; a < 3 && !data; a++) { try { const r = await fetch(url(m)); if (r.ok) data = new Uint8Array(await r.arrayBuffer()); } catch (e) {} }
        if (!data) { failed++; continue; }
        if (bytes + data.length > ZIP_MAX) flush(); batch.push({ name: fname(m, n - 1), data }); bytes += data.length;
      }
      flush();
    } finally { dlBusy = false; $('m-dl').textContent = 'Download'; render(); }
    if (failed) alert(failed + ' file(s) could not be downloaded. Try again.');
  }
  function note(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2500); }
  const ar = () => document.documentElement.lang === 'ar';
  $('m-dlfav').onclick = () => download(items.filter(m => favs.has(m.path)));
  $('m-favsel').onclick = () => {
    const list = items.filter(m => sel.has(m.path)); if (!list.length) return;
    const off = list.every(m => favs.has(m.path));
    list.forEach(m => off ? favs.delete(m.path) : favs.add(m.path));
    try { localStorage.setItem(FAV, JSON.stringify([...favs])); } catch (e) {}
    selMode = false; sel.clear(); render();
    note(off ? (ar() ? 'اتشالت من المفضلة' : 'Removed from favorites') : (ar() ? 'اتضافت للمفضلة' : 'Added to favorites'));
  };
  /* ── viewer ── */
  function show(i) {
    const v = visible(); if (!v.length) return close(); cur = (i + v.length) % v.length; const m = v[cur], vid = isVid(m);
    $('m-stage').innerHTML = vid ? `<video src="${esc(url(m))}" controls autoplay playsinline></video>` : `<img alt="" src="${esc(url(m))}">`;
    $('m-cap').textContent = (m.guest ? m.guest + ' · ' : '') + when(m.created_at); $('m-pos').textContent = (cur + 1) + ' / ' + v.length;
    paintFav(m); $('m-lb').hidden = false;
  }
  function paintFav(m) { const on = favs.has(m.path); $('m-fav').textContent = on ? '♥' : '♡'; $('m-fav').classList.toggle('on', on); $('m-fav').setAttribute('aria-pressed', on); }
  $('m-fav').onclick = () => {
    const m = visible()[cur]; if (!m) return;
    favs.has(m.path) ? favs.delete(m.path) : favs.add(m.path);
    try { localStorage.setItem(FAV, JSON.stringify([...favs])); } catch (e) {}
    render(); paintFav(m);
    if (filter === 'fav' && !favs.has(m.path)) show(cur);   /* removed from this view: move on */
  };
  function close() { $('m-lb').hidden = true; $('m-stage').innerHTML = ''; }
  $('m-grid').addEventListener('click', e => {
    const t = e.target.closest('.m-th'); if (!t) return; const m = items[+t.dataset.i];
    if (selMode) { sel.has(m.path) ? sel.delete(m.path) : sel.add(m.path); render(); } else show(visible().indexOf(m));
  });
  $('m-prev').onclick = () => show(cur - 1); $('m-next').onclick = () => show(cur + 1); $('m-x').onclick = close;
  $('m-one').onclick = () => { const m = visible()[cur]; if (m) saveUrl(m, null); };
  addEventListener('keydown', e => { if ($('m-lb').hidden) return; if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') show(cur - 1); else if (e.key === 'ArrowRight') show(cur + 1); });
  let tx = null; $('m-lb').addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  $('m-lb').addEventListener('touchend', e => { if (tx == null) return; const d = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(d) > 60 && e.target.tagName !== 'VIDEO') show(cur + (d < 0 ? 1 : -1)); });
  /* ── toolbar ── */
  $('m-refresh').onclick = () => load(true); $('m-more').onclick = () => load(false);
  $('m-select').onclick = () => { selMode = !selMode; if (!selMode) sel.clear(); render(); };
  $('m-cancel').onclick = () => { selMode = false; sel.clear(); render(); };
  $('m-all').onclick = async () => {
    $('m-all').disabled = true; while (items.length < total && !busy) { const n = items.length; await load(false); if (items.length === n) break; }
    const v = visible(), every = v.every(m => sel.has(m.path)); v.forEach(m => every ? sel.delete(m.path) : sel.add(m.path)); $('m-all').disabled = false; render();
  };
  $('m-dl').onclick = () => download(items.filter(m => sel.has(m.path)));
  $('m-filters').addEventListener('click', e => { const b = e.target.closest('.gf'); if (!b) return; filter = b.dataset.f; document.querySelectorAll('#m-filters .gf').forEach(x => x.classList.toggle('on', x === b)); render(); });
  $('logout').addEventListener('click', () => { items = []; total = 0; nextCur = null; sel.clear(); selMode = false; loadedOnce = false; close(); render(); });
  window.__media = { show() { if (!loadedOnce) load(true); else render(); }, leave() { $('m-bar').hidden = true; } };
  render();
})();
(function () {
  const $ = id => document.getElementById(id);
  const base = WEDDING.url;
  const KEY = 'guests-' + WEDDING.slug;
  let guests = []; try { guests = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) {}
  /* GUEST LIST LIVES IN THE DATABASE (wedding_guests), shared by every phone, readable only after the PIN.
     This phone keeps a cached copy; save() sends only what changed here. */
  const RKEY = KEY + '-removed', FLAG = KEY + '-db';
  const api = (fn, args) => rpc(fn, Object.assign({ p_slug: SLUG, p_password: adminPw }, args));
  const key = n => n.trim().toLowerCase();
  let srv = new Map(), chain = Promise.resolve(), ready = false;
  const cache = () => { try { localStorage.setItem(KEY, JSON.stringify(guests)); } catch (e) {} };
  const snap = () => { srv = new Map(guests.map(g => [key(g.name), { name: g.name, lang: g.lang, sent: !!g.sent, grp: g.grp || null }])); };
  async function migrate(rows) {          // once per phone: carry over what was only stored here
    let done = false, gone = []; try { done = !!localStorage.getItem(FLAG); gone = JSON.parse(localStorage.getItem(RKEY)) || []; } catch (e) {}
    if (done) return rows;
    for (const n of gone) await api('admin_delete_guest', { p_name: n });
    const have = new Map(rows.map(r => [key(r.name), r])), del = new Set(gone.map(key));
    const up = guests.filter(g => !del.has(key(g.name)) && (!have.has(key(g.name)) || (g.sent && !have.get(key(g.name)).sent)))
      .map(g => have.has(key(g.name)) ? { name: g.name, sent: true } : { name: g.name, lang: g.lang, sent: !!g.sent });
    if (up.length) await api('admin_save_guests', { p_guests: up });
    try { localStorage.setItem(FLAG, '1'); } catch (e) {}
    return up.length || gone.length ? api('admin_list_guests') : rows;
  }
  function pull() {
    if (!WEDDING.features.guests) return Promise.resolve();
    chain = chain.then(async () => {
      if (backup && ready) return;
      const rows = await migrate(await api('admin_list_guests'));
      const old = new Map(guests.map(g => [key(g.name), g]));      // keep object identity (the send queue holds them)
      guests = rows.map(r => Object.assign(old.get(key(r.name)) || {}, { name: r.name, lang: r.lang, sent: r.sent }));
      const gr = GROUPED ? await api('admin_list_guest_groups').catch(() => null) : null;
      if (gr) { const m = new Map(gr.map(x => [key(x.name), x.grp])); guests.forEach(g => { g.grp = m.get(key(g.name)) || null; }); }
      const ls = await api('admin_list_links').catch(() => null);
      if (ls) links = new Map(ls.map(l => [l.rsvp_id, l.guest_name]));
      ready = true; snap(); cache();
      const now = JSON.stringify([[...links], guests.map(g => g.name)]);
      if (now !== sig) { sig = now; render(); } else draw();
    }).catch(() => { if (adminPw) toast('Could not load the guest list'); });
    return chain;
  }
  let backup = null;   /* guest list as it was before the tour's practice */
  window.__practice = on => { if (on) backup = guests.slice(); else if (backup) { guests = backup; backup = null; draw(); } };
  function save() {
    if (backup) return;
    cache(); if (!ready) return;
    const up = [], now = new Set(guests.map(g => key(g.name)));
    guests.forEach(g => { const o = srv.get(key(g.name)), x = { name: g.name };
      if (!o || o.lang !== g.lang) x.lang = g.lang;
      if (!o || o.sent !== !!g.sent) x.sent = !!g.sent;
      if ('lang' in x || 'sent' in x) up.push(x); });
    const moved = new Map();               // group -> names whose group changed on this phone
    if (GROUPED) guests.forEach(g => { const o = srv.get(key(g.name)), now = g.grp || null;
      if (o ? o.grp !== now : now) { if (!moved.has(now)) moved.set(now, []); moved.get(now).push(g.name); } });
    const gone = [...srv.values()].filter(o => !now.has(key(o.name)));
    if (!up.length && !gone.length && !moved.size) return;
    snap();
    chain = chain.then(async () => {
      for (const o of gone) await api('admin_delete_guest', { p_name: o.name });
      if (up.length) await api('admin_save_guests', { p_guests: up });
      for (const [grp, names] of moved) await api('admin_set_guest_group', { p_names: names, p_group: grp });
    }).catch(() => { toast('Not saved. Check your internet.'); setTimeout(pull, 0); });
  }
  window.__pullGuests = pull;
  window.__clearGuests = () => { guests = []; srv = new Map(); links = new Map(); sig = ''; ready = false; draw(); };
  let filter = 'all', group = 'all', addGrp = null;
  /* groups: on by default whenever the wedding has a guest list */
  const GROUPED = !!WEDDING.features.guests && WEDDING.features.groups !== false;
  const GROUPS = { groom: ["Groom’s family", 'قرايب العريس'], bride: ["Bride’s family", 'قرايب العروسة'],
    groom_friends: ["Groom’s friends", 'صحاب العريس'], bride_friends: ["Bride’s friends", 'صحاب العروسة'], work: ['Work', 'صحاب الشغل'] };
  const gName = k => { const [en, ar] = GROUPS[k] || (k === 'friends' ? ['Friends', 'أصحاب'] : k === 'none' ? ['No group', 'من غير تصنيف'] : ['All groups', 'الكل']); return '<bdi class="en">' + en + '</bdi><bdi class="ar">' + ar + '</bdi>'; };
  const inGroup = g => group === 'all' || (g.grp || 'none') === group;
  const chips = (keys, on, count) => keys.map(k => '<button type="button" class="gp' + (k === on ? ' on' : '') + '" data-gp="' + k + '" aria-pressed="' + (k === on) + '">' + gName(k) + (count ? ' <b>' + count(k) + '</b>' : '') + '</button>').join('');
  const drawAdd = () => { $('lk-grp').innerHTML = chips(Object.keys(GROUPS), addGrp); };
  function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 1800); }
  const esc2 = t => String(t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const link = g => base + (g.lang === 'ar' ? WEDDING.arPath : '') + '?guest=' + encodeURIComponent(g.name);
  /* who is sending: the message is signed with that person's name (remembered on this phone) */
  const WHO = WEDDING.senders;
  const who = () => { try { return localStorage.getItem('sender-' + WEDDING.slug) === 'bride' ? 'bride' : 'groom'; } catch (e) { return 'groom'; } };
  const msg = g => WEDDING.message[g.lang](g.name, link(g), WHO[who()]);
  /* which guest does a reply belong to: a manual link first, then the same name, then the same name ignoring Arabic spelling variants */
  let links = new Map(), sig = '';
  const loose = n => key(n.normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' '));
  const guestOf = r => {
    const l = links.get(r.id), exact = guests.find(g => key(g.name) === key(l || r.name));
    if (exact) return exact;
    const near = guests.filter(g => loose(g.name) === loose(r.name)); return near.length === 1 ? near[0] : null;
  };
  window.__dupKey = r => { const g = guestOf(r); return g ? key(g.name) : loose(r.name); };
  const replies = () => window.__responses ? window.__responses() : [];
  const responded = n => replies().some(r => { const g = guestOf(r); return g && key(g.name) === key(n); });
  /* one likely match only: a guest with no reply yet who shares a real name word. Never linked without a tap. */
  const words = n => loose(n).split(/[\s&+,.]+/).filter(w => w.length > 2 && !/^(mr|mrs|and|family|عائلة|وعائلته|استاذ|دكتور)$/.test(w));
  const guess = r => { const a = words(r.name), m = guests.filter(g => !responded(g.name) && words(g.name).some(w => a.includes(w))); return m.length === 1 ? m[0] : null; };
  /* one status per guest; a reply wins over "not sent" */
  const status = g => {
    const r = replies().find(x => { const m = guestOf(x); return m && key(m.name) === key(g.name); });
    const n = r ? r.count : 0, many = !!WEDDING.features.companions;
    const [c, en, ar] = r ? (r.attending
        ? ['ok', 'Coming' + (many ? ' · ' + n : ''), 'جاي' + (many ? ' · ' + (n === 1 ? 'فرد واحد' : n === 2 ? 'فردين' : n + (n <= 10 ? ' أفراد' : ' فرد')) : '')]
        : ['no', 'Declined', 'معتذر'])
      : g.sent ? ['wait', 'Waiting for reply', 'مستني رده'] : ['', 'Not sent', 'ما اتبعتش'];
    return '<span class="st ' + c + '"><bdi class="en">' + en + '</bdi><bdi class="ar">' + ar + '</bdi></span>';
  };
  window.__linkInfo = r => { if (WEDDING.features.linkReplies === false || !WEDDING.features.guests || !guests.length) return ''; const g = guestOf(r);
    if (links.has(r.id) && g) return '<button type="button" class="lnk" data-link="' + esc2(r.id) + '"><span>Linked to</span>: <b class="g-name">' + esc2(g.name) + '</b></button>';
    if (g) return '';
    const m = guess(r), id = esc2(r.id);
    return (m ? '<button type="button" class="lnk yes" data-link="' + id + '" data-yes="' + esc2(m.name) + '"><span>Is this</span> <b class="g-name">' + esc2(m.name) + '</b></button>' : '')
      + '<button type="button" class="lnk" data-link="' + id + '">' + (m ? 'Someone else' : 'From your list? Choose the name') + '</button>'; };
  async function setLink(id, name) {
    try { await chain; await api('admin_link_rsvp', { p_rsvp_id: id, p_guest_name: name }); name ? links.set(id, name) : links.delete(id); render(); toast(name ? 'Linked' : 'Link removed'); }
    catch (err) { toast('Not saved. Check your internet.'); }
  }
  function linkSheet(id) {
    const o = sheet('<div class="lp-name">Who is this on your list?</div><div class="field"><input id="ln-q" placeholder="Search guests…" autocomplete="off"></div><div class="g-menu ln-list"></div>' + (links.has(id) ? '<button class="btn btn-outline lp-x danger" data-un>Remove link</button>' : '') + '<button class="btn btn-outline lp-x" data-x>Cancel</button>');
    const paint = q => { o.querySelector('.ln-list').innerHTML = guests.filter(g => loose(g.name).includes(loose(q))).map(g => '<button type="button" class="g-name" data-g="' + esc2(g.name) + '">' + esc2(g.name) + '</button>').join(''); };
    paint(''); o.querySelector('#ln-q').addEventListener('input', e => paint(e.target.value));
    o.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) { if (e.target === o) o.remove(); return; }
      o.remove(); if (b.hasAttribute('data-x')) return;
      setLink(id, b.dataset.g || null);
    });
  }
  $('list').addEventListener('click', e => { const b = e.target.closest('[data-link]'); if (b) b.dataset.yes ? setLink(b.dataset.link, b.dataset.yes) : linkSheet(b.dataset.link); });

  function draw() {
    $('tab-guests').textContent = guests.length;
    const q = ($('g-search').value || '').trim().toLowerCase();
    const st = g => ({ pending: !responded(g.name), responded: responded(g.name), unsent: !g.sent });
    const cnt = { all: guests.length, pending: 0, responded: 0, unsent: 0 };
    guests.forEach(g => { const x = st(g); if (x.pending) cnt.pending++; if (x.responded) cnt.responded++; if (x.unsent) cnt.unsent++; });
    window.__pending = cnt.pending;
    const pc = guests.length ? Math.round(cnt.responded / guests.length * 100) : 0;
    $('g-prog').style.width = pc + '%'; $('g-prog-t').textContent = cnt.responded + ' / ' + guests.length + ' · ' + pc + '%';
    // ring: with a guest list, the arcs and the rate count the same people; without one, show the replies themselves
    const rs = window.__responses ? window.__responses() : [], has = !!WEDDING.features.guests && guests.length > 0;
    const latest = new Map(); rs.slice().sort((a, b) => new Date(a.at) - new Date(b.at)).forEach(r => { const g = guestOf(r); if (g) latest.set(key(g.name), r); });
    const counted = has ? guests.map(g => latest.get(key(g.name))).filter(Boolean) : rs;
    const total = rs.length || 1, py = rs.filter(r => r.attending).length / total * 100, pn = rs.filter(r => !r.attending).length / total * 100;
    window.__sum = { has, total: guests.length, responded: cnt.responded, pending: cnt.pending };
    $('st-rate').textContent = has ? cnt.responded + ' / ' + guests.length : rs.length; $('st-rate-l').textContent = has ? 'Replied from your list' : 'Replies';
    $('st-wait').parentNode.hidden = true; $('st-wait').closest('.legend').style.gridTemplateColumns = '1fr 1fr';
    $('st-out').hidden = !has; $('st-out').textContent = has ? 'Waiting on your list: ' + cnt.pending : '';
    $('arc-yes').style.strokeDasharray = py + ' ' + (100 - py);
    $('arc-no').style.strokeDasharray = pn + ' ' + (100 - pn); $('arc-no').style.strokeDashoffset = -py;
    const sentN = guests.length - cnt.unsent;
    $('g-sent').style.width = (guests.length ? sentN / guests.length * 100 : 0) + '%'; $('g-sent-t').textContent = sentN + ' / ' + guests.length;
    $('g-queue').hidden = !cnt.unsent;
    // status chips, the send queue and the list follow the chosen group
    const scope = guests.filter(inGroup), part = { all: scope.length, pending: 0, responded: 0, unsent: 0 };
    scope.forEach(g => { const x = st(g); if (x.pending) part.pending++; if (x.responded) part.responded++; if (x.unsent) part.unsent++; });
    window.__unsent = part.unsent; $('g-queue').hidden = !part.unsent;
    Object.keys(part).forEach(k => { const e = $('fc-' + k); if (e) e.textContent = part[k]; });
    $('g-grp').hidden = !GROUPED;
    $('g-grp').innerHTML = (group === 'all' ? '<bdi class="en">All groups</bdi><bdi class="ar">كل المجموعات</bdi>' : gName(group)) + ' <span aria-hidden="true">▾</span>';
    $('g-grp').classList.toggle('on', group !== 'all');
    const view = guests.map((g, i) => ({ g, i })).filter(o => inGroup(o.g) && (filter === 'all' || st(o.g)[filter]) && (!q || o.g.name.toLowerCase().includes(q)));
    $('g-count').textContent = 'Guests ' + (q || group !== 'all' ? view.length + ' / ' : '') + guests.length;
    $('g-tagall').hidden = !(GROUPED && group === 'none' && view.length);
    $('g-tagall').innerHTML = '<bdi class="en">Set group for these (' + view.length + ')</bdi><bdi class="ar">صنّف اللي ظاهرين (' + view.length + ')</bdi>';
    $('g-list').innerHTML = view.length ? '<div class="g-rows">' + view.map(({ g, i }) => `
      <article class="g-row">
        <span class="g-av" aria-hidden="true">${esc2(Array.from(g.name.trim())[0] || '?')}</span>
        <div class="g-info"><div class="g-name">${esc2(g.name)}</div>
          <div class="g-sub">${GROUPED && GROUPS[g.grp] || GROUPED && g.grp === 'friends' ? '<span class="gp-tag">' + gName(g.grp) + '</span>' : ''}${status(g)}${g.lang === WEDDING.defaultLang ? '' : '<span>' + (g.lang === 'ar' ? 'العربية' : 'EN') + '</span>'}</div></div>
        <button class="g-ic" data-more="${i}" aria-label="More">⋯</button>
        <button class="g-ic wa" data-wa="${i}" aria-label="WhatsApp"><svg viewBox="0 0 24 24"><use href="#t-wa"/></svg></button>
      </article>`).join('') + '</div>' : '<p class="empty">No guests found</p>';
  }
  window.__drawGuests = draw;
  window.__showPending = () => { group = 'all'; $('g-search').value = ''; document.querySelector('.tab[data-tab="guests"]').click(); document.querySelector('#g-filters [data-f="pending"]').click(); window.scrollTo(0, 0); };
  /* a name from the list brings its own invitation language (still changeable by hand) */
  $('iv-name').addEventListener('input', e => {
    const g = guests.find(x => key(x.name) === key(e.target.value));
    if (g && WEDDING.features.languages.includes(g.lang)) document.querySelector('#iv-lang [data-v="' + g.lang + '"]').click();
  });
  $('g-search').addEventListener('input', draw);
  $('g-filters').addEventListener('click', e => { const b = e.target.closest('.gf'); if (!b) return; filter = b.dataset.f; document.querySelectorAll('#g-filters .gf').forEach(x => x.classList.toggle('on', x === b)); draw(); });
  $('g-copyall').onclick = async e => {
    const q = ($('g-search').value || '').trim().toLowerCase(); const vis = [...document.querySelectorAll('#g-list [data-wa]')].map(b => guests[+b.dataset.wa]); const t = vis.map(g => g.name + ' — ' + link(g)).join('\n');
    try { await navigator.clipboard.writeText(t); } catch (_) { const x = document.createElement('textarea'); x.value = t; document.body.appendChild(x); x.select(); document.execCommand('copy'); x.remove(); }
    const b = e.target, o = b.textContent; b.textContent = 'Copied'; setTimeout(() => b.textContent = o, 1600);
  };

  /* one name or a whole pasted list; drops list numbers, bullets, blanks and repeats */
  const parsed = () => {
    const seen = new Set(guests.map(g => key(g.name))), add = []; let skip = 0;
    $('lk-name').value.split('\n').forEach(line => {
      const n = line.replace(/^[\s\u200e\u200f]*(?:[0-9٠-٩]+\s*[.)\-–]|[-•*–])\s*/, '').trim().slice(0, 200); if (!n) return;
      if (seen.has(key(n))) skip++; else { seen.add(key(n)); add.push(n); }
    });
    return { add, skip };
  };
  const label = () => { const n = parsed().add.length; $('lk-add').textContent = n > 1 ? 'Add ' + n + ' guests' : 'Add Guest +'; };
  $('lk-name').addEventListener('input', label);
  $('lk-add').onclick = () => {
    const { add, skip } = parsed();
    if (!add.length) { if (skip) toast('Already on the list'); return $('lk-name').focus(); }
    guests.unshift(...add.map(name => ({ name, lang: $('lk-lang').value, grp: addGrp }))); if (group !== 'all') group = addGrp || 'none'; save(); $('lk-name').value = ''; label(); $('g-add-ov').classList.remove('open'); draw();
    if (skip) toast('Skipped repeated names: ' + skip);
  };
  $('g-open').onclick = () => { addGrp = GROUPS[group] ? group : null; $('lk-grp-f').hidden = !GROUPED; drawAdd(); $('g-add-ov').classList.add('open'); $('lk-name').focus(); };
  $('lk-grp').onclick = e => { const b = e.target.closest('[data-gp]'); if (!b) return; addGrp = addGrp === b.dataset.gp ? null : b.dataset.gp; drawAdd(); };
  $('g-grp').onclick = () => {
    const n = k => guests.filter(g => k === 'all' || (g.grp || 'none') === k).length;
    const keys = ['all', ...Object.keys(GROUPS), 'friends', 'none'].filter(k => (k !== 'friends' && k !== 'none') || n(k));
    const o = sheet('<div class="lp-name"><bdi class="en">Show which group?</bdi><bdi class="ar">تعرض مين؟</bdi></div><div class="gp-wrap">' + chips(keys, group, n) + '</div><button class="btn btn-outline lp-x">Cancel</button>');
    o.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) { if (e.target === o) o.remove(); return; } o.remove(); if (b.dataset.gp) { group = b.dataset.gp; draw(); } });
  };
  $('g-tagall').onclick = () => {
    const list = [...document.querySelectorAll('#g-list [data-wa]')].map(b => guests[+b.dataset.wa]);
    const o = sheet('<div class="lp-name"><bdi class="en">Who are these ' + list.length + '?</bdi><bdi class="ar">الـ' + list.length + ' دول مين؟</bdi></div><div class="gp-wrap">' + chips(Object.keys(GROUPS)) + '</div><button class="btn btn-outline lp-x">Cancel</button>');
    o.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) { if (e.target === o) o.remove(); return; } o.remove();
      if (b.dataset.gp) { list.forEach(g => { g.grp = b.dataset.gp; }); group = b.dataset.gp; save(); draw(); } });
  };
  $('g-add-ov').addEventListener('click', e => { if (e.target.id === 'g-add-ov' || e.target.id === 'lk-close') $('g-add-ov').classList.remove('open'); });
  const copy = async u => { try { await navigator.clipboard.writeText(u); } catch (_) { const x = document.createElement('textarea'); x.value = u; document.body.appendChild(x); x.select(); document.execCommand('copy'); x.remove(); } };
  const openWa = g => window.open('https://wa.me/?text=' + encodeURIComponent(msg(g)), '_blank');
  const sheet = html => { const o = document.createElement('div'); o.className = 'langpick'; o.innerHTML = '<div class="lp-sheet">' + html + '</div>'; document.body.appendChild(o); return o; };
  /* after coming back from WhatsApp, ask once whether the message really went out */
  let asking = null;
  function askSent() {
    if (!asking || document.hidden || !adminPw) return;
    const g = asking; asking = null;
    document.querySelectorAll('.pop').forEach(x => x.remove());
    const o = document.createElement('div'); o.className = 'langpick pop';
    o.innerHTML = '<div class="pop-card" role="dialog" aria-modal="true"><span class="pop-ic"><svg viewBox="0 0 24 24"><use href="#t-wa"/></svg></span><p class="pop-t">Did the invitation go out?</p><div class="lp-name g-name">' + esc2(g.name) + '</div><button type="button" class="btn btn-primary" data-y="1">Yes, sent</button><button type="button" class="pop-no" data-y="0">Not yet</button></div>';
    o.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) { if (e.target === o) o.remove(); return; }
      o.remove(); if (b.dataset.y === '0') { g.sent = false; save(); draw(); } });
    document.body.appendChild(o);
  }
  document.addEventListener('visibilitychange', () => setTimeout(askSent, 300));
  addEventListener('focus', () => setTimeout(askSent, 300));
  function removeGuest(g) {
    const at = guests.indexOf(g); if (at < 0) return;
    guests.splice(at, 1); save(); draw();
    document.querySelectorAll('.undo').forEach(x => x.remove());
    const d = document.createElement('div'); d.className = 'undo';
    d.innerHTML = '<span><b class="g-name">' + esc2(g.name) + '</b> <span>removed</span></span><button type="button">Undo</button>';
    d.querySelector('button').onclick = () => { guests.splice(Math.min(at, guests.length), 0, g); save(); draw(); d.remove(); };
    document.body.appendChild(d); setTimeout(() => d.remove(), 6000);
  }
  function menu(g) {
    const o = sheet('<div class="lp-name g-name">' + esc2(g.name) + '</div>' + (GROUPED ? '<div class="gp-wrap">' + chips(Object.keys(GROUPS), g.grp) + '</div>' : '') + '<div class="g-menu">' + (WEDDING.features.card ? '<button data-a="card">' + (document.documentElement.lang === 'ar' ? 'الكارت' : 'Card') + '</button>' : '') + '<button data-a="edit">' + (document.documentElement.lang === 'ar' ? 'تعديل الاسم' : 'Edit name') + '</button><button data-a="copy">Copy Link</button><button data-a="lang">' + (g.lang === 'ar' ? 'Send in English' : 'Send in Arabic') + '</button><button data-a="sent">' + (g.sent ? 'Mark as not sent' : 'Mark as sent') + '</button><button data-a="del" class="danger">Delete</button></div><button class="btn btn-outline lp-x" data-a="">Cancel</button>');
    o.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) { if (e.target === o) o.remove(); return; }
      const a = b.dataset.a; o.remove();
      if (b.dataset.gp) { g.grp = g.grp === b.dataset.gp ? null : b.dataset.gp; save(); draw(); }
      else if (a === 'copy') copy(link(g)).then(() => toast('Link copied (' + (g.lang === 'ar' ? 'العربية' : 'English') + ')'));
      else if (a === 'lang') { g.lang = g.lang === 'ar' ? 'en' : 'ar'; save(); draw(); }
      else if (a === 'sent') { g.sent = !g.sent; save(); draw(); }
      else if (a === 'del') removeGuest(g);
      else if (a === 'edit') editGuest(g);
    });
  }
  function editGuest(g) {
    const ar = document.documentElement.lang === 'ar';
    const o = sheet('<div class="lp-name">' + (ar ? 'تعديل اسم الضيف' : 'Edit guest name') + '</div><div class="field"><input id="ge-name" autocomplete="off" maxlength="200"></div><button type="button" class="btn btn-primary lp-x" data-ok>' + (ar ? 'حفظ' : 'Save') + '</button><button type="button" class="btn btn-outline lp-x" data-x>' + (ar ? 'إلغاء' : 'Cancel') + '</button>');
    const input = o.querySelector('#ge-name'); input.value = g.name;
    o.addEventListener('click', e => {
      if (e.target === o || e.target.closest('[data-x]')) return o.remove();
      if (!e.target.closest('[data-ok]')) return;
      const name = input.value.trim();
      if (!name) return input.focus();
      if (key(name) === key(g.name)) return o.remove();
      if (guests.some(x => key(x.name) === key(name))) return toast(ar ? 'الاسم موجود قبل كده' : 'Already on the list');
      const mine = replies().filter(r => guestOf(r) === g).map(r => r.id);   /* keep their replies attached */
      const at = guests.indexOf(g); if (at < 0) return o.remove();
      const renamed = Object.assign({}, g, { name });
      guests[at] = renamed; o.remove(); save(); draw();
      mine.forEach(id => setLink(id, name));
    });
  }
  function queue() {
    const list = guests.filter(g => !g.sent && inGroup(g)); if (!list.length) return;
    let n = 0; const done = [];
    const o = sheet('');
    const paint = () => {
      const g = list[n], box = o.firstChild;
      if (!g) { box.innerHTML = '<div class="lp-name">All done</div><button class="btn btn-primary lp-x" data-a="close">Close</button>'; return; }
      box.innerHTML = '<div class="q-n">' + (n + 1) + ' / ' + list.length + ' · ' + (document.documentElement.lang === 'ar' ? 'باسم ' + (who() === 'bride' ? 'العروسة' : 'العريس') : 'as ' + who()) + '</div><div class="lp-name g-name">' + esc2(g.name) + '</div><button class="q-lang" data-a="lang">' + (g.lang === 'ar' ? 'العربية' : 'English') + ' ⇄</button><div class="lp-btns"><button class="btn btn-outline" data-a="skip">Skip</button><button class="btn btn-primary" data-a="send">Send &amp; next</button></div><div class="q-foot">' + (n ? '<button data-a="back">Back</button>' : '<span></span>') + '<button data-a="close">Close</button></div>';
    };
    o.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a, g = list[n];
      if (a === 'close') return o.remove();
      if (a === 'lang') { g.lang = g.lang === 'ar' ? 'en' : 'ar'; save(); draw(); }
      else if (a === 'send') { openWa(g); g.sent = true; done[n] = true; save(); draw(); n++; }
      else if (a === 'skip') { done[n] = false; n++; }
      else if (a === 'back') { n--; if (done[n]) { list[n].sent = false; save(); draw(); } }
      paint();
    });
    paint();
  }
  $('g-queue').onclick = queue;
  const paintWho = () => document.querySelectorAll('[data-who]').forEach(b => b.classList.toggle('on', b.dataset.who === who()));
  document.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { try { localStorage.setItem('sender-' + WEDDING.slug, b.dataset.who); } catch (e) {} paintWho(); });
  paintWho();

  /* invite tab: swipe / arrows switch the design; after sending, mark the guest and offer the next one */
  const list = window.CARD_DESIGNS || [];
  $('iv-designs').innerHTML = list.map((d, k) => '<button type="button" class="iv-th' + (k ? '' : ' on') + '" data-d="' + d.id + '"><canvas></canvas>' + d.label + '</button>').join('');
  $('iv-which').textContent = list[0].label;
  document.querySelector('.iv-which').innerHTML = list.map(() => '<i></i>').join('') + '<span id="iv-which">' + list[0].label + '</span>';
  if (list.length < 2) document.querySelectorAll('.iv-arrow, .iv-which').forEach(x => x.hidden = true);
  $('lk-lang').value = WEDDING.features.languages[0];
  const designs = [...document.querySelectorAll('#iv-designs .iv-th')];
  const step = d => { const at = designs.findIndex(x => x.classList.contains('on')), to = (at + d + designs.length) % designs.length; designs[to].click();
    $('iv-which').textContent = designs[to].textContent.trim(); document.querySelectorAll('.iv-which i').forEach((x, k) => x.classList.toggle('on', k === to)); };
  document.querySelectorAll('.iv-arrow').forEach(b => b.onclick = () => step(+b.dataset.step));
  document.querySelector('.iv-which i').classList.add('on');
  let x0 = null, y0 = 0;
  $('iv-canvas').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  $('iv-canvas').addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1); });
  const fill = name => { $('iv-name').value = name; $('iv-phone').value = ''; $('iv-name').dispatchEvent(new Event('input')); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  document.addEventListener('invite-sent', e => {
    const name = e.detail.name, at = guests.findIndex(g => g.name.trim().toLowerCase() === name.toLowerCase());
    if (at >= 0) { guests[at].sent = true; save(); draw(); }
    const next = at >= 0 ? guests.slice(at + 1).concat(guests.slice(0, at)).find(g => !g.sent) : null;
    const o = sheet('<div class="lp-name g-name">' + esc2(name) + '</div><p class="iv-done">✓ <span>' + (at >= 0 ? 'Marked as sent' : 'Invitation ready') + '</span></p>'
      + (next ? '<button class="btn btn-primary lp-x" data-a="next"><span>Next</span>: <span class="g-name">' + esc2(next.name) + '</span></button>' : '<button class="btn btn-primary lp-x" data-a="new">New invitation</button>')
      + '<button class="btn btn-outline lp-x" data-a="">Close</button>');
    o.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) { if (ev.target === o) o.remove(); return; } o.remove();
      if (b.dataset.a === 'next') fill(next.name); else if (b.dataset.a === 'new') { fill(''); $('iv-name').focus(); } });
  });
  $('g-list').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.del !== undefined) return removeGuest(guests[+t.dataset.del]);
    if (t.dataset.more !== undefined) menu(guests[+t.dataset.more]);
    else if (t.dataset.wa !== undefined) { const g = guests[+t.dataset.wa]; g.sent = true; save(); draw(); asking = g; openWa(g); }
  });

  document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === b));
    $('panel-rsvp').hidden = b.dataset.tab !== 'rsvp'; $('panel-guests').hidden = b.dataset.tab !== 'guests'; $('panel-media').hidden = b.dataset.tab !== 'media'; if (window.__media) { b.dataset.tab === 'media' ? window.__media.show() : window.__media.leave(); }
    if (b.dataset.tab === 'guests') { draw(); pull(); }
  }));
  draw();
})();
