/* ---------- 2 · database, settings, navigation engine, simulator ---------- */
const DB = (function () {
  const d = JSON.parse(JSON.stringify(GPS_DB));            // fresh copy: the page never mutates the shipped data
  const items = [], byId = {};
  const add = it => { items.push(it); (byId[it.id] || (byId[it.id] = [])).push(it); return it; };
  d.A.forEach(a => add({ type: 'APT', id: a[0], name: a[1], lat: a[2], lon: a[3], elev: a[4], mv: a[5], traffic: a[6], rw: a[7], fq: a[8], aids: a[9], ils: a[10], apps: a[11], city: a[1] }));
  d.N.forEach(n => add({ type: n[2], id: n[0], name: n[1], freq: n[3], lat: n[4], lon: n[5], dme: n[6] }));
  d.I.forEach(i => add({ type: 'INT', id: i[0], name: '', lat: i[1], lon: i[2] }));
  /* VFR reporting points already built into the planner (AIP AD 2.22 charts) */
  try { const R = window.RPTS_AIP && window.RPTS_AIP.pts; if (R) Object.keys(R).forEach(ic => R[ic].forEach(r => { const id = String(r[0]).toUpperCase().slice(0, 6); if (!byId[id] || !byId[id].some(x => Math.abs(x.lat - r[1]) < 0.01 && Math.abs(x.lon - r[2]) < 0.01)) add({ type: 'INT', id, name: ic + ' VFR ' + (r[3] || '').slice(0, 24), lat: r[1], lon: r[2], vfr: true }); })); } catch (e) { /* planner data missing: keep AIP ENR 4.4 only */ }
  /* provincial capitals as "cities" (Natural Earth, bundled with the planner) */
  const cities = []; try { (window.THA_MAP.prov || []).forEach(p => cities.push({ type: 'CITY', id: (p.n || '').toUpperCase().slice(0, 12), name: p.n, th: p.th, lat: p.la, lon: p.lo })); } catch (e) { /* no basemap */ }
  d.items = items; d.byId = byId; d.cities = cities; d.apt = Object.fromEntries(items.filter(i => i.type === 'APT').map(i => [i.id, i]));
  return d;
})();
const SEC = (a, b) => a.lat === b.lat && a.lon === b.lon;
const TYPES = { APT: 'Airport', VOR: 'VOR', NDB: 'NDB', INT: 'INT', USR: 'User', CITY: 'City' };
function rwyEnd(apt, rwyName) { return apt.rw.find(r => r[0] === rwyName); }
function aptDesc(apt) { return apt.name.replace(/\s*\/\s*/g, '/').replace(/\s+International Airport|\s+Airport/g, ''); }
function findItems(id) { id = String(id || '').toUpperCase().trim(); const u = (P.user || []).filter(w => w.id === id).map(w => Object.assign({ type: 'USR' }, w)); return u.concat(DB.byId[id] || []); }
/* identifier search used by the "enter identifier" fields: first id that starts with the typed letters (user waypoints first, then airports, VOR, NDB, INT) */
function matchId(prefix, kinds) {
  prefix = String(prefix || '').toUpperCase(); if (!prefix) return null;
  const ord = { USR: 0, APT: 1, VOR: 2, NDB: 3, INT: 4, CITY: 5 }, pool = (P.user || []).map(w => Object.assign({ type: 'USR' }, w)).concat(DB.items);
  let best = null;
  for (const it of pool) { if (kinds && !kinds.includes(it.type)) continue; if (!it.id.startsWith(prefix)) continue; if (!best || it.id < best.id || (it.id === best.id && ord[it.type] < ord[best.type])) best = it; }
  return best;
}
function nearestList(type, p, n, opts) {
  const arr = []; const src = type === 'USR' ? (P.user || []).map(w => Object.assign({ type: 'USR' }, w)) : DB.items.filter(i => i.type === type);
  for (const it of src) {
    if (type === 'APT' && opts) { if (opts.minLen) { const L = Math.max(0, ...it.rw.map(r => r[2] * 3.28084)); if (L < opts.minLen) continue; } if (opts.surf && opts.surf !== 'Any') { if (!it.rw.some(r => opts.surf === 'Hard' ? r[4] !== 'Other' : opts.surf === 'Hard/Soft' ? true : r[4] === 'Other')) continue; } }
    arr.push({ it, d: distNm(p, it), b: brgTrue(p, it) });
  }
  arr.sort((x, y) => x.d - y.d); return arr.slice(0, n);
}

