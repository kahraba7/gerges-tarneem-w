/* media-tools.js — shared by index.html, ar.html and admin.html
 *
 * 1) MEDIA_API: the URL of the Cloudflare Worker (cloudflare/worker.js).
 * 2) Client-side "lossless-first" compression that runs BEFORE anything is sent to Cloudflare:
 *      photos  → drop EXIF/GPS/XMP/maker-notes/embedded previews/gain-maps/trailing data (pixels untouched),
 *                then a light high-quality re-encode (WebP/JPEG ≈ .92, long side ≤ 4096 px) — kept only if it is clearly smaller
 *      videos  → MP4/MOV remux, no re-encoding: drop udta/meta (GPS, device info), free/skip padding, move the index (moov)
 *                to the front so the video starts playing immediately. Picture and sound are byte-for-byte identical.
 *    Every step falls back to the untouched original on any doubt, so a file can never get worse or be lost.
 */
(function (root) {
  'use strict';
  var MEDIA_API = (root.WEDDING && root.WEDDING.mediaApi) || '';   // set in config.js

  var MB = 1048576;

  /* ───────────── JPEG: lossless metadata strip ───────────── */
  function exifOrientation(u, s, e) {          // u[s..e) = APP1 payload starting at "Exif\0\0"
    try {
      if (e - s < 20 || u[s] !== 0x45 || u[s + 1] !== 0x78) return 1;
      var t = s + 6, le = u[t] === 0x49, dv = new DataView(u.buffer, u.byteOffset + t, e - t);
      var g16 = function (o) { return dv.getUint16(o, le); }, g32 = function (o) { return dv.getUint32(o, le); };
      var ifd = g32(4), n = g16(ifd);
      for (var i = 0; i < n; i++) { var p = ifd + 2 + i * 12; if (g16(p) === 0x0112) { var v = g16(p + 8); return v >= 1 && v <= 8 ? v : 1; } }
    } catch (x) {}
    return 1;
  }
  function exifSegment(o) {                    // minimal APP1 carrying only the Orientation tag
    return new Uint8Array([0xFF, 0xE1, 0x00, 0x22, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4D, 0x4D, 0, 0x2A, 0, 0, 0, 8,
      0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, o, 0, 0, 0, 0, 0, 0]);
  }
  function jpegStrip(buf) {                    // Uint8Array → Uint8Array | null (null = leave the file alone)
    var u = buf, n = u.length;
    if (n < 4 || u[0] !== 0xFF || u[1] !== 0xD8) return null;
    var out = [u.subarray(0, 2)], orient = 1, i = 2, keptExif = false, sos = -1;
    while (i + 4 <= n) {
      if (u[i] !== 0xFF) return null;
      var m = u[i + 1];
      if (m === 0xFF) { i++; continue; }
      if (m === 0xD9) return null;
      var len = (u[i + 2] << 8) | u[i + 3], end = i + 2 + len;
      if (len < 2 || end > n) return null;
      if (m === 0xDA) { sos = i; break; }
      var keep = m === 0xDB || m === 0xC4 || m === 0xDD || (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) || m === 0xE0 || m === 0xEE;
      if (m === 0xE2 && u[i + 4] === 0x49 && u[i + 5] === 0x43 && u[i + 6] === 0x43) keep = true;      // ICC colour profile
      if (m === 0xE1 && u[i + 4] === 0x45 && u[i + 5] === 0x78) orient = exifOrientation(u, i + 4, end);
      if (keep) out.push(u.subarray(i, end));
      i = end;
    }
    if (sos < 0) return null;
    if (orient > 1) { out.push(exifSegment(orient)); keptExif = true; }
    var j = sos, eoi = -1;                      // walk the scan(s) to the real EOI; drops anything appended after it
    while (j < n - 1) {
      if (u[j] !== 0xFF) { j++; continue; }
      var c = u[j + 1];
      if (c === 0x00 || (c >= 0xD0 && c <= 0xD7) || c === 0xFF) { j += c === 0xFF ? 1 : 2; continue; }
      if (c === 0xD9) { eoi = j + 2; break; }
      if (c === 0xDA || c === 0xC4 || c === 0xDB || c === 0xDD || c === 0xDC) { var l = (u[j + 2] << 8) | u[j + 3]; if (l < 2) return null; j += 2 + l; continue; }
      j += 2;
    }
    if (eoi < 0) return null;
    out.push(u.subarray(sos, eoi));
    var total = 0; out.forEach(function (p) { total += p.length; });
    var r = new Uint8Array(total), o = 0; out.forEach(function (p) { r.set(p, o); o += p.length; });
    return r;
  }

  /* ───────────── Images ───────────── */
  var canWebp = null;
  function webpOk() {
    if (canWebp !== null) return Promise.resolve(canWebp);
    return new Promise(function (res) {
      try { var c = document.createElement('canvas'); c.width = c.height = 2; c.toBlob(function (b) { canWebp = !!b && b.type === 'image/webp'; res(canWebp); }, 'image/webp', .9); } catch (e) { canWebp = false; res(false); }
    });
  }
  /* → { blob, note } — never larger than the input, never throws */
  async function prepImage(f, ct) {
    var best = f;
    try {
      if (!/^image\//.test(ct) || /gif|svg|avif/.test(ct)) return f;
      var isJpeg = /jpe?g/.test(ct);
      if (isJpeg) {                                                    // 1) lossless strip
        var s = jpegStrip(new Uint8Array(await f.arrayBuffer()));
        if (s && s.length < f.size) best = new Blob([s], { type: 'image/jpeg' });
      }
      if (f.size < 350 * 1024) return best;                            // already tiny — don't touch pixels
      var bm = await createImageBitmap(f, { imageOrientation: 'from-image' });   // 2) light re-encode (also drops colour-profile extras)
      var k = Math.min(1, 4096 / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
      c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
      var cx = c.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(bm, 0, 0, c.width, c.height); if (bm.close) bm.close();
      var useWebp = await webpOk();
      var re = await new Promise(function (r) { c.toBlob(r, useWebp ? 'image/webp' : 'image/jpeg', .92); });
      if (re && re.size < best.size * 0.9) best = re;                  // keep only if ≥10 % smaller than the stripped original
    } catch (e) { /* keep best so far */ }
    return best.size <= f.size ? best : f;
  }

  /* ───────────── MP4 / MOV: lossless remux ───────────── */
  var CONT = { trak: 1, mdia: 1, minf: 1, stbl: 1 };
  function ascii(dv, o) { return String.fromCharCode(dv.getUint8(o), dv.getUint8(o + 1), dv.getUint8(o + 2), dv.getUint8(o + 3)); }
  async function topBoxes(file) {
    var boxes = [], pos = 0, size = file.size;
    while (pos < size && boxes.length < 64) {
      var dv = new DataView(await file.slice(pos, pos + 16).arrayBuffer());
      if (dv.byteLength < 8) return null;
      var sz = dv.getUint32(0), type = ascii(dv, 4), hdr = 8;
      if (sz === 1) { if (dv.byteLength < 16) return null; sz = Number(dv.getBigUint64(8)); hdr = 16; } else if (sz === 0) sz = size - pos;
      if (sz < hdr || pos + sz > size) return null;
      boxes.push({ type: type, pos: pos, size: sz }); pos += sz;
    }
    return pos === size ? boxes : null;
  }
  function parseChildren(u, s, e) {
    var dv = new DataView(u.buffer, u.byteOffset), kids = [], p = s;
    while (p + 8 <= e) {
      var sz = dv.getUint32(p), type = ascii(dv, p + 4), hdr = 8;
      if (sz === 1) { sz = Number(dv.getBigUint64(p + 8)); hdr = 16; } else if (sz === 0) sz = e - p;
      if (sz < hdr || p + sz > e) throw new Error('bad box');
      kids.push({ type: type, start: p, end: p + sz, hdr: hdr }); p += sz;
    }
    return kids;
  }
  function patchOffsets(u, s, e, delta) {      // add delta to every stco / co64 entry under [s,e)
    var dv = new DataView(u.buffer, u.byteOffset);
    parseChildren(u, s, e).forEach(function (b) {
      if (CONT[b.type]) patchOffsets(u, b.start + b.hdr, b.end, delta);
      else if (b.type === 'stco' || b.type === 'co64') {
        var cnt = dv.getUint32(b.start + b.hdr + 4), p = b.start + b.hdr + 8, i, v;
        for (i = 0; i < cnt; i++) {
          if (b.type === 'stco') { v = dv.getUint32(p + i * 4) + delta; if (v < 0 || v > 0xFFFFFFFF) throw new Error('offset overflow'); dv.setUint32(p + i * 4, v); }
          else { v = dv.getBigUint64(p + i * 8) + BigInt(delta); if (v < 0n) throw new Error('offset'); dv.setBigUint64(p + i * 8, v); }
        }
      }
    });
  }
  async function prepVideo(f, ct) {
    try {
      if (!/mp4|quicktime|m4v/.test(ct) && !/\.(mp4|mov|m4v)$/i.test(f.name || '')) return f;
      var boxes = await topBoxes(f); if (!boxes || boxes[0].type !== 'ftyp') return f;
      var mdats = boxes.filter(function (b) { return b.type === 'mdat'; }), moovs = boxes.filter(function (b) { return b.type === 'moov'; });
      if (mdats.length !== 1 || moovs.length !== 1 || moovs[0].size > 48 * MB) return f;
      var ftyp = boxes[0], mdat = mdats[0], moov = moovs[0];
      var mu = new Uint8Array(await f.slice(moov.pos, moov.pos + moov.size).arrayBuffer());
      var hdr = new DataView(mu.buffer).getUint32(0) === 1 ? 16 : 8;
      var kids = parseChildren(mu, hdr, mu.length), parts = [mu.subarray(0, hdr)], dropped = false;
      kids.forEach(function (b) { if (b.type === 'udta' || b.type === 'meta' || b.type === 'free' || b.type === 'skip') dropped = true; else parts.push(mu.subarray(b.start, b.end)); });
      var alreadyFront = moov.pos < mdat.pos, junk = boxes.some(function (b) { return /^(free|skip|wide)$/.test(b.type); });
      if (!dropped && alreadyFront && !junk) return f;                 // nothing to gain
      var nlen = 0; parts.forEach(function (p) { nlen += p.length; });
      var nm = new Uint8Array(nlen), o = 0; parts.forEach(function (p) { nm.set(p, o); o += p.length; });
      var dv = new DataView(nm.buffer);
      if (hdr === 8) dv.setUint32(0, nlen); else dv.setBigUint64(8, BigInt(nlen));
      var delta = ftyp.size + nlen - mdat.pos;                        // new moov-first layout: ftyp | moov | mdat
      patchOffsets(nm, hdr, nlen, delta);
      var out = new Blob([f.slice(ftyp.pos, ftyp.pos + ftyp.size), nm, f.slice(mdat.pos, mdat.pos + mdat.size)], { type: f.type || ct || 'video/mp4' });
      return out.size <= f.size + 64 ? out : f;
    } catch (e) { return f; }
  }

  var api = { MEDIA_API: MEDIA_API, prepImage: prepImage, prepVideo: prepVideo, jpegStrip: jpegStrip };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MediaTools = api;
})(typeof window !== 'undefined' ? window : globalThis);
