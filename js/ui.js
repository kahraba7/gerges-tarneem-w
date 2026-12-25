document.querySelectorAll('.tab').forEach(function (b) { b.addEventListener('click', function () {
  document.getElementById('panel-invite').hidden = b.dataset.tab !== 'invite';
  if (b.dataset.tab === 'invite' && window.__invite) window.__invite.show();
}); });
;
/* ══ POLISH HELPERS ══ */
let rFilter = 'all';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function showToast(t, bad) { const d = document.createElement('div'); d.className = 'toast' + (bad ? ' bad' : ''); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2200); }
window.alert = m => showToast(m, true);
function askConfirm(title, sub) { return new Promise(res => {
  const o = document.createElement('div'); o.className = 'langpick';
  o.innerHTML = '<div class="lp-sheet"><div class="lp-name">' + esc(title) + '</div><p class="iv-hint" style="text-align:center;margin:-8px 0 18px">' + esc(sub || '') + '</p><div class="lp-btns"><button class="btn btn-outline" data-y="0">Cancel</button><button class="btn btn-primary" data-y="1">Delete</button></div></div>';
  const done = v => { o.remove(); res(v); };
  o.addEventListener('click', e => { const b = e.target.closest('button'); if (b) done(b.dataset.y === '1'); else if (e.target === o) done(false); });
  document.body.appendChild(o); }); }
