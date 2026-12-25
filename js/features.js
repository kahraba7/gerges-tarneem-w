(function () {
  const F = WEDDING.features, hide = [];
  if (!(WEDDING.locked||{}).guests && !F.guests) hide.push('.tab[data-tab="guests"]');
  if (!(WEDDING.locked||{}).card && !F.card) hide.push('.tab[data-tab="invite"]');
  if (!(WEDDING.locked||{}).media && !WEDDING.mediaApi) hide.push('.tab[data-tab="media"]');
  if (!F.guestbook) hide.push('.tab[data-tab="book"]');
  if (!F.guestbook && !F.guests && !F.card && !WEDDING.mediaApi && !Object.values(WEDDING.locked||{}).some(Boolean)) hide.push('#tabs');   // a single tab needs no tab bar
  if (!F.wishes) hide.push('.item-split');
  if (!F.companions) hide.push('#f-count-wrap', '#f-names-wrap', '.item-n', '.item-guests');
  if (F.languages.length < 2) hide.push('.field:has(#iv-lang)', '.field:has(#lk-lang)', '[data-a="lang"]', '[data-l="' + (F.languages[0] === 'ar' ? 'en' : 'ar') + '"]');
  if (hide.length) document.head.insertAdjacentHTML('beforeend', '<style>' + hide.join(',') + '{display:none!important}</style>');
  if (WEDDING.accent) document.documentElement.style.setProperty('--gold', WEDDING.accent);
})();
