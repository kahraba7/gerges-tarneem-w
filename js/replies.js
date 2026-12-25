  /* ── Lovelink backend (Supabase) ── */
  const SUPABASE_URL = 'https://bxqciznzcftrixpjfggu.supabase.co';
  const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ4cWNpem56Y2Z0cml4cGpmZ2d1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc3ODQxMjMsImV4cCI6MjEwMzM2MDEyM30.4d6QtEQSSGbCVElE0oQyctQXJKUV3LwUrm_CWp0_oI8';
  const SLUG = WEDDING.slug;

  let adminPw = '';          // kept in memory only
  let loaded = false, fresh = new Set(), skipToast = false;
  let responses = []; window.__responses = () => responses;

  const IC = { x: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>', check: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>', play: '<svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><path d="M8 5.5v13l10.5-6.5z"/></svg>' };
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const fmt = iso => { const d = new Date(iso); const p = n => String(n).padStart(2,'0');
    return `${d.getDate()} ${MON[d.getMonth()]} · ${p(d.getHours())}:${p(d.getMinutes())}`; };

  async function rpc(fn, args, keepalive) {
    const res = await fetch(SUPABASE_URL + '/rest/v1/rpc/' + fn, {
      method: 'POST', keepalive: !!keepalive,
      headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + SUPABASE_KEY },
      body: JSON.stringify(args)
    });
    let data = null; try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      const err = new Error((data && data.message) || ('HTTP ' + res.status));
      err.badPassword = /invalid password/i.test(err.message);
      throw err;
    }
    return data;
  }

  function parseWish(m) { if (!m || !m.startsWith('~w')) return null; try { return JSON.parse(m.slice(2)); } catch (e) { return null; } }
  function drawWish(cv, d) {
    const x = cv.getContext('2d'), C = ['#E6C98A', '#F9F5EE', '#E89AA6']; x.lineCap = x.lineJoin = 'round'; x.lineWidth = 2.6;
    d.forEach(s => { x.strokeStyle = x.fillStyle = C[s[0]] || C[0]; let px = 0, py = 0; x.beginPath();
      for (let i = 1; i < s.length; i += 2) { px += s[i]; py += s[i + 1]; i === 1 ? x.moveTo(px, py) : x.lineTo(px, py); }
      if (s.length <= 3) { x.beginPath(); x.arc(px, py, 1.6, 0, 6.3); x.fill(); } else x.stroke(); });
  }
  const norm = r => ({ id: r.id, name: r.guest_name, count: r.guest_count || 1, guests: (r.message && r.message.startsWith('~w')) ? '' : (r.message || ''), wish: parseWish(r.message),
                       attending: !!r.attending, at: r.created_at, raw: r.message, table: r.table_number });

  const pendingDel = new Map();   // id → send the delete now
  async function load() {
    const rows = await rpc('get_rsvps_for_admin', { p_slug: SLUG, p_password: adminPw });
    const prev = new Set(responses.map(r => r.id)), first = !loaded;
    responses = rows.map(norm).filter(r => !pendingDel.has(r.id)); loaded = true;
    fresh = first ? new Set() : new Set(responses.filter(r => !prev.has(r.id)).map(r => r.id));
    render(); if (window.__pullGuests) window.__pullGuests();
    const u = $('last-upd'); u.hidden = false; u.lastChild.textContent = 'Updated ' + new Date().toTimeString().slice(0, 5);
    if (fresh.size && !skipToast) showToast(fresh.size + (fresh.size > 1 ? ' new responses' : ' new response') + '');
    skipToast = false;
  }

  let lastPeople = 0;
  function peopleLabel(n) {
    if (n !== undefined) lastPeople = n; n = lastPeople;
    const ar = document.documentElement.lang === 'ar', many = !!WEDDING.features.companions;
    $('st-guests-l').textContent = !many ? (ar ? 'جايين' : 'coming')
      : ar ? (n === 2 ? 'فردين هيحضروا' : n % 100 >= 3 && n % 100 <= 10 ? 'أفراد هيحضروا' : 'فرد هيحضر')
      : n === 1 ? 'person attending' : 'people attending';
    const total = responses.length;
    $('rep-t').textContent = (ar ? 'الردود: ' : 'Replies: ') + total;
    $('rep-s').textContent = many ? (ar ? 'الرد الواحد ممكن يكون عن أكتر من فرد' : 'One reply can cover several people') : '';
  }
  new MutationObserver(() => peopleLabel()).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  peopleLabel(0);

  /* badge = replies not seen yet on this phone */
  const SEEN = 'll-seen-' + WEDDING.slug;
  const seen = () => { try { return new Set(JSON.parse(localStorage.getItem(SEEN)) || []); } catch (e) { return new Set(); } };
  function paintNew() {
    const s = seen(), n = responses.filter(r => !s.has(String(r.id))).length;
    $('tab-count').textContent = n; $('tab-count').style.display = n ? '' : 'none';
  }
  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => {
    try { localStorage.setItem(SEEN, JSON.stringify(responses.map(r => String(r.id)))); } catch (e) {}
    paintNew();
  }));

  
  /* repeated replies: the owner chooses what stays. "Keep all" is remembered on this device. */
  const dupStore = () => 'dups:' + SLUG;
  const dupKept = () => { try { return JSON.parse(localStorage.getItem(dupStore())) || []; } catch (e) { return []; } };
  function dupGroups() {
    const key = window.__dupKey || (r => r.name.trim().toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' '));
    const m = new Map(), kept = dupKept();
    responses.forEach(r => { const k = key(r); m.set(k, (m.get(k) || []).concat(r)); });
    return [...m.values()].filter(g => g.length > 1 && !kept.includes(g.map(r => r.id).sort().join()));
  }
  const dupT = (ar, en) => document.documentElement.lang === 'ar' ? ar : en;
  function paintDups() {
    let b = $('dup-bar');
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'dup-bar'; b.className = 'btn btn-outline'; b.style.cssText = 'display:block;width:calc(100% - 40px);margin:10px 20px;height:auto;padding:12px;white-space:normal'; b.onclick = openDup; $('list').before(b); }
    const g = dupGroups(); b.style.display = g.length ? 'block' : 'none'; if (!g.length) return;
    b.textContent = dupT('⚠️ ' + g[0][0].name + ' رد أكتر من مرة، اختار' + (g.length > 1 ? ' (و' + (g.length - 1) + ' كمان)' : ''), '⚠️ ' + g[0][0].name + ' replied more than once. Choose' + (g.length > 1 ? ' (+' + (g.length - 1) + ')' : ''));
  }
  function openDup() {
    const g = dupGroups()[0]; if (!g) return;
    const list = g.slice().sort((a, b) => new Date(b.at) - new Date(a.at)), o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center';
    o.innerHTML = '<div role="dialog" aria-modal="true" style="background:var(--bg,#faf4e9);width:100%;max-width:480px;max-height:85vh;overflow:auto;border-radius:22px 22px 0 0;padding:20px;text-align:center">'
      + '<h3 class="g-name">' + esc(list[0].name) + '</h3><p>' + dupT('الردود دي كلها محسوبة دلوقتي. تخلي أنهي؟', 'All of these are counted now. Which one stays?') + '</p>'
      + list.map((r, i) => '<div style="border:1px solid rgba(138,109,41,.3);border-radius:14px;padding:12px;margin:10px 0"><b class="g-name">' + esc(r.name) + '</b><div>' + (r.attending ? dupT('حاضر · العدد ' + r.count, 'Attending · ' + r.count) : dupT('معتذر', 'Declined')) + (i ? '' : dupT(' · الأحدث', ' · Latest')) + '</div><small dir="auto" style="display:block">' + esc(fmt(r.at)) + (r.guests ? ' · ' + esc(r.guests) : '') + (r.wish ? dupT(' · فيه تهنئة', ' · has a wish') : '') + '</small><button type="button" class="btn btn-outline" data-keep="' + esc(r.id) + '" style="width:100%;margin-top:8px">' + dupT('خلّي ده وامسح الباقي', 'Keep this, delete the rest') + '</button></div>').join('')
      + '<button type="button" class="btn btn-primary" data-all style="width:100%">' + dupT('خلّي الكل', 'Keep all') + '</button><button type="button" class="btn btn-outline" data-x style="width:100%;margin-top:8px">' + dupT('بعدين', 'Later') + '</button></div>';
    let armed = null;
    o.onclick = async e => {
      if (e.target === o || e.target.closest('[data-x]')) return o.remove();
      if (e.target.closest('[data-all]')) { try { localStorage.setItem(dupStore(), JSON.stringify(dupKept().concat(g.map(r => r.id).sort().join()))); } catch (er) {} o.remove(); return paintDups(); }
      const k = e.target.closest('[data-keep]'); if (!k) return;
      if (armed !== k) { armed = k; k.textContent = dupT('دوس تاني للمسح النهائي', 'Tap again to delete for good'); return; }
      k.disabled = true;
      try {
        for (const r of g.filter(r => String(r.id) !== k.dataset.keep)) await rpc('admin_delete_rsvp', { p_slug: SLUG, p_password: adminPw, p_rsvp_id: r.id }, true);
        o.remove(); await load();
      } catch (er) { o.remove(); alert(dupT('المسح ما تمش، جرّب تاني.', 'Could not delete. Try again.')); try { await load(); } catch (x) {} }
    };
    document.body.appendChild(o);
  }
  new MutationObserver(() => paintDups()).observe(document.documentElement, { attributeFilter: ['lang'] });

  function render() {
    const yes = responses.filter(r => r.attending);
    const people = yes.reduce((a, r) => a + r.count, 0);
    countTo($('st-guests'), people); peopleLabel(people);
    countTo($('st-yes'), yes.length); countTo($('st-no'), responses.length - yes.length);
    paintNew(); paintDups();
    $('rc-all').textContent = responses.length; $('rc-yes').textContent = yes.length; $('rc-no').textContent = responses.length - yes.length;
    const q = ($('r-search').value || '').trim().toLowerCase();
    const view = responses.filter(r => (rFilter === 'all' || (rFilter === 'yes') === r.attending) && (!q || (r.name + ' ' + r.guests).toLowerCase().includes(q)));
    $('count-row').textContent = 'Responses ' + (view.length !== responses.length ? view.length + ' / ' : '') + responses.length;
    $('list').innerHTML = view.length ? view.map((r, i) => `
      <article class="item ${r.attending ? 'yes' : 'no'}${fresh.has(r.id) ? ' fresh' : ''}" style="animation-delay:${Math.min(i,8)*40}ms">
        <div class="item-head">
          <div class="item-main">
            <div class="item-name">${esc(r.name)}</div>
            <div class="item-meta"><span class="item-status">${r.attending ? 'Attending' : 'Declined'}</span>${r.attending ? `<span class="item-n">${r.count === 1 ? '1 person' : r.count + ' people'}</span>` : ''}<span class="when" title="${fmt(r.at)}">${ago(r.at)}</span></div>
          </div>
          <button class="del" data-id="${esc(r.id)}" aria-label="More">⋯</button>
        </div>
        ${(r.wish && (r.wish.t || (r.wish.d && r.wish.d.length))) ? `<div class="item-split">
          ${r.wish.t ? `<div class="item-wish" dir="auto">&ldquo;${esc(r.wish.t)}&rdquo;</div>` : ''}
          ${r.wish.d && r.wish.d.length ? `<canvas class="item-draw" data-i="${i}" width="300" height="160"></canvas>` : ''}
        </div>` : ''}
        ${r.attending && r.guests ? `<div class="item-guests">Guests: ${esc(r.guests)}</div>` : ''}
        ${window.__linkInfo ? window.__linkInfo(r) : ''}
      </article>`).join('') : `<p class="empty">${responses.length ? 'No matches' : 'No responses yet'}</p>`;
    $('list').querySelectorAll('.item-draw').forEach(cv => drawWish(cv, view[+cv.dataset.i].wish.d));
    if (window.__drawGuests) window.__drawGuests();
  }

  function toLogin() { flushDel(); if (window.__clearGuests) window.__clearGuests(); adminPw = ''; responses = []; loaded = false; $('app').hidden = true; $('pin').value = ''; $('pin').classList.remove('ok'); $('login').classList.remove('hidden'); }
  const failPin = () => { const i = $('pin'); i.classList.remove('err'); void i.offsetWidth; i.classList.add('err'); i.value = ''; };
  $('pin').addEventListener('input', () => { $('pin').value = $('pin').value.replace(/[٠-٩۰-۹]/g, d => d.charCodeAt(0) & 15);   /* Arabic digits work too */
    $('pin').classList.remove('err'); $('pin-err').hidden = true;
    const f = $('login-form'); if ($('pin').value.length === 4 && !f.querySelector('button').disabled) f.requestSubmit(); });

  /* login */
  const REM = 'll-remember-' + SLUG;
  const store = {
    get: () => { try { return JSON.parse(localStorage.getItem(REM)); } catch (e) { return null; } },
    set: v => { try { localStorage.setItem(REM, JSON.stringify(v)); } catch (e) {} },
    clear: () => { try { localStorage.removeItem(REM); } catch (e) {} }
  };
  let auto = false;
  $('login-form').addEventListener('submit', async e => {
    e.preventDefault();
    const pw = $('pin').value.trim(); if (!pw) return;
    const btn = e.target.querySelector('button'); btn.disabled = true;
    try {
      adminPw = pw; btn.classList.add('loading'); await load(); $('pin').classList.add('ok');
      if (!auto && $('remember').checked) store.set({ pw, until: Date.now() + 30 * 864e5 });
      $('login').classList.add('hidden'); $('app').hidden = false;
    } catch (err) {
      adminPw = ''; failPin(); $('pin-err').hidden = !err.badPassword; if (err.badPassword) store.clear();
      if (!err.badPassword) alert('Could not connect. Check your internet and try again.');
    } finally { btn.disabled = false; btn.classList.remove('loading'); auto = false; }
  });
  $('logout').onclick = () => { store.clear(); $('remember').checked = false; toLogin(); };
  addEventListener('load', () => {
    const r = store.get(); if (!r) return;
    if (!(r.until > Date.now())) return store.clear();
    auto = true; $('pin').value = r.pw; $('login-form').requestSubmit();
  });

  /* actions */
  $('refresh').onclick = async () => {
    const b = $('refresh'); b.disabled = true;
    b.classList.add('loading'); try { await load(); showToast('Up to date'); } catch (e) { alert('Could not refresh.'); } finally { b.disabled = false; b.classList.remove('loading'); }
  };
  /* ⋯ → Delete → 6 seconds to undo, then it is really deleted */
  const disarm = keep => document.querySelectorAll('.del.armed').forEach(b => { if (b !== keep) { b.classList.remove('armed'); b.textContent = '⋯'; } });
  document.addEventListener('click', e => disarm(e.target.closest('.del')));
  $('list').addEventListener('click', e => {
    const b = e.target.closest('.del'); if (!b) return;
    if (!b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = document.documentElement.lang === 'ar' ? 'حذف' : 'Delete'; return; }
    const at = responses.findIndex(r => r.id === b.dataset.id); if (at < 0) return;
    const [row] = responses.splice(at, 1), pw = adminPw, bar = document.createElement('div');
    bar.className = 'undo';
    bar.innerHTML = '<span><b class="g-name">' + esc(row.name) + '</b> <span>removed</span></span><button type="button">Undo</button>';
    const restore = () => { responses.splice(Math.min(at, responses.length), 0, row); render(); };
    const done = () => { clearTimeout(timer); pendingDel.delete(row.id); bar.remove(); };
    const send = async () => {
      clearTimeout(timer); bar.remove();
      if (/^(sample|practice)/.test(row.id)) return void pendingDel.delete(row.id);
      try { await rpc('admin_delete_rsvp', { p_slug: SLUG, p_password: pw, p_rsvp_id: row.id }, true); pendingDel.delete(row.id); }
      catch (err) { pendingDel.delete(row.id); if (adminPw) { restore(); alert('Could not delete.'); } }
    };
    const timer = setTimeout(send, 6000);
    pendingDel.set(row.id, send);
    bar.querySelector('button').onclick = () => { done(); restore(); };
    document.querySelectorAll('.undo').forEach(x => x.remove());
    document.body.appendChild(bar); render();
  });
  const flushDel = () => pendingDel.forEach(send => send());
  addEventListener('pagehide', flushDel);

  /* add manually */
  let attending = true;
  const open = v => $('overlay').classList.toggle('open', v);
  const head = document.querySelector('#add-form h2, #add-form h3'); let editing = null, headText = '';
  const setHead = t => { if (!head) return; if (t) { headText = headText || head.textContent; head.textContent = t; } else if (headText) head.textContent = headText; };
  function editReply(r) {
    const ar = document.documentElement.lang === 'ar';
    $('add-form').reset(); editing = r; setHead(ar ? 'تعديل الرد' : 'Edit reply');
    $('f-name').value = r.name; setAtt(r.attending); $('f-count').value = r.count; $('f-names').value = r.guests;
    if (r.wish) $('f-names-wrap').style.display = 'none';   /* a guest's wish stays as they wrote it */
    open(true); $('overlay').scrollTop = 0;
  }
  $('list').addEventListener('click', e => {
    const b = e.target.closest('.del'); if (!b || b.classList.contains('armed')) return;
    e.stopPropagation();
    const r = responses.find(x => String(x.id) === b.dataset.id); if (!r) return;
    const ar = document.documentElement.lang === 'ar', o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center';
    o.innerHTML = '<div role="dialog" aria-modal="true" style="background:var(--bg,#faf4e9);width:100%;max-width:480px;border-radius:22px 22px 0 0;padding:20px 20px calc(20px + env(safe-area-inset-bottom));display:grid;gap:10px;text-align:center">'
      + '<b class="g-name">' + esc(r.name) + '</b><button type="button" class="btn btn-primary" data-k="edit">' + (ar ? 'تعديل' : 'Edit') + '</button>'
      + '<button type="button" class="btn btn-outline" data-k="del" style="color:#b4584a">' + (ar ? 'حذف' : 'Delete') + '</button>'
      + '<button type="button" class="btn btn-outline" data-k="x">' + (ar ? 'إلغاء' : 'Cancel') + '</button></div>';
    o.onclick = ev => {
      const k = ev.target.closest('[data-k]'); if (!k && ev.target !== o) return;
      ev.stopPropagation(); o.remove();
      if (k && k.dataset.k === 'edit') editReply(r);
      if (k && k.dataset.k === 'del') { b.classList.add('armed'); b.click(); }
    };
    document.body.appendChild(o);
  }, true);
  $('add').onclick = () => { editing = null; setHead(); $('add-form').reset(); setAtt(true); open(true); $('overlay').scrollTop = 0; if (!matchMedia('(pointer: coarse)').matches) $('f-name').focus(); };
  $('cancel').onclick = () => open(false);
  $('overlay').addEventListener('click', e => { if (e.target === $('overlay')) open(false); });
  function setAtt(v) {
    attending = v;
    document.querySelectorAll('#add-form .seg button').forEach(b => b.classList.toggle('on', (b.dataset.v === 'yes') === v));
    $('f-count-wrap').style.display = $('f-names-wrap').style.display = v ? '' : 'none';
  }
  document.querySelectorAll('#add-form .seg button').forEach(b => b.onclick = () => setAtt(b.dataset.v === 'yes'));
  $('add-form').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      await rpc(editing ? 'admin_update_rsvp' : 'admin_add_rsvp', {
        ...(editing ? { p_rsvp_id: editing.id } : {}),
        p_slug: SLUG, p_password: adminPw, p_guest_name: $('f-name').value.trim(),
        p_attending: attending,
        p_guest_count: attending ? Math.max(1, +$('f-count').value || 1) : 1,
        p_message: editing && (editing.wish || (!attending && !editing.attending)) ? editing.raw : attending ? ($('f-names').value.trim() || null) : null,
        p_table_number: editing ? editing.table : null
      });
      open(false); skipToast = true; await load(); showToast('Saved');
    } catch (err) { alert('Could not save.'); } finally { btn.disabled = false; }
  });