function countTo(el, n) { const from = +el._v || 0; el._v = n; if (reduce || from === n) { el.textContent = n; return; }
  const t0 = performance.now(); (function step(t) { const k = Math.min(1, (t - t0) / 600); el.textContent = Math.round(from + (n - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); })(t0); }
function ago(iso) { const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 60) return 'Just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; if (s < 172800) return 'Yesterday'; return fmt(iso); }

$('r-search').addEventListener('input', () => render());
$('r-more').onclick = () => {
  const o = document.createElement('div'); o.className = 'langpick';
  o.innerHTML = '<div class="lp-sheet"><div class="g-menu"><button type="button" data-do="refresh">Refresh</button><button type="button" data-do="r-csv">Excel sheet</button><button type="button" data-do="r-doc">Word file</button><button type="button" data-do="summary">' + (document.documentElement.lang === 'ar' ? 'انسخ ملخص للقاعة' : 'Copy venue summary') + '</button></div><button type="button" class="btn btn-outline lp-x">Cancel</button></div>';
  o.addEventListener('click', e => { const b = e.target.closest('button'); if (!b && e.target !== o) return; o.remove(); if (b && b.dataset.do) $(b.dataset.do).click(); });
  document.body.appendChild(o);
};
$('r-filters').addEventListener('click', e => { const b = e.target.closest('.gf'); if (!b) return; rFilter = b.dataset.f;
  document.querySelectorAll('#r-filters .gf').forEach(x => x.classList.toggle('on', x === b)); render(); });
$('r-csv').onclick = () => {
  const o = document.createElement('div'); o.className = 'langpick';
  o.innerHTML = '<div class="lp-sheet"><div class="lp-name">Excel sheet</div><div class="g-menu"><button type="button" data-x="yes">Attending only</button><button type="button" data-x="all">Attending and declined</button></div><button type="button" class="btn btn-outline lp-x">Cancel</button></div>';
  o.addEventListener('click', e => { const b = e.target.closest('button'); if (!b && e.target !== o) return; o.remove(); if (b && b.dataset.x) exportXlsx(b.dataset.x === 'all').catch(() => showToast('Could not create the file. Check your internet.')); });
  document.body.appendChild(o);
};
const loadExcel = () => window.ExcelJS ? Promise.resolve() : new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js';
  s.onload = ok; s.onerror = () => { s.remove(); no(); }; document.head.appendChild(s);
});
async function exportXlsx(withDeclined) {
  await loadExcel();
  const ar = document.documentElement.lang === 'ar', many = !!WEDDING.features.companions, t = (a, e) => ar ? a : e;
  /* attending first, then declined, each by name */
  const list = responses.filter(r => withDeclined || r.attending).sort((a, b) => (b.attending - a.attending) || a.name.localeCompare(b.name, 'ar'));
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(t('الحضور', 'Guests'), { views: [{ state: 'frozen', ySplit: 4, rightToLeft: ar }],
    pageSetup: { paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true, printTitlesRow: '4:4' } });
  ws.columns = [6, 30, 14, 10].concat(many ? [44] : []).map(width => ({ width }));
  const last = many ? 'E' : 'D';
  const banner = (n, text, size, color) => { ws.mergeCells('A' + n + ':' + last + n); const c = ws.getCell('A' + n); c.value = text; c.font = { size, bold: n === 1, color: { argb: color } }; c.alignment = { horizontal: 'center', vertical: 'middle' }; ws.getRow(n).height = size * 1.8; };
  banner(1, ar && WEDDING.coupleAr || WEDDING.couple, 18, 'FF8A6E2A');
  banner(2, [t('قايمة الحضور', 'Guest list'), WEDDING.eventDate].filter(Boolean).join('  |  '), 11, 'FF6B6254');
  const edge = { style: 'thin', color: { argb: 'FFEADFCC' } }, box = { top: edge, bottom: edge, left: edge, right: edge };
  const paint = (row, fill, font) => row.eachCell({ includeEmpty: true }, (c, i) => {
    c.border = box; if (font) c.font = font; if (fill) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fill } };
    c.alignment = { vertical: 'middle', wrapText: true, horizontal: i === 2 || i === 5 ? (ar ? 'right' : 'left') : 'center' };
  });
  const head = ws.getRow(4); head.values = ['#', t('الاسم', 'Name'), t('الرد', 'Response'), t('العدد', 'Count')].concat(many ? [t('المرافقين', 'Companions')] : []); head.height = 24;
  paint(head, 'FF1C1813', { bold: true, color: { argb: 'FFD4AF6A' } });
  list.forEach((r, i) => {
    const row = ws.addRow([i + 1, r.name, r.attending ? t('حاضر', 'Attending') : t('معتذر', 'Declined'), r.attending ? r.count : 0].concat(many ? [r.attending ? r.guests : ''] : []));
    paint(row, i % 2 ? 'FFFAF3E8' : null);
    row.getCell(3).font = { color: { argb: r.attending ? 'FF3F6F2F' : 'FFA3452F' } };
  });
  const end = 4 + list.length, total = list.reduce((a, r) => a + (r.attending ? r.count : 0), 0);
  const sum = ws.addRow(['', t('إجمالي الأشخاص الجايين', 'Total people coming'), '', list.length ? { formula: 'SUM(D5:D' + end + ')', result: total } : 0].concat(many ? [''] : []));
  sum.height = 26; paint(sum, 'FFF6ECD6', { bold: true, size: 13 });
  if (list.length) ws.autoFilter = 'A4:' + last + end;
  await saveFile(SLUG + (withDeclined ? '-all-replies' : '-attending') + '.xlsx', new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  showToast('Excel downloaded');
}

