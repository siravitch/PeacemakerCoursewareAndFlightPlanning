/* ---------- 3 · screen engine: a 320 × 240 canvas, keys, overlays, sheets (all original artwork) ---------- */
const W = 320, H = 240, SC = 2;
const COL = { bg: '#dfe3e6', ink: '#0b1018', hi: '#ffe21a', blue: '#1f4fa0', tab: '#c7d0d9', field: '#ffffff', line: '#7b8794', mag: '#d6008f', teal: '#00a8a8', red: '#d92020', amber: '#e8a000', grn: '#1a8f3c', black: '#05080c', mapLand: '#f2efe4', mapSea: '#a9cfe9', mapNb: '#dedbd0' };
const UI = { c: null, x: null, sub: [], ov: [], page: 'map', dirty: true, pan: null, selHold: false, blink: 0 };
const SEQ = ['map', 'terrain', 'panel', 'route', 'pos'];
function T(txt, x, y, o) {
  o = o || {}; const c = UI.x; c.font = (o.b === false ? '' : 'bold ') + (o.s || 11) + 'px Arial, Helvetica, sans-serif'; c.fillStyle = o.c || COL.ink; c.textAlign = o.a || 'left'; c.textBaseline = o.v || 'alphabetic';
  txt = String(txt); if (o.w) { while (txt.length > 1 && c.measureText(txt).width > o.w) txt = txt.slice(0, -1); }
  c.fillText(txt, x, y);
}
const TW = (txt, s, b) => { UI.x.font = (b === false ? '' : 'bold ') + (s || 11) + 'px Arial, Helvetica, sans-serif'; return UI.x.measureText(String(txt)).width; };
function RR(x, y, w, h, r, fill, stroke, lw) { const c = UI.x; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); } }
function LN(x1, y1, x2, y2, col, w, dash) { const c = UI.x; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = col; c.lineWidth = w || 1; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); }
const redraw = () => { UI.dirty = true; };

/* ---------------- overlays ---------------- */
function ovPush(o) { UI.ov.push(o); redraw(); return o; }
function ovPop() { const o = UI.ov.pop(); if (o && o.onClose) o.onClose(); redraw(); return o; }
function openMenu(items, o) {
  o = o || {}; const m = { t: 'menu', items, sel: 0, title: o.title || '', opt: !!o.opt, off: 0, onClose: o.onClose, w: o.w || 0 };
  for (let i = 0; i < items.length; i++) if (!items[i].dis) { m.sel = i; break; }
  return ovPush(m);
}
function openChooser(title, list, cur, cb, o) {
  const items = list.map((v, i) => ({ t: typeof v === 'string' ? v : v.t, fn: () => cb(typeof v === 'string' ? v : v.v, i), chk: i === cur }));
  const m = openMenu(items, Object.assign({ title }, o || {})); if (cur >= 0) m.sel = cur; return m;
}
function openMsg(lines, o) { o = o || {}; return ovPush({ t: 'msg', lines: [].concat(lines), title: o.title || '', btns: o.btns || ['OK'], sel: 0, cb: o.cb, kind: o.kind || '' }); }
/* text entry: Up/Down change the character, Left/Right move; typing on a real keyboard works too */
const CH_ID = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', CH_NUM = '0123456789', CH_NAME = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-/.';
function openText(o) {
  const len = o.len || 6, chars = o.chars || CH_ID; let v = (o.value || '').toUpperCase().padEnd(len, o.pad == null ? ' ' : o.pad).slice(0, len);
  return ovPush({ t: 'text', title: o.title || '', v: v.split(''), pos: 0, len, chars, cb: o.cb, sug: o.suggest, pad: o.pad == null ? ' ' : o.pad, hint: o.hint || '', fresh: !o.keep, onClose: o.onClose });
}
function openCoord(title, p, cb) {
  const fmt = P.loc.fmt, s = fmtPos(p || { lat: 0, lon: 0 }, fmt);
  const mask = s.split('').map((ch, i) => { if (/\d/.test(ch)) return CH_NUM; if (/[NS]/.test(ch) && (fmt !== 'MGRS' && fmt !== 'UTM/UPS')) return 'NS'; if (/[EW]/.test(ch) && fmt !== 'MGRS' && fmt !== 'UTM/UPS') return 'EW'; return null; });
  if (fmt === 'UTM/UPS') { mask[mask.findIndex((m, i) => s[i] !== ' ' && /[A-Z]/.test(s[i]))] = 'CDEFGHJKLMNPQRSTUVWX'; }
  if (fmt === 'MGRS') { const L = []; s.split('').forEach((ch, i) => { if (/[A-Z]/.test(ch)) L.push(i); }); mask[L[0]] = 'CDEFGHJKLMNPQRSTUVWX'; mask[L[1]] = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; mask[L[2]] = 'ABCDEFGHJKLMNPQRSTUV'; }
  const first = mask.findIndex(m => m);
  return ovPush({ t: 'coord', title, v: s.split(''), mask, pos: first, cb, fmt });
}
function openNum(o) {          // fixed-width digits with optional sign, e.g. {title,value,digits:5,dec:0,min,max,unit,cb}
  const dg = o.digits || 4, v = Math.abs(Math.round((o.value || 0) * Math.pow(10, o.dec || 0))), s = String(v).padStart(dg, '0').slice(-dg), sign = o.signed ? ((o.value || 0) < 0 ? '-' : '+') : '';
  return ovPush({ t: 'num', title: o.title, v: (sign + s).split(''), signed: !!o.signed, pos: sign ? 1 : 0, dec: o.dec || 0, min: o.min, max: o.max, unit: o.unit || '', cb: o.cb, hint: o.hint || '', first: sign ? 1 : 0 });
}
function openTime(o) { return openNum({ title: o.title, value: o.value, digits: 4, cb: o.cb, hint: 'hh:mm', unit: '', _time: true }); }

