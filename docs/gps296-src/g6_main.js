/* ---------- 6 · Main Menu (vertical tabs) ---------- */
const MM = { ti: 0, focus: 'tabs', st: {}, sub: {} };
const yesNo = (get, set) => ({ k: 'check', label: '', get, set });
function chooserField(label, getV, list, setV, title) { return { k: 'field', label, val: getV, act: () => openChooser(title || label, list, list.indexOf(getV()), (v, i) => setV(v, i)) }; }
const MM_TABS = [
  { n: 'GPS', rows: () => [{ k: 'text', text: '', s: 90 }, { k: 'field', label: 'Status', ro: true, val: () => !S.on ? 'Off' : simOn() ? 'Simulator' : P.system.mode === 'Battery Saver' ? 'Battery Saver' : 'Acquiring Satellites' }, { k: 'field', label: 'Accuracy', ro: true, val: () => simOn() ? '± 3 m (simulated)' : '---' }, { k: 'field', label: 'Location', ro: true, al: 'left', val: () => fmtPos2(S.pos, P.loc.fmt)[0] }, { k: 'field', label: '', ro: true, al: 'left', val: () => fmtPos2(S.pos, P.loc.fmt)[1] || P.loc.datum }, { k: 'text', text: 'Press MENU for Start/Stop Simulator, New Location, New Altitude.', s: 8, b: false }],
    draw(x, y, w) { const c = UI.x; RR(x + 2, y + 2, w - 4, 66, 4, '#eef2f5', '#8794a1', 1); const on = simOn(); for (let i = 0; i < 12; i++) { const hgt = on ? 12 + (hash2(i, 3) * 36 | 0) : 2; const bx = x + 10 + i * ((w - 20) / 12); RR(bx, y + 62 - hgt, 9, hgt, 1, on ? '#2c8a3c' : '#9aa4ae'); T(String(i + 1), bx + 4.5, y + 66, { a: 'center', s: 6, b: false }); } T(on ? 'SIMULATED SIGNAL — NOT REAL SATELLITES' : 'No satellite signal', x + w / 2, y + 12, { a: 'center', s: 8, c: on ? '#a30' : '#556' }); },
    opt: () => openMenu([{ t: simOn() ? 'Stop Simulator' : 'Start Simulator', fn: () => { P.system.mode = simOn() ? 'Normal' : 'Simulator'; save(); EV('simMode', P.system.mode); } },
      { t: 'New Location', dis: !simOn(), fn: () => openMenu([{ t: 'Use Map', fn: newLocMap }, { t: 'Use Identifier', fn: () => pickId('New location', it => setSimPos(it, it.id), ['APT', 'VOR', 'NDB', 'INT', 'USR']) }, { t: 'Use Coordinates', fn: () => openCoord('New location', S.pos, p => setSimPos(p, 'coord')) }], { title: 'New Location' }) },
      { t: 'New Altitude', dis: !simOn(), fn: () => openNum({ title: 'New altitude', value: Math.round(S.alt), digits: 5, unit: 'ft', cb: v => { S.alt = v; S.altCmd = v; S.startAlt = v; EV('newAlt', v); } }) }], { title: 'GPS Options' }) },
  { n: 'Flights', rows: () => { const r = [{ k: 'text', text: 'DATE            ROUTE              TIME', s: 8, c: '#556' }]; if (!P.flights.length) r.push({ k: 'text', text: 'No recorded flights (speed > 30 kt and +500 ft)' }); P.flights.forEach((f, i) => r.push({ k: 'item', act: () => flightDetail(f), cols: () => [{ x: 4, t: dateStr(f.date).slice(0, 6), s: 9 }, { x: 64, t: f.from + '–' + f.to, s: 10 }, { x: 250, t: fmtTime(f.dur), a: 'right' }] })); return r; },
    opt: () => openMenu([{ t: 'Delete All', fn: () => { P.flights = []; save(); } }], { title: 'Flights' }) },
  { n: 'Aircraft', sub: ['Aircraft Profile', 'Weight & Balance'], rows: ti => ti === 0 ? aircraftSheet().sh.rows : wbRows(), opt: ti => ti === 1 ? openMenu([{ t: 'Empty Aircraft', fn: () => { P.wb.rows.forEach((r, i) => { if (i) r[1] = 0; }); save(); } }, { t: P.wb.kg ? 'Use lbs' : 'Use kg', fn: () => { P.wb.kg = !P.wb.kg; save(); } }], { title: 'W&B' }) : null },
  { n: 'E6B', rows: () => e6bRows(), opt: () => openMenu([{ t: 'Restore Defaults', fn: () => { P.e6b = DEF().e6b; save(); } }], { title: 'E6B' }) },
  { n: 'Routes', rows: () => { const r = [{ k: 'btn', label: 'New', act: () => { const rt = { name: 'ROUTE ' + (P.routes.length + 1), pts: [] }; P.routes.push(rt); save(); routeEditor(rt, true); EV('routeNew'); } }]; P.routes.forEach(rt => r.push({ k: 'item', act: () => routeEditor(rt), cols: () => [{ x: 4, t: rt.name, w: 120 }, { x: 150, t: rt.pts.length ? rt.pts[0].id + ' → ' + rt.pts[rt.pts.length - 1].id : 'empty', s: 9 }, { x: 306, t: fDist(rt.pts.reduce((s, p, i) => s + (i ? distNm(rt.pts[i - 1], p) : 0), 0)), a: 'right', s: 9 }] })); return r; },
    opt: () => openMenu([{ t: 'Delete All Routes', fn: () => { P.routes = []; save(); } }], { title: 'Routes' }) },
  { n: 'Waypoints', rows: () => { const r = [{ k: 'btn', label: 'New (here)', act: () => { const w = markWaypoint({ lat: S.pos.lat, lon: S.pos.lon }); userWptPage(w); } }]; (P.user || []).forEach(w => r.push({ k: 'item', act: () => userWptPage(w), cols: () => [{ x: 4, t: w.id, w: 70 }, { x: 80, t: fmtPos(w, P.loc.fmt), s: 8, w: 170 }, { x: 306, t: fDist(distNm(S.pos, w)), a: 'right', s: 9 }] })); return r; },
    opt: () => openMenu([{ t: 'Delete All User Waypoints', fn: () => { P.user = []; save(); } }], { title: 'Waypoints' }) },
  { n: 'Tracks', rows: () => [{ k: 'field', label: 'Track points', ro: true, val: () => String(S.track.length) }, { k: 'field', label: 'Odometer', ro: true, val: () => fDist(P.trip.odo) }, { k: 'btn', label: 'Clear Log', act: () => { S.track = []; EV('trackClear'); } }] },
  { n: 'Alarms', rows: () => alarmRows() },
  { n: 'Messages', rows: () => { const r = []; if (!S.msgLog.length) r.push({ k: 'text', text: 'No messages' }); S.msgLog.forEach(m => r.push({ k: 'item', cols: () => [{ x: 4, t: clock(m.t).slice(0, 8), s: 9, c: '#556' }, { x: 62, t: m.text, w: 180, s: 10 }] })); return r; } },
  { n: 'Setup', sub: ['Welcome', 'Display', 'Sound', 'System', 'Units', 'Location', 'VNAV'], rows: ti => setupRows(ti) },
  { n: 'About', rows: () => ['GPSMAP 296 — training model', 'Aviation mode only · WGS 84 only', 'Data: AIP Thailand AIRAC ' + DB.airac, 'Terrain: SAMPLE data (not real)', 'Approaches: model fixes from runway', 'NOT a Garmin product · NOT for navigation'].map(t => ({ k: 'text', text: t, s: 10 })) }
];
function setSimPos(p, tag) { S.pos = { lat: p.lat, lon: p.lon }; S.track = []; S.gs = 0; S.gsCmd = 0; S.nav = null; S.arrived = false; if (p.elev != null && p.type === 'APT') { S.alt = p.elev; S.altCmd = p.elev; S.startAlt = p.elev; } EV('newLoc', tag); redraw(); }
function newLocMap() { UI.sub.length = 0; UI.page = 'map'; MAP.pan = { lat: S.pos.lat, lon: S.pos.lon }; MAP.pickLoc = true; msg('Move the pointer to the new location, press ENTER', 'msg'); redraw(); }
function flightDetail(f) { subPush({ title: 'Flight', sh: newSheet([{ k: 'text', text: dateStr(f.date) + '  ' + clock(f.date).slice(0, 5) + ' UTC', s: 11 }, { k: 'text', text: 'Route: ' + f.from + ' → ' + f.to, s: 11 }, { k: 'text', text: 'Flight time ' + fmtTime(f.dur) + '   Distance ' + fDist(f.dist), s: 10 }, { k: 'text', text: 'Max altitude ' + fAlt(f.max) + U.altU(), s: 10 }, { k: 'btn', label: 'OK', act: () => subPop() }]), render() { pageBg(); header('Flight Details'); drawSheet(this.sh, 6, 26, W - 12, H - 30, { rh: 20 }); }, key(k) { return sheetKey(this.sh, k); } }); }
function wbRows() {
  const u = P.wb.kg ? 'kg' : 'lb', rows = [{ k: 'text', text: 'ITEM                WEIGHT (' + u + ')          ARM', s: 8, c: '#556' }];
  P.wb.rows.forEach((r, i) => rows.push({ k: 'item', act: () => openMenu([{ t: 'Weight', fn: () => openNum({ title: r[0] + ' weight (' + u + ')', value: r[1], digits: 4, dec: 1, cb: v => { r[1] = v; save(); EV('wbSet', r[0]); } }) }, { t: 'Arm', fn: () => openNum({ title: r[0] + ' arm', value: r[2], digits: 4, dec: 1, cb: v => { r[2] = v; save(); } }) }], { title: r[0] }), cols: () => [{ x: 4, t: r[0] }, { x: 150, t: r[1].toFixed(1), a: 'right' }, { x: 230, t: r[2].toFixed(1), a: 'right' }] }));
  const W0 = P.wb.rows.reduce((s, r) => s + r[1], 0), M0 = P.wb.rows.reduce((s, r) => s + r[1] * r[2], 0);
  rows.push({ k: 'sep' }, { k: 'field', label: 'Total weight', ro: true, val: () => W0.toFixed(1) + ' ' + u }, { k: 'field', label: 'Moment', ro: true, val: () => M0.toFixed(1) }, { k: 'field', label: 'CG', ro: true, val: () => W0 > 0 ? (M0 / W0).toFixed(2) : '---' }); return rows;
}
function e6bRows() {
  const E = P.e6b, hp = P.units.press.startsWith('Mill'), r = e6b(E), hdgT = hdgIn(E.hdg), tas = E.tasM != null ? E.tasM : r.tas, wd = windFrom(tas, hdgT);
  const bar = () => hp ? Math.round(E.baro * 33.8639) + ' mb' : E.baro.toFixed(2) + ' in';
  return [{ k: 'field', label: 'Indicated Altitude', val: () => fAlt(E.ia) + U.altU(), act: () => openNum({ title: 'Indicated altitude (ft)', value: E.ia, digits: 5, cb: v => { E.ia = v; E.tasM = null; save(); EV('e6b', 'ia'); } }) },
    { k: 'field', label: 'Calibrated Airspeed', val: () => fSpd(E.cas) + U.spd(), act: () => openNum({ title: 'Calibrated airspeed (kt)', value: E.cas, digits: 3, cb: v => { E.cas = v; E.tasM = null; save(); EV('e6b', 'cas'); } }) },
    { k: 'field', label: 'Baro Pressure', val: bar, act: () => hp ? openNum({ title: 'Baro pressure (mb)', value: Math.round(E.baro * 33.8639), digits: 4, cb: v => { E.baro = v / 33.8639; E.tasM = null; save(); EV('e6b', 'baro'); } }) : openNum({ title: 'Baro pressure (inHg)', value: E.baro, digits: 4, dec: 2, cb: v => { E.baro = v; E.tasM = null; save(); EV('e6b', 'baro'); } }) },
    { k: 'field', label: 'Total Air Temp', val: () => (P.units.temp === 'Celsius' ? E.tat + '°C' : Math.round(E.tat * 1.8 + 32) + '°F'), act: () => openNum({ title: 'Total air temperature (°C)', value: E.tat, digits: 2, signed: true, cb: v => { E.tat = v; E.tasM = null; save(); EV('e6b', 'tat'); } }) },
    { k: 'field', label: 'True Airspeed', val: () => Math.round(tas * U.kD()) + U.spd(), act: () => openNum({ title: 'True airspeed (kt)', value: Math.round(tas), digits: 3, cb: v => { E.tasM = v; save(); EV('e6b', 'tas'); } }) },
    { k: 'field', label: 'Density Altitude', ro: true, val: () => fAlt(r.da) + U.altU() },
    { k: 'field', label: 'Heading', val: () => String(Math.round(E.hdg)).padStart(3, '0') + '°', act: () => openNum({ title: 'Heading', value: E.hdg, digits: 3, cb: v => { E.hdg = nrm360(v); save(); EV('e6b', 'hdg'); } }) },
    { k: 'field', label: 'Head Wind', ro: true, val: () => wd ? Math.round(wd.head * U.kD()) + U.spd() : '---' }, { k: 'field', label: 'Wind From', ro: true, val: () => wd ? String(Math.round(hdgOut(wd.dir))).padStart(3, '0') + '°' : '---' }, { k: 'field', label: 'Wind Speed', ro: true, val: () => wd ? Math.round(wd.spd * U.kD()) + U.spd() : '---' }];
}
function alarmRows() {
  const A = P.alarms, onoff = (lab, key) => [{ k: 'field', label: lab, val: () => A[key], act: () => openChooser(lab, ['Off', 'On'], A[key] === 'On' ? 1 : 0, v => { A[key] = v; save(); EV('alarm', key + '=' + v); }) }];
  const nav = (lab, key, vk, unit) => ({ k: 'field', label: lab, val: () => A[key] + (A[key] === 'Dist' ? ' ' + A[vk] + ' nm' : A[key] === 'Time' ? ' ' + A[vk] + ' min' : ''), act: () => openChooser(lab, ['Off', 'Dist', 'Time', 'Auto'], ['Off', 'Dist', 'Time', 'Auto'].indexOf(A[key]), v => { A[key] = v; save(); EV('alarm', key + '=' + v); if (v === 'Dist' || v === 'Time') openNum({ title: lab + (v === 'Dist' ? ' (nm)' : ' (min)'), value: A[vk], digits: 3, dec: 1, cb: n => { A[vk] = n; save(); EV('alarm', vk + '=' + n); } }); }) });
  return [{ k: 'text', text: 'AIRSPACE ALARMS', s: 8, c: '#556' }].concat(onoff('Class B, CTA', 'cta'), onoff('Class C, TMA', 'tma'), onoff('Towers, Cntrl Zones', 'cz'), onoff('Restricted Area', 'res'), onoff('MOAs', 'moa'), onoff('Mode C Veils', 'veil'), onoff('Other SUAs', 'sua'),
    [{ k: 'field', label: 'Altitude Buffer', val: () => fAlt(A.buf) + U.altU(), act: () => openNum({ title: 'Altitude buffer (ft)', value: A.buf, digits: 4, cb: v => { A.buf = v; save(); } }) }, { k: 'text', text: 'NAVIGATION ALARMS', s: 8, c: '#556' }, nav('Next Turn', 'nextTurn', 'nextTurnV'), nav('Arrival', 'arrival', 'arrivalV'),
      { k: 'field', label: 'Off Course', val: () => A.offCourse === 'On' ? 'On ' + A.offCourseV + ' nm' : 'Off', act: () => openChooser('Off Course', ['Off', 'On'], A.offCourse === 'On' ? 1 : 0, v => { A.offCourse = v; save(); EV('alarm', 'offCourse=' + v); if (v === 'On') openNum({ title: 'Off-course distance (nm)', value: A.offCourseV, digits: 3, dec: 2, cb: n => { A.offCourseV = n; save(); EV('alarm', 'offCourseV=' + n); } }); }) },
      { k: 'text', text: 'Airspace: only TMA and Control Zone data exist in this model.', s: 8, b: false }]);
}
function setupRows(ti) {
  if (ti === 0) { const w = P.welcome; return ['l1', 'l2', 'l3'].map((k, i) => ({ k: 'field', label: 'Line ' + (i + 1), al: 'left', val: () => w[k] || '', act: () => openText({ title: 'Welcome line ' + (i + 1), len: 24, chars: CH_NAME, value: w[k], pad: ' ', cb: v => { w[k] = v; save(); } }) })).concat([{ k: 'check', label: 'Show at Power-up', get: () => w.show, set: v => { w.show = v; save(); } }]); }
  if (ti === 1) return [{ k: 'field', label: 'Backlight', val: () => P.display.backlight + '%', act: () => openChooser('Backlight', ['20', '40', '60', '80', '100'].map(v => v + '%'), [20, 40, 60, 80, 100].indexOf(P.display.backlight), (v, i) => { P.display.backlight = [20, 40, 60, 80, 100][i]; save(); }) }, chooserField('Map orientation', () => P.display.orient, ['North Up', 'Track Up'], v => { P.display.orient = v; save(); EV('orient', v); })];
  if (ti === 2) return [chooserField('Beeper', () => P.system.beeper, ['Key and Alarm', 'Alarms Only', 'Off'], v => { P.system.beeper = v; save(); }), { k: 'text', text: 'Voice prompts and speaker are not modelled.', s: 9, b: false }];
  if (ti === 3) return [chooserField('System Mode', () => P.system.mode, ['Normal', 'Battery Saver', 'Simulator'], v => { P.system.mode = v; save(); EV('simMode', v); }), chooserField('Usage Mode', () => 'Aviation', ['Aviation', 'Automotive', 'Marine'], v => { if (v !== 'Aviation') msg(v + ' mode is not supported in this model', 'err'); }), chooserField('Speed Filter', () => P.system.speedFilter, ['Off', 'Auto', 'On'], v => { P.system.speedFilter = v; save(); }), { k: 'field', label: 'Text Language', ro: true, val: 'English' }, { k: 'field', label: 'WAAS', ro: true, val: 'Enabled' }, { k: 'btn', label: 'All Unit Defaults', act: () => openMsg(['Reset ALL settings, routes and waypoints?'], { btns: ['Yes', 'No'], title: 'Reset', cb: b => { if (b === 'Yes') { resetAll(); S.nav = null; EV('reset'); } } }) }];
  if (ti === 4) return [chooserField('Distance / Speed', () => P.units.dist, ['Nautical (nm, kt)', 'Statute (mi, mph)', 'Metric (km, kph)'], v => { P.units.dist = v; save(); EV('units', v); }), chooserField('Altitude / Vert Speed', () => P.units.alt, ['Feet (ft, fpm)', 'Meters (m, mpm)'], v => { P.units.alt = v; save(); EV('units', v); }), chooserField('Temperature', () => P.units.temp, ['Celsius', 'Fahrenheit'], v => { P.units.temp = v; save(); }), chooserField('Pressure', () => P.units.press, ['Inches (inHg)', 'Millibars (mb)'], v => { P.units.press = v; save(); EV('units', v); })];
  if (ti === 5) { const rows = [{ k: 'field', label: 'Location Format', val: () => P.loc.fmt, act: () => openChooser('Location Format', LOC_FORMATS.concat(LOC_UNSUPPORTED), LOC_FORMATS.indexOf(P.loc.fmt), v => { if (LOC_FORMATS.includes(v)) { P.loc.fmt = v; save(); EV('locFmt', v); } else msg(v + ' is not supported in this model', 'err'); }) },
      { k: 'field', label: 'Map Datum', val: () => P.loc.datum, act: () => openChooser('Map Datum', ['WGS 84', 'Indian (Thailand)', 'Other datums'], 0, v => { if (v !== 'WGS 84') msg('Only WGS 84 is modelled', 'err'); else { P.loc.datum = v; save(); } }) },
      chooserField('Heading', () => P.loc.hdg, HDG_REFS, v => { P.loc.hdg = v; save(); EV('hdgRef', v); })];
    if (P.loc.hdg === 'User Mag Var') rows.push({ k: 'field', label: 'Magnetic Variation', val: () => Math.abs(P.loc.userMv).toFixed(1) + '°' + (P.loc.userMv < 0 ? 'W' : 'E'), act: () => openNum({ title: 'Magnetic variation (E+/W−)', value: P.loc.userMv, digits: 3, dec: 1, signed: true, cb: v => { P.loc.userMv = v; save(); EV('userMv', v); } }) });
    rows.push({ k: 'text', text: 'Auto Mag Var now: ' + Math.abs(magVar(S.pos, DB)).toFixed(1) + '°' + (magVar(S.pos, DB) < 0 ? 'W' : 'E') + ' (from AIP AD 2.2)', s: 8, b: false }); return rows; }
  const V = P.vnav; return [{ k: 'field', label: 'Target Altitude', val: () => fAlt(V.alt) + U.altU(), act: () => openNum({ title: 'Target altitude (ft)', value: V.alt, digits: 5, cb: v => { V.alt = v; save(); EV('vnavSet', 'alt=' + v); } }) },
    chooserField('Altitude Reference', () => V.above, ['Above Waypoint', 'Above MSL'], v => { V.above = v; save(); EV('vnavSet', v); }),
    { k: 'field', label: 'By (distance)', val: () => V.by.toFixed(1) + ' ' + U.dist() + (V.before ? ' before' : ' after'), act: () => openMenu([{ t: 'Distance', fn: () => openNum({ title: 'Distance from waypoint (nm)', value: V.by, digits: 3, dec: 1, cb: v => { V.by = v; save(); EV('vnavSet', 'by=' + v); } }) }, { t: V.before ? 'Set After' : 'Set Before', fn: () => { V.before = !V.before; save(); } }], { title: 'By' }) },
    { k: 'field', label: 'VNAV Waypoint', ro: true, val: () => S.nav ? lastWp().id : '------' },
    { k: 'field', label: 'VNAV Profile', val: () => fVs(V.profile) + ' ' + U.vsU(), act: () => openNum({ title: 'Descent rate (fpm)', value: V.profile, digits: 4, cb: v => { V.profile = Math.max(100, v); save(); EV('vnavSet', 'profile=' + v); } }) },
    { k: 'check', label: 'VNAV Messages', get: () => V.msgs, set: v => { V.msgs = v; save(); } }, { k: 'check', label: 'VNAV Indicator', get: () => V.on, set: v => { V.on = v; save(); } }];
}
const MMS = { off: {} };
function openMainMenu() {
  MM.focus = 'tabs'; const pg = {
    title: 'Main Menu',
    render() {
      pageBg(); header('Main Menu', MM_TABS[MM.ti].n); const c = UI.x, tw = 66; c.fillStyle = '#c7d0d9'; c.fillRect(0, 16, tw, H - 16);
      MM_TABS.forEach((t, i) => { const y = 18 + i * 19, on = i === MM.ti; if (on) RR(2, y, tw - 3, 17, 3, MM.focus === 'tabs' ? COL.hi : '#fff', '#667', 1); T(t.n, 7, y + 12, { s: 10 }); });
      const tab = MM_TABS[MM.ti], key = tab.n; const st = MMS[key] || (MMS[key] = { sel: 0, off: 0, sub: 0 });
      let rows = tab.rows(st.sub); if (tab.sub) rows = [{ k: 'tabs', names: tab.sub, cur: st.sub, on: i => { st.sub = i; st.sel = 0; st.off = 0; } }].concat(rows);
      st.rows = rows; if (st.sel >= rows.length) st.sel = Math.max(0, rows.length - 1);
      if (rows[st.sel] && (rows[st.sel].k === 'text' || rows[st.sel].k === 'sep')) { const j = rows.findIndex(r => r.k !== 'text' && r.k !== 'sep'); st.sel = j < 0 ? 0 : j; }
      st.focus = MM.focus === 'content'; let y0 = 20; if (tab.draw) { tab.draw(tw + 2, 18, W - tw - 4); y0 = 90; rows = rows.filter((r, i) => !(r.k === 'text' && r.s === 90)); st.rows = rows; }
      drawSheet(st, tw + 2, y0, W - tw - 4, H - y0 - 4, { rh: tab.n === 'Setup' || tab.n === 'Alarms' || tab.n === 'E6B' ? 17 : 17 });
    },
    key(k) {
      const tab = MM_TABS[MM.ti], st = MMS[tab.n] || (MMS[tab.n] = { sel: 0, off: 0, sub: 0 });
      if (k === 'MENU') { const o = tab.opt && tab.opt(st.sub); if (!o && !tab.opt) { openMenu([{ t: 'No options', dis: true }], { opt: true }); } return true; }
      if (MM.focus === 'tabs') { if (k === 'UP') MM.ti = (MM.ti + MM_TABS.length - 1) % MM_TABS.length; else if (k === 'DOWN') MM.ti = (MM.ti + 1) % MM_TABS.length; else if (k === 'RIGHT' || k === 'ENTER') { MM.focus = 'content'; EV('mmTab', MM_TABS[MM.ti].n); } else return false; EV('mmTabHover', MM_TABS[MM.ti].n); return true; }
      if (k === 'LEFT' && !(st.rows && st.rows[st.sel] && (st.rows[st.sel].k === 'tabs' || st.rows[st.sel].left))) { MM.focus = 'tabs'; return true; }
      if (k === 'QUIT') { MM.focus = 'tabs'; return true; }
      st.focus = true; return sheetKey(st, k);
    }
  }; subPush(pg); EV('mainMenu'); return pg;
}
/* ---------------- boot, power, keys ---------------- */
const BOOT = { t: 0, phase: 'off' };
function power(on) {
  if (on === S.on) return; S.on = on; if (on) { BOOT.t = Date.now(); BOOT.phase = 'splash'; S.warn = true; S.t0 = Date.now(); EV('power', 'on'); } else { BOOT.phase = 'off'; EV('power', 'off'); } redraw();
}
function stopNav() { S.nav = null; S.arrived = false; EV('stopNav'); }
function press(k, hold) {
  if (k === 'POWER') { if (hold) power(!S.on); else if (S.on) { P.display.backlight = P.display.backlight >= 100 ? 20 : P.display.backlight + 20; save(); } return; }
  if (!S.on) return; if (BOOT.phase === 'splash') return;
  EV('key', k + (hold ? '*' : '')); redraw();
  if (S.warn) { if (k === 'ENTER') { S.warn = false; EV('warnOk'); } return; }
  if (S.msgs.length && k === 'ENTER' && !UI.ov.length) { S.msgs.shift(); return; }
  if (UI.ov.length) { ovKey(k, UI.ov[UI.ov.length - 1]); return; }
  if (UI.sub.length) {
    const p = UI.sub[UI.sub.length - 1];
    if (k === 'PAGE') { if (p.title === 'Main Menu' && MM.focus === 'content') { MM.focus = 'tabs'; return; } subPop(); return; }
    if (k === 'QUIT') { if (p.key && p.key('QUIT')) return; subPop(); return; }
    if (k === 'MENU' && !(p.title === 'Main Menu')) { openMenu([{ t: 'No options', dis: true }], { opt: true }); return; }
    if (k === 'NRST') { UI.sub.length = 0; openNearest(); return; } if (k === 'DTO') { UI.sub.length = 0; openDirectTo(); return; }
    if (p.key) p.key(k); return;
  }
  /* main pages */
  if (k === 'NRST') { openNearest(); return; }
  if (k === 'DTO') { if (hold) { if (S.nav) openItemPage(findItems(lastWp().id).find(x => x.type === lastWp().type) || lastWp(), {}); else msg('No destination', 'err'); } else openDirectTo(); return; }
  if (k === 'ENTER' && hold) { openMarkPage(); return; }
  if (k === 'MENU') { optionsMenu(); return; }
  if (k === 'PAGE') { if (hold) { openChooser('Usage Mode', ['Aviation', 'Automotive', 'Marine'], 0, v => { if (v !== 'Aviation') msg(v + ' mode is not supported in this model', 'err'); }); return; } goPageStep(1); return; }
  if (k === 'QUIT') { if (UI.page === 'map' && MAP.pan) { MAP.pan = null; MAP.pickLoc = false; MAP.meas = null; return; } goPageStep(-1); return; }
  if (UI.page === 'map') { if (k === 'ENTER' && MAP.pickLoc && MAP.pan) { setSimPos(MAP.pan, 'map'); MAP.pan = null; MAP.pickLoc = false; return; } if (mapKey(k)) return; }
  else if (UI.page === 'terrain') { if (terrainKey(k)) return; } else if (UI.page === 'panel') { if (panelKey(k)) return; } else if (UI.page === 'route') { if (routeKey(k)) return; }
  if (UI.page !== 'map' && (k === 'IN' || k === 'OUT') && UI.page !== 'panel') return;
}
function goPageStep(d) { const i = SEQ.indexOf(UI.page); UI.page = SEQ[(i + d + SEQ.length) % SEQ.length]; MAP.pan = null; EV('page', UI.page); }
