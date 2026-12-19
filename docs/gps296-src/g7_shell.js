/* ---------- 7 · screen frame, device skin (original art), keys, simulator loop, exercises ---------- */
function drawSplash() {
  const c = UI.x; c.fillStyle = '#0b1018'; c.fillRect(0, 0, W, H); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#16314f'); g.addColorStop(1, '#07101b'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  T('GPSMAP 296', W / 2, 100, { a: 'center', s: 26, c: '#fff' }); T('TRAINING MODEL', W / 2, 124, { a: 'center', s: 14, c: '#9fd0ff' });
  T('Not a Garmin product · not for navigation', W / 2, 150, { a: 'center', s: 10, c: '#ffd36b', b: false });
  T('Database: AIP Thailand AIRAC ' + DB.airac, W / 2, 172, { a: 'center', s: 10, c: '#b8c6d4', b: false });
  const w = P.welcome; if (w.show) [w.l1, w.l2, w.l3].filter(Boolean).forEach((l, i) => T(l, W / 2, 196 + i * 13, { a: 'center', s: 11, c: '#fff' }));
  const p = Math.min(1, (Date.now() - BOOT.t) / 2200); c.fillStyle = '#2d4b6b'; c.fillRect(60, 226, 200, 4); c.fillStyle = '#6fb6ff'; c.fillRect(60, 226, 200 * p, 4);
}
function drawWarning() {
  const c = UI.x; pageBg(); c.fillStyle = COL.amber; c.fillRect(0, 0, W, 18); T('Warning', W / 2, 13, { a: 'center', s: 12, c: '#000' });
  ['This is a TRAINING MODEL of the GPSMAP 296.', 'It is not a Garmin product and uses simulated', 'position, sample terrain and AIP data that may', 'be out of date. Never use it for navigation.', '', 'Aviation mode · WGS 84 · Thailand data only'].forEach((l, i) => T(l, W / 2, 48 + i * 17, { a: 'center', s: 11, b: i !== 4 && i < 4 }));
  RR(W / 2 - 40, 190, 80, 20, 5, COL.hi, '#334', 1.5); T('ENTER', W / 2, 204, { a: 'center', s: 12 }); T('ENTER = acknowledge', W / 2, 228, { a: 'center', s: 9, b: false, c: '#556' });
}
function drawMain() {
  const sub = UI.sub[UI.sub.length - 1];
  if (sub) sub.render();
  else { ({ map: drawMapPage, terrain: drawTerrainPage, panel: drawPanelPage, route: drawRoutePage, pos: drawPositionPage })[UI.page](); if (S.lastAlert && P.terrain.alerts && UI.page !== 'terrain') alertPop(); }
  if (!sub && !simOn()) { RR(W - 120, H - 18, 116, 14, 3, 'rgba(255,255,255,.9)', COL.red, 1); T('NO GPS — MODE: ' + P.system.mode.toUpperCase(), W - 62, H - 8, { a: 'center', s: 8, c: COL.red }); }
  UI.ov.forEach(ovDraw); if (!UI.ov.length && S.msgs.length) toastMsgDraw();
}
function renderFrame() {
  const c = UI.x; c.setTransform(SC, 0, 0, SC, 0, 0); c.clearRect(0, 0, W, H);
  if (!S.on) { c.fillStyle = '#0a0d10'; c.fillRect(0, 0, W, H); return; }
  if (BOOT.phase === 'splash') { drawSplash(); if (Date.now() - BOOT.t > 2300) { BOOT.phase = 'run'; EV('boot'); } return; }
  if (S.warn) drawWarning(); else drawMain();
  const dim = (100 - P.display.backlight) / 280; if (dim > 0) { c.fillStyle = 'rgba(0,0,0,' + dim.toFixed(2) + ')'; c.fillRect(0, 0, W, H); }
}

