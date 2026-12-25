/* Missing-info guard: lists unfilled config values and locks sending until they are filled. */
(function () {
  const W = window.WEDDING, F = W.features, ph = s => /\[[^\]]+\]/.test(s || ''), miss = new Map();
  const add = (ar, en) => miss.set(en, ar);
  if (!W.slug || /CHANGE-ME/.test(W.slug)) add('كود الفرح (slug)', 'wedding code (slug)');
  if (!W.url || /CHANGE-ME/.test(W.url)) add('لينك الدعوة', 'invitation link');
  if (W.couple === 'Groom & Bride') add('أسماء العروسين', 'couple names');
  if (F.guests || F.card) {
    if (W.senders.groom === 'Groom name' || W.senders.bride === 'Bride name') add('اسم المرسل', 'sender names');
    F.languages.forEach(l => { if (ph(W.message[l]('', '', ''))) add('بيانات رسالة واتساب (التاريخ / المكان)', 'WhatsApp message (date / venue)'); });
  }
  if (F.card) F.languages.forEach(l => { const c = W.card[l];
    if (Object.values(c).some(ph) || ['Groom', 'العريس'].includes(c.n1) || ['Bride', 'العروسة'].includes(c.n2)) add('بيانات الكارت', 'card details'); });
  const noDate = !W.eventDate;
  if (!miss.size && !noDate) return;
  const bar = document.createElement('div'); bar.id = 'cfg-warn'; bar.setAttribute('role', 'alert');
  /* couple sees a calm line; the details are for whoever sets the wedding up (console + data-missing) */
  bar.dataset.missing = [...miss.keys(), ...(noDate ? ['wedding date'] : [])].join(', ');
  console.warn('Setup incomplete, missing: ' + bar.dataset.missing);
  bar.hidden = !miss.size || !(F.guests || F.card);
  const paint = () => { bar.textContent = document.documentElement.lang === 'ar' ? 'الإرسال لسه بيتجهز.' : 'Sending is still being set up.'; };
  paint(); new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  document.querySelector('#app .topbar').after(bar);
  if (!miss.size) return;
  const LOCK = '#iv-wa, #iv-dl, #g-copyall, #g-queue, [data-wa], [data-a="send"], [data-a="copy"]';
  window.addEventListener('click', e => { if (e.target.closest(LOCK)) { e.preventDefault(); e.stopImmediatePropagation(); bar.scrollIntoView({ block: 'center' }); } }, true);
  document.head.insertAdjacentHTML('beforeend', '<style>:is(' + LOCK + '){opacity:.4;cursor:not-allowed}</style>');
})();
;
/* Unmatched replies notice: only for weddings with a guest list; hidden when every reply is matched. */
(function () {
  const list = document.getElementById('list'), bar = document.createElement('button');
  bar.type = 'button'; bar.id = 'unmatched'; bar.hidden = true;
  document.querySelector('#panel-rsvp .rsvp-ring').before(bar);
  const open = () => (window.__responses ? window.__responses() : []).filter(r => { const h = window.__linkInfo ? window.__linkInfo(r) : ''; return h && !h.includes('Linked to'); });
  function paint() {
    const u = open(); bar.hidden = !u.length; if (!u.length) return;
    const ar = document.documentElement.lang === 'ar', n = u.length - 1;
    bar.textContent = ar ? '«' + u[0].name + '» مين من قايمتك؟' + (n ? ' (و' + n + ' كمان)' : '') + ' دوس وحدد'
      : 'Who is “' + u[0].name + '” on your list?' + (n ? ' (+' + n + ' more)' : '') + ' Tap to choose';
  }
  bar.onclick = () => { const r = open()[0]; if (!r) return;
    const s = document.getElementById('r-search'); s.value = ''; s.dispatchEvent(new Event('input'));
    document.querySelector('#r-filters [data-f="all"]').click();
    const b = list.querySelector('[data-link="' + CSS.escape(String(r.id)) + '"]:not([data-yes])'); if (b) b.click(); };
  new MutationObserver(paint).observe(list, { childList: true });
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  paint();
})();
;
/* Visible names under the two icon buttons of the replies toolbar. */
(function () {
  const items = [['add', 'سجّل رد', 'Add reply'], ['r-more', 'المزيد', 'More']];
  function paint() {
    const ar = document.documentElement.lang === 'ar';
    items.forEach(([id, a, e]) => { const b = document.getElementById(id); b.dataset.label = ar ? a : e; b.setAttribute('aria-label', b.dataset.label); b.title = b.dataset.label; });
  }
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  paint();
})();
;
/* The queue button says how many guests are still waiting to be sent to. */
(function () {
  const btn = document.getElementById('g-queue'), sent = document.getElementById('g-sent-t');
  btn.classList.replace('btn-outline', 'btn-primary');
  function paint() {
    const m = sent.textContent.match(/(\d+)\D+(\d+)/); if (!m) return;
    const n = window.__unsent ?? m[2] - m[1], text = document.documentElement.lang === 'ar' ? 'ابعت للي لسه (' + n + ')' : 'Send to the rest (' + n + ')';
    if (btn.textContent !== text) btn.textContent = text;
  }
  const watch = new MutationObserver(paint), o = { childList: true, characterData: true, subtree: true };
  watch.observe(sent, o); watch.observe(btn, o); watch.observe(document.getElementById('fc-unsent'), o);
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  paint();
})();
;
/* First-run screens: shown only while there is nothing to show yet. */
(function () {
  const $ = id => document.getElementById(id), F = WEDDING.features, rsvp = $('panel-rsvp'), gp = $('panel-guests');
  const make = before => { const d = document.createElement('section'); d.className = 'start'; d.hidden = true; before.before(d); return d; };
  const a = make(rsvp.firstElementChild), b = make($('g-list'));
  const addGuest = () => { document.querySelector('[data-tab="guests"]').click(); $('g-open').click(); };
  function paint() {
    const ar = document.documentElement.lang === 'ar', t = (x, y) => ar ? x : y;
    const replies = (window.__responses ? window.__responses() : []).length;
    const guests = +$('tab-guests').textContent || 0, sent = +($('g-sent-t').textContent.match(/\d+/) || [0])[0];
    rsvp.classList.toggle('is-new', !replies); a.hidden = !!replies;
    gp.classList.toggle('is-new', !guests); b.hidden = !!guests;
    const head = (h, p) => '<img src="monogram.png" alt=""><h2 class="serif">' + h + '</h2><p>' + p + '</p>';
    let html;
    if (F.guests) {
      const now = !guests ? 0 : !sent ? 1 : 2;
      const steps = [[t('ضيف أسماء المعازيم', 'Add your guests'), t('اكتب اسم الضيف', 'Type the guest name')],
        [t('ابعتلهم الدعوة', 'Send the invitation'), t('كل واحد بلينك باسمه', 'Each gets a personal link')],
        [t('تابع الردود هنا', 'Watch replies arrive'), t('بتظهر لوحدها', 'They appear on their own')]];
      html = head(t('مبروك! يلا نبدأ', 'Congratulations! Let’s begin'), t('3 خطوات وكل ردودكم تبقى في مكان واحد', 'Three steps, and every reply lands here'))
        + '<ol>' + steps.map((s, i) => '<li class="' + (i < now ? 'done' : i === now ? 'now' : '') + '"><i>' + (i < now ? '✓' : i + 1) + '</i><div><b>' + s[0] + '</b><span>' + s[1] + '</span></div></li>').join('') + '</ol>'
        + (now < 2 ? '<button type="button" class="btn btn-primary" data-go="' + (now ? 'send' : 'add') + '">' + (now ? t('روح ابعت الدعوة', 'Go send invitations') : t('ضيف أول اسم', 'Add the first name')) + '</button>' : '');
    } else {
      html = head(t('مبروك! مستنيين أول رد', 'Congratulations! Waiting for the first reply'), t('ابعت لينك الدعوة، والردود هتظهر هنا', 'Share your invitation link and replies will show up here'))
        + '<button type="button" class="btn btn-primary" data-a="copy" data-go="link">' + t('انسخ لينك الدعوة', 'Copy invitation link') + '</button>';
    }
    a.innerHTML = html + '<button type="button" class="start-alt" data-go="manual">' + t('حد بلّغك بالتليفون؟ سجّل رده', 'Someone told you by phone? Add their reply') + '</button>';
    b.innerHTML = head(t('قايمة المعازيم لسه فاضية', 'Your guest list is empty'), t('ابدأ بأقرب الناس، وكمّل براحتك', 'Start with your closest people, add the rest later'));
  }
  a.addEventListener('click', e => { const x = e.target.closest('[data-go]'); if (!x) return;
    if (x.dataset.go === 'add') addGuest();
    else if (x.dataset.go === 'send') document.querySelector('[data-tab="guests"]').click();
    else if (x.dataset.go === 'manual') $('add').click();
    else navigator.clipboard.writeText(WEDDING.url).then(() => { x.textContent = document.documentElement.lang === 'ar' ? 'اتنسخ ✓' : 'Copied ✓'; }); });
  const w = new MutationObserver(paint), o = { childList: true, characterData: true, subtree: true };
  ['list', 'tab-guests', 'g-sent-t'].forEach(id => w.observe($(id), o));
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  paint();
})();
;
/* compact guests header: one summary line, sender as a changeable sentence */
(function () {
  const $ = id => document.getElementById(id);
  function paint() {
    const ar = document.documentElement.lang === 'ar';
    const on = document.querySelector('#g-who [data-who].on'), bride = on && on.dataset.who === 'bride';
    $('who-t').textContent = ar ? 'بتبعت باسم ' + (bride ? 'العروسة' : 'العريس') : 'Sending as ' + (bride ? 'bride' : 'groom');
    $('who-ch').textContent = ar ? 'تغيير' : 'Change';
    const s = ($('g-sent-t').textContent.match(/\d+/g) || []), r = parseInt($('g-prog-t').textContent, 10) || 0;
    $('g-sum').textContent = s.length < 2 ? '' : ar ? 'اتبعت ' + s[0] + ' من ' + s[1] + ' · ردوا ' + r : 'Sent ' + s[0] + ' of ' + s[1] + ' · Replied ' + r;
  }
  $('who-ch').onclick = () => { $('g-who').hidden = !$('g-who').hidden; };
  document.querySelectorAll('#g-who [data-who]').forEach(b => b.addEventListener('click', () => { $('g-who').hidden = true; paint(); }));
  const o = new MutationObserver(paint);
  [$('g-sent-t'), $('g-prog-t')].forEach(n => o.observe(n, { childList: true, characterData: true, subtree: true }));
  o.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  paint();
})();
;
/* card lives inside Guests: opened from a guest's menu, or for any other name */
(function () {
  const F = window.WEDDING.features; if (!F.guests || !F.card) return;
  const $ = id => document.getElementById(id), tab = n => document.querySelector('.tab[data-tab="' + n + '"]');
    dispatchEvent(new Event('resize'));
  const link = document.createElement('p'); link.className = 'who-line'; link.id = 'g-othercard'; link.innerHTML = '<button type="button"></button>';
  $('g-copyall').parentNode.after(link);
  const back = document.createElement('p'); back.className = 'who-line'; back.innerHTML = '<button type="button"></button>';
  $('panel-invite').prepend(back);
  const paint = () => { const ar = document.documentElement.lang === 'ar';
    link.firstChild.textContent = ar ? 'كارت لاسم تاني' : 'Card for another name';
    back.firstChild.textContent = ar ? 'رجوع للضيوف' : 'Back to guests'; };
  paint(); new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  function open(name) {
    tab('invite').click();
        $('iv-name').value = name; $('iv-phone').value = ''; $('iv-name').dispatchEvent(new Event('input'));
    window.scrollTo(0, 0);
  }
  link.onclick = () => open('');
  back.onclick = () => tab('guests').click();
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a="card"]'); if (!b) return;
    const box = b.closest('.g-menu').parentNode, name = box.querySelector('.g-name').textContent;
    setTimeout(() => open(name), 50);
  });
})();
;
/* short head-count message for the venue: no guest names */
document.addEventListener('click', e => {
  if (!e.target.closest('[data-do="summary"]')) return;
  const W = window.WEDDING, ar = document.documentElement.lang === 'ar', rs = window.__responses ? window.__responses() : [];
  const people = rs.filter(r => r.attending).reduce((a, r) => a + r.count, 0);
  const wait = W.features.guests ? window.__pending || 0 : 0;
  const lines = [(ar && W.coupleAr) || W.couple];
  if (W.eventDate) lines.push((ar ? 'تاريخ الفرح: ' : 'Date: ') + new Date(W.eventDate + 'T12:00').toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }));
  lines.push((ar ? 'عدد الأفراد المؤكدين: ' : 'Confirmed people: ') + people);
  if (wait) lines.push((ar ? 'دعوات لسه من غير رد: ' : 'Invitations without a reply: ') + wait);
  const text = lines.join('\n');
  const done = ok => { const t = document.createElement('div'); t.textContent = ok ? (ar ? 'الملخص اتنسخ ✓' : 'Summary copied ✓') : text;
    t.style.cssText = 'position:fixed;left:16px;right:16px;bottom:24px;z-index:99;padding:12px;border-radius:14px;text-align:center;white-space:pre-line;background:var(--card);border:1px solid var(--line)';
    document.body.append(t); setTimeout(() => t.remove(), ok ? 2500 : 12000); };
  navigator.clipboard ? navigator.clipboard.writeText(text).then(() => done(true), () => done(false)) : done(false);
});
;
(function () {
  const $ = id => document.getElementById(id), tools = document.querySelector('#panel-guests .gtools'), add = $('g-open');
  const more = document.createElement('button'); more.type = 'button'; more.id = 'g-more'; more.textContent = '⋯';
  add.textContent = '+'; tools.append(more, add);
  const t = (en, ar) => document.documentElement.lang === 'ar' ? ar : en;
  const names = () => { more.setAttribute('aria-label', t('More options', 'خيارات أكتر')); add.setAttribute('aria-label', t('Add guest', 'إضافة ضيف')); };
  names(); new MutationObserver(names).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  /* the total is only worth a line when the list is narrowed */
  const count = $('g-count'), check = () => count.classList.toggle('show', /\//.test(count.textContent));
  new MutationObserver(check).observe(count, { childList: true, characterData: true, subtree: true }); check();
  more.onclick = () => {
    const bride = !!document.querySelector('#g-who [data-who="bride"].on');
    const chip = (w, on, label) => '<button type="button" class="gp' + (on ? ' on' : '') + '" data-w="' + w + '" aria-pressed="' + on + '">' + label + '</button>';
    const o = document.createElement('div'); o.className = 'langpick';
    o.innerHTML = '<div class="lp-sheet"><div class="q-n" style="margin-bottom:8px">' + t('Messages are signed by', 'الرسالة بتتبعت باسم') + '</div><div class="gp-wrap">'
      + chip('groom', !bride, t('Groom', 'العريس')) + chip('bride', bride, t('Bride', 'العروسة')) + '</div><div class="g-menu">'
      + '<button type="button" data-do2="copy">' + t('Copy names and links', 'نسخ الأسامي واللينكات') + '</button>'
      + ($('g-othercard') ? '<button type="button" data-do2="card">' + t('Card for another name', 'كارت لاسم تاني') + '</button>' : '')
      + '</div><button type="button" class="btn btn-outline lp-x">' + t('Close', 'إغلاق') + '</button></div>';
    o.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) { if (e.target === o) o.remove(); return; }
      o.remove();
      if (b.dataset.w) document.querySelector('#g-who [data-who="' + b.dataset.w + '"]').click();
      else if (b.dataset.do2 === 'card') $('g-othercard').firstChild.click();
      else if (b.dataset.do2 === 'copy') { $('g-copyall').click(); if ($('cfg-warn') && !$('cfg-warn').hidden) return; const d = document.createElement('div'); d.className = 'toast'; d.textContent = t('Copied', 'اتنسخ'); document.body.appendChild(d); setTimeout(() => d.remove(), 1800); }
    });
    document.body.appendChild(o);
  };
})();
;
(function () {
  const $ = id => document.getElementById(id), hidden = $('f-names'), box = document.createElement('div');
  box.id = 'f-names-list'; hidden.after(box);
  let names = [];
  const extra = () => Math.max(0, Math.min(10, +$('f-count').value || 1) - 1);
  const save = () => { hidden.value = [...box.children].map(i => i.value.trim()).filter(Boolean).join(document.documentElement.lang === 'ar' ? '، ' : ', '); };
  function draw(n) {
    const ar = document.documentElement.lang === 'ar';
    box.replaceChildren(...Array.from({ length: n }, (_, i) => {
      const f = document.createElement('input');
      f.value = names[i] || ''; f.autocomplete = 'off'; f.dir = 'auto';
      f.placeholder = ar ? 'اسم المرافق ' + (i + 1) + ' (اختياري)' : 'Guest ' + (i + 1) + ' name (optional)';
      f.setAttribute('aria-label', f.placeholder);
      f.oninput = () => { names[i] = f.value; save(); };
      return f;
    }));
    $('f-names-wrap').classList.toggle('no-extra', !n);
  }
  const recount = () => { draw(extra()); save(); };
  ['f-minus', 'f-plus'].forEach(id => $(id).addEventListener('click', () => setTimeout(recount)));
  $('f-count').addEventListener('input', recount);
  new MutationObserver(() => {
    if (!$('overlay').classList.contains('open')) return;
    names = hidden.value.split(/[,،\n]+/).map(s => s.trim()).filter(Boolean);
    draw(Math.max(extra(), names.length));   /* never hide names that are already saved */
  }).observe($('overlay'), { attributes: true, attributeFilter: ['class'] });
})();
