document.title = 'RSVP Dashboard — ' + WEDDING.couple;
/* the couple's names are the title; long names shrink to fit, and wrap only as a last resort */
(function () {
  const els = [...document.querySelectorAll('.nm')];
  function fit(h) {
    h.style.fontSize = ''; h.style.whiteSpace = 'nowrap';
    if (!h.clientWidth) return;
    let s = parseFloat(getComputedStyle(h).fontSize);
    while (h.scrollWidth > h.clientWidth && s > 16) h.style.fontSize = --s + 'px';
    if (h.scrollWidth > h.clientWidth) h.style.whiteSpace = 'normal';
  }
  function countdown() {
    const ar = document.documentElement.lang === 'ar', el = document.getElementById('countdown');
    const [y, m, d] = String(WEDDING.eventDate || '').split('-').map(Number), now = new Date();
    const n = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
    el.hidden = n < 0;
    el.textContent = isNaN(n) ? (ar ? 'لوحة الردود' : 'RSVP Dashboard')
      : n === 0 ? (ar ? 'النهارده يومكم' : 'Today is your day')
      : n === 1 ? (ar ? 'بكرة يومكم' : 'Tomorrow is the day')
      : ar ? 'باقي ' + (n === 2 ? 'يومين' : n + (n % 100 >= 3 && n % 100 <= 10 ? ' أيام' : ' يوم')) : n + ' days to go';
  }
  new MutationObserver(countdown).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  countdown(); setInterval(countdown, 60000);
  const paint = () => els.forEach(h => { h.textContent = document.documentElement.lang === 'ar' && WEDDING.coupleAr || WEDDING.couple; fit(h); });
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  const ro = new ResizeObserver(es => es.forEach(e => fit(e.target.querySelector('.nm') || e.target)));
  ro.observe(els[0]); ro.observe(els[1].parentNode);
  paint(); if (document.fonts) document.fonts.ready.then(paint);
})();