function ovKey(k, o) {
  const cyc = (set, ch, d) => { const i = set.indexOf(ch); return set[(i + d + set.length) % set.length]; };
  if (o.t === 'menu') {
    const n = o.items.length, mv = d => { let i = o.sel; for (let g = 0; g < n; g++) { i = (i + d + n) % n; if (!o.items[i].dis) { o.sel = i; break; } } };
    if (k === 'UP') mv(-1); else if (k === 'DOWN') mv(1);
    else if (k === 'ENTER') { const it = o.items[o.sel]; if (it && !it.dis) { ovPop(); if (it.fn) it.fn(); } }
    else if (k === 'QUIT' || k === 'PAGE') ovPop();
    else if (k === 'MENU') { ovPop(); if (o.opt) openMainMenu(); }
    return true;
  }
  if (o.t === 'msg') {
    if (k === 'LEFT' || k === 'UP') o.sel = Math.max(0, o.sel - 1); else if (k === 'RIGHT' || k === 'DOWN') o.sel = Math.min(o.btns.length - 1, o.sel + 1);
    else if (k === 'ENTER') { ovPop(); if (o.cb) o.cb(o.btns[o.sel], o.sel); } else if (k === 'QUIT') { ovPop(); if (o.cb && o.btns.length > 1) o.cb(null, -1); }
    return true;
  }
  if (o.t === 'text') {
    if (k === 'UP' || k === 'DOWN') { o.fresh = false; o.v[o.pos] = cyc(o.chars, o.v[o.pos], k === 'UP' ? -1 : 1); }
    else if (k === 'RIGHT') o.pos = Math.min(o.len - 1, o.pos + 1); else if (k === 'LEFT') o.pos = Math.max(0, o.pos - 1);
    else if (k === 'ENTER') { const s = o.v.join('').replace(/\s+$/, ''); ovPop(); if (o.cb) o.cb(s); }
    else if (k === 'QUIT') ovPop();
    else if (k.length === 1 && k !== ' ' || k === ' ') { const ch = k.toUpperCase(); if (o.chars.includes(ch)) { if (o.fresh) { o.v = o.v.map(() => o.pad); o.fresh = false; } o.v[o.pos] = ch; o.pos = Math.min(o.len - 1, o.pos + 1); } }
    else if (k === 'BACKSPACE') { o.v[o.pos] = o.pad; o.pos = Math.max(0, o.pos - 1); }
    return true;
  }
  if (o.t === 'coord') {
    const mv = d => { let i = o.pos + d; while (i >= 0 && i < o.v.length && !o.mask[i]) i += d; if (i >= 0 && i < o.v.length) o.pos = i; };
    if (k === 'UP' || k === 'DOWN') o.v[o.pos] = cyc(o.mask[o.pos], o.v[o.pos], k === 'UP' ? 1 : -1);
    else if (k === 'RIGHT') mv(1); else if (k === 'LEFT') mv(-1);
    else if (k === 'ENTER') { const p = parsePos(o.v.join(''), o.fmt); if (!p) { msg('Invalid position', 'err'); } else { ovPop(); if (o.cb) o.cb(p); } }
    else if (k === 'QUIT') ovPop();
    else if (k.length === 1 && o.mask[o.pos] && o.mask[o.pos].includes(k.toUpperCase())) { o.v[o.pos] = k.toUpperCase(); mv(1); }
    return true;
  }
  if (o.t === 'num') {
    const mv = d => { const i = o.pos + d; if (i >= o.first && i < o.v.length) o.pos = i; };
    if (k === 'UP' || k === 'DOWN') { if (o.signed && o.pos === 0) o.v[0] = o.v[0] === '+' ? '-' : '+'; else o.v[o.pos] = String((+o.v[o.pos] + (k === 'UP' ? 1 : 9)) % 10); }
    else if (k === 'RIGHT') mv(1); else if (k === 'LEFT') mv(-1);
    else if (k === 'ENTER') {
      let n = +(o.v.slice(o.signed ? 1 : 0).join('')) / Math.pow(10, o.dec); if (o.signed && o.v[0] === '-') n = -n;
      if (o.min != null) n = Math.max(o.min, n); if (o.max != null) n = Math.min(o.max, n); ovPop(); if (o.cb) o.cb(n);
    } else if (k === 'QUIT') ovPop();
    else if (/^\d$/.test(k)) { o.v[o.pos] = k; mv(1); }
    return true;
  }
  return false;
}
function ovDraw(o) {
  const c = UI.x;
  if (o.t === 'menu') {
    const n = o.items.length, vis = Math.min(n, 9), rh = 15; let tw = Math.max(110, o.w || 0, TW(o.title, 10) + 16); o.items.forEach(i => { tw = Math.max(tw, TW(i.t, 11) + 44); });
    const bw = Math.min(tw, 250), bh = vis * rh + 6 + (o.title ? 14 : 0), x = o.opt ? W - bw - 6 : Math.round((W - bw) / 2), y = o.opt ? 20 : Math.round((H - bh) / 2);
    if (o.sel < o.off) o.off = o.sel; if (o.sel >= o.off + vis) o.off = o.sel - vis + 1;
    RR(x + 2, y + 2, bw, bh, 5, 'rgba(0,0,0,.35)'); RR(x, y, bw, bh, 5, '#f4f6f8', '#223', 1.5);
    let yy = y + 3; if (o.title) { RR(x + 1, y + 1, bw - 2, 13, 4, COL.blue); T(o.title, x + bw / 2, y + 11, { a: 'center', c: '#fff', s: 10 }); yy += 14; }
    for (let i = 0; i < vis; i++) { const it = o.items[o.off + i], sel = o.off + i === o.sel; if (sel) RR(x + 3, yy - 1, bw - 6, rh - 1, 3, COL.hi); T(it.t, x + 9, yy + 10, { c: it.dis ? '#9aa4ae' : COL.ink, w: bw - 36 }); if (it.chk) T('●', x + bw - 8, yy + 10, { a: 'right', s: 9 }); yy += rh; }
    if (n > vis) { const th = (bh - 8) * vis / n; RR(x + bw - 5, y + 4 + (bh - 8 - th) * o.off / (n - vis), 3, th, 1, '#8a96a3'); }
  } else if (o.t === 'msg') {
    const bw = 236, lines = o.lines.slice(0, 5), bh = 30 + lines.length * 13 + 22, x = (W - bw) / 2, y = (H - bh) / 2;
    RR(x + 2, y + 2, bw, bh, 6, 'rgba(0,0,0,.4)'); RR(x, y, bw, bh, 6, '#f7f8fa', o.kind === 'err' ? COL.red : '#223', 2);
    RR(x + 1, y + 1, bw - 2, 15, 5, o.kind === 'err' ? COL.red : o.kind === 'alarm' ? COL.amber : COL.blue); T(o.title || 'Message', x + bw / 2, y + 12, { a: 'center', c: '#fff', s: 11 });
    lines.forEach((l, i) => T(l, x + bw / 2, y + 32 + i * 13, { a: 'center', w: bw - 12 }));
    const bn = o.btns.length, bwid = 56, gx = x + bw / 2 - (bn * bwid + (bn - 1) * 8) / 2;
    o.btns.forEach((b, i) => { const bx = gx + i * (bwid + 8), by = y + bh - 22; RR(bx, by, bwid, 16, 4, i === o.sel ? COL.hi : '#e3e8ec', '#445', 1); T(b, bx + bwid / 2, by + 12, { a: 'center' }); });
  } else if (o.t === 'text' || o.t === 'coord' || o.t === 'num') {
    const s = o.v.join(''), wid = Math.max(150, TW(s, 14) + 28 + (o.unit ? TW(o.unit, 10) + 6 : 0), TW(o.title, 10) + 20), h = 62 + (o.t === 'text' && o.sug ? 14 : 0), x = (W - wid) / 2, y = 62;
    RR(x + 2, y + 2, wid, h, 6, 'rgba(0,0,0,.4)'); RR(x, y, wid, h, 6, '#f7f8fa', '#223', 2); RR(x + 1, y + 1, wid - 2, 14, 5, COL.blue); T(o.title, x + wid / 2, y + 12, { a: 'center', c: '#fff', s: 10 });
    c.font = 'bold 14px monospace'; const cw = c.measureText('0').width; let cx = x + (wid - cw * s.length - (o.unit ? TW(o.unit, 10) + 6 : 0)) / 2;
    o.v.forEach((ch, i) => { const sel = i === o.pos, ed = o.t === 'coord' ? !!o.mask[i] : true; if (sel) RR(cx - 1, y + 24, cw + 2, 18, 2, COL.hi); else if (ed) RR(cx - 1, y + 24, cw + 2, 18, 2, '#e6ebef'); T(ch === ' ' ? '' : ch, cx + cw / 2, y + 38, { a: 'center', s: 14, c: ed ? COL.ink : '#556' }); cx += cw; });
    if (o.unit) T(o.unit, cx + 5, y + 38, { s: 10 });
    if (o.t === 'text' && o.sug) { const m = o.sug(s.replace(/\s+$/, '')); T(m || '', x + wid / 2, y + 58, { a: 'center', s: 10, w: wid - 10, c: COL.blue }); }
    T(o.hint || (o.t === 'coord' ? 'Up/Down: change · Left/Right: move · ENTER: OK' : 'Up/Down: character · Left/Right: move · ENTER: OK'), x + wid / 2, y + h - 5 - (o.t === 'text' && o.sug ? 0 : 0), { a: 'center', s: 8, b: false, c: '#556', w: wid - 8 });
  }
}

