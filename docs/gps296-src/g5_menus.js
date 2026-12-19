/* ---------- 5 · Direct To, Nearest, waypoint pages, routes, Main Menu and its tabs, page options ---------- */
function goPage(p) { UI.sub.length = 0; UI.ov.length = 0; UI.page = p; if (p !== 'map') MAP.pan = null; redraw(); }
function pickId(title, cb, kinds, initial) {
  openText({ title, len: 6, value: initial || '', suggest: s => { const m = matchId(s, kinds); return m ? m.id + '  ' + (TYPES[m.type] || '') + (m.name ? ' · ' + aptDesc(m) : '') : (s ? 'No match' : ''); }, cb: s => {
    const list = s ? findItems(s).filter(x => !kinds || kinds.includes(x.type)) : []; const m = list.length ? list : (matchId(s, kinds) ? [matchId(s, kinds)] : []);
    if (!m.length) { msg('Waypoint not found: ' + (s || '---'), 'err'); return; }
    if (m.length === 1) cb(m[0]); else openChooser('Select ' + m[0].id, m.map(x => ({ t: x.id + ' · ' + (TYPES[x.type] || x.type) + (x.name ? ' · ' + x.name : ''), v: x })), -1, v => cb(v));
  } });
}
function resolveRecent(s) { const [id, ty] = s.split(':'); return findItems(id).find(x => x.type === ty) || findItems(id)[0]; }