/* ---------------- exercises (auto-checked from the event log and state) ---------------- */
const EX = { cur: null, step: 0, i0: 0, done: {} , pages: new Set() };
const evs = (n, pred) => S.events.some(e => e.i > EX.i0 && e.n === n && (!pred || pred(e.d)));
const evN = (n, pred) => S.events.filter(e => e.i > EX.i0 && e.n === n && (!pred || pred(e.d))).length;
const EXERCISES = [
  { id: 'e1', t: '1 · เปิดเครื่อง รู้จักปุ่ม และหน้าหลักทั้ง 5 หน้า', steps: [
    { s: 'กดปุ่ม POWER ค้างไว้ (ปุ่มแดง) เพื่อเปิดเครื่อง — ถ้าเครื่องเปิดอยู่แล้ว กดค้างปิดแล้วเปิดใหม่', c: () => evs('power', d => d === 'on') },
    { s: 'รอหน้าจอเริ่มต้น แล้วกด ENTER (กลางร็อกเกอร์) เพื่อรับทราบคำเตือน', c: () => evs('warnOk') },
    { s: 'กด PAGE เพื่อเปลี่ยนหน้าไปทีละหน้า จนครบ Map → Terrain → Panel → Active Route → Position', c: () => ['terrain', 'panel', 'route', 'pos'].every(p => S.events.some(e => e.i > EX.i0 && e.n === 'page' && e.d === p)), h: 'PAGE = หน้าถัดไป · QUIT = หน้าก่อนหน้า' },
    { s: 'กด QUIT เพื่อย้อนกลับไปหน้า Map', c: () => evs('page', d => d === 'map') } ] },
  { id: 'e2', t: '2 · ใช้ Simulator: ตั้งตำแหน่งและบินจำลอง', steps: [
    { s: 'กด MENU สองครั้งเพื่อเปิด Main Menu', c: () => evs('mainMenu'), h: 'ครั้งแรกเป็นเมนูตัวเลือกของหน้านั้น ครั้งที่สองเข้า Main Menu' },
    { s: 'แท็บ GPS → กด MENU → ตรวจว่าเป็น Start Simulator / Stop Simulator (โหมดจำลอง) แล้ว เลือก New Location → Use Identifier ใส่ VTBP', c: () => evs('newLoc', d => d === 'VTBP'), h: 'ใช้ลูกศรขึ้น/ลงเลือกตัวอักษร ขวา/ซ้ายเลื่อนช่อง หรือพิมพ์จากคีย์บอร์ดได้' },
    { s: 'กด QUIT/PAGE ออกจากเมนูไปหน้า Panel (กด PAGE สองครั้งจาก Map) แล้วกดลูกศรขึ้นให้ความเร็วขึ้นเกิน 60 kt', c: () => S.gs > 60, h: 'ในหน้า Panel ของ Simulator: ลูกศรขึ้น/ลง = ความเร็ว · IN = ขึ้น · OUT = ลง · ซ้าย/ขวา = เลี้ยว (สมมติฐานของแบบจำลอง)' },
    { s: 'กด IN (ค้างได้) ให้ความสูงขึ้นถึงอย่างน้อย 1,000 ft', c: () => S.alt > 1000, h: 'คู่มือบอกเพียงว่า IN/OUT เปลี่ยนความสูง ในแบบจำลองนี้ IN = ขึ้น 100 ft · OUT = ลง 100 ft (สมมติฐาน)' } ] },
  { id: 'e3', t: '3 · Direct To: บินตรงไปสนามบิน', steps: [
    { s: 'กดปุ่ม DIRECT TO (ปุ่มลูกศรเล็กทางขวาล่าง)', c: () => evs('key', d => String(d).startsWith('DTO')) },
    { s: 'ในช่อง Waypoint กด ENTER แล้วใส่ VTPH (หัวหิน) กด ENTER → เลื่อนไป Go To → ENTER', c: () => evs('goto', d => d === 'VTPH') },
    { s: 'ไปหน้า Panel และอ่านค่า DTK / DIS / ETE ว่าตรงกับหน้า Map', c: () => evs('page', d => d === 'panel') },
    { s: 'ปรับ Zoom ของหน้า Map ด้วย IN / OUT อย่างน้อย 3 ครั้ง', c: () => evN('zoom') >= 3, h: 'ต้องอยู่หน้า Map' },
    { s: '(ไม่บังคับ ใช้ Warp 8× ด้านล่าง) รอจน “Arriving at destination”', c: () => evs('arrived', d => d === 'VTPH'), opt: true } ] },
  { id: 'e4', t: '4 · สร้างและใช้ Route', steps: [
    { s: 'Main Menu → Routes → New', c: () => evs('routeNew') },
    { s: 'เพิ่ม Waypoint 3 จุด เช่น VTBP, HHN (หรือ VOR/INT ที่ต้องการ), VTPH', c: () => evN('routeAdd') >= 3, h: 'เลือก “+ Add waypoint” แล้วพิมพ์ ID' },
    { s: 'เลือก Activate เพื่อบินตาม Route (เส้นสีม่วง)', c: () => evs('route') },
    { s: 'ไปหน้า Active Route และดูระยะ/เวลาของแต่ละช่วง', c: () => evs('page', d => d === 'route') },
    { s: 'ในหน้า Active Route กด MENU → Invert Route', c: () => evs('routeInvert') } ] },
  { id: 'e5', t: '5 · Mark waypoint และ Nearest', steps: [
    { s: 'กด ENTER/MARK ค้างไว้เกิน 1 วินาที เพื่อบันทึกตำแหน่งปัจจุบัน', c: () => evs('markPage') },
    { s: 'เปลี่ยนชื่อเป็น WPT1 แล้วเลือก OK', c: () => S.events.some(e => e.i > EX.i0 && e.n === 'mark') && (P.user || []).some(w => w.id === 'WPT1') },
    { s: 'กด NRST เลือกแท็บ VOR (ใช้ลูกศรซ้าย/ขวา)', c: () => evs('nrstTab', d => d === 'VOR') },
    { s: 'เลือกรายการแรกและกด Go To', c: () => evs('goto') } ] },
  { id: 'e6', t: '6 · เปลี่ยนรูปแบบพิกัดเป็น MGRS / UTM', steps: [
    { s: 'Main Menu → Setup → แท็บ Location → Location Format', c: () => evs('mmTab', d => d === 'Setup') },
    { s: 'เลือก MGRS', c: () => P.loc.fmt === 'MGRS' },
    { s: 'ไปหน้า Position (PAGE ต่อกัน) อ่านพิกัด MGRS ของตำแหน่งปัจจุบัน', c: () => P.loc.fmt === 'MGRS' && evs('page', d => d === 'pos') },
    { s: 'เปลี่ยนเป็น UTM/UPS แล้วเทียบพิกัดเดียวกัน', c: () => evs('locFmt', d => d === 'UTM/UPS') },
    { s: 'ตั้ง Heading เป็น True แล้วกลับเป็น Auto Mag Var เพื่อดูผลต่อ DTK/TRK', c: () => evs('hdgRef', d => d === 'True') && evs('hdgRef', d => d === 'Auto Mag Var') },
    { s: 'คืนค่ารูปแบบพิกัดเป็น hddd°mm.mmm′ (ค่ามาตรฐาน)', c: () => P.loc.fmt === "hddd°mm.mmm'" } ] },
  { id: 'e7', t: '7 · เลือก Approach', steps: [
    { s: 'ตั้ง Simulator ที่ VTBP (หรือสนามใกล้ ๆ) แล้ว Direct To VTBD (ดอนเมือง)', c: () => evs('goto', d => d === 'VTBD') },
    { s: 'ไปหน้า Active Route → MENU → Select Approach', c: () => evs('page', d => d === 'route') },
    { s: 'เลือก ILS ของสนาม แล้วตอบ Vectors? (Yes = ไม่มีจุด IF)', c: () => evs('approach') },
    { s: 'ดูรายการจุดในหน้า Active Route (FF / RW) และตรวจเส้นทางที่หน้า Map', c: () => S.nav && S.nav.wps.some(w => w.app) } ] },
  { id: 'e8', t: '8 · หน้า Panel: CDI, OBS และ VNAV', steps: [
    { s: 'มี Go To ใช้งาน แล้วไปหน้า Panel → MENU → Set CDI Scale เลือก 0.25', c: () => evs('cdi', d => d === 0.25) },
    { s: 'MENU → Set OBS and Hold ปรับคอร์ส กด ENTER แล้ว Release Hold', c: () => evs('obsStart') && evs('obsRelease') },
    { s: 'Main Menu → Setup → VNAV ตั้ง Target Altitude 1,500 ft', c: () => evs('vnavSet', d => String(d).startsWith('alt=1500')) },
    { s: 'ตั้ง VNAV Profile 500 fpm แล้วกลับหน้า Panel → MENU → Capture VNAV Profile', c: () => evs('vnavCapture') } ] },
  { id: 'e9', t: '9 · Alarms, E6B และ Aircraft', steps: [
    { s: 'Main Menu → Alarms ตั้ง Arrival เป็น Dist 1.0 nm', c: () => evs('alarm', d => String(d).startsWith('arrival=')) },
    { s: 'ตั้ง Off Course เป็น On 0.25 nm', c: () => evs('alarm', d => String(d).startsWith('offCourse=On')) },
    { s: 'Main Menu → E6B ใส่ IA 5000, CAS 120, TAT 10 แล้วอ่าน True Airspeed กับ Density Altitude', c: () => evN('e6b') >= 3 },
    { s: 'E6B: ใส่ Heading และ TAS แล้วอ่าน Wind (ปรับ Heading ใหม่ 1 ครั้ง)', c: () => evs('e6b', d => d === 'hdg') },
    { s: 'Main Menu → Aircraft → Aircraft Profile ตั้ง Cruise Speed 140 kt', c: () => evs('acSet', d => d === 'cruise') },
    { s: 'Aircraft → Weight & Balance ใส่น้ำหนักเครื่องเปล่า', c: () => evs('wbSet') } ] },
  { id: 'e10', t: '10 · Terrain page (ข้อมูลตัวอย่าง)', steps: [
    { s: 'ไปหน้า Terrain (PAGE) สังเกตสี: แดง ≤100 ft · เหลือง ≥ Caution Elevation', c: () => evs('page', d => d === 'terrain') },
    { s: 'MENU → Set Up Terrain ตั้ง Caution Elevation เป็น 500 ft', c: () => evs('terrainSet', d => d === 'caution=500') },
    { s: 'ตั้ง Terrain Alerts เป็น Low แล้วเทียบกับ High', c: () => evs('terrainSet', d => d === 'sT=Low') && true },
    { s: 'MENU → Disable Alerts แล้วเปิดกลับ', c: () => true, opt: true } ] }
];
function exStart(id) { EX.cur = EXERCISES.find(e => e.id === id) || null; EX.step = 0; EX.i0 = S.evN; renderEx(); }
function exTick() {
  const x = EX.cur; if (!x) return;
  let ch = false; while (EX.step < x.steps.length) { const st = x.steps[EX.step]; if (st.c()) { EX.step++; ch = true; } else break; }
  if (EX.step >= x.steps.length || x.steps.slice(EX.step).every(s => s.opt)) { if (!EX.done[x.id]) { EX.done[x.id] = 1; P.exDone = P.exDone || {}; P.exDone[x.id] = 1; save(); ch = true; } }
  if (ch) renderEx();
}
function exSkip() { if (EX.cur && EX.step < EX.cur.steps.length) { EX.step++; renderEx(); } }