/* ---------------- sheets: rows of label + field / check / button / list items ---------------- */
function drawSheet(sh, x, y, w, h, opt) {
  opt = opt || {}; const rh = opt.rh || 17, rows = sh.rows, vis = Math.floor(h / rh);
  if (sh.sel < sh.off) sh.off = sh.sel; if (sh.sel >= sh.off + vis) sh.off = sh.sel - vis + 1;
  for (let i = 0; i < vis && sh.off + i < rows.length; i++) {
    const r = rows[sh.off + i], yy = y + i * rh, sel = sh.off + i === sh.sel && sh.focus !== false;
    if (r.k === 'tabs') {
      let tx = x + 2; const fs = r.names.reduce((a, n) => a + TW(n, 10) + 12, 0) > w - 4 ? 8 : 10; r.names.forEach((nm, j) => { const tw = TW(nm, fs) + (fs < 10 ? 6 : 10); const on = j === r.cur; RR(tx, yy, tw, rh - 2, 3, on ? (sel ? COL.hi : '#fff') : COL.tab, '#8794a1', 1); T(nm, tx + tw / 2, yy + 11, { a: 'center', s: fs, c: on ? COL.ink : '#40505f' }); tx += tw + 2; }); continue;
    }
    if (r.k === 'text') { T(r.text, x + 4, yy + 11, { s: r.s || 10, b: r.b === true, c: r.c || '#334', w: w - 8 }); continue; }
    if (r.k === 'sep') { LN(x + 3, yy + 8, x + w - 3, yy + 8, '#aab4be', 1); continue; }
    if (r.k === 'item') {                                         // list item: columns [{x,a,t,c,w}]
      if (sel) RR(x + 1, yy, w - 2, rh - 1, 2, COL.hi); r.cols().forEach(cl => T(cl.t, x + cl.x, yy + 11, { a: cl.a || 'left', c: cl.c || COL.ink, w: cl.w, s: cl.s || 10 })); continue;
    }
    if (r.k === 'btn') { const bw = TW(r.label, 10) + 18, bx = r.right ? x + w - bw - 3 : x + 3 + (r.dx || 0); RR(bx, yy, bw, rh - 2, 4, sel ? COL.hi : '#e9edf1', '#445', 1); T(r.label, bx + bw / 2, yy + 11, { a: 'center', s: 10, c: r.dis ? '#9aa4ae' : COL.ink }); continue; }
    const lw = r.lw || Math.floor(w * 0.46); T(r.label, x + 4, yy + 11, { s: 10, w: lw - 4, c: r.dis ? '#7f8a94' : COL.ink });
    const vx = x + lw, vw = w - lw - 3;
    if (r.k === 'check') { RR(vx, yy + 1, 13, 13, 2, '#fff', '#445', 1); if (r.get()) { T('✓', vx + 7, yy + 12, { a: 'center', s: 12, c: '#0a7a1e' }); } if (sel) RR(vx - 1, yy, 15, 15, 3, null, COL.hi, 2); continue; }
    const txt = typeof r.val === 'function' ? r.val() : r.val; RR(vx, yy, vw, rh - 2, 3, sel ? COL.hi : r.ro ? '#e9edf1' : COL.field, sel ? '#8a7400' : '#8794a1', 1);
    T(txt, r.al === 'left' ? vx + 4 : vx + vw - 4, yy + 11, { a: r.al === 'left' ? 'left' : 'right', s: 10, w: vw - 6, c: r.ro ? '#44525f' : COL.ink });
  }
  if (rows.length > vis) { const th = h * vis / rows.length; RR(x + w - 2, y + (h - th) * (sh.off / Math.max(1, rows.length - vis)), 2, th, 1, '#7b8794'); }
}
function sheetKey(sh, k) {                          // returns true if used
  const rows = sh.rows, ok = r => r && r.k !== 'text' && r.k !== 'sep' && !r.skip;
  const mv = d => { let i = sh.sel; for (let g = 0; g < rows.length; g++) { i += d; if (i < 0 || i >= rows.length) return false; if (ok(rows[i])) { sh.sel = i; return true; } } return false; };
  const r = rows[sh.sel];
  if (r && r.k === 'tabs' && (k === 'LEFT' || k === 'RIGHT')) { r.cur = (r.cur + (k === 'RIGHT' ? 1 : r.names.length - 1)) % r.names.length; if (r.on) r.on(r.cur); return true; }
  if (k === 'UP') { return mv(-1); } if (k === 'DOWN') { return mv(1); }
  if (k === 'ENTER' && r) { if (r.k === 'check') { r.set(!r.get()); return true; } if (r.act && !r.dis) { r.act(); return true; } }
  if (r && r.k === 'item' && r.left && k === 'LEFT') { r.left(); return true; }
  return false;
}
const newSheet = rows => ({ rows, sel: Math.max(0, rows.findIndex(r => r.k !== 'text' && r.k !== 'sep')), off: 0 });