/* ---------------------------------------------------------------- settings (kept in this browser) ---------------------------------------------------------------- */
const LS_KEY = 'au23a.gps296.v1';
const DEF = () => ({
  user: [], routes: [], recent: [], flights: [], nextWp: 1,
  units: { dist: 'Nautical (nm, kt)', alt: 'Feet (ft, fpm)', temp: 'Celsius', press: 'Inches (inHg)' },
  loc: { fmt: "hddd°mm.mmm'", datum: 'WGS 84', hdg: 'Auto Mag Var', userMv: 0 },
  system: { mode: 'Simulator', speedFilter: 'Auto', beeper: 'Key and Alarm' }, display: { orient: 'North Up', backlight: 60 },
  welcome: { l1: '', l2: '', l3: '', show: false },
  vnav: { alt: 3000, above: 'Above Waypoint', by: 0, before: true, profile: 500, msgs: true, on: true },
  terrain: { caution: 1000, look: 120, sT: 'High', sO: 'High', sD: 'High', alerts: true },
  alarms: { cta: 'Off', tma: 'Off', cz: 'Off', res: 'Off', moa: 'Off', veil: 'Off', sua: 'Off', persist: {}, buf: 200, nextTurn: 'Off', nextTurnV: 1, arrival: 'Off', arrivalV: 1, offCourse: 'Off', offCourseV: 1 },
  ac: { cur: 0, list: [{ tail: 'AU-23A', cruise: 140, max: 175, ff: 40, sym: 'Airplane' }] },
  wb: { kg: true, rows: [['Aircraft', 0, 0], ['Front seats', 0, 0], ['Rear seats', 0, 0], ['Fuel', 0, 0], ['Baggage 1', 0, 0], ['Baggage 2', 0, 0]] },
  e6b: { ia: 3000, cas: 120, baro: 29.92, tat: 15, hdg: 0, tasM: null },
  fields: { map: ['GS', 'TRK', 'DIS', 'ETE'], pos: ['GS', 'TRK', 'DIS', 'ETE', 'ALT', 'VSI', 'DTK', 'XTK'], panelL: ['GS', 'DIS'], mapAuto: true },
  nearType: 'Airport', nearOpt: { surf: 'Any', minLen: 0 }, mapZoom: 10, mapDecl: 0, bug: 'Auto', cdi: 1.25,
  trip: { odo: 0, max: 0, moveS: 0, stopS: 0 }, pos: { lat: 11.786241, lon: 99.795711 }, alt: 17, sim: { gs: 0, trk: 76, wxOn: true }
});
let P = (function () { try { const s = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); if (s) { const d = DEF(); for (const k of Object.keys(d)) if (!(k in s)) s[k] = d[k]; else if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) s[k] = Object.assign({}, d[k], s[k]); return s; } } catch (e) { /* damaged → defaults */ } return DEF(); })();
let saveT = 0; function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(LS_KEY, JSON.stringify(P)); } catch (e) { /* storage blocked */ } }, 400); }
function resetAll() { P = DEF(); save(); }

