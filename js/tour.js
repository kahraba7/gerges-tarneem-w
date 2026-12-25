(function () {
  const $ = id => document.getElementById(id), q = s => document.querySelector(s), app = $('app'), KEY = 'tour:' + WEDDING.slug;
  const make = (tag, props) => Object.assign(document.createElement(tag), props);
  let root, hole, card, steps, i, tabBefore, sample, timer, cur;
  const tab = n => q('.tab[data-tab="' + n + '"]');
  const shown = el => !!el && el.getClientRects().length > 0;
  const PID = 'practice1';
  const reply = () => responses.find(r => r.id === PID);
  const dots = () => q('#list .del[data-id="' + PID + '"]');
  function build() {
    const ar = document.documentElement.lang === 'ar', t = (a, e) => ar ? a : e, L = WEDDING.locked || {};
    const info = (sel, h, p) => ({ sel, h, p });
    const s = [
      info('#panel-rsvp .rsvp-ring', t('أهلاً بيكم', 'Welcome'), t('هنا ملخص مين جاي ومين معتذر.', 'See who is coming and who declined.')),
      info('#add', t('سجّل رد', 'Add a reply'), t('لو حد بلّغكم بالتليفون، سجّلوه من هنا. وزرار ⋯ على أي رد للتعديل أو الحذف.', 'Record phone replies here. Use ⋯ on any reply to edit or delete it.'))
    ];
    if (shown(tab('guests')) && !L.guests) s.push(info('.tab[data-tab="guests"]', t('الضيوف', 'Guests'), t('ضيفوا المعازيم وابعتوا الدعوة والكارت على واتساب.', 'Add guests and send invitations and cards on WhatsApp.')));
    s.push(info(null, t('كده تمام', 'All set'), t('تقدروا تعيدوا الشرح من «شرح الصفحة» تحت.', 'Replay this from “Page tour” at the bottom.')));
    return s;
  }
  /* while touring, only the tour card and the current target react to the user */
  const guard = e => {
    if (!root || !e.isTrusted || card.contains(e.target)) return;
    const s = steps[i], ok = s.el ? [s.el(), ...(s.allow ? s.allow() : [])] : [];
    if (!ok.some(el => el && el.contains(e.target))) { e.preventDefault(); e.stopImmediatePropagation(); }
  };
  addEventListener('click', guard, true);
  addEventListener('submit', e => {
    if (!root || e.target.id !== 'add-form') return;
    e.preventDefault(); e.stopImmediatePropagation();
    const yes = q('#add-form .seg button.on').dataset.v === 'yes', old = reply();
    const row = { id: PID, name: $('f-name').value.trim() || 'Test', attending: yes, count: yes ? Math.max(1, +$('f-count').value || 1) : 1, guests: $('f-names').value, raw: $('f-names').value, wish: null, at: new Date().toISOString(), table: null, edited: !!old };
    responses = [row, ...responses.filter(r => r.id !== PID)]; render();
    $('overlay').classList.remove('open');
  }, true);
  function place() {
    const s = steps[i];
    if (s.fill) s.fill();
    if (s.check) s.check();
    if (s.done && s.done()) { i++; return draw(); }
    if (i === 3 && !s.filled && $('overlay').classList.contains('open')) s.filled = !!($('f-name').value = document.documentElement.lang === 'ar' ? 'محمد (تجربة)' : 'Mohamed (practice)');
    const el = s.el ? s.el() : s.sel && q(s.sel), on = shown(el);
    document.body.classList.toggle('tr-peek', !!q('.overlay.open, .langpick'));
    if (on && el !== cur) { cur = el; el.scrollIntoView({ block: 'center' }); }
    const r = on ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    Object.assign(hole.style, { left: r.left - 6 + 'px', top: r.top - 6 + 'px', width: r.width + 12 + 'px', height: r.height + 12 + 'px', borderColor: on ? '' : 'transparent', borderWidth: on ? '' : '0' });
    const low = r.top + r.height / 2 > innerHeight / 2, gap = 'calc(16px + env(safe-area-inset-top, 0px))';
    Object.assign(card.style, !on ? { top: '18vh', bottom: '' } : low ? { top: gap, bottom: '' } : { top: '', bottom: gap });
  }
  function draw() {
    const ar = document.documentElement.lang === 'ar', t = (a, e) => ar ? a : e, s = steps[i], { h, p, key } = s;
    card.dir = ar ? 'rtl' : 'ltr'; card.replaceChildren(); cur = null;
    card.style.maxHeight = key ? '80vh' : s.el ? '34vh' : '';
    const title = make('h3', { textContent: h }), text = make('p', { textContent: p }); card.append(title, text);
    const wait = !!s.done;
    const feat = key && window.__features && window.__features.F[key];
    if (feat) {   /* locked feature: its animation, what it does, and how to get it */
      const [name, points] = feat[ar ? 'ar' : 'en'];
      const art = make('div', { className: 'st', innerHTML: feat.art }); art.setAttribute('aria-hidden', 'true');
      const list = make('ul', {}); list.append(...points.map(x => make('li', { textContent: x })));
      const msg = t('مرحبًا، عايز أفتح ميزة "', 'Hi, I want to unlock "') + name + '" — ' + (WEDDING.couple || WEDDING.slug);
      title.before(art);
      card.append(list, make('p', { textContent: t('الميزة دي إضافية. لو عايزينها ابعتولي واتساب.', 'This is an extra feature. If you want it, message me on WhatsApp.') }),
        make('a', { className: 'wa', target: '_blank', rel: 'noopener', textContent: t('ابعتولي واتساب', 'Message me on WhatsApp'),
          href: 'https://wa.me/' + window.__features.PHONE + '?text=' + encodeURIComponent(msg) }));
      card.scrollTop = 0;
    }
    const nav = make('div', { className: 'nav' }), last = i === steps.length - 1;
    const next = make('button', { type: 'button', className: 'btn btn-primary', textContent: last ? t('ابدأ', 'Start') : t('التالي', 'Next'), hidden: wait });
    next.onclick = () => last ? end() : (i++, draw());
    nav.append(next);
    if (!last) nav.append(make('button', { type: 'button', className: 'btn btn-outline', textContent: t('تخطي', 'Skip'), onclick: end }));
    nav.append(make('span', { textContent: (i + 1) + ' / ' + steps.length })); card.append(nav); place();
  }
  function start() {
    if (root) return;
    tabBefore = q('.tab.active'); tab('rsvp').click(); q('#r-filters [data-f="all"]').click();
    sample = !responses.length;   /* no replies yet: show made-up ones on screen only */
    if (sample) {
      const ar = document.documentElement.lang === 'ar';
      responses = [[ar ? 'أحمد (مثال)' : 'Ahmed (example)', true, 3], [ar ? 'سارة (مثال)' : 'Sara (example)', false, 1]]
        .map(([name, attending, count], n) => ({ id: 'sample' + n, name, attending, count, guests: '', wish: null, at: new Date().toISOString(), raw: '', table: null }));
      render();
    }
    if (window.__practice) window.__practice(true);
    root = make('div', { id: 'tr' }); hole = make('div', { id: 'tr-hole' }); card = make('div', { id: 'tr-card' });
    card.setAttribute('role', 'dialog'); root.append(hole, card); document.body.append(root);
    steps = build(); i = 0; draw(); timer = setInterval(place, 150);
  }
  function end() {
    clearInterval(timer); root.remove(); root = null;
    document.querySelectorAll('.langpick, .undo').forEach(x => x.remove());
    $('overlay').classList.remove('open'); $('g-add-ov').classList.remove('open'); $('add-form').reset(); $('lk-name').value = ''; document.body.classList.remove('tr-peek');
    responses = responses.filter(r => !/^(sample|practice)/.test(r.id)); render();
    if (window.__practice) window.__practice(false);
    scrollTo(0, 0); if (tabBefore) tabBefore.click();
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
  }
  const again = make('button', { type: 'button', className: 'logout', onclick: start });
  const label = () => again.textContent = document.documentElement.lang === 'ar' ? 'شرح الصفحة' : 'Page tour';
  label(); new MutationObserver(label).observe(document.documentElement, { attributeFilter: ['lang'] });
  again.style.marginInlineEnd = '18px'; $('logout').before(again);
  const first = () => { if (app.hidden) return; if (!loaded) return void setTimeout(first, 300); let seen; try { seen = localStorage.getItem(KEY); } catch (e) {} if (!seen) setTimeout(start, 1200); };
  new MutationObserver(first).observe(app, { attributeFilter: ['hidden'] }); first();
})();
