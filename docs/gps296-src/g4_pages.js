/* ---------- 4 · the five Aviation pages: Map, Terrain, Panel, Active Route, Position Data ---------- */
const FIELDS = {
  GS: { n: 'Ground Speed', g: () => [S.on ? fSpd(S.gs) : '---', U.spd()] }, TRK: { n: 'Track', g: () => [S.gs > 0.5 ? hdgTxt(S.trk) : '---°', ''] },
  DIS: { n: 'Dist to Next', g: () => { const L = legInfo(); return [L ? fDist2(L.dis) : '---', U.dist()]; } }, DST: { n: 'Dist to Dest', g: () => { const d = totalToDest(); return [d != null ? fDist2(d) : '---', U.dist()]; } },
  ETE: { n: 'ETE to Next', g: () => { const L = legInfo(); return [L && L.ete != null ? fmtTime(L.ete) : '--:--', '']; } },
  DTE: { n: 'ETE to Dest', g: () => { const d = totalToDest(); return [d != null && S.gs > 1 ? fmtTime(d / S.gs * 3600) : '--:--', '']; } },
  ETA: { n: 'ETA at Next', g: () => { const L = legInfo(); return [L && L.eta ? clock(L.eta).slice(0, 5) : '--:--', 'UTC']; } },
  BRG: { n: 'Bearing', g: () => { const L = legInfo(); return [L ? hdgTxt(L.brg) : '---°', '']; } }, DTK: { n: 'Desired Track', g: () => { const L = legInfo(); return [L ? hdgTxt(L.dtk) : '---°', '']; } },
  XTK: { n: 'Cross Track Err', g: () => { const L = legInfo(); return [L ? fDist2(Math.abs(L.xt)) + (L.xt > 0.005 ? 'R' : L.xt < -0.005 ? 'L' : '') : '---', U.dist()]; } },
  ALT: { n: 'Altitude', g: () => [fAlt(S.alt), U.altU()] }, VSI: { n: 'Vertical Speed', g: () => [fVs(S.vs), U.vsU()] }, WPT: { n: 'Next Waypoint', g: () => { const L = legInfo(); return [L ? L.to.id : '------', '']; } },
  TOD: { n: 'Time of Day', g: () => [clock(S.simClock).slice(0, 8), 'UTC'] }, ODO: { n: 'Odometer', g: () => [fDist2(P.trip.odo), U.dist()] }, MAX: { n: 'Max Speed', g: () => [fSpd(P.trip.max), U.spd()] },
  MOV: { n: 'Moving Time', g: () => [fmtHMS(P.trip.moveS), ''] }, STP: { n: 'Stopped Time', g: () => [fmtHMS(P.trip.stopS), ''] },
  VNV: { n: 'VNAV Deviation', g: () => { const v = vnavState(); return [v && v.dev != null ? fAlt(v.dev) : '---', U.altU()]; } }
};
const FIELD_IDS = Object.keys(FIELDS);
const clock = t => { const d = new Date(t); const p = n => String(n).padStart(2, '0'); return p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()) + ':' + p(d.getUTCSeconds()); };
const dateStr = t => { const d = new Date(t), M = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']; return String(d.getUTCDate()).padStart(2, '0') + ' ' + M[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
function fieldBox(id, x, y, w, h, dark) {
  const f = FIELDS[id] || FIELDS.GS, v = f.g(); RR(x, y, w, h, 3, dark ? '#10161d' : '#fff', dark ? '#5d6b78' : '#7b8794', 1);
  T(f.n.toUpperCase(), x + 3, y + 8, { s: 7, c: dark ? '#9fb0c0' : '#556', b: false, w: w - 4 }); T(v[0], x + w - 3 - (v[1] ? TW(v[1], 8) + 2 : 0), y + h - 4, { a: 'right', s: 13, c: dark ? '#fff' : COL.ink }); if (v[1]) T(v[1], x + w - 3, y + h - 4, { a: 'right', s: 8, c: dark ? '#9fb0c0' : '#556' });
}

/* ---------------- base map data (decoded once) ---------------- */
const BASE = (function () {
  const out = { land: [], prov: [], riv: [], lake: [], road: [], pl: [] }; const Tm = window.THA_MAP; if (!Tm) return out;
  const dec = a => { const o = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; o.push([y / 1000, x / 1000]); } return o; }, bb = pts => { let a = 99, b = -99, c = 999, d = -999; pts.forEach(p => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); }); return [a, b, c, d]; };
  (Tm.land || []).forEach(l => (l.r || []).forEach(r => { const p = dec(r); out.land.push({ th: l.n === 'Thailand', p, b: bb(p) }); }));
  (Tm.prov || []).forEach(l => (l.r || []).forEach(r => { const p = dec(r); out.prov.push({ p, b: bb(p) }); }));
  (Tm.riv || []).forEach(l => (l.l || []).forEach(r => { const p = dec(r); out.riv.push({ p, b: bb(p) }); }));
  (Tm.lake || []).forEach(l => (l.r || []).forEach(r => { const p = dec(r); out.lake.push({ p, b: bb(p) }); }));
  (Tm.road || []).forEach(l => (l.l || []).forEach(r => { const p = dec(r); out.road.push({ p, b: bb(p), t: l.t }); }));
  (Tm.pl || []).forEach(p => { if (p[6] === 'THA') out.pl.push({ n: p[0], lon: p[1], lat: p[2], pop: p[3], k: p[4] }); });
  return out;
})();
const SCALES = [[20, 'ft'], [50, 'ft'], [100, 'ft'], [200, 'ft'], [300, 'ft'], [500, 'ft'], [800, 'ft'], [1000, 'ft']].concat([0.2, 0.3, 0.5, 0.8, 1, 1.5, 2, 3, 5, 8, 12, 20, 30, 50, 80, 120, 200, 300, 500, 800].map(v => [v, 'nm']));
const scaleNm = i => SCALES[i][1] === 'ft' ? SCALES[i][0] / 6076.12 : SCALES[i][0];
function scaleTxt(i) { const [v, u] = SCALES[i]; if (u === 'ft') return P.units.alt.startsWith('Feet') ? v + 'ft' : Math.round(v * 0.3048) + 'm'; const k = U.kD(); const q = v * k; return (q < 1 ? q.toFixed(2).replace(/0$/, '') : q < 10 ? +q.toFixed(1) : Math.round(q)) + U.dist(); }
function mkProj(cen, nm, up, cx, cy) {
  const pxNm = 50 / nm, ca = Math.cos(up * D2R), sa = Math.sin(up * D2R), k = Math.cos(cen.lat * D2R) * 60;
  return {
    pxNm, up, cx, cy, cen,
    p: (lat, lon) => { const dx = (lon - cen.lon) * k, dy = (lat - cen.lat) * 60, xr = dx * ca - dy * sa, yr = dx * sa + dy * ca; return [cx + xr * pxNm, cy - yr * pxNm]; },
    u: (x, y) => { const xr = (x - cx) / pxNm, yr = (cy - y) / pxNm, dx = xr * ca + yr * sa, dy = -xr * sa + yr * ca; return { lat: cen.lat + dy / 60, lon: cen.lon + dx / k }; }
  };
}
function polyPath(c, PJ, pts, b, vp) {
  if (b && (b[1] < vp.la0 || b[0] > vp.la1 || b[3] < vp.lo0 || b[2] > vp.lo1)) return false;
  let step = 1; if (pts.length > 120) { const px = PJ.pxNm * 60 * 0.0016; if (px < 0.7) step = Math.min(8, Math.floor(1 / Math.max(0.05, px))); }
  c.beginPath(); for (let i = 0; i < pts.length; i += step) { const q = PJ.p(pts[i][0], pts[i][1]); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } return true;
}
/* ---------------- the Map page ---------------- */
const MAP = { zi: P.mapZoom || 10, pan: null, clr: 0, view: null };
function mapView(x0, y0, w, h, o) {
  const c = UI.x; o = o || {}; const nm = o.nm || scaleNm(o.zi != null ? o.zi : MAP.zi), tu = o.north === false || P.display.orient === 'Track Up' ? S.trk : 0;
  const cen = o.cen || S.pos, cx = x0 + w / 2, cy = y0 + (o.pan ? h / 2 : (tu ? h * 0.68 : h / 2)), PJ = mkProj(cen, nm, tu, cx, cy);
  const tl = PJ.u(x0 - 20, y0 - 20), br = PJ.u(x0 + w + 20, y0 + h + 20), tr = PJ.u(x0 + w + 20, y0 - 20), bl = PJ.u(x0 - 20, y0 + h + 20);
  const vp = { la0: Math.min(tl.lat, br.lat, tr.lat, bl.lat), la1: Math.max(tl.lat, br.lat, tr.lat, bl.lat), lo0: Math.min(tl.lon, br.lon, tr.lon, bl.lon), lo1: Math.max(tl.lon, br.lon, tr.lon, bl.lon) };
  c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.fillStyle = COL.mapSea; c.fillRect(x0, y0, w, h);
  const wide = nm >= 8;
  BASE.land.forEach(L => { if (polyPath(c, PJ, L.p, L.b, vp)) { c.fillStyle = L.th ? COL.mapLand : COL.mapNb; c.fill(); c.strokeStyle = '#8c8a7e'; c.lineWidth = 1; c.stroke(); } });
  BASE.lake.forEach(L => { if (polyPath(c, PJ, L.p, L.b, vp)) { c.fillStyle = COL.mapSea; c.fill(); } });
  if (nm <= 250 && MAP.clr < 2) { c.strokeStyle = '#c4bfae'; c.lineWidth = 0.6; BASE.prov.forEach(L => { if (polyPath(c, PJ, L.p, L.b, vp)) c.stroke(); }); }
  if (nm <= 120) { c.strokeStyle = '#7fb0d8'; c.lineWidth = 1; BASE.riv.forEach(L => { if (polyPath(c, PJ, L.p, L.b, vp)) c.stroke(); }); }
  if (nm <= 30 && MAP.clr < 2) { c.strokeStyle = '#b0865a'; c.lineWidth = 1; BASE.road.forEach(L => { if (polyPath(c, PJ, L.p, L.b, vp)) c.stroke(); }); }
  if (nm <= 120 && MAP.clr < 2) { BASE.pl.forEach(p => { if (p.lat < vp.la0 || p.lat > vp.la1 || p.lon < vp.lo0 || p.lon > vp.lo1) return; const q = PJ.p(p.lat, p.lon); c.fillStyle = '#555'; c.fillRect(q[0] - 1.5, q[1] - 1.5, 3, 3); if (MAP.clr < 1) T(p.n, q[0] + 4, q[1] + 3, { s: 8, b: false, c: '#444' }); }); }
  /* airspace */
  if (nm <= 200 && MAP.clr < 3 && !o.noAir) zones().forEach(z => {
    const col = z.kind === 'TMA' ? '#b0007c' : '#2a52be'; c.strokeStyle = col; c.lineWidth = 1.2; c.setLineDash(z.kind === 'TMA' ? [] : [4, 2]);
    if (z.c && z.r) { if (z.c[0] < vp.la0 - 1 || z.c[0] > vp.la1 + 1 || z.c[1] < vp.lo0 - 1 || z.c[1] > vp.lo1 + 1) { c.setLineDash([]); return; } const q = PJ.p(z.c[0], z.c[1]); c.beginPath(); c.arc(q[0], q[1], z.r * PJ.pxNm, 0, 6.2832); c.stroke(); }
    else if (z.p) { c.beginPath(); z.p.forEach((q, i) => { const s = PJ.p(q[0], q[1]); i ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); }); c.closePath(); c.stroke(); }
    c.setLineDash([]);
  });
  /* waypoints */
  const inV = it => it.lat > vp.la0 && it.lat < vp.la1 && it.lon > vp.lo0 && it.lon < vp.lo1, lab = (t, q, col) => { if (MAP.clr < 2 || o.big) T(t, q[0] + 7, q[1] + 3, { s: 9, c: col }); };
  const drawn = [];
  DB.items.concat((P.user || []).map(w => Object.assign({ type: 'USR' }, w))).forEach(it => {
    if (!inV(it)) return; if (it.type === 'INT' && (nm > 30 || it.vfr && nm > 12)) return; if ((it.type === 'VOR' || it.type === 'NDB') && nm > 120) return; if (it.type === 'APT' && nm > 300) return; if (it.type === 'USR' && nm > 120) return;
    const q = PJ.p(it.lat, it.lon); drawn.push({ it, q });
    if (it.type === 'APT') {
      const tw = /IFR/.test(it.traffic || ''); const col = tw ? '#1c47b8' : '#0b7a8a';
      if (nm <= 8) { it.rw.forEach((r, i) => { if (i % 2) return; const q2 = it.rw[i + 1] ? PJ.p(it.rw[i + 1][5], it.rw[i + 1][6]) : null, q1 = PJ.p(r[5], r[6]); if (!q2) return; c.beginPath(); c.moveTo(q1[0], q1[1]); c.lineTo(q2[0], q2[1]); c.strokeStyle = '#222'; c.lineWidth = Math.max(2, r[3] / 1852 * PJ.pxNm * 1.1); c.stroke(); if (nm <= 3) { T(r[0], q1[0], q1[1] - 4, { s: 8, a: 'center', c: '#222' }); T(it.rw[i + 1][0], q2[0], q2[1] - 4, { s: 8, a: 'center', c: '#222' }); } }); }
      if (nm > 3 || !it.rw.length) { c.beginPath(); c.arc(q[0], q[1], 5, 0, 6.2832); c.strokeStyle = col; c.lineWidth = 2; c.stroke(); c.beginPath(); c.moveTo(q[0] - 7, q[1]); c.lineTo(q[0] + 7, q[1]); c.moveTo(q[0], q[1] - 7); c.lineTo(q[0], q[1] + 7); c.lineWidth = 1; c.stroke(); lab(it.id, q, col); }
      else lab(it.id, [q[0] + 4, q[1] - 12], col);
    } else if (it.type === 'VOR') { c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * 1.0472; c.lineTo(q[0] + 6 * Math.cos(a), q[1] + 6 * Math.sin(a)); } c.closePath(); c.strokeStyle = '#1c47b8'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#1c47b8'; c.fillRect(q[0] - 1, q[1] - 1, 2, 2); lab(it.id, q, '#1c47b8'); }
    else if (it.type === 'NDB') { c.beginPath(); c.setLineDash([2, 2]); c.arc(q[0], q[1], 6, 0, 6.2832); c.strokeStyle = '#8a2be2'; c.lineWidth = 1.5; c.stroke(); c.setLineDash([]); c.fillStyle = '#8a2be2'; c.fillRect(q[0] - 1, q[1] - 1, 2, 2); lab(it.id, q, '#8a2be2'); }
    else if (it.type === 'INT') { c.beginPath(); c.moveTo(q[0], q[1] - 5); c.lineTo(q[0] + 5, q[1] + 4); c.lineTo(q[0] - 5, q[1] + 4); c.closePath(); c.strokeStyle = '#555'; c.lineWidth = 1.2; c.stroke(); lab(it.id, q, '#444'); }
    else { c.fillStyle = '#c01020'; c.fillRect(q[0] - 1, q[1] - 6, 1.5, 10); c.beginPath(); c.moveTo(q[0], q[1] - 6); c.lineTo(q[0] + 7, q[1] - 3); c.lineTo(q[0], q[1] - 1); c.fill(); lab(it.id, q, '#a00'); }
  });
  /* route / Go To */
  const n = S.nav; if (n) {
    const pts = []; if (n.kind === 'goto') pts.push(n.from); else for (let i = 0; i < n.wps.length; i++) pts.push(n.wps[i]);
    const route = n.kind === 'goto' ? [n.from, n.wps[0]] : n.wps; c.lineWidth = 3;
    for (let i = 1; i < route.length; i++) { const a = PJ.p(route[i - 1].lat, route[i - 1].lon), b = PJ.p(route[i].lat, route[i].lon); const act = n.kind === 'goto' || i === n.idx; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.strokeStyle = act ? COL.mag : '#e59bd0'; c.lineWidth = act ? 3 : 2.5; c.stroke(); }
    if (n.kind !== 'goto') { const a = PJ.p(S.pos.lat, S.pos.lon), b = PJ.p(n.wps[n.idx].lat, n.wps[n.idx].lon); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.strokeStyle = COL.mag; c.lineWidth = 1.2; c.setLineDash([3, 3]); c.stroke(); c.setLineDash([]); }
    n.wps.forEach((w, i) => { const q = PJ.p(w.lat, w.lon); c.beginPath(); c.arc(q[0], q[1], 4, 0, 6.2832); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = COL.mag; c.lineWidth = 2; c.stroke(); if (!drawn.some(d => d.it.id === w.id)) T(w.id, q[0] + 7, q[1] + 3, { s: 9, c: COL.mag }); });
  }
  /* track log */
  if (S.track.length > 1 && !o.noTrack) { c.beginPath(); S.track.forEach((t, i) => { const q = PJ.p(t.lat, t.lon); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.strokeStyle = '#3a3a3a'; c.lineWidth = 1.4; c.setLineDash([2, 2]); c.stroke(); c.setLineDash([]); }
  /* own aircraft */
  const ac = PJ.p(S.pos.lat, S.pos.lon), rot = (S.trk - tu) * D2R; c.save(); c.translate(ac[0], ac[1]); c.rotate(rot); c.beginPath(); c.moveTo(0, -9); c.lineTo(6, 7); c.lineTo(0, 3); c.lineTo(-6, 7); c.closePath(); c.fillStyle = '#111'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1; c.stroke(); c.restore();
  c.restore(); return { PJ, drawn, vp, nm };
}
function mapHit(PJ, drawn, x, y) { let b = null; drawn.forEach(d => { const dd = Math.hypot(d.q[0] - x, d.q[1] - y); if (dd < 11 && (!b || dd < b.dd)) b = { it: d.it, dd }; }); return b && b.it; }
function drawMapPage() {
  const c = UI.x, top = 24, V = mapView(0, top, W, H - top, { pan: MAP.pan, cen: MAP.pan || S.pos, big: false }); MAP.view = V;
  /* field bar */
  c.fillStyle = '#10161d'; c.fillRect(0, 0, W, top); const ids = P.fields.map, bw = W / ids.length; ids.forEach((id, i) => { const f = FIELDS[id] || FIELDS.GS, v = f.g(); T(f.n.toUpperCase(), i * bw + 4, 8, { s: 7, c: '#9fb0c0', b: false, w: bw - 6 }); T(v[0], i * bw + bw - 3 - (v[1] ? TW(v[1], 7) + 2 : 0), 21, { a: 'right', s: 14, c: '#fff' }); if (v[1]) T(v[1], i * bw + bw - 3, 21, { a: 'right', s: 7, c: '#9fb0c0' }); if (i) LN(i * bw, 2, i * bw, top - 2, '#4a5866', 1); });
  /* scale + north arrow */
  { const st = scaleTxt(MAP.zi), sw = TW(st, 10) + 12; RR(4, H - 17, sw, 13, 3, 'rgba(255,255,255,.85)', '#667', 1); T(st, 10, H - 7, { s: 10 }); }
  if (P.display.orient === 'Track Up') { c.save(); c.translate(W - 14, top + 14); c.rotate(-S.trk * D2R); c.beginPath(); c.moveTo(0, -9); c.lineTo(4, 3); c.lineTo(-4, 3); c.closePath(); c.fillStyle = '#c00'; c.fill(); c.restore(); T('N', W - 14, top + 28, { a: 'center', s: 9 }); }
  if (MAP.pan) {
    const q = [W / 2, top + (H - top) / 2]; LN(q[0] - 9, q[1], q[0] + 9, q[1], '#000', 1.5); LN(q[0], q[1] - 9, q[0], q[1] + 9, '#000', 1.5); c.beginPath(); c.arc(q[0], q[1], 5, 0, 6.2832); c.strokeStyle = '#000'; c.lineWidth = 1.5; c.stroke();
    const hit = mapHit(V.PJ, V.drawn, q[0], q[1]); MAP.hit = hit || null;
    RR(2, top + 2, 190, 34, 4, 'rgba(255,255,230,.95)', '#445', 1);
    if (hit) { T(hit.id + '  ' + (TYPES[hit.type] || ''), 7, top + 14, { s: 10 }); T((hit.name || '').slice(0, 30), 7, top + 25, { s: 9, b: false }); const d = distNm(S.pos, hit); T(fDist(d) + '  ' + hdgTxt(brgTrue(S.pos, hit)), 7, top + 34, { s: 8, b: false }); }
    else { const p = MAP.pan; const s2 = fmtPos2(p, P.loc.fmt); T(s2[0], 7, top + 15, { s: 10 }); T(s2[1], 7, top + 26, { s: 10 }); T('Map point · ' + fDist(distNm(S.pos, p)) + ' ' + hdgTxt(brgTrue(S.pos, p)), 7, top + 34, { s: 8, b: false }); }
  } else MAP.hit = null;
  /* terrain / obstacle pop-up */
  alertPop();
}
function alertPop() {
  const a = S.lastAlert; if (!a || UI.page === 'terrain' && false) return; const c = UI.x; const col = a.lvl === 'red' ? COL.red : COL.amber; const bw = 138; RR(4, H - 44, bw, 24, 4, '#fffdf0', col, 2); RR(5, H - 43, bw - 2, 10, 3, col); T(a.lvl === 'red' ? 'TERRAIN / OBSTACLE' : 'CAUTION', 4 + bw / 2, H - 35, { a: 'center', c: '#fff', s: 8 }); T(a.txt, 8, H - 25, { s: 8, w: bw - 8 });
}
function mapKey(k) {
  const M = MAP;
  if (k === 'IN') { M.zi = Math.max(0, M.zi - 1); P.mapZoom = M.zi; save(); EV('zoom', SCALES[M.zi][0] + SCALES[M.zi][1]); return true; }
  if (k === 'OUT') { M.zi = Math.min(SCALES.length - 1, M.zi + 1); P.mapZoom = M.zi; save(); EV('zoom', SCALES[M.zi][0] + SCALES[M.zi][1]); return true; }
  if (['UP', 'DOWN', 'LEFT', 'RIGHT'].includes(k)) {
    if (!M.pan) { M.pan = { lat: S.pos.lat, lon: S.pos.lon }; EV('pan'); }
    const nm = scaleNm(M.zi), st = nm * 0.8 * (k === 'UP' || k === 'DOWN' ? 0.6 : 1), up = P.display.orient === 'Track Up' ? S.trk : 0;
    const ang = { UP: 0, RIGHT: 90, DOWN: 180, LEFT: 270 }[k] + up; M.pan = dest(M.pan, ang, st * 0.45 * 1); return true;
  }
  if (k === 'ENTER' && M.pan) {
    const hit = M.hit; if (hit) { openItemPage(hit, { from: 'map' }); return true; }
    openMapPoint(M.pan); return true;
  }
  if (k === 'QUIT' && M.pan) { M.pan = null; return true; }
  if (k === 'ENTER' && !M.pan) { M.clr = (M.clr + 1) % 4; return true; }        // declutter: Clear-1 / 2 / 3
  return false;
}
function openMapPoint(p) {
  const s = fmtPos2(p, P.loc.fmt);
  subPush({ title: 'Map Point', sh: newSheet([{ k: 'text', text: s[0] + (s[1] ? '   ' + s[1] : ''), s: 11, b: true }, { k: 'text', text: fDist(distNm(S.pos, p)) + '  ' + hdgTxt(brgTrue(S.pos, p)) + ' from present position' }, { k: 'sep' },
      { k: 'btn', label: 'Go To', act: () => { startGoTo({ id: 'MAPPT', type: 'USR', lat: p.lat, lon: p.lon, name: 'Map point' }); subPop(); goPage('map'); MAP.pan = null; } },
      { k: 'btn', label: 'Mark as Waypoint', act: () => { const w = markWaypoint(p); msg('Waypoint ' + w.id + ' saved', 'msg'); subPop(); } }]),
    render() { pageBg(); header('Map Point'); drawSheet(this.sh, 6, 24, W - 12, H - 30, { rh: 19 }); }, key(k) { return sheetKey(this.sh, k); } });
}
/* ---------------- Terrain page (sample data) ---------------- */
const TER = { zi: 12 };
function drawTerrainPage() {
  const c = UI.x, nm = scaleNm(TER.zi), top = 0, PJ0 = mkProj(S.pos, nm, S.trk, W / 2, H * 0.68), cell = 8, T0 = P.terrain;
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += cell) for (let x = 0; x < W; x += cell) {
    const q = PJ0.u(x + cell / 2, y + cell / 2), h = terrainFt(q.lat, q.lon); let col = null;
    if (h >= S.alt - 100) col = 'rgba(214,32,32,.85)'; else if (h >= S.alt - T0.caution) col = 'rgba(230,190,20,.78)'; else if (h > 20) { const s = Math.min(1, h / 5000); col = 'rgba(' + (40 + s * 60 | 0) + ',' + (70 + s * 60 | 0) + ',' + (40 + s * 20 | 0) + ',.55)'; }
    if (col) { c.fillStyle = col; c.fillRect(x, y, cell, cell); }
  }
  const tl = PJ0.u(0, 0), br = PJ0.u(W, H), tr = PJ0.u(W, 0), bl = PJ0.u(0, H), b = { la0: Math.min(tl.lat, br.lat, tr.lat, bl.lat), la1: Math.max(tl.lat, br.lat, tr.lat, bl.lat), lo0: Math.min(tl.lon, br.lon, tr.lon, bl.lon), lo1: Math.max(tl.lon, br.lon, tr.lon, bl.lon) };
  obstaclesIn(b).forEach(o => { const q = PJ0.p(o.lat, o.lon); if (q[0] < 0 || q[0] > W || q[1] < 0 || q[1] > H) return; const col = o.msl >= S.alt - 100 ? '#ff4040' : o.msl >= S.alt - T0.caution ? '#ffd23c' : '#e8e8e8'; c.beginPath(); c.moveTo(q[0], q[1] - 6); c.lineTo(q[0] + 3, q[1] + 3); c.lineTo(q[0] - 3, q[1] + 3); c.closePath(); c.strokeStyle = col; c.lineWidth = 1.2; c.stroke(); if (o.lit) { c.beginPath(); c.arc(q[0], q[1] - 7, 1.6, 0, 6.2832); c.fillStyle = col; c.fill(); } if (nm <= 8) T(Math.round(o.msl) + '(' + o.agl + ')', q[0] + 5, q[1] + 3, { s: 7, c: col, b: false }); });
  DB.items.forEach(it => { if (it.type !== 'APT') return; if (it.lat < b.la0 || it.lat > b.la1 || it.lon < b.lo0 || it.lon > b.lo1) return; const q = PJ0.p(it.lat, it.lon); c.beginPath(); c.arc(q[0], q[1], 4, 0, 6.2832); c.strokeStyle = '#7fb8ff'; c.lineWidth = 1.5; c.stroke(); T(it.id, q[0] + 6, q[1] + 3, { s: 8, c: '#9fd0ff' }); });
  /* range rings and own aircraft */
  const ac = [W / 2, H * 0.68]; c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.setLineDash([3, 3]); [0.5, 1].forEach(f => { c.beginPath(); c.arc(ac[0], ac[1], 50 * f * 2 * 0.5 + 25 * f, 0, 6.2832); c.stroke(); }); c.setLineDash([]);
  c.save(); c.translate(ac[0], ac[1]); c.beginPath(); c.moveTo(0, -9); c.lineTo(6, 7); c.lineTo(0, 3); c.lineTo(-6, 7); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.restore();
  const a = terrainAlerts(); if (a && a.at && a.lvl === 'red') { const q = PJ0.p(a.at.lat, a.at.lon); T('✕', q[0], q[1] + 5, { a: 'center', s: 16, c: '#ff3030' }); }
  RR(0, 0, W, 14, 0, 'rgba(0,0,0,.7)'); T('TERRAIN', 4, 11, { c: '#fff', s: 10 }); T('ALT ' + fAlt(S.alt) + U.altU() + ' · caution ' + fAlt(T0.caution), W / 2, 11, { a: 'center', c: '#cfd8e0', s: 9, b: false }); T(scaleTxt(TER.zi), W - 4, 11, { a: 'right', c: '#fff', s: 10 });
  RR(2, H - 15, W - 4, 13, 3, 'rgba(120,0,0,.85)'); T('SAMPLE DATA — NOT REAL TERRAIN · FOR TRAINING ONLY', W / 2, H - 6, { a: 'center', c: '#fff', s: 8 });
  if (!T0.alerts) T('Alerts disabled', 4, 26, { c: '#ffcc66', s: 9 });
  if (a) { const col = a.lvl === 'red' ? COL.red : COL.amber; RR(6, 30, 150, 22, 4, '#fffdf0', col, 2); T(a.txt, 11, 45, { s: 9, w: 140, c: col }); }
}
function terrainKey(k) {
  if (k === 'IN') { TER.zi = Math.max(0, TER.zi - 1); return true; } if (k === 'OUT') { TER.zi = Math.min(SCALES.length - 1, TER.zi + 1); return true; }
  if (k === 'ENTER') { P.terrain.alerts = !P.terrain.alerts; save(); return true; } return false;
}
/* ---------------- Panel page (HSI) ---------------- */
const PNL = { obsEdit: false };
function drawPanelPage() {
  const c = UI.x, L = legInfo(), cx = 162, cy = 128, R = 74; c.fillStyle = '#07090c'; c.fillRect(0, 0, W, H);
  /* top fields */
  fieldBox('GS', 3, 3, 62, 26, true); fieldBox('ALT', W - 3 - 78, 3, 78, 26, true);
  RR(cx - 34, 3, 68, 26, 3, '#10161d', '#5d6b78', 1); T('TRACK', cx - 31, 11, { s: 7, c: '#9fb0c0', b: false }); T(S.gs > 0.5 ? hdgTxt(S.trk) : '---°', cx + 31, 26, { a: 'right', s: 15, c: '#fff' });
  /* compass card (track up) */
  c.save(); c.translate(cx, cy); c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.fillStyle = '#12202e'; c.fill(); c.strokeStyle = '#9fb0c0'; c.lineWidth = 1.5; c.stroke();
  c.rotate(-hdgOut(S.trk) * D2R); for (let a = 0; a < 360; a += 5) { const L1 = a % 30 === 0 ? 9 : a % 10 === 0 ? 6 : 3; c.save(); c.rotate(a * D2R); LN(0, -R, 0, -R + L1, '#cfd8e0', a % 30 === 0 ? 1.6 : 1); if (a % 30 === 0) { c.translate(0, -R + 17); T(a === 0 ? 'N' : a === 90 ? 'E' : a === 180 ? 'S' : a === 270 ? 'W' : String(a / 10), 0, 3, { a: 'center', s: 9, c: '#fff' }); } c.restore(); }
  /* bug (heading reference) */
  const bugTrue = P.bug === 'Auto' ? (L ? L.brg : S.trk) : hdgIn(S.bugUser); c.save(); c.rotate(bugTrue * D2R); c.beginPath(); c.moveTo(0, -R - 1); c.lineTo(6, -R - 8); c.lineTo(-6, -R - 8); c.closePath(); c.fillStyle = '#ff8a00'; c.fill(); c.restore();
  /* course pointer + CDI */
  if (L) {
    c.save(); c.rotate(L.dtk * D2R); const sc = P.cdi, dev = Math.max(-1, Math.min(1, L.xt / sc)) * 42; LN(0, -R + 14, 0, -26, '#ff4fc0', 3); LN(0, 26, 0, R - 14, '#ff4fc0', 3);
    c.beginPath(); c.moveTo(0, -R + 4); c.lineTo(7, -R + 16); c.lineTo(-7, -R + 16); c.closePath(); c.fillStyle = '#ff4fc0'; c.fill();
    for (let i = -2; i <= 2; i++) { if (!i) continue; c.beginPath(); c.arc(i * 21, 0, 2.5, 0, 6.2832); c.strokeStyle = '#fff'; c.lineWidth = 1; c.stroke(); }
    LN(dev, -24, dev, 24, '#ff4fc0', 3);
    c.beginPath(); if (L.toFrom === 'TO') { c.moveTo(0, -19); c.lineTo(5, -10); c.lineTo(-5, -10); } else { c.moveTo(0, 19); c.lineTo(5, 10); c.lineTo(-5, 10); } c.closePath(); c.fillStyle = '#fff'; c.fill(); c.restore();
  }
  c.restore();
  c.beginPath(); c.moveTo(cx, cy - 10); c.lineTo(cx + 7, cy + 9); c.lineTo(cx, cy + 5); c.lineTo(cx - 7, cy + 9); c.closePath(); c.fillStyle = '#ffe21a'; c.fill();
  c.beginPath(); c.moveTo(cx, cy - R - 2); c.lineTo(cx + 5, cy - R - 10); c.lineTo(cx - 5, cy - R - 10); c.closePath(); c.fillStyle = '#fff'; c.fill();
  /* VNAV bar */
  const V = vnavState(); if (V && P.vnav.on) { LN(cx + 56, cy - 40, cx + 56, cy + 40, '#355', 1); if (V.dev != null) { const d = Math.max(-1, Math.min(1, -V.dev / 500)) * 40; RR(cx + 48, cy + d - 2, 16, 4, 1, COL.teal); } }
  /* side fields */
  const nx = L ? L.to.id : '------';
  RR(3, 33, 70, 34, 3, '#10161d', '#5d6b78', 1); T('NEXT', 6, 42, { s: 7, c: '#9fb0c0', b: false }); T(nx, 70, 62, { a: 'right', s: 15, c: '#ff7fd0' });
  fieldBox('DIS', 3, 70, 70, 26, true); fieldBox('ETE', 3, 99, 70, 26, true); fieldBox('VSI', W - 3 - 78, 33, 78, 26, true); fieldBox(L ? 'XTK' : 'BRG', 3, 128, 70, 26, true);
  /* turn rate indicator, CDI scale, OBS */
  RR(W - 3 - 78, 62, 78, 22, 3, '#10161d', '#5d6b78', 1); T('TURN', W - 78, 70, { s: 7, c: '#9fb0c0', b: false }); const tx = W - 3 - 39 + Math.max(-1, Math.min(1, S.turn / 3)) * 30; LN(W - 3 - 69, 78, W - 3 - 9, 78, '#5d6b78', 1); RR(tx - 2, 72, 4, 10, 1, '#fff');
  T('CDI ±' + P.cdi, W - 6, H - 8, { a: 'right', s: 9, c: '#bcd' }); if (S.nav && S.nav.obs != null) T('OBS ' + hdgTxt(S.nav.obs), W - 6, H - 20, { a: 'right', s: 10, c: '#ffcc66' });
  T('BUG ' + (P.bug === 'Auto' ? 'AUTO' : hdgTxt(hdgIn(S.bugUser))), 6, H - 8, { s: 9, c: '#ffb050' }); if (P.loc.hdg !== 'Auto Mag Var') T('HDG REF ' + P.loc.hdg.toUpperCase(), 6, H - 20, { s: 8, c: '#9fb0c0', b: false });
  if (!S.nav) T('No active waypoint', cx, cy + R + 11, { a: 'center', s: 9, c: '#9fb0c0' });
  if (simOn()) T('▲▼ speed · ◄► turn · IN/OUT altitude', W / 2, H - 2, { a: 'center', s: 7, b: false, c: '#6b7c8c' });
  alertPop();
}
function panelKey(k) {
  if (!simOn()) return false;
  if (PNL.obsEdit && S.nav) { if (k === 'LEFT') { S.nav.obs = nrm360((S.nav.obs == null ? Math.round(legInfo().dtk) : S.nav.obs) - 1); return true; } if (k === 'RIGHT') { S.nav.obs = nrm360((S.nav.obs == null ? Math.round(legInfo().dtk) : S.nav.obs) + 1); return true; } if (k === 'ENTER') { PNL.obsEdit = false; EV('obs', Math.round(S.nav.obs)); return true; } }
  if (PNL.bugEdit) { if (k === 'LEFT') { S.bugUser = nrm360(S.bugUser - 1); return true; } if (k === 'RIGHT') { S.bugUser = nrm360(S.bugUser + 1); return true; } if (k === 'ENTER') { PNL.bugEdit = false; return true; } }
  const ac = P.ac.list[P.ac.cur] || { max: 175 };
  if (k === 'UP') { S.gsCmd = Math.min(ac.max * 1.0, S.gsCmd + 10); EV('speed', S.gsCmd); return true; } if (k === 'DOWN') { S.gsCmd = Math.max(0, S.gsCmd - 10); return true; }
  if (k === 'IN') { S.altCmd += 100; EV('alt', S.altCmd); return true; } if (k === 'OUT') { S.altCmd = Math.max(0, S.altCmd - 100); EV('alt', S.altCmd); return true; }
  if (!S.nav && k === 'LEFT') { S.trkCmd = nrm360(S.trkCmd - 5); return true; } if (!S.nav && k === 'RIGHT') { S.trkCmd = nrm360(S.trkCmd + 5); return true; }
  return false;
}
/* ---------------- Active Route page ---------------- */
const RTE = { sh: null };
function drawRoutePage() {
  const n = S.nav; pageBg(); header(n ? (n.kind === 'goto' ? 'Go To  ' + n.wps[0].id : 'Active Route' + (n.name ? ' — ' + n.name : '')) : 'Active Route', n && n.approach ? n.approach : '');
  if (!n) { T('No active route or Go To', W / 2, 100, { a: 'center', s: 12, c: '#445' }); T('Press Direct To or activate a route in Main Menu → Routes', W / 2, 118, { a: 'center', s: 9, b: false, c: '#556' }); return; }
  const rows = []; const L = legInfo();
  rows.push({ k: 'text', text: 'WAYPOINT          CRS       DIST       ETE      ETA', s: 8, c: '#556' });
  const wps = n.kind === 'goto' ? [n.wps[0]] : n.wps; let cum = L ? L.dis : 0;
  wps.forEach((w, i) => {
    const idx = n.kind === 'goto' ? 0 : i, prev = n.kind === 'goto' ? n.from : (i ? n.wps[i - 1] : null), past = n.kind !== 'goto' && i < n.idx;
    let crs = prev ? brgTrue(prev, w) : null, d = prev ? distNm(prev, w) : 0, dist, ete = null;
    if (idx === n.idx) { crs = L.dtk; dist = L.dis; } else if (past) dist = d; else { cum += d; dist = d; }
    const tot = idx === n.idx ? L.dis : (past ? null : cum); if (tot != null && S.gs > 1) ete = tot / S.gs * 3600;
    rows.push({ k: 'item', act: () => openItemPage(findItems(w.id).find(x => x.type === w.type) || w, { from: 'route' }), cols: () => [{ x: 4, t: (idx === n.idx ? '► ' : '   ') + w.id, w: 90, c: idx === n.idx ? '#a0007a' : (past ? '#667' : COL.ink) }, { x: 120, t: crs == null ? '' : hdgTxt(crs), a: 'right' }, { x: 190, t: fDist(dist), a: 'right' }, { x: 244, t: ete != null ? fmtTime(ete) : '--:--', a: 'right' }, { x: 300, t: ete != null && S.gs > 1 ? clock(S.simClock + ete * 1000).slice(0, 5) : '--:--', a: 'right' }] });
  });
  if (!RTE.sh || RTE.sh.n !== rows.length) RTE.sh = Object.assign(newSheet(rows), { n: rows.length }); else { RTE.sh.rows = rows; RTE.sh.n = rows.length; }
  if (RTE.sh.sel === 0 && rows[1]) RTE.sh.sel = 1;
  drawSheet(RTE.sh, 2, 20, W - 4, H - 44, { rh: 16 });
  const tt = totalToDest(); T('Total: ' + (tt != null ? fDist(tt) : '---') + '   ' + (S.gs > 1 && tt != null ? 'ETE ' + fmtTime(tt / S.gs * 3600) : ''), 6, H - 6, { s: 9, c: '#334' }); if (n.arrived) T('ARRIVED', W - 6, H - 6, { a: 'right', s: 10, c: COL.grn });
  const ac = P.ac.list[P.ac.cur]; if (ac && tt != null) T('Fuel ' + Math.round(tt / Math.max(60, ac.cruise) * ac.ff * 10) / 10 + ' (' + ac.ff + '/h @ ' + ac.cruise + ')', W / 2 + 20, H - 6, { s: 8, b: false, c: '#445' });
}
function routeKey(k) { return RTE.sh && S.nav ? sheetKey(RTE.sh, k) : false; }
/* ---------------- Position Data page ---------------- */
function drawPositionPage() {
  const c = UI.x; c.fillStyle = '#e9edf0'; c.fillRect(0, 0, W, H);
  /* compass ribbon */
  c.fillStyle = '#10161d'; c.fillRect(0, 0, W, 22); const hd = hdgOut(S.trk), step = 2.6; for (let a = -45; a <= 45; a += 5) { const v = nrm360(Math.round(hd / 5) * 5 + a), x = W / 2 + (v - hd + (a > 0 && v < hd - 180 ? 360 : 0) - (a < 0 && v > hd + 180 ? 360 : 0)) * 3.4; if (x < 0 || x > W) continue; LN(x, 16, x, v % 10 === 0 ? 8 : 12, '#cfd8e0', 1); if (v % 30 === 0) T(v === 0 ? 'N' : v === 90 ? 'E' : v === 180 ? 'S' : v === 270 ? 'W' : String(v / 10), x, 7, { a: 'center', s: 8, c: '#fff' }); }
  LN(W / 2, 0, W / 2, 22, COL.red, 2); const L = legInfo(); if (L) { let dv = nrm180(hdgOut(L.dtk) - hd); dv = Math.max(-46, Math.min(46, dv)); LN(W / 2 + dv * 3.4, 0, W / 2 + dv * 3.4, 22, '#b04cff', 2); }
  const pp = fmtPos2(S.pos, P.loc.fmt); RR(4, 26, 170, 34, 4, '#fff', '#7b8794', 1); T(pp[0], 9, 41, { s: 13 }); T(pp[1], 9, 56, { s: 13 }); T(P.loc.fmt === 'UTM/UPS' || P.loc.fmt === 'MGRS' ? P.loc.fmt : 'WGS 84', 170, 36, { a: 'right', s: 7, b: false, c: '#556' });
  RR(178, 26, 138, 34, 4, '#fff', '#7b8794', 1); T(dateStr(S.simClock), 183, 41, { s: 11 }); T(clock(S.simClock) + ' UTC', 183, 56, { s: 11 });
  /* from / nearest */
  const from = S.nav ? (S.nav.kind === 'goto' ? 'Present pos.' : S.nav.wps[Math.max(0, S.nav.idx - 1)].id) : '------'; RR(4, 64, 100, 22, 3, '#fff', '#7b8794', 1); T('FROM', 8, 72, { s: 7, b: false, c: '#556' }); T(from, 100, 83, { a: 'right', s: 11 });
  const nt = P.nearType, tmap = { Airport: 'APT', VOR: 'VOR', NDB: 'NDB', Intersection: 'INT', 'User Wpt': 'USR' }; const nl = nearestList(tmap[nt] || 'APT', S.pos, 1)[0];
  RR(108, 64, 208, 22, 3, '#fff', '#7b8794', 1); T('NEAREST ' + nt.toUpperCase(), 112, 72, { s: 7, b: false, c: '#556' }); if (nl) T(nl.it.id + '   ' + fDist(nl.d) + '  ' + hdgTxt(nl.b), 312, 83, { a: 'right', s: 11 });
  const ids = P.fields.pos; for (let i = 0; i < 8; i++) { const col = i % 2, row = Math.floor(i / 2); fieldBox(ids[i] || 'GS', 4 + col * 158, 90 + row * 36, 154, 33, false); }
  alertPop();
}