/* guest count stepper, Esc to close, PIN auto-submit, auto refresh */
const fc = $('f-count'); $('f-minus').onclick = () => fc.value = Math.max(1, (+fc.value || 1) - 1); $('f-plus').onclick = () => fc.value = Math.min(10, (+fc.value || 1) + 1);
addEventListener('keydown', e => { if (e.key === 'Escape') { open(false); document.querySelectorAll('.langpick').forEach(x => x.click()); } });
$('pin').addEventListener('input', e => { if (e.target.value.length >= e.target.maxLength) $('login-form').requestSubmit(); });
setInterval(() => { if (adminPw && !document.hidden && !document.getElementById('tr') && !$('overlay').classList.contains('open')) load().catch(() => {}); }, 60000);
;
/* ══ THEME + LANGUAGE ══ */
(function () {
  const root = document.documentElement, store = (k, v) => { try { v === undefined ? 0 : localStorage.setItem(k, v); return localStorage.getItem(k); } catch (e) { return null; } };
  const SUN = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>', MOON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/></svg>';
  function setTheme(t) { root.dataset.theme = t; store('ui-theme', t); document.querySelectorAll('.th-btn').forEach(b => b.innerHTML = t === 'dark' ? SUN : MOON); }
  const AR = {
    'RSVP Dashboard':'لوحة الردود','Private Access':'دخول خاص','Unlock':'دخول','Log Out':'خروج','Powered by Lovelink':'بواسطة Lovelink','RSVP':'الردود','Guests':'الضيوف','Media':'الميديا','Card':'الكارت',
    'Total Guests':'إجمالي الضيوف','Responses':'الردود','Declined':'معتذر','Attending':'حاضر','Send one by one':'ابعت بالدور','Skip':'تخطي','Send & next':'ابعت واللي بعده','Back':'رجوع','Close':'إغلاق','Undo':'تراجع','removed':'اتمسح','All done':'خلصت كلها','Send in English':'ابعت بالإنجليزي','Send in Arabic':'ابعت بالعربي','Mark as sent':'علّم إنه اتبعت','Mark as not sent':'علّم إنه ما اتبعتش','On a phone, WhatsApp opens with the file already attached. On a computer the file is saved and the chat opens, so just attach it.':'على الموبايل واتساب بيفتح والملف مرفق. على الكمبيوتر الملف بيتحفظ والشات بيفتح، فارفقه بنفسك.','Sending as':'مين اللي بيبعت','Groom':'العريس','Bride':'العروسة','Marked as sent':'اتعلّم إنه اتبعت','Invitation ready':'الدعوة جاهزة','New invitation':'دعوة جديدة','Next':'اللي بعده','Reply Rate':'نسبة الرد','Excel sheet':'شيت Excel','Word file':'ملف Word','Attending only':'الحاضرين بس','Attending and declined':'الحاضرين والمعتذرين','Excel downloaded':'الشيت نزل','Could not create the file. Check your internet.':'الملف متعملش، اتأكد من النت.','Send on WhatsApp':'إرسال واتساب','Remember me on this phone':'افتكرني على الموبايل ده','One name per line':'كل اسم في سطر','Replied':'ردوا','Who is this on your list?':'ده مين من قايمتك؟','From your list? Choose the name':'من القايمة؟ اختار الاسم','Is this':'ده','Someone else':'حد تاني','Record a reply':'تسجيل رد','Replied from your list':'ردوا من قايمتك','Wrong PIN, try again.':'الرقم غلط، جرّب تاني.','Replies':'ردود','Did the invitation go out?':'الدعوة اتبعتت؟','Yes, sent':'أيوه، اتبعتت','Not yet':'لسه ما بعتهاش','e.g. Mr. Omar Ali & Family':'مثال: أ. عمر علي وعائلته','Link to a guest':'اربط الرد بضيف','Linked to':'مربوط بـ','Remove link':'إلغاء الربط','Linked':'اتربط','Link removed':'اتلغى الربط','Accepted':'وافقوا','Waiting':'لسه','people coming':'شخص جاي','Refresh':'تحديث','Add Manually +':'إضافة يدوية +','Export CSV':'تصدير CSV','All':'الكل',
    'Search responses…':'ابحث في الردود…','Search guests…':'ابحث في الضيوف…','No responses yet':'لسه مفيش ردود','No matches':'لا توجد نتائج','No guests found':'مفيش ضيوف',
    'Delete this response?':'تمسح الرد ده؟','This can’t be undone.':'مش هينفع ترجّعه تاني.','Remove this guest?':'إزالة هذا الضيف؟','Only from this device’s list.':'من قائمة هذا الجهاز فقط.','Cancel':'إلغاء','Delete':'حذف','Save':'حفظ',
    'Up to date':'اتحدّثت','Saved':'اتحفظ','CSV downloaded':'ملف CSV نزل','Copied':'اتنسخ','Could not refresh.':'التحديث ما تمش، جرّب تاني.','Could not delete.':'المسح ما تمش، جرّب تاني.','Could not save.':'الحفظ ما تمش، جرّب تاني.',
    'Could not connect. Check your internet and try again.':'مش عارفين نوصل. اتأكد من النت وجرّب تاني.',
    'Add Guest':'إضافة ضيف','Full name':'الاسم الكامل','Response':'الرد','Number of guests':'عدد الضيوف','Guest names (optional)':'أسماء الضيوف (اختياري)','Separated by commas':'افصل بينهم بفاصلة',
    'Add Guest & Invitation Link':'إضافة ضيف ورابط الدعوة','Guest name':'اسم الضيف','Favorites':'المفضلة','Download all':'حمّل كل المفضلة','♥ Favorite':'♥ للمفضلة','♡ Remove':'♡ شيل من المفضلة','Invitation language':'لغة الدعوة','Add Guest +':'إضافة ضيف +','Copy All':'انسخ الكل','Awaiting':'مستني رد','Classic':'كلاسيك','Responded':'ردوا','Not Sent':'ما اتبعتش','Not sent':'ما اتبعتش','Sent':'اتبعتت','REPLIED':'نسبة الرد',
    'Copy Link':'انسخ اللينك','WhatsApp':'واتساب','Send invitation to':'إرسال الدعوة إلى','e.g. Ahmed & Family':'مثال: أحمد وعائلته','Select':'تحديد','Done':'تم','Photos':'صور','Videos':'فيديوهات','Load more':'عرض المزيد','Download':'تنزيل',
    'No photos or videos yet':'لسه مفيش صور ولا فيديوهات','Loading…':'جارٍ التحميل…','Yesterday':'أمس','Just now':'الآن','Personal Invitation · PDF / Image':'دعوة شخصية · PDF / صورة','WhatsApp number (optional)':'رقم واتساب (اختياري)','Language':'اللغة','Design':'التصميم','Send as':'إرسال كـ'
  };
  const AR_MON = { Jan:'يناير', Feb:'فبراير', Mar:'مارس', Apr:'أبريل', May:'مايو', Jun:'يونيو', Jul:'يوليو', Aug:'أغسطس', Sep:'سبتمبر', Oct:'أكتوبر', Nov:'نوفمبر', Dec:'ديسمبر' };
  const RX = [[/^Add (\d+) guests$/, 'إضافة $1 ضيف'], [/^Skipped repeated names: (\d+)$/, 'أسماء مكررة متضافتش: $1'],[/^Waiting on your list: (\d+)$/, 'لسه مردوش من قايمتك: $1'],[/^Replies not on your list: (\d+)$/, 'ردود من بره القايمة: $1'],[/^(\d+) \/ (\d+)$/, '$1 من $2'], [/^(\d+) \/ (\d+) · (\d+)%$/, '$1 من $2 · \u2066$3%\u2069'],
    [/^Responses (\d+) \/ (\d+)$/, 'الردود $1 من $2'], [/^Guests (\d+) \/ (\d+)$/, 'الضيوف $1 من $2'], [/^Media (\d+) \/ (\d+)$/, 'الميديا $1 من $2'],[/^(\d+) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) · (\d\d:\d\d)$/, (_, d, m, t) => d + ' ' + AR_MON[m] + ' · ' + t],[/^Responses (.+)$/,'الردود $1'],[/^Guests (.+)$/,'الضيوف $1'],[/^Media (.+)$/,'الميديا $1'],[/^Guests: (.+)$/,'الضيوف: $1'],[/^Updated (.+)$/,'آخر تحديث $1'],
    [/^(\d+) min ago$/,'منذ $1 د'],[/^(\d+) h ago$/,'منذ $1 س'],[/^1 person$/, 'شخص واحد'], [/^(\d+) people$/, (_, n) => +n === 2 ? 'شخصين' : n % 100 >= 3 && n % 100 <= 10 ? n + ' أشخاص' : n + ' شخص'],
    [/^(.+) — Private Access$/,'$1 — دخول خاص'],[/^Link copied \((.+)\)$/,'اللينك اتنسخ ($1)'],[/^(\d+) selected$/,'اخترت $1']];
  let lang = (store('ui-lang') || window.WEDDING.defaultLang) === 'ar' ? 'ar' : 'en';
  const tr = s => { const k = s.trim(); if (!k) return null; let r = AR[k]; if (r == null) for (const [re, t] of RX) if (re.test(k)) { r = k.replace(re, t); break; } return r == null ? null : s.replace(k, () => r); };
  function fixNode(n) {
    if (n._en === undefined) n._en = n.nodeValue;
    if (lang === 'ar') { const t = tr(n._en); const v = t == null ? n._en : t; if (n.nodeValue !== v) { n._ar = v; n.nodeValue = v; } }
    else if (n.nodeValue !== n._en && n._ar !== undefined && n.nodeValue === n._ar) { n._ar = undefined; n.nodeValue = n._en; }
  }
  function walk(r) {
    if (r.nodeType === 3) return fixNode(r); if (r.nodeType !== 1) return;
    const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT, { acceptNode: n => /^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName) || n.parentNode.closest('.g-name,.item-name,.item-wish,.nm,.cd') ? 3 : 1 }); const a = []; while (w.nextNode()) a.push(w.currentNode); a.forEach(fixNode);
    (r.matches && r.matches('[placeholder]') ? [r] : []).concat([...r.querySelectorAll('[placeholder]')]).forEach(e => { if (e._ph === undefined) e._ph = e.placeholder; const t = AR[e._ph]; e.placeholder = lang === 'ar' && t ? t : e._ph; });
  }
  function setLang(l) { lang = l; root.lang = l; root.dir = l === 'ar' ? 'rtl' : 'ltr'; walk(document.body); window.dispatchEvent(new Event('ui-dir')); }
  new MutationObserver(ms => { if (lang !== 'ar') return; ms.forEach(m => m.type === 'characterData' ? (m.target.nodeValue === m.target._ar ? 0 : (m.target._en = undefined, fixNode(m.target))) : m.addedNodes.forEach(walk)); }).observe(document.body, { childList: true, subtree: true, characterData: true });
  document.querySelectorAll('.th-btn').forEach(b => b.onclick = () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));
  document.querySelectorAll('.lg-btn').forEach(b => b.onclick = () => { setLang(lang === 'ar' ? 'en' : 'ar'); store('ui-lang', lang); });
  setTheme(root.dataset.theme || 'light'); setLang(lang);
})();
;
/* sliding seal under the active tab */
(function () {
  const nav = document.getElementById('tabs'), seal = nav.querySelector('.seal'); let first = true;
  function move() {
    const a = nav.querySelector('.tab.active'); if (!a || !a.offsetWidth) return;
    if (first) seal.style.transition = 'none';
    seal.style.transform = 'translateX(' + (a.offsetLeft + a.offsetWidth / 2 - 18) + 'px)';
    if (first) { first = false; seal.offsetWidth; seal.style.transition = ''; }
  }
  nav.addEventListener('click', () => setTimeout(move, 0));
  new ResizeObserver(move).observe(nav); move(); addEventListener('ui-dir', () => requestAnimationFrame(move)); if (document.fonts && document.fonts.ready) document.fonts.ready.then(move); addEventListener('load', move);
  nav.querySelectorAll('.badge').forEach(b => { const u = () => { b.style.display = /^\s*0?\s*$/.test(b.textContent) ? 'none' : ''; }; u(); new MutationObserver(u).observe(b, { childList: true, characterData: true, subtree: true }); });
})();

