/* Guest book tab ("book"): shown only when WEDDING.features.guestbook is true. */
(function () {
  if (!WEDDING.features.guestbook) return;
  const t = (ar, en) => document.documentElement.lang === 'ar' ? ar : en;
  const tab = document.querySelector('.tab[data-tab="book"]'), panel = $('panel-book'), list = $('book-list'), badge = $('tab-book');
  let rows = null, armed = null, index = 0, shownId = null, opened = false, query = '', editing = null;
  /* images are turned into data URIs ahead of time, so saving stays inside the tap (iOS share needs that) */
  const art = {};
  const load = (key, src) => { const i = new Image(); i.onload = () => { try { const k = Math.min(1, 600 / i.width), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); art[key] = c.toDataURL('image/png'); } catch (e) {} }; i.src = src; };
  load('mono', 'monogram.png'); load('left', 'olive-left.webp'); load('right', 'olive-right.webp'); load('lily', 'lily-divider.webp');
  const img = (key, cls) => art[key] ? '<img class="' + cls + '" alt="" src="' + art[key] + '">' : '';
  const names = () => document.documentElement.lang === 'ar' && WEDDING.coupleAr ? WEDDING.coupleAr : WEDDING.couple;
  const count = n => t('عدد الرسايل: ' + n, n === 1 ? '1 message' : n + ' messages');
  const sorted = () => (rows || []).slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const pic = r => /^data:image\/(jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(r.drawing || '') ? '<img alt="" src="' + r.drawing + '">' : '';
  const page = r => (r.message ? '<p class="book-text" dir="auto">' + esc(r.message) + '</p>' : '') + pic(r)
    + '<div class="book-sign" dir="auto">— ' + esc(r.name) + '</div><small>' + esc(fmt(r.created_at)) + '</small>';
  const norm = v => String(v || '').toLowerCase().replace(/[\u064B-\u065F\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  const card = r => String(r.id) === editing
    ? '<li class="gb-card" data-row="' + esc(r.id) + '"><input class="gb-name" maxlength="60" dir="auto" value="' + esc(r.name).replace(/"/g, '&quot;') + '"><textarea class="gb-msg" maxlength="500" dir="auto" rows="4">' + esc(r.message || '') + '</textarea><div class="gb-act"><button type="button" data-ok>' + t('حفظ', 'Save') + '</button><button type="button" data-cancel>' + t('إلغاء', 'Cancel') + '</button></div></li>'
    : '<li class="gb-card" data-row="' + esc(r.id) + '"><header><b dir="auto">' + esc(r.name) + '</b><small>' + esc(fmt(r.created_at)) + '</small></header>' + (r.message ? '<p dir="auto">' + esc(r.message) + '</p>' : '') + pic(r)
      + '<div class="gb-act"><button type="button" data-edit>' + t('تعديل', 'Edit') + '</button><button type="button" class="gb-x" data-id="' + esc(r.id) + '">' + t('حذف', 'Delete') + '</button></div></li>';
  function drawList() {
    const ul = list.querySelector('.gb-list'); if (!ul) return;
    const q = norm(query), found = sorted().filter(r => norm(r.name + ' ' + (r.message || '')).includes(q));
    ul.innerHTML = found.map(card).join('') || '<li class="gb-none">' + t('مفيش رسايل بالبحث ده', 'No messages match your search') + '</li>';
    armed = null;
  }
  function draw(turn) {
    armed = null;
    const label = tab.querySelector('.tl'), name = t('الرسايل', 'Messages');
    if (label.textContent !== name) label.textContent = name;
    const all = sorted(), n = all.length;
    badge.textContent = n; badge.style.display = n ? '' : 'none';
    const same = all.findIndex(r => String(r.id) === shownId);
    if (!turn && same >= 0) index = same;
    index = Math.max(0, Math.min(index, n - 1));
    shownId = n ? String(all[index].id) : null;
    if (!opened) {
      list.innerHTML = '<button type="button" class="book book-cover" data-open dir="auto"><img alt="" src="monogram.png"><span class="c-title">' + t('دفتر الضيوف', 'Guest Book') + '</span><span class="c-names">' + esc(names()) + '</span><span>' + (rows ? count(n) : t('جاري التحميل…', 'Loading…')) + '</span><span class="c-hint">' + t('دوس علشان تفتحه', 'Tap to open') + '</span></button>';
      return;
    }
    list.innerHTML = '<h2 class="book-title">' + t('دفتر الضيوف', 'Guest Book') + '</h2>'
      + (n ? '<button type="button" class="btn btn-primary" data-save>' + t('تحميل كل الرسايل', 'Download all messages') + '</button>' : '')
      + '<div class="book" dir="ltr"><div class="leaf' + (turn ? ' turn' : '') + '">'
      + (n ? page(all[index]) : '<p class="book-text">' + (rows ? t('لسه مفيش رسايل', 'No messages yet') : t('جاري التحميل…', 'Loading…')) + '</p>')
      + '</div></div>'
      + (n ? '<div class="book-nav" dir="ltr"><button type="button" data-go="-1" aria-label="Previous"' + (index ? '' : ' disabled') + '>‹</button><span>' + (index + 1) + ' / ' + n + '</span><button type="button" data-go="1" aria-label="Next"' + (index < n - 1 ? '' : ' disabled') + '>›</button></div>' : '')
      + (n ? '<input type="search" class="gb-search" dir="auto" placeholder="' + t('دوّر باسم أو كلمة', 'Search by name or word') + '" value="' + esc(query).replace(/"/g, '&quot;') + '"><ul class="gb-list"></ul>' : '');
    drawList();
  }
  /* page turn: one leaf with a front and a blank back rotates round the spine; p = how far it has turned (0 flat, 1 gone) */
  let flip = null;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const busy = () => !!flip && flip.el.isConnected;
  function setFlip(p) {
    const f = flip, lift = Math.sin(p * Math.PI), h = f.forward ? p : 1 - p;
    f.p = p;
    f.el.style.transform = 'translateZ(' + (lift * 24) + 'px) rotateY(' + (-180 * p) + 'deg) skewY(' + (-1.6 * lift) + 'deg)';
    f.el.style.opacity = p > .72 ? Math.max(0, (1 - p) / .28) : 1;
    f.el.style.setProperty('--lift', lift);
    f.cast.style.opacity = lift;
    f.cast.style.setProperty('--edge', Math.max(8, Math.cos(p * Math.PI / 2) * 100) + '%');
    /* the book grows or shrinks with the turn when the two messages differ in length */
    f.leaf.style.height = f.el.style.height = f.cast.style.height = (f.from + (f.to - f.from) * h) + 'px';
  }
  function startFlip(step) {
    if (busy()) endFlip(!flip.drag);
    const book = list.querySelector('.book:not(.book-cover)'), all = sorted(), i = index + step;
    if (!book || i < 0 || i >= all.length) return false;
    const leaf = book.querySelector(':scope > .leaf'), forward = step > 0;
    leaf.classList.remove('turn');
    const before = leaf.innerHTML, from = leaf.offsetHeight;
    leaf.innerHTML = page(all[i]);
    const after = leaf.innerHTML, to = leaf.offsetHeight;
    if (!forward) leaf.innerHTML = before;   /* going back, the old page stays underneath until the new one lands */
    const el = document.createElement('div'), cast = document.createElement('div');
    el.className = 'flip'; cast.className = 'cast'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="leaf face">' + (forward ? before : after) + '</div><div class="face back"></div>';
    el.style.top = cast.style.top = leaf.offsetTop + 'px';
    el.style.left = cast.style.left = leaf.offsetLeft + 'px';
    el.style.width = cast.style.width = leaf.offsetWidth + 'px';
    book.append(cast, el);
    flip = { el, cast, leaf, forward, from, to, after, i, id: String(all[i].id), p: 0, raf: 0, drag: false };
    setFlip(forward ? 0 : 1);
    return true;
  }
  function endFlip(commit) {
    const f = flip; if (!f) return;
    cancelAnimationFrame(f.raf); flip = null;
    f.el.remove(); f.cast.remove(); f.leaf.style.height = '';
    if (!commit) return;
    f.leaf.innerHTML = f.after; index = f.i; shownId = f.id; armed = null;
    const nav = list.querySelector('.book-nav'), n = sorted().length;
    if (!nav) return;
    nav.querySelector('span').textContent = (index + 1) + ' / ' + n;
    nav.querySelector('[data-go="-1"]').disabled = !index;
    nav.querySelector('[data-go="1"]').disabled = index >= n - 1;
  }
  /* let go of the page: it finishes the turn (commit) or falls back */
  function settle(commit) {
    const f = flip, start = f.p, end = commit === f.forward ? 1 : 0, ms = Math.max(220, 850 * Math.abs(end - start));
    let t0 = null; f.drag = false;
    const ease = x => f.dragged ? 1 - Math.pow(1 - x, 3) : x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    const tick = now => {
      if (flip !== f || !f.el.isConnected) return;
      if (t0 === null) t0 = now;
      const x = Math.min(1, (now - t0) / ms);
      setFlip(start + (end - start) * ease(x));
      if (x < 1) f.raf = requestAnimationFrame(tick); else endFlip(commit);
    };
    f.raf = requestAnimationFrame(tick);
  }
  const go = step => {
    if (!startFlip(step)) return;
    if (still) return endFlip(true);
    settle(true);
  };
  /* one self-contained page holding every message and drawing; prints one message per page */
  async function save() {
    const css = '*{box-sizing:border-box}body{margin:0;padding:18px 14px;background:#f6efe2;color:#2b241a;font-family:Amiri,"Geeza Pro",serif;text-align:center;-webkit-print-color-adjust:exact;print-color-adjust:exact}'
      + 'main{max-width:560px;margin:auto}.cover{background:#5f202b;color:#f6e7c1;border-radius:200px 200px 18px 18px;padding:54px 24px 30px;margin-bottom:22px;box-shadow:inset 0 0 0 7px #5f202b,inset 0 0 0 8px #c9a85c}'
      + '.mono{width:96px;filter:brightness(0) invert(.9) sepia(.6)}h1{font:600 38px/1.25 "Cormorant Garamond",Amiri,serif;margin:8px 0}h2{font-size:19px;font-weight:400;margin:0;color:#d9bd7a}.lily{width:55%;max-width:240px;display:block;margin:12px auto 0}'
      + 'article{background:#fffdf8;border:1px solid #cdb272;border-radius:16px;padding:22px 20px 16px;margin-bottom:14px;break-inside:avoid;page-break-inside:avoid}'
      + '.book-text{font-size:21px;line-height:1.85;margin:0 0 12px;white-space:pre-wrap;overflow-wrap:anywhere}article img{max-width:100%;border-radius:8px}'
      + '.book-sign{font:700 22px "Cormorant Garamond",Amiri,serif;color:#6e1f2b}small{display:block;color:#7d6d48;font-size:14px}'
      + '@media print{@page{margin:10mm}body{padding:0;background:#fff}}';
    const day = WEDDING.eventDate ? new Date(WEDDING.eventDate + 'T12:00').toLocaleDateString(document.documentElement.lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    const cover = '<section class="cover">' + img('mono', 'mono') + '<h2>' + t('دفتر الضيوف', 'Guest Book') + '</h2><h1 dir="auto">' + esc(names()) + '</h1><div>' + esc(day) + '</div>' + img('lily', 'lily') + '<div>' + count(sorted().length) + '</div></section>';
    const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Guest Book</title>'
      + '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Amiri&family=Alex+Brush&family=Cormorant+Garamond:wght@600&display=swap"><style>' + css + '</style>'
      + '<main>' + cover + sorted().reverse().map(r => '<article>' + page(r) + '</article>').join('') + '</main>';
    const file = new File([html], 'guest-book-' + SLUG + '.html', { type: 'text/html' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  async function pull() {
    if (!adminPw) return;
    try { rows = await rpc('admin_list_guestbook', { p_slug: SLUG, p_password: adminPw }); if (!editing && !busy()) draw(); } catch (e) {}
  }
  document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => {
    panel.hidden = b !== tab;
    if (b === tab) { opened = false; query = ''; editing = null; draw(); pull(); }
  }));
  /* drag the page with a finger or mouse; touch-action: pan-y keeps vertical scrolling. The book captures the
     pointer because the text under the finger is replaced as soon as the page lifts. */
  let drag = null;
  list.addEventListener('pointerdown', e => {
    const book = e.isPrimary && !e.button && e.target.closest('.book:not(.book-cover)');
    drag = book ? { id: e.pointerId, book, x: e.clientX, y: e.clientY, w: book.offsetWidth, step: 0, last: 0, t: 0, v: 0 } : null;
  });
  list.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.step) {
      if (e.pointerType === 'mouse' && !e.buttons) { drag = null; return; }
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return;
      const step = dx < 0 ? 1 : -1;
      if (!startFlip(step)) { drag = null; return; }
      drag.step = step; flip.drag = flip.dragged = true;
      drag.book.setPointerCapture(e.pointerId);
    }
    if (!busy()) { drag = null; return; }
    drag.v = (dx - drag.last) / Math.max(1, e.timeStamp - drag.t); drag.last = dx; drag.t = e.timeStamp;
    const d = Math.max(0, Math.min(1, -dx * drag.step / (drag.w * 1.1)));
    setFlip(drag.step > 0 ? d : 1 - d);
  });
  const release = e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.step && busy()) {
      const d = drag.step > 0 ? flip.p : 1 - flip.p, flick = e.timeStamp - drag.t < 120 ? -drag.v * drag.step : 0;
      settle(e.type === 'pointerup' && flick > -.25 && (d > .35 || flick > .35));
    }
    drag = null;
  };
  list.addEventListener('pointerup', release);
  list.addEventListener('pointercancel', release);
  list.addEventListener('click', async e => {
    const nav = e.target.closest('[data-go]'); if (nav) return go(+nav.dataset.go);
    if (e.target.closest('[data-save]')) return save();
    if (e.target.closest('[data-open]')) { opened = true; return draw(true); }
    if (e.target.closest('[data-edit]')) { editing = e.target.closest('[data-row]').dataset.row; return drawList(); }
    if (e.target.closest('[data-cancel]')) { editing = null; return drawList(); }
    if (e.target.closest('[data-ok]')) {
      const li = e.target.closest('[data-row]'), name = li.querySelector('.gb-name').value.trim(), message = li.querySelector('.gb-msg').value.trim();
      const row = rows.find(r => String(r.id) === li.dataset.row); if (!name || (!message && !row.drawing)) return;
      try { await rpc('admin_update_guestbook', { p_slug: SLUG, p_password: adminPw, p_id: li.dataset.row, p_name: name, p_message: message }); Object.assign(row, { name, message }); editing = null; draw(); }
      catch (er) { alert(t('الحفظ ما تمش، جرّب تاني.', 'Could not save. Try again.')); }
      return;
    }
    const k = e.target.closest('[data-id]'); if (!k) return;
    if (armed !== k) { if (armed) armed.textContent = t('حذف', 'Delete'); armed = k; k.textContent = t('دوس تاني للمسح النهائي', 'Tap again to delete for good'); return; }
    k.disabled = true;
    try { await rpc('admin_delete_guestbook', { p_slug: SLUG, p_password: adminPw, p_id: k.dataset.id }); rows = rows.filter(r => String(r.id) !== k.dataset.id); draw(); }
    catch (er) { k.disabled = false; alert(t('المسح ما تمش، جرّب تاني.', 'Could not delete. Try again.')); }
  });
  list.addEventListener('input', e => { if (e.target.matches('.gb-search')) { query = e.target.value; editing = null; drawList(); } });
  new MutationObserver(pull).observe($('last-upd'), { childList: true, subtree: true, characterData: true, attributes: true });
  new MutationObserver(() => draw()).observe(document.documentElement, { attributeFilter: ['lang'] });
  draw();
})();