/* ---------------- DOM: device, keys, panels ---------------- */
const GPS = { root: null, ready: false, active: false, timer: 0, warp: 1, last: 0 };
const KEYMAP = { ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', Enter: 'ENTER', Escape: 'QUIT', PageDown: 'PAGE', PageUp: 'QUIT', Backspace: 'QUIT' };
const HOLDABLE = { ENTER: 1, DTO: 1, PAGE: 1, POWER: 1 }, REPEAT = { UP: 1, DOWN: 1, LEFT: 1, RIGHT: 1, IN: 1, OUT: 1 };
function el(tag, attrs, kids) { const e = document.createElement(tag); for (const k in (attrs || {})) { if (k === 'class') e.className = attrs[k]; else if (k === 'text') e.textContent = attrs[k]; else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); } (kids || []).forEach(x => e.append(x)); return e; }
const KEYDEF = [   // [id, label, css area]
  ['POWER', '<svg class="g-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v8.5M7.1 6.6a8 8 0 1 0 9.8 0" fill="none" stroke="#e5352f" stroke-width="2.6" stroke-linecap="round"/></svg>', 'pw'], ['IN', 'IN', 'in'], ['OUT', 'OUT', 'out'], ['PAGE', 'PAGE', 'page'], ['QUIT', 'QUIT', 'quit'], ['MENU', 'MENU', 'menu'], ['NRST', 'NRST<small>FIND</small>', 'nrst'], ['DTO', '<svg class="g-ic" viewBox="0 0 40 24" aria-hidden="true"><path d="M4 4.5h8.5a7.5 7.5 0 0 1 0 15H4z" fill="none" stroke="#f4f4f2" stroke-width="2.4" stroke-linejoin="round"/><path d="M13 12h14" stroke="#f4f4f2" stroke-width="2.4"/><path d="M26 6l11 6-11 6z" fill="#f4f4f2"/></svg>', 'dto'], ['ENTER', 'ENTER<small>MARK</small>', 'ent']
];
function bindKey(btn, k) {
  let tm = 0, held = false, rep = 0;
  const stop = () => { clearTimeout(tm); clearInterval(rep); };
  btn.addEventListener('pointerdown', ev => { ev.preventDefault(); try { btn.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ } btn.classList.add('dn'); held = false;
    if (HOLDABLE[k]) tm = setTimeout(() => { held = true; press(k, true); }, k === 'POWER' ? 900 : 800);
    else { press(k, false); if (REPEAT[k]) { tm = setTimeout(() => { rep = setInterval(() => press(k, false), 90); }, 420); } } });
  const up = ev => { stop(); btn.classList.remove('dn'); if (HOLDABLE[k] && !held && ev.type === 'pointerup') press(k, false); held = false; };
  btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); btn.addEventListener('lostpointercapture', () => { stop(); btn.classList.remove('dn'); });
}
GPS.key = function (ev) {      // keyboard
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return false;
  const tgt = ev.target; if (tgt && /^(INPUT|TEXTAREA|SELECT)$/.test(tgt.tagName)) return false;
  let k = KEYMAP[ev.key], hold = false;
  if (!k) { const lk = ev.key.toLowerCase(); const txt = UI.ov.length && ['text', 'coord', 'num'].includes(UI.ov[UI.ov.length - 1].t); if (txt && ev.key.length === 1) k = ev.key; else k = { m: 'MENU', n: 'NRST', d: 'DTO', i: 'IN', o: 'OUT', p: 'PAGE', q: 'QUIT', '+': 'IN', '-': 'OUT', '=': 'IN' }[lk]; }
  if (!k) return ev.key === ' ' || /^[a-z0-9]$/i.test(ev.key) ? (ev.preventDefault(), true) : false;
  if (ev.type === 'keyup') return true; ev.preventDefault();
  if (ev.key === 'Enter' && ev.shiftKey) hold = true; else if (ev.key === 'PageDown' && ev.shiftKey) hold = true; else if (k === 'DTO' && ev.shiftKey) hold = true;
  if (ev.repeat && !REPEAT[k]) return true; if (ev.key === 'Backspace' && UI.ov.length && UI.ov[UI.ov.length - 1].t === 'text') k = 'BACKSPACE';
  press(k, hold); return true;
};
function buildSkin(host) {
  const cv = el('canvas', { class: 'g-cv', width: W * SC, height: H * SC, 'aria-label': 'GPSMAP 296 screen' }); UI.c = cv; UI.x = cv.getContext('2d'); cv.addEventListener('pointerdown', canvasTap);
  const rock = el('div', { class: 'g-rock' }); [['UP', 'u'], ['DOWN', 'd'], ['LEFT', 'l'], ['RIGHT', 'r']].forEach(([k, c]) => { const b = el('button', { class: 'g-r ' + c, type: 'button', 'aria-label': k }); bindKey(b, k); rock.append(b); });
  const pad = el('div', { class: 'g-pad' }); pad.append(el('div', { class: 'g-ridge' })); KEYDEF.forEach(([k, lab, a]) => { const b = el('button', { class: 'g-k g-' + a, type: 'button', 'aria-label': k }); b.innerHTML = lab; bindKey(b, k); pad.append(b); }); pad.append(rock);
  const dev = el('div', { class: 'g-dev' }, [el('div', { class: 'g-scr' }, [cv]), pad, el('div', { class: 'g-brand', text: 'GPSMAP 296 · training model' })]);
  const warpB = [1, 2, 4, 8].map(w => { const b = el('button', { type: 'button', class: 'g-sb' + (w === 1 ? ' on' : ''), text: w + '×', onclick: () => { GPS.warp = w; S.warp = w; host.querySelectorAll('.g-sb').forEach(x => x.classList.toggle('on', x === b)); } }); return b; });
  const bar = el('div', { class: 'g-bar' }, [el('span', { class: 'g-lab', text: 'ความเร็วเวลาจำลอง' })].concat(warpB, [
    el('button', { type: 'button', class: 'g-sb', text: 'ล้างค่าเครื่อง', title: 'คืนค่าตั้งต้น เส้นทาง และจุดที่บันทึก', onclick: () => { if (confirm('คืนค่าเครื่องทั้งหมด (ลบ Route / Waypoint / ตั้งค่า)?')) { resetAll(); S.nav = null; S.track = []; S.gs = 0; S.gsCmd = 0; S.pos = { lat: P.pos.lat, lon: P.pos.lon }; S.alt = S.altCmd = P.alt; UI.sub.length = 0; UI.ov.length = 0; MAP.pan = null; UI.page = 'map'; MAP.zi = P.mapZoom; redraw(); } } }),
    el('button', { type: 'button', class: 'g-sb', text: 'วิธีใช้ปุ่ม', onclick: () => { host.querySelector('.g-help').hidden = !host.querySelector('.g-help').hidden; } })]));
  const help = el('div', { class: 'g-help', hidden: '' }); help.innerHTML = '<b>คีย์บอร์ด</b> ลูกศร = ร็อกเกอร์ · Enter = ENTER · <i>Shift+Enter</i> = กดค้าง (MARK) · Esc/Backspace = QUIT · PageDown = PAGE · M = MENU · N = NRST · D = DIRECT TO (<i>Shift+D</i> = กดค้าง) · I / O = IN / OUT · เวลาใส่ตัวอักษร/ตัวเลข พิมพ์ได้เลย<br><b>เมาส์/จอสัมผัส</b> กดค้างที่ POWER, ENTER, PAGE, DIRECT TO เพื่อใช้ฟังก์ชันค้าง · แตะที่จอแผนที่เพื่อเลือกจุด<br><b>หน้า Panel (Simulator)</b> ลูกศรขึ้น/ลง = ความเร็ว · IN = ขึ้น · OUT = ลง · ซ้าย/ขวา = เลี้ยว (ทิศทางของ IN/OUT และการเลี้ยวเป็นสมมติฐานของแบบจำลอง คู่มือไม่ได้ระบุ)<br><b>เมนู</b> MENU ครั้งแรก = ตัวเลือกของหน้า · MENU ซ้ำ = Main Menu';
  const left = el('div', { class: 'g-left' }, [dev, bar, help, el('div', { class: 'g-disc', text: 'แบบจำลองเพื่อการฝึกใช้เครื่องเท่านั้น ไม่ใช่ผลิตภัณฑ์ของ Garmin ไม่ใช่เครื่องมือนำทาง ภูมิประเทศเป็นข้อมูลตัวอย่าง ข้อมูลสนามบิน/จุดจาก AIP AIRAC ' + DB.airac + ' ตรวจเทียบเครื่องจริงเสมอ' })]);
  const ex = el('div', { class: 'g-ex' }); host.replaceChildren(el('div', { class: 'g-wrap' }, [left, ex]));
  GPS.exBox = ex; renderEx();
}
function canvasTap(ev) {
  if (!S.on || S.warn || UI.sub.length || UI.ov.length || UI.page !== 'map' || !MAP.view) return;
  const r = UI.c.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W, y = (ev.clientY - r.top) / r.height * H;
  if (MAP.view.PJ) { const p = MAP.view.PJ.u(x, y); if (p) { MAP.pan = { lat: p.lat, lon: p.lon }; EV('pan'); redraw(); } }
}
function renderEx() {
  const b = GPS.exBox; if (!b) return; b.replaceChildren();
  b.append(el('h3', { text: 'แบบฝึกหัด (ตรวจให้อัตโนมัติ)' }));
  if (!EX.cur) {
    b.append(el('p', { class: 'g-p', text: 'เลือกแบบฝึกหัด แล้วทำตามขั้นตอนบนเครื่องจำลองทางซ้าย ระบบจะติ๊กถูกให้เองเมื่อทำถูกขั้น หรือเล่นอิสระได้ไม่ต้องเลือก' }));
    EXERCISES.forEach(x => { const d = (P.exDone || {})[x.id]; b.append(el('button', { type: 'button', class: 'g-exb' + (d ? ' ok' : ''), text: (d ? '✔ ' : '') + x.t, onclick: () => exStart(x.id) })); });
    b.append(el('p', { class: 'g-p g-sm', text: 'หมายเหตุ: ฟังก์ชันที่คู่มือไม่ได้อธิบายละเอียดจะแจ้งบนเครื่องว่า “not supported in this model” แทนการเดา' }));
  } else {
    const x = EX.cur; b.append(el('div', { class: 'g-exh', text: x.t }));
    const ol = el('ol', { class: 'g-steps' }); x.steps.forEach((s, i) => { const li = el('li', { class: i < EX.step ? 'done' : i === EX.step ? 'now' : '' }); li.append(el('span', { text: s.s + (s.opt ? ' (ไม่บังคับ)' : '') })); if (i === EX.step && s.h) li.append(el('em', { text: 'คำใบ้: ' + s.h })); ol.append(li); }); b.append(ol);
    const fin = EX.step >= x.steps.length || x.steps.slice(EX.step).every(s => s.opt); if (fin) b.append(el('div', { class: 'g-fin', text: '✔ ผ่านแบบฝึกหัดนี้แล้ว' }));
    b.append(el('div', { class: 'g-row' }, [el('button', { type: 'button', class: 'g-sb', text: 'ข้ามขั้นนี้', onclick: exSkip }), el('button', { type: 'button', class: 'g-sb', text: 'เริ่มข้อนี้ใหม่', onclick: () => exStart(x.id) }), el('button', { type: 'button', class: 'g-sb', text: '← รายการ', onclick: () => { EX.cur = null; renderEx(); } })]));
  }
}
/* ---------------- loop and activation ---------------- */
function tick() {
  const now = performance.now(), dt = Math.min(0.5, (now - (GPS.last || now)) / 1000); GPS.last = now;
  if (S.on && !S.warn && BOOT.phase === 'run') simStep(dt * GPS.warp);
  if (UI.dirty || (S.on && (simOn() || BOOT.phase === 'splash')) || !GPS._shown) { renderFrame(); UI.dirty = false; GPS._shown = true; }
  exTick();
}
GPS.setActive = function (a) {
  GPS.active = !!a; if (a) {
    const host = document.getElementById('gps'); if (!host) return;
    if (!GPS.ready) { buildSkin(host); GPS.ready = true; if (!S.on) { /* the unit starts switched off like the real one */ } }
    GPS.last = performance.now(); clearInterval(GPS.timer); GPS.timer = setInterval(tick, 100); UI.dirty = true; tick();
  } else { clearInterval(GPS.timer); GPS.timer = 0; }
};
GPS.ui = UI; GPS.S = S; GPS.P = () => P; GPS.press = press; GPS.EX = EX; GPS.exStart = exStart; GPS.power = power; GPS.EXERCISES = EXERCISES; GPS.tick = tick; GPS.render = renderFrame;