/* ---------------------------------------------------------------- units & heading reference ---------------------------------------------------------------- */
const U = {
  dist: () => P.units.dist.startsWith('Naut') ? 'nm' : P.units.dist.startsWith('Stat') ? 'mi' : 'km',
  spd: () => P.units.dist.startsWith('Naut') ? 'kt' : P.units.dist.startsWith('Stat') ? 'mph' : 'kph',
  kD: () => P.units.dist.startsWith('Naut') ? 1 : P.units.dist.startsWith('Stat') ? 1.150779 : 1.852,
  altU: () => P.units.alt.startsWith('Feet') ? 'ft' : 'm', vsU: () => P.units.alt.startsWith('Feet') ? 'fpm' : 'mpm', kA: () => P.units.alt.startsWith('Feet') ? 1 : 0.3048
};
const fDist = nm => { const v = nm * U.kD(); return (v < 10 ? v.toFixed(1) : Math.round(v) + '') + U.dist(); };
const fDist2 = nm => { const v = nm * U.kD(); return (v < 100 ? v.toFixed(1) : String(Math.round(v))); };
const fSpd = kt => Math.round(kt * U.kD()) + '', fAlt = ft => Math.round(ft * U.kA()) + '', fVs = fpm => Math.round(fpm * U.kA()) + '';
function fmtTime(s) { if (s == null || !isFinite(s) || s < 0) return '--:--'; s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h > 99 ? '--:--' : String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); }
function fmtHMS(s) { s = Math.max(0, Math.round(s)); return String(Math.floor(s / 3600)).padStart(2, '0') + ':' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
const HDG_REFS = ['Auto Mag Var', 'True', 'Grid', 'User Mag Var'];
function gridConv(p) { const u = toUTM(p); if (!u) return 0; const cm = (u.zone - 1) * 6 - 180 + 3; return (p.lon - cm) * Math.sin(p.lat * D2R); }
/* true → shown heading (east variation positive: magnetic = true − variation) */
function hdgOut(tr, p) {
  p = p || S.pos; const r = P.loc.hdg;
  if (r === 'True') return nrm360(tr);
  if (r === 'Grid') return nrm360(tr - gridConv(p));
  if (r === 'User Mag Var') return nrm360(tr - P.loc.userMv);
  return nrm360(tr - magVar(p, DB));
}
function hdgIn(h, p) { p = p || S.pos; const r = P.loc.hdg; if (r === 'True') return h; if (r === 'Grid') return h + gridConv(p); if (r === 'User Mag Var') return h + P.loc.userMv; return h + magVar(p, DB); }
const hdgTxt = (tr, p, w) => { const v = Math.round(hdgOut(tr, p)) % 360; return String(v).padStart(w || 3, '0') + '°' + (P.loc.hdg === 'True' ? 'T' : P.loc.hdg === 'Grid' ? 'G' : ''); };

/* ---------------------------------------------------------------- live state ---------------------------------------------------------------- */
const S = {
  on: false, tOn: 0, pos: { lat: P.pos.lat, lon: P.pos.lon }, alt: P.alt, gs: 0, trk: P.sim.trk, gsCmd: 0, trkCmd: P.sim.trk, altCmd: P.alt, vs: 0, turn: 0,
  nav: null, msgs: [], msgLog: [], lastAlert: null, warp: 1, track: [], t0: Date.now(), simClock: Date.now(), startAlt: P.alt,
  flight: null, arrived: false, vnavCap: false, bugUser: 0, obsAdj: 0, flags: {}, events: [], evN: 0
};
const EV = (n, d) => { S.events.push({ n, d, t: Date.now(), i: ++S.evN }); if (S.events.length > 3000) S.events.splice(0, 500); };      // training log: the exercises read these
const simOn = () => P.system.mode === 'Simulator';
function msg(text, kind) { if (S.msgs.some(m => m.text === text)) return; S.msgs.push({ text, kind: kind || 'msg', t: S.simClock }); S.msgLog.unshift({ text, t: S.simClock }); if (S.msgLog.length > 30) S.msgLog.pop(); EV('msg', text); }

/* ---- navigation: Go To and routes ---- */
function mkWp(it) { return { id: it.id, type: it.type, lat: it.lat, lon: it.lon, name: it.name || '', elev: it.elev, apt: it.type === 'APT' ? it.id : (it.apt || null), th: it.th }; }
function startGoTo(it) {
  S.nav = { kind: 'goto', wps: [mkWp(it)], idx: 0, from: { lat: S.pos.lat, lon: S.pos.lon }, name: '', obs: null, arrived: false };
  S.arrived = false; S.vnavCap = false; rememberRecent(it); EV('goto', it.id);
}
function rememberRecent(it) { if (!it || it.type === 'USR') { return; } P.recent = [it.id + ':' + it.type].concat((P.recent || []).filter(x => x !== it.id + ':' + it.type)).slice(0, 20); save(); }
function activateRoute(r, startIdx) {
  if (!r || r.pts.length < 2) return false;
  const wps = r.pts.map(p => Object.assign({}, p)); const i = Math.min(Math.max(1, startIdx || 1), wps.length - 1);
  S.nav = { kind: 'route', wps, idx: i, from: i === 1 ? { lat: wps[0].lat, lon: wps[0].lon } : { lat: wps[i - 1].lat, lon: wps[i - 1].lon }, name: r.name, obs: null, arrived: false };
  S.arrived = false; S.vnavCap = false; EV('route', r.name); return true;
}
function stopNav() { S.nav = null; S.arrived = false; EV('stop'); }
function legInfo() {
  const n = S.nav; if (!n) return null;
  const to = n.wps[n.idx], from = n.from, pos = S.pos;
  const dis = distNm(pos, to), brg = brgTrue(pos, to);
  let dtk = brgTrue(from, to), xt, at, legLen = distNm(from, to);
  if (n.obs != null) { dtk = n.obs; const far = dest(to, dtk + 180, 200); const r = xtrack(far, to, pos); xt = r.xt; at = r.at - 200; legLen = 0; }
  else { const r = xtrack(from, to, pos); xt = r.xt; at = r.at; }
  const toFrom = n.obs != null ? (Math.cos((brg - dtk) * D2R) >= 0 ? 'TO' : 'FROM') : (at > legLen ? 'FROM' : 'TO');
  const ete = S.gs > 1 ? dis / S.gs * 3600 : null;
  return { to, from, dis, brg, dtk, xt, at, legLen, toFrom, ete, eta: ete != null ? S.simClock + ete * 1000 : null };
}
function totalToDest() {
  const n = S.nav, L = legInfo(); if (!n || !L) return null; let d = L.dis;
  for (let i = n.idx + 1; i < n.wps.length; i++) d += distNm(n.wps[i - 1], n.wps[i]); return d;
}
const lastWp = () => S.nav && S.nav.wps[S.nav.wps.length - 1];

/* ---- VNAV (needs ground speed > 35 kt and an active Go To / route) ---- */
function vnavState() {
  const v = P.vnav, n = S.nav; if (!n || !v.on || S.gs <= 35) return null;
  let ref = null; ref = n.wps[n.wps.length - 1];
  let dToRef = totalToDest(); if (dToRef == null) return null;
  const targetD = dToRef + (v.before ? -v.by : v.by) * 1;              // distance to the target location (nm, along the route)
  const tgtAlt = v.above === 'Above Waypoint' ? ((ref.elev || 0) + v.alt) : v.alt;
  const climb = S.alt - tgtAlt; if (climb <= 0) return { tgtAlt, targetD, tod: null, devFt: null, off: true };
  const descDist = climb / Math.max(100, v.profile) * (S.gs / 60);      // nm needed to lose the altitude at the chosen rate
  const toTod = targetD - descDist, ang = Math.atan((v.profile / 6076.12 * 60) / Math.max(30, S.gs)) * R2D;
  let dev = null; const profAlt = tgtAlt + Math.max(0, targetD) * (Math.tan(ang * D2R) * 6076.12);
  if (toTod <= 0.5 || S.vnavCap) dev = S.alt - Math.min(S.alt + 99999, profAlt);
  return { tgtAlt, targetD, descDist, toTod, ang, dev, profAlt };
}

/* ---- terrain (SAMPLE data: smooth pseudo-random hills, flattened around the aerodromes, plus synthetic towers) ---- */
const hash2 = (a, b) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function terrainFt(lat, lon) {
  let h = 1500 + 1600 * Math.sin(lat * 29) * Math.cos(lon * 33) + 1000 * Math.sin(lat * 71 + lon * 59) + 450 * Math.sin(lat * 151 - lon * 139);
  h = Math.max(0, h * (0.55 + 0.45 * Math.sin(lat * 9.1 + 2) * Math.cos(lon * 8.3)));
  let w = 1, ae = 0; const q = { lat, lon };
  for (const a of DB.items) { if (a.type !== 'APT') continue; if (Math.abs(a.lat - lat) > 0.3 || Math.abs(a.lon - lon) > 0.3) continue; const d = distNm(q, a); if (d < 12) { const t = Math.max(0, Math.min(1, (d - 3) / 9)); const k = t * t * (3 - 2 * t); if (k < w) { w = k; ae = a.elev; } } }
  return Math.round(ae * (1 - w) + h * w);
}
function obstaclesIn(b) {                                                    // b = {la0,la1,lo0,lo1}; one candidate per 0.04° cell
  const out = [], st = 0.04;
  for (let i = Math.floor(b.la0 / st); i <= Math.floor(b.la1 / st); i++) for (let j = Math.floor(b.lo0 / st); j <= Math.floor(b.lo1 / st); j++) {
    const r = hash2(i, j); if (r < 0.9) continue;
    const lat = (i + hash2(i + 7, j)) * st, lon = (j + hash2(i, j + 11)) * st, agl = Math.round(250 + hash2(i + 3, j + 5) * 950), g = terrainFt(lat, lon);
    if (g < 20) continue; out.push({ lat, lon, agl, msl: g + agl, lit: hash2(i + 9, j + 1) > 0.5 });
  }
  return out;
}
function terrainAlerts() {
  const T = P.terrain; if (!T.alerts || S.gs < 40 || S.alt - terrainFt(S.pos.lat, S.pos.lon) < 150) return null;
  const spd = S.gs / 3600; let worst = null;
  for (let k = 1; k <= 12; k++) {
    const dt = T.look * k / 12, q = dest(S.pos, S.trk, spd * dt), h = terrainFt(q.lat, q.lon);
    if (h >= S.alt - 100) { worst = { lvl: 'red', txt: 'Terrain Ahead — Warning', at: q, t: dt }; break; }
    if (!worst && h >= S.alt - T.caution && (T.sT === 'High' || (T.sT === 'Medium' && dt < T.look * 0.6))) worst = { lvl: 'yellow', txt: 'Terrain Ahead — Caution', at: q, t: dt };
  }
  if (!worst || (worst.lvl === 'yellow' && T.sT === 'Low')) worst = null;
  if (!worst || worst.lvl !== 'red') {
    const b = { la0: S.pos.lat - 0.3, la1: S.pos.lat + 0.3, lo0: S.pos.lon - 0.3, lo1: S.pos.lon + 0.3 };
    for (const o of obstaclesIn(b)) { const d = distNm(S.pos, o); if (d > S.gs * T.look / 3600) continue; if (Math.abs(nrm180(brgTrue(S.pos, o) - S.trk)) > 12) continue; if (o.msl >= S.alt - 100) { worst = { lvl: 'red', txt: 'Obstacle Ahead — Warning', at: o }; break; } if (o.msl >= S.alt - T.caution && T.sO !== 'Low' && !worst) worst = { lvl: 'yellow', txt: 'Obstacle Ahead — Caution', at: o }; }
  }
  if (!worst && S.vs < -3000 && T.sD !== 'Low') worst = { lvl: 'yellow', txt: 'Descent Rate — Caution' };
  return worst;
}

/* ---- airspace (control zones and TMAs the planner already carries from AIP ENR 2.1) ---- */
let ZONES = null;
function zones() {
  if (ZONES) return ZONES; ZONES = [];
  try {
    const z = (typeof MC !== 'undefined' && MC.mm && MC.mm.zones) ? MC.mm.zones() : null;
    if (z) { [['TMA', z.TM, 'Class C, TMA'], ['CTR', z.CZ, 'Cntrl Zone']].forEach(([k, o, cl]) => Object.keys(o || {}).forEach(c => { const q = o[c]; ZONES.push({ kind: k, id: c, name: (q.n || c) + ' ' + k, cls: q.k || '', v: q.v || '', c: q.c, r: q.r, p: q.p, ex: q.ex }); })); }
  } catch (e) { /* planner zones unavailable */ }
  return ZONES;
}
function inPoly(q, pp) { let inn = false; for (let i = 0, j = pp.length - 1; i < pp.length; j = i++) if ((pp[i][0] > q.lat) !== (pp[j][0] > q.lat) && q.lon < (pp[j][1] - pp[i][1]) * (q.lat - pp[i][0]) / (pp[j][0] - pp[i][0]) + pp[i][1]) inn = !inn; return inn; }
function inZ(q, z) { return z.c && z.r ? distNm(q, { lat: z.c[0], lon: z.c[1] }) <= z.r : z.p ? inPoly(q, z.p) : false; }
function zoneEdgeDist(q, z) {            // approx. distance (nm) to the boundary
  if (z.c && z.r) return Math.abs(distNm(q, { lat: z.c[0], lon: z.c[1] }) - z.r);
  let m = 1e9; const pp = z.p; for (let i = 0; i < pp.length; i += Math.max(1, Math.floor(pp.length / 200))) m = Math.min(m, distNm(q, { lat: pp[i][0], lon: pp[i][1] })); return m;
}
function airspaceStatus(p, trk, gs) {
  const out = [];
  for (const z of zones()) {
    const ins = inZ(p, z); let st = null, d = null;
    if (ins) { st = 'Inside'; d = zoneEdgeDist(p, z); }
    else {
      d = zoneEdgeDist(p, z); if (d > 60) continue;
      const ahead = gs > 20 && [1, 2, 3, 4, 5, 6, 7, 8].some(k => inZ(dest(p, trk, k * 1.25), z));
      st = ahead ? 'Ahead' : d < 5 ? 'Near' : null;
    }
    if (st) out.push({ z, st, d });
  }
  const ord = { Inside: 0, Ahead: 1, Near: 2 }; out.sort((a, b) => ord[a.st] - ord[b.st] || a.d - b.d); return out;
}

/* ---- approach (the AIP charts give no coded fixes: the model builds the final course from the runway threshold) ---- */
function approachList(apt) {
  const ord = { ILS: 0, 'ILS/DME': 0, LOC: 1, 'LOC/DME': 1, VOR: 2, 'VOR/DME': 2, NDB: 3, RNAV: 4, RNP: 4 };
  return (apt.apps || []).slice().sort((a, b) => (ord[a[0]] ?? 9) - (ord[b[0]] ?? 9) || a[1].localeCompare(b[1]));
}
function buildApproach(apt, ap, vectors) {
  const r = rwyEnd(apt, ap[1]); if (!r) return null;
  const thr = { lat: r[5], lon: r[6] }, fd = ap[0] === 'NDB' ? 4 : 5, inb = r[1];
  const mk = (id, p, ty) => ({ id, type: ty || 'INT', lat: p.lat, lon: p.lon, name: '', app: true });
  const faf = mk('FF' + ap[1], dest(thr, inb + 180, fd)), map = { id: 'RW' + ap[1], type: 'APT', lat: thr.lat, lon: thr.lon, name: aptDesc(apt) + ' threshold', elev: apt.elev, app: true, apt: apt.id };
  const seq = vectors ? [faf, map] : [mk('IF' + ap[1], dest(thr, inb + 180, fd + 5)), faf, map];
  return { seq, label: ap[0] + ' ' + ap[1], inb };
}
function applyApproach(apt, ap, vectors) {
  const A = buildApproach(apt, ap, vectors); if (!A || !S.nav) return false; const n = S.nav;
  const keep = n.wps.slice(0, n.wps.length - 1);
  if (keep.length === 0 && n.kind === 'goto') { /* Go To the airport: approach replaces it */ }
  const wps = keep.concat(A.seq); n.wps = wps; n.kind = n.kind === 'goto' ? 'route' : n.kind; n.name = n.name || ''; n.approach = A.label; n.idx = Math.min(n.idx, wps.length - 1);
  if (keep.length === 0) { n.idx = 0; n.from = { lat: S.pos.lat, lon: S.pos.lon }; }
  EV('approach', apt.id + ' ' + A.label + (vectors ? ' V' : '')); return true;
}

/* ---- E6B ---- */
function e6b(E) {
  const pa = E.ia + (29.92 - E.baro) * 1000, isaT = 15 - 1.98 * pa / 1000;
  let oat = E.tat, tas = E.cas;
  for (let k = 0; k < 8; k++) {
    const T = oat + 273.15, P = 1013.25 * Math.pow(1 - 6.8756e-6 * pa, 5.2559), rho = P * 100 / (287.05 * T), rho0 = 1.225;
    tas = E.cas * Math.sqrt(rho0 / rho); const M = tas * 0.514444 / Math.sqrt(1.4 * 287.05 * T);
    oat = (E.tat + 273.15) / (1 + 0.2 * M * M) - 273.15;
  }
  const da = pa + 120 * (oat - isaT); return { pa, da, tas, oat };
}
function windFrom(tasKt, hdgTrue) {
  if (S.gs < 1) return null;
  const gx = S.gs * Math.sin(S.trk * D2R), gy = S.gs * Math.cos(S.trk * D2R), ax = tasKt * Math.sin(hdgTrue * D2R), ay = tasKt * Math.cos(hdgTrue * D2R);
  const wx = gx - ax, wy = gy - ay, ws = Math.hypot(wx, wy), wd = nrm360(Math.atan2(-wx, -wy) * R2D);   // wind vector points where it blows TO; "from" is the opposite
  return { dir: wd, spd: ws, head: -(wx * Math.sin(S.trk * D2R) + wy * Math.cos(S.trk * D2R)) };   // + = head wind, − = tail wind
}

/* ---------------------------------------------------------------- simulation step ---------------------------------------------------------------- */
function simStep(dt) {                                         // dt in simulated seconds
  if (!S.on || !simOn()) return;
  S.simClock += dt * 1000;
  const n = S.nav; let L = n ? legInfo() : null;
  /* steering */
  if (n && L) {
    const aim = L.dis < 0.4 ? L.brg : L.dtk - Math.max(-45, Math.min(45, L.xt * 35));
    S.trkCmd = nrm360(aim);
  }
  const dTrk = nrm180(S.trkCmd - S.trk), rate = Math.max(-3, Math.min(3, dTrk * 0.8));
  S.turn = S.turn + (rate - S.turn) * Math.min(1, dt * 1.5); S.trk = nrm360(S.trk + S.turn * dt);
  const dg = S.gsCmd - S.gs; S.gs += Math.max(-4 * dt, Math.min(4 * dt, dg)); if (S.gs < 0.2 && S.gsCmd === 0) S.gs = 0;
  const dA = S.altCmd - S.alt, vmax = 1500 * dt / 60; const step = Math.max(-vmax, Math.min(vmax, dA)); S.alt += step; S.vs = S.vs + ((step / Math.max(dt, 1e-6) * 60) - S.vs) * Math.min(1, dt * 2);
  if (S.gs > 0) { const q = dest(S.pos, S.trk, S.gs * dt / 3600); const d = S.gs * dt / 3600; S.pos = q; P.trip.odo += d; if (S.gs > P.trip.max) P.trip.max = S.gs; P.trip.moveS += dt; } else P.trip.stopS += dt;
  /* track log */
  const lt = S.track[S.track.length - 1]; if (!lt || distNm(lt, S.pos) > 0.05) { S.track.push({ lat: S.pos.lat, lon: S.pos.lon }); if (S.track.length > 600) S.track.shift(); }
  /* sequencing */
  if (n && L) {
    const last = n.idx === n.wps.length - 1;
    if (!last && n.obs == null && (L.dis < Math.max(0.15, S.gs / 3600 * 8) || L.toFrom === 'FROM')) {
      n.from = { lat: n.wps[n.idx].lat, lon: n.wps[n.idx].lon }; n.idx++; EV('seq', n.wps[n.idx].id);
      msg('Next: ' + n.wps[n.idx].id + '  ' + hdgTxt(brgTrue(n.from, n.wps[n.idx])), 'turn');
    } else if (last && !n.arrived && L.dis < Math.max(0.1, S.gs / 3600 * 6)) { n.arrived = true; S.arrived = true; msg('Arriving at destination', 'arr'); EV('arrived', n.wps[n.idx].id); S.gsCmd = Math.min(S.gsCmd, 0) || S.gsCmd; }
    /* alarms */
    const A = P.alarms;
    if (A.nextTurn !== 'Off' && !last) { const lim = A.nextTurn === 'Dist' ? A.nextTurnV : A.nextTurn === 'Time' ? S.gs * A.nextTurnV / 3600 : Math.max(0.5, S.gs / 3600 * 30); if (L.dis < lim && !S.flags['nt' + n.idx]) { S.flags['nt' + n.idx] = 1; msg('Next Turn Alarm', 'alarm'); } }
    if (A.arrival !== 'Off' && last) { const lim = A.arrival === 'Dist' ? A.arrivalV : A.arrival === 'Time' ? S.gs * A.arrivalV / 3600 : Math.max(1, S.gs / 3600 * 60); if (L.dis < lim && !S.flags.arr) { S.flags.arr = 1; msg('Arrival Alarm', 'alarm'); } }
    if (A.offCourse !== 'Off') { if (Math.abs(L.xt) > A.offCourseV) { if (!S.flags.oc) { S.flags.oc = 1; msg('Off Course Alarm', 'alarm'); } } else S.flags.oc = 0; }
    const V = vnavState(); if (V && P.vnav.msgs) {
      if (V.toTod != null && V.toTod > 0 && V.toTod / (S.gs / 60) < 1 && !S.flags.vp) { S.flags.vp = 1; msg('Approaching VNAV Profile', 'vnav'); }
      if (V.dev != null && Math.abs(S.alt - V.tgtAlt) < 500 && !S.flags.vt) { S.flags.vt = 1; msg('Approaching Target Altitude', 'vnav'); }
    }
  } else { S.flags.arr = 0; }
  /* airspace alarms (checked every 2 s of simulated time) */
  S._asT = (S._asT || 0) + dt; if (S._asT > 2) {
    S._asT = 0; const A = P.alarms, mp = { TMA: A.tma, CTR: A.cz };
    for (const s of airspaceStatus(S.pos, S.trk, S.gs)) { const m = mp[s.z.kind]; if (!m || m === 'Off') continue; const key = 'as:' + s.z.kind + s.z.id + s.st; if (s.st === 'Inside' || s.st === 'Ahead') { if (!S.flags[key]) { S.flags[key] = 1; msg((s.st === 'Inside' ? 'Airspace Alarm — Inside ' : 'Airspace Alarm — Approaching ') + s.z.name, 'alarm'); } } }
    for (const k of Object.keys(S.flags)) if (k.startsWith('as:') && Math.random() < 0) delete S.flags[k];
  }
  /* terrain alert (pop-up, no sound) */
  S._trT = (S._trT || 0) + dt; if (S._trT > 1) { S._trT = 0; const a = terrainAlerts(); S.lastAlert = a; }
  /* flight log */
  const F = S.flight;
  if (!F && S.gs > 30 && S.alt - S.startAlt > 500) { const na = nearestList('APT', S.pos, 1)[0]; S.flight = { t0: S.simClock, from: na ? na.it.id : '----', to: '', max: 0, dist: 0, p0: { lat: S.pos.lat, lon: S.pos.lon } }; EV('flightStart'); }
  else if (F) { F.max = Math.max(F.max, S.alt); F.dist += S.gs * dt / 3600; if (S.gs < 30) { if (!F.low) F.low = S.simClock; if (S.simClock - F.low > 10 * 60000 || true) endFlight(); } else F.low = 0; }
  S.pos0 = S.pos; P.pos = { lat: S.pos.lat, lon: S.pos.lon }; P.alt = S.alt; P.sim.trk = S.trk; save();
}
function endFlight() {
  const F = S.flight; if (!F) return; const na = nearestList('APT', S.pos, 1)[0]; F.to = (S.nav && S.nav.wps[S.nav.wps.length - 1].apt) || (na ? na.it.id : '----');
  P.flights.unshift({ date: F.t0, from: F.from, to: F.to, dur: (S.simClock - F.t0) / 1000, max: F.max, dist: F.dist }); P.flights = P.flights.slice(0, 50); S.flight = null; EV('flightEnd'); save();
}