/* ---------------- header for sub pages ---------------- */
function header(title, sub) { const c = UI.x; c.fillStyle = COL.blue; c.fillRect(0, 0, W, 16); T(title, 6, 12, { c: '#fff', s: 11 }); if (sub) T(sub, W - 6, 12, { a: 'right', c: '#cfe0ff', s: 9, b: false }); }
function pageBg() { UI.x.fillStyle = COL.bg; UI.x.fillRect(0, 0, W, H); }

/* ---------------- sub pages (full screen, closed with PAGE) ---------------- */
function subPush(p) { UI.sub.push(p); redraw(); return p; }
function subPop() { const p = UI.sub.pop(); if (p && p.onClose) p.onClose(); redraw(); return p; }
function toastMsgDraw() {
  const m = S.msgs[0]; if (!m) return;
  const bw = 226, x = (W - bw) / 2, y = 150; const col = m.kind === 'err' || m.kind === 'alarm' ? COL.amber : COL.blue;
  RR(x + 2, y + 2, bw, 44, 5, 'rgba(0,0,0,.4)'); RR(x, y, bw, 44, 5, '#fffdf0', '#222', 2); RR(x + 1, y + 1, bw - 2, 13, 4, col); T('Message', x + bw / 2, y + 11, { a: 'center', c: '#fff', s: 10 });
  T(m.text, x + bw / 2, y + 28, { a: 'center', s: 11, w: bw - 10 }); T('Press ENTER to acknowledge', x + bw / 2, y + 40, { a: 'center', s: 8, b: false, c: '#556' });
}
