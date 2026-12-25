/* ═══ CARD DESIGNS — redesign for every wedding so the card matches its invitation. ═══
   Each entry: { id, label, assets:{key:'file.png'}, draw(ctx, L, guestName, h) }
   L = WEDDING.card[lang] + L.rtl.   h = helpers from invite-card.js:
   W, H, IMG, txt, fitSize, line, frame, ornament, arch, img, colX, guestBlock, FAR, FARN, FEN, FENB, accent
   The entry below is a neutral placeholder: replace it (two designs recommended). */
window.CARD_DESIGNS = [{
  id: 'a', label: 'Classic', assets: {},
  draw(c, L, name, h) {
    const { W, H, txt, line, frame, ornament, guestBlock, accent } = h;
    const ar = L.rtl, N = ar ? h.FARN : h.FEN, B = ar ? h.FAR : h.FENB;
    c.fillStyle = '#fbf7ef'; c.fillRect(0, 0, W, H); frame(c, accent, .45);
    txt(c, L.eyebrow, W / 2, 300, 28, B, accent, { w: 500 }); ornament(c, W / 2, 340, 320, accent);
    txt(c, L.n1, W / 2, 470, 100, N, '#1b1812', { w: 500, max: 800 }); txt(c, '&', W / 2, 545, 50, h.FEN, accent);
    txt(c, L.n2, W / 2, 660, 100, N, '#1b1812', { w: 500, max: 800 });
    txt(c, L.invite, W / 2, 760, 30, B, '#6b6355', { max: 850 });
    const y = guestBlock(c, L, name, 850, { lab: accent, col: accent, sh: 0 });
    line(c, W / 2 - 150, y + 20, W / 2 + 150, y + 20, accent, 1.4);
    [[L.date, 1120, 46], [L.time, 1185, 34], [L.venue1, 1270, 38], [L.venue2, 1325, 30]].forEach(([s, yy, size]) => s && txt(c, s, W / 2, yy, size, B, '#1b1812', { w: 500, max: 850 }));
  }
}];