;
/* ══ SAVE FILES (works on a normal host and inside a hosted preview) + WORD EXPORT ══ */
async function saveFile(filename, blob) {
  const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
  if (dl) return dl.save({ filename, data: blob });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
/* a .docx is a zip of xml files; stored without compression, so no library is needed */
function zipStore(files) {
  const enc = new TextEncoder(), T = [...Array(256)].map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = b => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const rec = list => new Uint8Array(list.flatMap(([v, n]) => Array.from({ length: n }, (_, i) => (v >>> (8 * i)) & 255)));
  const parts = [], dir = []; let off = 0;
  for (const [name, text] of files) {
    const n = enc.encode(name), d = enc.encode(text), c = crc(d);
    const common = [[20, 2], [0x800, 2], [0, 2], [0, 2], [33, 2], [c, 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]];
    const head = rec([[0x04034b50, 4], ...common]);
    dir.push(rec([[0x02014b50, 4], [20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [off, 4]]), n);
    parts.push(head, n, d); off += head.length + n.length + d.length;
  }
  const size = dir.reduce((a, b) => a + b.length, 0);
  return new Blob([...parts, ...dir, rec([[0x06054b50, 4], [0, 4], [files.length, 2], [files.length, 2], [size, 4], [off, 4], [0, 2]])],
    { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
async function exportDocx() {
  const ar = document.documentElement.lang === 'ar', t = (a, e) => ar ? a : e, many = !!WEDDING.features.companions;
  const x = s => String(s).replace(/[\x00-\x08\x0B-\x1F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rtl = ar ? '<w:bidi/>' : '';
  const p = (s, bold, size) => '<w:p><w:pPr>' + rtl + '<w:jc w:val="center"/></w:pPr><w:r><w:rPr>' + (bold ? '<w:b/><w:bCs/>' : '') + (ar ? '<w:rtl/>' : '') + '<w:sz w:val="' + size + '"/><w:szCs w:val="' + size + '"/></w:rPr><w:t xml:space="preserve">' + x(s) + '</w:t></w:r></w:p>';
  const row = (cells, bold) => '<w:tr>' + cells.map(c => '<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/></w:tcPr>' + p(c, bold, 22) + '</w:tc>').join('') + '</w:tr>';
  const list = responses.slice().sort((a, b) => (b.attending - a.attending) || a.name.localeCompare(b.name, 'ar'));
  const total = list.reduce((a, r) => a + (r.attending ? r.count : 0), 0);
  const edges = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(e => '<w:' + e + ' w:val="single" w:sz="4" w:color="B8963E"/>').join('');
  const table = '<w:tbl><w:tblPr>' + (ar ? '<w:bidiVisual/>' : '') + '<w:tblW w:w="5000" w:type="pct"/><w:tblBorders>' + edges + '</w:tblBorders></w:tblPr><w:tblGrid>' + '<w:gridCol w:w="2200"/>'.repeat(many ? 4 : 3) + '</w:tblGrid>'
    + row([t('الاسم', 'Name'), t('الرد', 'Response'), t('العدد', 'Count')].concat(many ? [t('المرافقين', 'Companions')] : []), true)
    + list.map(r => row([r.name, r.attending ? t('حاضر', 'Attending') : t('معتذر', 'Declined'), r.attending ? r.count : 0].concat(many ? [r.attending ? r.guests : ''] : []))).join('') + '</w:tbl>';
  const body = p(ar && WEDDING.coupleAr || WEDDING.couple, true, 36) + p(t('إجمالي الأشخاص الجايين: ', 'Total people coming: ') + total, false, 24) + table + '<w:p/>';
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  await saveFile(SLUG + '-replies.docx', zipStore([
    ['[Content_Types].xml', head + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ['_rels/.rels', head + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/document.xml', head + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + body + '</w:body></w:document>']
  ]));
}
$('r-doc').onclick = () => exportDocx().catch(() => showToast(document.documentElement.lang === 'ar' ? 'الملف متعملش' : 'Could not create the file.'));
;
/* ══ REPLY DETAILS: tap a reply card ══ */
$('list').addEventListener('click', e => {
  if (e.target.closest('button, a') || document.getElementById('tr')) return;
  const del = e.target.closest('.item')?.querySelector('.del'), r = del && responses.find(x => String(x.id) === del.dataset.id);
  if (!r) return;
  const ar = document.documentElement.lang === 'ar', t = (a, e) => ar ? a : e, F = WEDDING.features;
  const names = r.guests.split(/[,،\n]+/).map(s => s.trim()).filter(Boolean);
  while (names.length < r.count - 1) names.push('');
  const wish = r.wish || {}, drawing = F.wishes && wish.d && wish.d.length;
  const sec = (title, body) => '<section class="dt-sec"><h4>' + title + '</h4>' + body + '</section>';
  const person = (n, i, tag) => '<li><i>' + i + '</i><span class="g-name">' + (n ? esc(n) : t('مرافق من غير اسم', 'Unnamed guest')) + '</span>' + (tag ? '<em>' + tag + '</em>' : '') + '</li>';
  const o = document.createElement('div'); o.className = 'langpick dt';
  o.innerHTML = '<div class="lp-sheet" role="dialog" aria-modal="true" dir="' + (ar ? 'rtl' : 'ltr') + '">'
    + '<button type="button" class="dt-x" aria-label="' + t('إغلاق', 'Close') + '">×</button>'
    + '<div class="dt-av ' + (r.attending ? 'yes' : 'no') + '">' + (r.attending ? '✓' : '✕') + '</div>'
    + '<h3 class="g-name dt-name" dir="auto">' + esc(r.name) + '</h3>'
    + '<p class="dt-st ' + (r.attending ? 'yes' : 'no') + '">' + (r.attending ? t('هيحضر', 'Attending') : t('معتذر', 'Declined')) + '</p>'
    + '<div class="dt-facts">' + (r.attending && F.companions ? '<div><b>' + r.count + '</b><span>' + t('عدد الأفراد', 'People') + '</span></div>' : '')
    + '<div><b class="g-name" dir="auto">' + esc(fmtDay(r.at, ar)) + '</b><span>' + t('وقت الرد', 'Replied on') + '</span></div></div>'
    + (r.attending && F.companions && r.count > 1 ? sec(t('مين جاي', 'Who is coming'), '<ul>' + person(r.name, 1, t('صاحب الرد', 'Replied')) + names.map((n, i) => person(n, i + 2)).join('') + '</ul>') : '')
    + (F.wishes && (wish.t || drawing) ? sec(t('رسالته', 'Message'), (wish.t ? '<blockquote class="item-wish" dir="auto">' + esc(wish.t) + '</blockquote>' : '') + (drawing ? '<canvas class="item-draw dt-draw" width="300" height="160"></canvas>' : '')) : '')
    + '<div class="dt-act"><button type="button" class="btn btn-primary" data-k="edit">' + t('تعديل', 'Edit') + '</button><button type="button" class="btn btn-outline" data-k="del">' + t('حذف', 'Delete') + '</button></div></div>';
  o.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) { if (ev.target === o) o.remove(); return; }
    ev.stopPropagation(); o.remove();
    if (b.dataset.k === 'edit') editReply(r);
    if (b.dataset.k === 'del') { const d = $('list').querySelector('.del[data-id="' + CSS.escape(String(r.id)) + '"]'); if (d) { d.classList.add('armed'); d.click(); } }
  });
  document.body.appendChild(o);
  if (drawing) drawWish(o.querySelector('canvas'), wish.d);
});
function fmtDay(iso, ar) { return new Date(iso).toLocaleString(ar ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); }
