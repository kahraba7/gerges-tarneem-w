/* ══════════════════════════════════════════════════════════════════
   Personal invitation cards — admin "Invite" tab
   Draws the card on a <canvas> (2 designs × Arabic/English), exports it as
   JPG or PDF and shares it to WhatsApp. Everything runs in the browser:
   no server, no libraries.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  const $ = id => document.getElementById(id);
  const W = 1080, H = 1528;                       // A4 ratio
  const GOLD = '#B8963E', GOLD_DK = '#8A6E2A', GOLD_LT = '#E6C98A';

  const FAR  = '"IBM Plex Sans Arabic","Tajawal",sans-serif';
  const FARN = '"El Messiri","Tajawal",sans-serif';
  const FEN  = '"Cormorant Garamond","El Messiri","Tajawal",Georgia,serif';
  const FENB = '"Poppins","IBM Plex Sans Arabic","Tajawal",system-ui,sans-serif';

  /* wording and sender come from config.js */
  const T = {};
  ['ar', 'en'].forEach(l => T[l] = Object.assign({ rtl: l === 'ar' }, WEDDING.card[l]));
  const sender = () => { let w; try { w = localStorage.getItem('sender-' + WEDDING.slug); } catch (e) {} return WEDDING.senders[w === 'bride' ? 'bride' : 'groom']; };

  /* ── assets ── */
  const DESIGN_LIST = window.CARD_DESIGNS || [];
  const IMG = {}; let assetsP = null;
  const loadImg = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = s; });
  function ensureAssets() {
    if (!assetsP) assetsP = Promise.all([
      ...DESIGN_LIST.flatMap(d => Object.entries(d.assets || {})).map(async ([k, src]) => { IMG[k] = await loadImg(src); }),
      ...['500 60px "El Messiri"', '400 30px "IBM Plex Sans Arabic"', '500 30px "IBM Plex Sans Arabic"', '500 60px "Cormorant Garamond"', '400 30px "Tajawal"', '500 30px "Aref Ruqaa"']
        .map(f => (document.fonts ? document.fonts.load(f, 'رحمة Aa').catch(() => {}) : null))
    ]);
    return assetsP;
  }

  /* ── drawing helpers ── */
  function txt(c, s, x, y, size, font, color, o) {
    o = o || {}; c.save();
    c.font = (o.w || 400) + ' ' + size + 'px ' + font; c.fillStyle = color;
    c.textAlign = o.align || 'center'; c.textBaseline = 'alphabetic';
    if ('letterSpacing' in c) c.letterSpacing = (o.ls || 0) + 'px';
    if (o.shadow) { c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = o.shadow; c.shadowOffsetY = 2; }
    if (o.max) { const w = c.measureText(s).width; if (w > o.max) { c.font = (o.w || 400) + ' ' + Math.floor(size * o.max / w) + 'px ' + font; } }
    c.fillText(s, x, y); c.restore();
  }
  function fitSize(c, s, size, font, w, max) { c.save(); c.font = w + ' ' + size + 'px ' + font; const m = c.measureText(s).width; c.restore(); return m > max ? Math.floor(size * max / m) : size; }
  function line(c, x1, y1, x2, y2, col, lw) { c.save(); c.strokeStyle = col; c.lineWidth = lw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
  function frame(c, col, alpha) { c.save(); c.globalAlpha = alpha; c.strokeStyle = col; c.lineWidth = 1.5; c.strokeRect(56, 56, W - 112, H - 112); c.restore(); }
  function ornament(c, cx, y, w, col) {
    line(c, cx - w / 2, y, cx - 22, y, col, 1.6); line(c, cx + 22, y, cx + w / 2, y, col, 1.6);
    c.save(); c.fillStyle = col; c.beginPath(); c.moveTo(cx, y - 8); c.lineTo(cx + 8, y); c.lineTo(cx, y + 8); c.lineTo(cx - 8, y); c.closePath(); c.fill();
    c.beginPath(); c.arc(cx - 36, y, 2.6, 0, 6.3); c.arc(cx + 36, y, 2.6, 0, 6.3); c.fill(); c.restore();
  }
  function arch(c, x, y, w, h) { const r = w / 2; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + r); c.arc(x + r, y + r, r, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); }
  function img(c, im, x, y, w, h) { if (im) c.drawImage(im, x, y, w, h); }
  // columns laid out in reading direction (RTL → first column on the right)
  function colX(rtl, i, n, gap) { const k = rtl ? (n - 1 - i) : i; return W / 2 + (k - (n - 1) / 2) * gap; }

  // one word (e.g. "Omar") → "Dear Omar" on ONE line; two or more words (e.g. "Omar Ali") → "Dear" on top, the full name on the line below
  const manyWords = n => String(n || '').trim().split(/\s+/).filter(Boolean).length > 1;
  function guestBlock(c, L, name, y, o) {   // y = baseline of the label; returns y just under the block
    const ar = L.rtl, N = ar ? FARN : FEN, B = ar ? FAR : FENB, many = manyWords(name), ls = ar ? 0 : 3;
    const ds = ar ? 26 : 22;
    if (many) {
      txt(c, L.dear, W / 2, y, ds, B, o.lab, { w: 500, ls: ls, shadow: o.sh });
      txt(c, name, W / 2, y + (ar ? 68 : 62), fitSize(c, name, ar ? 62 : 64, N, 500, 780), N, o.col, { w: 500, shadow: o.sh });
      return y + (ar ? 84 : 80);
    }
    // single line: "Dear" + name side by side, centred as one unit (Arabic reads right → left)
    const gap = ar ? 18 : 16, by = y + 36;
    c.save(); c.font = '500 ' + ds + 'px ' + B; if ('letterSpacing' in c) c.letterSpacing = ls + 'px'; const wd = c.measureText(L.dear).width; c.restore();
    const ns = fitSize(c, name, ar ? 62 : 64, N, 500, 780 - wd - gap);
    c.save(); c.font = '500 ' + ns + 'px ' + N; const wn = c.measureText(name).width; c.restore();
    const tot = wd + gap + wn, left = W / 2 - tot / 2, right = W / 2 + tot / 2;
    if (ar) {
      txt(c, L.dear, right, by, ds, B, o.lab, { w: 500, ls: ls, shadow: o.sh, align: 'right' });
      txt(c, name, right - wd - gap, by, ns, N, o.col, { w: 500, shadow: o.sh, align: 'right' });
    } else {
      txt(c, L.dear, left, by, ds, B, o.lab, { w: 500, ls: ls, shadow: o.sh, align: 'left' });
      txt(c, name, left + wd + gap, by, ns, N, o.col, { w: 500, shadow: o.sh, align: 'left' });
    }
    return y + 62;
  }

  /* designs live in card-design.js */
  const helpers = { W, H, IMG, txt, fitSize, line, frame, ornament, arch, img, colX, guestBlock, FAR, FARN, FEN, FENB, accent: WEDDING.accent || GOLD };
  const DESIGNS = Object.fromEntries(DESIGN_LIST.map(d => [d.id, (c, L, name) => d.draw(c, L, name, helpers)]));
  async function draw(canvas, o) {
    await ensureAssets();
    try {
      const sample = ((o.name || '') + ' رحمة Aa').slice(0, 80);
      await Promise.all(['400 30px "Poppins"', '500 30px "Poppins"', '500 60px "Cormorant Garamond"', '600 60px "Cormorant Garamond"',
        '400 30px "IBM Plex Sans Arabic"', '500 30px "IBM Plex Sans Arabic"', '500 60px "El Messiri"', '400 30px "Tajawal"', '500 30px "Tajawal"']
        .map(f => document.fonts.load(f, sample).catch(() => {})));
    } catch (e) {}
    canvas.width = W; canvas.height = H;
    const c = canvas.getContext('2d'); if ('lang' in c) c.lang = o.lang === 'ar' ? 'ar' : 'en';
    c.direction = o.lang === 'ar' ? 'rtl' : 'ltr';
    (DESIGNS[o.design] || DESIGNS[DESIGN_LIST[0].id])(c, T[o.lang], (o.name || '').trim() || (o.lang === 'ar' ? 'اسم الضيف' : 'Guest Name'), o);
    return canvas;
  }

  /* ── PDF (single page, JPEG inside) ── */
  function pdfFromJpeg(jpg, iw, ih) {
    const pw = 595.28, ph = +(pw * ih / iw).toFixed(2), enc = new TextEncoder(), parts = [], offs = []; let len = 0;
    const push = b => { if (typeof b === 'string') b = enc.encode(b); parts.push(b); len += b.length; };
    const obj = (n, body) => { offs[n] = len; push(n + ' 0 obj\n' + body + '\nendobj\n'); };
    push('%PDF-1.4\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
    offs[4] = len; push('4 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + iw + ' /Height ' + ih + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>\nstream\n'); push(jpg); push('\nendstream\nendobj\n');
    const cs = 'q ' + pw + ' 0 0 ' + ph + ' 0 0 cm /Im0 Do Q';
    obj(5, '<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream');
    const xr = len; let x = 'xref\n0 6\n0000000000 65535 f \n'; for (let i = 1; i <= 5; i++) x += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
    push(x + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  }
  const toJpeg = cv => new Promise(r => cv.toBlob(r, 'image/jpeg', .93));

  /* ── admin tab ── */
  const KEY = 'guests-' + WEDDING.slug;
  const base = () => WEDDING.url;
  const st = { design: (DESIGN_LIST[0] || {}).id, lang: WEDDING.features.languages[0], fmt: 'img' };
  let cache = null, token = 0, timer = 0, inited = false;
  const guestsList = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const opts = () => ({ design: st.design, lang: st.lang, name: $('iv-name').value });
  const slug = s => (s || 'guest').trim().replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'guest';
  function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2200); }
  function phoneOf(raw) { let p = (raw || '').replace(/[^\d]/g, ''); if (!p) return ''; if (p.startsWith('00')) p = p.slice(2); else if (p.startsWith('0')) p = '20' + p.slice(1); return p; }

  async function build() {         // → { blob, file, name }
    const o = opts(); const cv = document.createElement('canvas'); await draw(cv, o);
    const jpg = await toJpeg(cv); let blob, ext;
    if (st.fmt === 'pdf') { blob = pdfFromJpeg(new Uint8Array(await jpg.arrayBuffer()), W, H); ext = 'pdf'; } else { blob = jpg; ext = 'jpg'; }
    const fname = 'invitation-' + slug(o.name) + '.' + ext;
    let file = null; try { file = new File([blob], fname, { type: blob.type }); } catch (e) {}
    return { blob, file, fname, key: JSON.stringify([o, st.fmt]) };
  }
  async function refresh() {
    const my = ++token; const o = opts();
    await draw($('iv-canvas'), o);
    document.querySelectorAll('.iv-th').forEach(async b => { const cv = b.querySelector('canvas'); const t = document.createElement('canvas'); await draw(t, { ...o, design: b.dataset.d }); cv.width = 216; cv.height = 306; cv.getContext('2d').drawImage(t, 0, 0, 216, 306); });
    cache = null;
    try { const b = await build(); if (my === token) cache = b; } catch (e) {}
  }
  const schedule = () => { clearTimeout(timer); timer = setTimeout(refresh, 220); };
  async function getBuild() { const key = JSON.stringify([opts(), st.fmt]); if (cache && cache.key === key) return cache; cache = await build(); return cache; }
  function download(b) { const a = document.createElement('a'); a.href = URL.createObjectURL(b.blob); a.download = b.fname; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
  const caption = () => { const n = $('iv-name').value.trim(); const u = base() + (st.lang === 'ar' ? WEDDING.arPath : '') + '?guest=' + encodeURIComponent(n); return WEDDING.message[st.lang](n, u, sender()); };

  async function onDownload() {
    if (!$('iv-name').value.trim()) return $('iv-name').focus();
    const btn = $('iv-dl'); btn.disabled = true; try { download(await getBuild()); } finally { btn.disabled = false; }
  }
  const sent = name => document.dispatchEvent(new CustomEvent('invite-sent', { detail: { name } }));
  async function onSend() {
    const n = $('iv-name').value.trim(); if (!n) return $('iv-name').focus();
    const btn = $('iv-wa'); btn.disabled = true;
    try {
      const b = await getBuild(), text = caption(), ph = phoneOf($('iv-phone').value);
      if (b.file && navigator.canShare && navigator.canShare({ files: [b.file] })) {
        try { await navigator.share({ files: [b.file], text }); sent(n); return; } catch (e) { if (e && e.name === 'AbortError') return; }
      }
      download(b);          // desktop / browsers that can't share files: save it, then open the chat with the text
      window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent(text), '_blank');
      toast(st.lang === 'ar' ? 'اتحفظ الملف — ارفقه في الشات' : 'File saved — attach it in the chat');
      sent(n);
    } finally { btn.disabled = false; }
  }

  function seg(id, key, fn) { $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st[key] = b.dataset.v; $(id).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); if (fn) fn(); schedule(); }); }
  function init() {
    if (inited) return; inited = true;
    $('iv-lang').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === st.lang)); seg('iv-lang', 'lang'); seg('iv-fmt', 'fmt');
    $('iv-designs').addEventListener('click', e => { const b = e.target.closest('.iv-th'); if (!b) return; st.design = b.dataset.d; document.querySelectorAll('.iv-th').forEach(x => x.classList.toggle('on', x === b)); schedule(); });
    $('iv-name').addEventListener('input', () => { const g = guestsList().find(x => x.name.trim().toLowerCase() === $('iv-name').value.trim().toLowerCase()); if (g && g.lang && g.lang !== st.lang) { st.lang = g.lang; $('iv-lang').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === st.lang)); } schedule(); });
    $('iv-dl').onclick = onDownload; $('iv-wa').onclick = onSend;
  }
  function show() {
    init(); const dl = $('iv-guests'); dl.innerHTML = guestsList().map(g => '<option value="' + String(g.name).replace(/"/g, '&quot;') + '">').join('');
    refresh();
  }
  window.__invite = { show, draw, build: (o, fmt) => { Object.assign(st, o, { fmt: fmt || 'img' }); return build(); }, _st: st };
})();