/* ---------------- Direct To ---------------- */
function openDirectTo() {
  const D = { it: S.nav && S.nav.kind === 'goto' ? null : null, tab: 0, tabs: ['Aviation', 'Recent', 'User'], sel: { n: 0 } }; const sheets = {};
  const goTo = it => { if (!it) { msg('Select a waypoint first', 'err'); return; } startGoTo(it); UI.sub.length = 0; goPage('map'); MAP.pan = null; };
  const tabsRow = () => ({ k: 'tabs', names: D.tabs, cur: D.tab, on: i => { D.tab = i; } });
  const sh = () => { const k = D.tab; sheets[k] = sheets[k] || { sel: 1, off: 0, rows: [] }; const s = sheets[k]; const rows = [tabsRow()];
    if (k === 0) {
      rows.push({ k: 'field', label: 'Waypoint', val: () => D.it ? D.it.id : '------', act: () => pickId('Waypoint identifier', it => { D.it = it; s.sel = s.rows.findIndex(r => r.label === 'Go To'); }, ['APT', 'VOR', 'NDB', 'INT', 'USR'], D.it && D.it.id) });
      rows.push({ k: 'field', label: 'Facility', ro: false, al: 'left', val: () => D.it ? (D.it.type === 'APT' ? aptDesc(D.it) : D.it.name || TYPES[D.it.type]) : '', act: () => openText({ title: 'Facility name', len: 8, chars: CH_NAME, value: '', suggest: q => { const m = DB.items.find(i => (i.name || '').toUpperCase().startsWith(q.toUpperCase()) && q.length); return m ? m.name + ' · ' + m.id : ''; }, cb: q => { const m = q && DB.items.find(i => (i.name || '').toUpperCase().startsWith(q.toUpperCase())); if (m) D.it = m; else msg('Facility not found', 'err'); } }) });
      rows.push({ k: 'field', label: 'City', al: 'left', val: () => { if (!D.it) return ''; const c = DB.cities.map(c => [distNm(c, D.it), c]).sort((a, b) => a[0] - b[0])[0]; return c ? c[1].name : ''; }, ro: true });
      rows.push({ k: 'btn', label: 'Go To', act: () => goTo(D.it), dis: !D.it }); rows.push({ k: 'btn', label: 'Show Details', act: () => D.it ? openItemPage(D.it, { from: 'dto' }) : msg('Select a waypoint first', 'err') });
      if (S.nav && S.nav.kind === 'goto' && S.nav.wps.length) rows.push({ k: 'text', text: 'Active: ' + S.nav.wps[0].id });
    } else if (k === 1) { const rec = (P.recent || []).map(resolveRecent).filter(Boolean); if (!rec.length) rows.push({ k: 'text', text: 'No recently used waypoints' }); rec.forEach(it => rows.push({ k: 'item', act: () => { D.it = it; D.tab = 0; }, cols: () => [{ x: 6, t: it.id, w: 60 }, { x: 80, t: TYPES[it.type], c: '#556' }, { x: 150, t: aptDesc(it) || it.name || '', w: 150 }] })); }
    else { const us = P.user || []; if (!us.length) rows.push({ k: 'text', text: 'No user waypoints (hold ENTER to mark one)' }); us.forEach(w => rows.push({ k: 'item', act: () => { D.it = Object.assign({ type: 'USR' }, w); D.tab = 0; }, cols: () => [{ x: 6, t: w.id }, { x: 90, t: fmtPos(w, P.loc.fmt), c: '#334', s: 9 }] })); }
    s.rows = rows; if (s.sel >= rows.length) s.sel = rows.length - 1; if (s.sel < 0 || rows[s.sel].k === 'text') s.sel = 0; return s; };
  if (S.nav && S.nav.kind === 'route' && S.nav.name) { /* "Resume Route" is offered while a Go To is shadowing a route: not modelled */ }
  subPush({ title: 'Direct To', render() { pageBg(); header('Direct To', D.it ? D.it.id : ''); drawSheet(sh(), 4, 22, W - 8, H - 28, { rh: 20 }); }, key(k) { return sheetKey(sh(), k); } });
}
/* ---------------- waypoint information page ---------------- */
function openItemPage(it, ctx) {
  const apt = it.type === 'APT' && it.rw ? it : (it.type === 'APT' ? DB.apt[it.id] : null), st = { tab: 0, sel: 0, off: 0 }, tabs = apt ? ['Airport', 'Comm', 'Runway', 'Approach'] : [];
  const showMap = () => { MAP.pan = { lat: it.lat, lon: it.lon }; UI.sub.length = 0; UI.page = 'map'; redraw(); };
  const rows = () => {
    const r = []; if (tabs.length) r.push({ k: 'tabs', names: tabs, cur: st.tab, on: i => { st.tab = i; st.sel = 0; } });
    const tt = tabs.length ? st.tab : -1;
    if (tt <= 0) {
      r.push({ k: 'text', text: it.id + '  ' + (TYPES[it.type] || ''), s: 13, b: true, c: COL.ink });
      if (it.name || apt) r.push({ k: 'text', text: apt ? aptDesc(apt) : it.name, s: 10, b: false }); if (it.th) r.push({ k: 'text', text: it.th, s: 10, b: false });
      const pp = fmtPos2(it, P.loc.fmt); r.push({ k: 'text', text: pp[0] + (pp[1] ? '   ' + pp[1] : ''), s: 10 });
      if (apt) { r.push({ k: 'text', text: 'Elevation ' + fAlt(apt.elev) + U.altU() + '   Traffic ' + (apt.traffic || '-') , s: 9, b: false }); r.push({ k: 'text', text: apt.rw.length + ' runway ends · longest ' + fAlt(Math.max(0, ...apt.rw.map(x => x[2])) * 3.28084) + U.altU(), s: 9, b: false }); }
      if (it.freq) r.push({ k: 'text', text: 'Frequency ' + it.freq + (it.dme ? ' · ' + it.dme : ''), s: 10 });
      r.push({ k: 'text', text: 'From present position: ' + fDist(distNm(S.pos, it)) + '  ' + hdgTxt(brgTrue(S.pos, it)), s: 9, b: false });
      r.push({ k: 'text', text: 'Mag var ' + (apt && apt.mv != null ? Math.abs(apt.mv).toFixed(1) + '°' + (apt.mv < 0 ? 'W' : 'E') : Math.abs(magVar(it, DB)).toFixed(1) + '° (model)'), s: 9, b: false });
    } else if (tt === 1) {
      const fq = apt.fq; if (!fq.length) r.push({ k: 'text', text: 'No communication data in AIP AD 2.18' });
      fq.forEach(f => f[1].forEach((q, i) => { if (i < 4) r.push({ k: 'item', cols: () => [{ x: 6, t: i === 0 ? f[0] : '' }, { x: 60, t: q + (+q >= 225 ? ' (UHF)' : ''), a: 'left' }] }); }));
    } else if (tt === 2) {
      apt.rw.forEach(x => r.push({ k: 'item', cols: () => [{ x: 6, t: 'RWY ' + x[0] }, { x: 70, t: fAlt(x[2] * 3.28084) + 'x' + fAlt(x[3] * 3.28084) + U.altU(), s: 9 }, { x: 170, t: hdgTxt(x[1]), s: 9 }, { x: 214, t: x[4], s: 9 }, { x: 270, t: x[7] ? 'approx' : '', s: 8, c: '#a60' }] }));
      r.push({ k: 'text', text: 'Threshold positions: AIP AD 2.12 (“approx” = from ARP, not in AIP)', s: 8, b: false });
    } else {
      const ap = approachList(apt); if (!ap.length) r.push({ k: 'text', text: 'No instrument approach in the AIP list' });
      ap.forEach(a => { const ils = a[0].startsWith('ILS') ? apt.ils.find(i => i[2] === a[1]) : null; r.push({ k: 'item', cols: () => [{ x: 6, t: a[0] + ' ' + a[1] }, { x: 110, t: ils ? ils[0] + '  ' + ils[1] + ' MHz' + (ils[3] ? '  CAT ' + ils[3] : '') : '', s: 9 }] }); });
      r.push({ k: 'text', text: 'Choose an approach: Active Route page → MENU → Select Approach', s: 8, b: false });
    }
    r.push({ k: 'sep' }); r.push({ k: 'btn', label: 'Go To', act: () => { startGoTo(it); UI.sub.length = 0; goPage('map'); } }); r.push({ k: 'btn', label: 'Show Map', act: showMap });
    if (ctx && ctx.add) r.push({ k: 'btn', label: 'Add to Route', act: () => { ctx.add(it); subPop(); } });
    return r;
  };
  const pg = { title: it.id, sh: { rows: [], sel: 0, off: 0 }, render() { pageBg(); header(it.id + ' — ' + (TYPES[it.type] || ''), ''); this.sh.rows = rows(); if (this.sh.sel >= this.sh.rows.length) this.sh.sel = 0; drawSheet(this.sh, 4, 20, W - 8, H - 24, { rh: 16 }); }, key(k) { return sheetKey(this.sh, k); } };
  pg.sh.sel = 0; subPush(pg); rememberRecent(it);
}
/* ---------------- Nearest ---------------- */
const NR = { tab: 0, tabs: ['Airport', 'Wx', 'VOR', 'NDB', 'INT', 'User', 'ARTCC', 'FSS', 'Airspace'], sh: { rows: [], sel: 0, off: 0 } };
function openNearest() {
  NR.sh.sel = 0; NR.sh.off = 0;
  const rowsFor = () => {
    const nm = NR.tabs[NR.tab], r = [], t = { Airport: 'APT', VOR: 'VOR', NDB: 'NDB', INT: 'INT', User: 'USR' }[nm];
    const item = (it, d, b, extra) => ({ k: 'item', act: () => openItemPage(it, { from: 'nrst' }), cols: () => [{ x: 4, t: it.id, w: 60 }, { x: 74, t: extra || '', s: 9, w: 90 }, { x: 214, t: hdgTxt(b), a: 'right', s: 10 }, { x: 270, t: fDist(d), a: 'right' }] });
    if (t) nearestList(t, S.pos, 15, nm === 'Airport' ? P.nearOpt : null).forEach(x => r.push(item(x.it, x.d, x.b, nm === 'Airport' ? x.it.rw.length ? fAlt(Math.max(...x.it.rw.map(q => q[2])) * 3.28084) + U.altU() : '' : x.it.freq || '')));
    else if (nm === 'Wx') nearestList('APT', S.pos, 60).filter(x => x.it.fq.some(f => /ATIS|AWOS|ASOS|VOLMET/.test(f[0]))).slice(0, 15).forEach(x => { const f = x.it.fq.find(f => /ATIS|AWOS|ASOS|VOLMET/.test(f[0])); r.push(item(x.it, x.d, x.b, f[0] + ' ' + f[1][0])); });
    else if (nm === 'Airspace') airspaceStatus(S.pos, S.trk, S.gs).slice(0, 15).forEach(a => r.push({ k: 'item', act: () => subPush({ title: a.z.name, sh: newSheet([{ k: 'text', text: a.z.name, s: 12, b: true }, { k: 'text', text: 'Type: ' + (a.z.kind === 'TMA' ? 'Terminal Control Area (Class C, TMA)' : 'Control Zone'), s: 10 }, { k: 'text', text: 'Class ' + (a.z.cls || '-') + '   Vertical ' + (a.z.v || '-'), s: 10 }, { k: 'text', text: 'Status: ' + a.st + '   boundary ≈ ' + fDist(a.d), s: 10 }, { k: 'text', text: 'Source: AIP ENR 2.1 (as built in the planner)', s: 8, b: false }]), render() { pageBg(); header(a.z.name); drawSheet(this.sh, 6, 24, W - 12, H - 30, { rh: 18 }); }, key(k) { return sheetKey(this.sh, k); } }), cols: () => [{ x: 4, t: a.z.name, w: 150 }, { x: 160, t: a.z.cls || '', s: 9 }, { x: 216, t: a.st, c: a.st === 'Inside' ? COL.red : a.st === 'Ahead' ? '#b06000' : '#334' }, { x: 312, t: fDist(a.d), a: 'right' }] }));
    else r.push({ k: 'text', text: nm + ': no data in this model (Thailand AIP has no such list)', s: 10 });
    if (!r.length) r.push({ k: 'text', text: 'No ' + nm + ' items found' }); return r;
  };
  subPush({ title: 'Nearest', render() { pageBg(); header('Nearest — ' + NR.tabs[NR.tab], '◄ ► tab'); NR.sh.rows = rowsFor(); if (NR.sh.sel >= NR.sh.rows.length) NR.sh.sel = 0; if (NR.sh.rows[NR.sh.sel] && NR.sh.rows[NR.sh.sel].k === 'text') NR.sh.sel = Math.max(0, NR.sh.rows.findIndex(r => r.k === 'item'));
      let x = 4; NR.tabs.forEach((nm, i) => { const w = TW(nm, 8) + 7; RR(x, 19, w, 12, 3, i === NR.tab ? '#fff' : COL.tab, '#8794a1', 1); T(nm, x + w / 2, 28, { a: 'center', s: 8, c: i === NR.tab ? COL.ink : '#40505f' }); x += w + 1; });
      drawSheet(NR.sh, 2, 34, W - 4, H - 38, { rh: 16 }); },
    key(k) { if (k === 'LEFT') { NR.tab = (NR.tab + NR.tabs.length - 1) % NR.tabs.length; NR.sh.sel = 0; NR.sh.off = 0; EV('nrstTab', NR.tabs[NR.tab]); return true; } if (k === 'RIGHT') { NR.tab = (NR.tab + 1) % NR.tabs.length; NR.sh.sel = 0; NR.sh.off = 0; EV('nrstTab', NR.tabs[NR.tab]); return true; } if (k === 'MENU') { nearestMenu(); return true; } return sheetKey(NR.sh, k); } });
}
function nearestMenu() {
  if (NR.tabs[NR.tab] !== 'Airport') { openMenu([{ t: 'No options for this tab', dis: true }], { opt: true }); return; }
  openMenu([{ t: 'Set Airport Criteria', fn: () => subPush(airportCriteria()) }], { opt: true });
}
function airportCriteria() {
  const o = P.nearOpt, sh = newSheet([{ k: 'field', label: 'Runway Surface', val: () => o.surf, act: () => openChooser('Runway Surface', ['Any', 'Hard', 'Hard/Soft', 'Soft'], ['Any', 'Hard', 'Hard/Soft', 'Soft'].indexOf(o.surf), v => { o.surf = v; save(); EV('criteria', 'surf ' + v); }) },
    { k: 'field', label: 'Min Runway Length', val: () => fAlt(o.minLen) + U.altU(), act: () => openNum({ title: 'Minimum runway length (ft)', value: o.minLen, digits: 5, cb: v => { o.minLen = v; save(); EV('criteria', 'len ' + v); } }) },
    { k: 'btn', label: 'Restore Defaults', act: () => { o.surf = 'Any'; o.minLen = 0; save(); } }]);
  return { title: 'Airport Criteria', sh, render() { pageBg(); header('Set Airport Criteria'); drawSheet(this.sh, 6, 26, W - 12, H - 30, { rh: 22 }); }, key(k) { return sheetKey(this.sh, k); } };
}
/* ---------------- user waypoints and Mark ---------------- */
function nextWpName() { let n = P.nextWp || 1, id; do { id = String(n).padStart(3, '0'); n++; } while ((P.user || []).some(w => w.id === id)); P.nextWp = n; return id; }
function markWaypoint(p, id) { const w = { id: id || nextWpName(), lat: p.lat, lon: p.lon, sym: 'Flag', elev: Math.round(p === S.pos || (p.lat === S.pos.lat && p.lon === S.pos.lon) ? S.alt : 0) }; P.user.push(w); save(); EV('mark', w.id); return w; }
function openMarkPage() {
  const w = markWaypoint({ lat: S.pos.lat, lon: S.pos.lon }); const sh = newSheet([]);
  const mk = () => [{ k: 'field', label: 'Name', val: () => w.id, act: () => openText({ title: 'Waypoint name', len: 8, chars: CH_NAME, value: w.id, cb: v => { if (v && !(P.user || []).some(x => x !== w && x.id === v)) { w.id = v; save(); } else msg('Name already used', 'err'); } }) },
    { k: 'field', label: 'Position', al: 'left', val: () => fmtPos2(w, P.loc.fmt).join(' '), act: () => openCoord('Waypoint position', w, p => { w.lat = p.lat; w.lon = p.lon; save(); }) },
    { k: 'field', label: 'Elevation', val: () => fAlt(w.elev) + U.altU(), act: () => openNum({ title: 'Elevation (ft)', value: w.elev, digits: 5, signed: true, cb: v => { w.elev = v; save(); } }) },
    { k: 'btn', label: 'OK', act: () => { subPop(); msg('Waypoint ' + w.id + ' saved', 'msg'); } }, { k: 'btn', label: 'Delete', act: () => { P.user = P.user.filter(x => x !== w); save(); subPop(); } }, { k: 'btn', label: 'Go To', act: () => { startGoTo(Object.assign({ type: 'USR' }, w)); UI.sub.length = 0; goPage('map'); } }];
  sh.rows = mk(); sh.sel = 3; subPush({ title: 'Mark Waypoint', sh, render() { pageBg(); header('Mark Waypoint', 'user waypoint'); T('Saved at present position', 6, 30, { s: 9, b: false, c: '#445' }); this.sh.rows = mk(); drawSheet(this.sh, 6, 36, W - 12, H - 40, { rh: 22 }); }, key(k) { return sheetKey(this.sh, k); } });
  EV('markPage');
}
function userWptPage(w) {
  const sh = newSheet([]); const mk = () => [{ k: 'field', label: 'Name', val: () => w.id, act: () => openText({ title: 'Waypoint name', len: 8, chars: CH_NAME, value: w.id, cb: v => { if (v && !(P.user || []).some(x => x !== w && x.id === v)) { w.id = v; save(); } else msg('Name already used', 'err'); } }) },
    { k: 'field', label: 'Position', al: 'left', val: () => fmtPos2(w, P.loc.fmt).join(' '), act: () => openCoord('Waypoint position', w, p => { w.lat = p.lat; w.lon = p.lon; save(); EV('wptEdit', w.id); }) },
    { k: 'field', label: 'Elevation', val: () => fAlt(w.elev) + U.altU(), act: () => openNum({ title: 'Elevation (ft)', value: w.elev, digits: 5, signed: true, cb: v => { w.elev = v; save(); } }) },
    { k: 'btn', label: 'OK', act: () => subPop() }, { k: 'btn', label: 'Delete', act: () => { P.user = P.user.filter(x => x !== w); save(); subPop(); } }, { k: 'btn', label: 'Go To', act: () => { startGoTo(Object.assign({ type: 'USR' }, w)); UI.sub.length = 0; goPage('map'); } }];
  sh.rows = mk(); subPush({ title: 'Waypoint', sh, render() { pageBg(); header('User Waypoint'); this.sh.rows = mk(); drawSheet(this.sh, 6, 24, W - 12, H - 28, { rh: 22 }); }, key(k) { return sheetKey(this.sh, k); } });
}
/* ---------------- routes ---------------- */
function routeEditor(r, isNew) {
  const sh = { rows: [], sel: 0, off: 0 };
  const addPt = it => { r.pts.push(mkWp(it)); save(); EV('routeAdd', it.id); };
  const rows = () => { const a = [{ k: 'field', label: 'Route name', val: () => r.name, act: () => openText({ title: 'Route name', len: 10, chars: CH_NAME, value: r.name, cb: v => { if (v) { r.name = v; save(); } } }) }];
    r.pts.forEach((p, i) => a.push({ k: 'item', act: () => openMenu([{ t: 'Insert Before', fn: () => pickId('Insert waypoint', it => { r.pts.splice(i, 0, mkWp(it)); save(); }, ['APT', 'VOR', 'NDB', 'INT', 'USR']) }, { t: 'Remove', fn: () => { r.pts.splice(i, 1); save(); } }, { t: 'Waypoint Info', fn: () => openItemPage(findItems(p.id).find(x => x.type === p.type) || p, {}) }], { title: p.id }), cols: () => [{ x: 4, t: String(i + 1) }, { x: 24, t: p.id }, { x: 110, t: p.type === 'APT' ? '' : '', s: 8 }, { x: 190, t: i ? hdgTxt(brgTrue(r.pts[i - 1], p)) : '', a: 'right', s: 9 }, { x: 262, t: i ? fDist(distNm(r.pts[i - 1], p)) : '', a: 'right', s: 9 }] }));
    a.push({ k: 'btn', label: '+ Add waypoint', act: () => pickId('Add waypoint', addPt, ['APT', 'VOR', 'NDB', 'INT', 'USR']) });
    a.push({ k: 'btn', label: 'Activate', act: () => { if (activateRoute(r)) { UI.sub.length = 0; goPage('map'); } else msg('A route needs at least 2 waypoints', 'err'); }, dis: r.pts.length < 2 });
    a.push({ k: 'btn', label: 'Invert', act: () => { r.pts.reverse(); save(); EV('routeInvert'); } }); a.push({ k: 'btn', label: 'Delete Route', act: () => { P.routes = P.routes.filter(x => x !== r); save(); subPop(); } });
    return a; };
  const tot = () => r.pts.reduce((s, p, i) => s + (i ? distNm(r.pts[i - 1], p) : 0), 0);
  subPush({ title: 'Route', sh, render() { pageBg(); header('Route Review', r.pts.length + ' pts · ' + fDist(tot())); this.sh.rows = rows(); if (this.sh.sel >= this.sh.rows.length) this.sh.sel = 0; drawSheet(this.sh, 4, 20, W - 8, H - 24, { rh: 17 }); }, key(k) { return sheetKey(this.sh, k); }, onClose() { if (!r.pts.length) P.routes = P.routes.filter(x => x !== r); save(); } });
}
/* ---------------- approach selection ---------------- */
function selectApproachFlow() {
  const n = S.nav; if (!n) { msg('Activate a Go To or route first', 'err'); return; }
  const d = n.wps[n.wps.length - 1], apt = d.apt ? DB.apt[d.apt] : null;
  if (!apt || d.app) { msg('The final destination must be an airport with an approach', 'err'); return; }
  const ap = approachList(apt); if (!ap.length) { msg(apt.id + ' has no approach in the AIP list', 'err'); return; }
  openChooser('Approaches — ' + apt.id, ap.map(a => ({ t: a[0] + ' ' + a[1], v: a })), 0, a => {
    openMsg(['Vectors to final?', a[0] + ' ' + a[1] + ' — ' + apt.id], { title: 'Select Approach', btns: ['Yes', 'No'], cb: (b) => { if (!b) return; if (applyApproach(apt, a, b === 'Yes')) msg('Approach loaded: ' + a[0] + ' ' + a[1] + (b === 'Yes' ? ' (vectors)' : ''), 'msg'); } });
  });
}
/* ---------------- options menus of the five pages ---------------- */
function optionsMenu() {
  const pg = UI.page, items = [];
  const common = () => { if (S.nav) items.push({ t: 'Stop Navigation', fn: () => { stopNav(); redraw(); } }); };
  if (pg === 'map') {
    common(); items.push({ t: 'Measure Distance', fn: () => { MAP.pan = MAP.pan || { lat: S.pos.lat, lon: S.pos.lon }; MAP.meas = { lat: MAP.pan.lat, lon: MAP.pan.lon }; msg('Move the pointer; distance from the start point shown', 'msg'); EV('measure'); } });
    items.push({ t: 'Set Up Map', fn: () => subPush(mapSetup()) }, { t: 'Change Data Fields', fn: () => fieldPicker('map', 4) }, { t: 'Restore Defaults', fn: () => { P.fields.map = ['GS', 'TRK', 'DIS', 'ETE']; P.display.orient = 'North Up'; MAP.clr = 0; save(); } });
  } else if (pg === 'terrain') { items.push({ t: P.terrain.alerts ? 'Disable Alerts' : 'Enable Alerts', fn: () => { P.terrain.alerts = !P.terrain.alerts; save(); } }, { t: 'Set Up Terrain', fn: () => subPush(terrainSetup()) }); }
  else if (pg === 'panel') {
    items.push({ t: 'Set Bug Indicator', fn: () => openChooser('Bug Indicator', ['Auto', 'User Selected'], P.bug === 'Auto' ? 0 : 1, v => { P.bug = v === 'Auto' ? 'Auto' : 'User'; if (v !== 'Auto') { PNL.bugEdit = true; S.bugUser = hdgOut(S.trk); msg('Bug: Left/Right to set, ENTER to accept', 'msg'); } save(); EV('bug', v); }) });
    items.push({ t: 'Set CDI Scale', fn: () => openChooser('CDI Scale', ['0.25', '1.25', '5.0'].map(v => v + ' ' + U.dist()), [0.25, 1.25, 5].indexOf(P.cdi), (v, i) => { P.cdi = [0.25, 1.25, 5][i]; save(); EV('cdi', P.cdi); }) });
    if (S.nav && S.nav.obs != null) items.push({ t: 'Release Hold', fn: () => { S.nav.obs = null; EV('obsRelease'); } }); else items.push({ t: 'Set OBS and Hold', dis: !S.nav, fn: () => { PNL.obsEdit = true; const L = legInfo(); S.nav.obs = Math.round(L.dtk); msg('OBS: Left/Right to set the course, ENTER to accept', 'msg'); EV('obsStart'); } });
    items.push({ t: 'Capture VNAV Profile', dis: !S.nav, fn: () => { S.vnavCap = true; S.flags.vp = 0; EV('vnavCapture'); } }, { t: 'Change Data Fields', fn: () => msg('Panel data fields are fixed in this model', 'msg') });
  } else if (pg === 'route') {
    items.push({ t: 'Select Approach', dis: !S.nav, fn: selectApproachFlow }, { t: 'Add Waypoint', dis: !S.nav || S.nav.kind === 'goto', fn: () => pickId('Add waypoint', it => { const n = S.nav; n.wps.splice(n.wps.length, 0, mkWp(it)); EV('routeAdd', it.id); }, ['APT', 'VOR', 'NDB', 'INT', 'USR']) },
      { t: 'Invert Route', dis: !S.nav || S.nav.kind === 'goto', fn: () => { const n = S.nav; n.wps.reverse(); n.idx = 1; n.from = { lat: n.wps[0].lat, lon: n.wps[0].lon }; EV('routeInvert'); } }, { t: 'Set Fuel Flow', fn: () => subPush(aircraftSheet()) }, { t: 'Stop Navigation', dis: !S.nav, fn: stopNav });
  } else if (pg === 'pos') {
    items.push({ t: 'Change Nearest Type', fn: () => openChooser('Nearest type', ['Airport', 'VOR', 'NDB', 'Intersection', 'User Wpt'], ['Airport', 'VOR', 'NDB', 'Intersection', 'User Wpt'].indexOf(P.nearType), v => { P.nearType = v; save(); EV('nearType', v); }) },
      { t: 'Change Data Fields', fn: () => fieldPicker('pos', 8) }, { t: 'Reset Trip', fn: () => { P.trip.moveS = 0; P.trip.stopS = 0; save(); } }, { t: 'Reset Max Speed', fn: () => { P.trip.max = 0; save(); } }, { t: 'Reset Odometer', fn: () => { P.trip.odo = 0; save(); } }, { t: 'Reset All', fn: () => { P.trip = { odo: 0, max: 0, moveS: 0, stopS: 0 }; save(); } });
  }
  openMenu(items, { opt: true, title: { map: 'Map Options', terrain: 'Terrain Options', panel: 'Panel Options', route: 'Route Options', pos: 'Position Options' }[pg] });
}
function fieldPicker(which, n) {
  const names = FIELD_IDS.map(id => id + ' — ' + FIELDS[id].n); const arr = P.fields[which];
  openChooser('Which field?', Array.from({ length: n }, (_, i) => ({ t: 'Field ' + (i + 1) + ': ' + (arr[i] || 'GS'), v: i })), 0, i => openChooser('Field ' + (i + 1), names, FIELD_IDS.indexOf(arr[i]), (v, j) => { arr[i] = FIELD_IDS[j]; save(); EV('field', which + ':' + FIELD_IDS[j]); }));
}
function mapSetup() {
  const sh = newSheet([{ k: 'field', label: 'Orientation', val: () => P.display.orient, act: () => openChooser('Orientation', ['North Up', 'Track Up'], P.display.orient === 'North Up' ? 0 : 1, v => { P.display.orient = v; save(); EV('orient', v); }) },
    { k: 'field', label: 'Declutter', val: () => ['Off', 'Clear-1', 'Clear-2', 'Clear-3'][MAP.clr], act: () => { MAP.clr = (MAP.clr + 1) % 4; } }]);
  return { title: 'Map Setup', sh, render() { pageBg(); header('Set Up Map'); drawSheet(this.sh, 6, 26, W - 12, H - 30, { rh: 22 }); }, key(k) { return sheetKey(this.sh, k); } };
}
function terrainSetup() {
  const T0 = P.terrain, lvl = ['High', 'Medium', 'Low'], pick = (key, title) => () => openChooser(title, lvl, lvl.indexOf(T0[key]), v => { T0[key] = v; save(); EV('terrainSet', key + '=' + v); });
  const sh = newSheet([{ k: 'field', label: 'Caution Elevation', val: () => fAlt(T0.caution) + U.altU(), act: () => openNum({ title: 'Caution elevation (ft)', value: T0.caution, digits: 4, cb: v => { T0.caution = v; save(); EV('terrainSet', 'caution=' + v); } }) },
    { k: 'field', label: 'Look Ahead Time', val: () => T0.look + ' sec', act: () => openChooser('Look ahead', ['60', '120', '180', '240'].map(v => v + ' sec'), [60, 120, 180, 240].indexOf(T0.look), (v, i) => { T0.look = [60, 120, 180, 240][i]; save(); EV('terrainSet', 'look=' + T0.look); }) },
    { k: 'field', label: 'Terrain Alerts', val: () => T0.sT, act: pick('sT', 'Terrain sensitivity') }, { k: 'field', label: 'Obstacle Alerts', val: () => T0.sO, act: pick('sO', 'Obstacle sensitivity') }, { k: 'field', label: 'Descent Rate Alerts', val: () => T0.sD, act: pick('sD', 'Descent-rate sensitivity') },
    { k: 'text', text: 'Sample terrain data — alerts only demonstrate the menus.', s: 8, b: false }]);
  return { title: 'Terrain Setup', sh, render() { pageBg(); header('Terrain Setup'); drawSheet(this.sh, 6, 24, W - 12, H - 28, { rh: 22 }); }, key(k) { return sheetKey(this.sh, k); } };
}
function aircraftSheet() {
  const a = () => P.ac.list[P.ac.cur]; const sh = newSheet([{ k: 'field', label: 'Current Aircraft', val: () => a().tail, act: () => openMenu([{ t: 'Select aircraft', fn: () => openChooser('Aircraft', P.ac.list.map(x => x.tail), P.ac.cur, (v, i) => { P.ac.cur = i; save(); }) }, { t: 'New', fn: () => openText({ title: 'Tail number', len: 8, chars: CH_NAME, value: '', cb: v => { if (v) { P.ac.list.push({ tail: v, cruise: 120, max: 160, ff: 30, sym: 'Airplane' }); P.ac.cur = P.ac.list.length - 1; save(); EV('acNew', v); } } }) },
        { t: 'Rename', fn: () => openText({ title: 'Tail number', len: 8, chars: CH_NAME, value: a().tail, cb: v => { if (v) { a().tail = v; save(); } } }) }, { t: 'Delete', dis: P.ac.list.length < 2, fn: () => { P.ac.list.splice(P.ac.cur, 1); P.ac.cur = 0; save(); } }], { title: 'Aircraft' }) },
    { k: 'field', label: 'Cruise Speed', val: () => fSpd(a().cruise) + U.spd(), act: () => openNum({ title: 'Cruise speed', value: a().cruise, digits: 3, unit: 'kt', cb: v => { a().cruise = v; save(); EV('acSet', 'cruise'); } }) },
    { k: 'field', label: 'Max Speed', val: () => fSpd(a().max) + U.spd(), act: () => openNum({ title: 'Maximum speed', value: a().max, digits: 3, unit: 'kt', cb: v => { a().max = v; save(); EV('acSet', 'max'); } }) },
    { k: 'field', label: 'Fuel Flow', val: () => a().ff + ' /hr', act: () => openNum({ title: 'Fuel flow per hour', value: a().ff, digits: 3, cb: v => { a().ff = v; save(); EV('acSet', 'ff'); } }) },
    { k: 'field', label: 'Symbol', val: () => a().sym, act: () => openChooser('Symbol', ['Airplane', 'Helicopter', 'Glider'], 0, v => { a().sym = v; save(); }) }]);
  return { title: 'Aircraft', sh, render() { pageBg(); header('Aircraft Profile'); drawSheet(this.sh, 6, 24, W - 12, H - 28, { rh: 22 }); }, key(k) { return sheetKey(this.sh, k); } };
}
