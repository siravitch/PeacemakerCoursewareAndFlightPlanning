/* ---------- 1 · geodesy, magnetic variation, position formats (WGS 84) ---------- */
const NM = 1852, R_NM = 3440.065, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const nrm360 = a => ((a % 360) + 360) % 360, nrm180 = a => { a = nrm360(a); return a > 180 ? a - 360 : a; };
function distNm(a, b) {
  const p1 = a.lat * D2R, p2 = b.lat * D2R, dp = p2 - p1, dl = (b.lon - a.lon) * D2R;
  const x = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * R_NM * Math.asin(Math.min(1, Math.sqrt(x)));
}
function brgTrue(a, b) {
  const p1 = a.lat * D2R, p2 = b.lat * D2R, dl = (b.lon - a.lon) * D2R;
  return nrm360(Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)) * R2D);
}
function dest(a, brg, nm) {
  const la = a.lat * D2R, lo = a.lon * D2R, b = brg * D2R, d = nm / R_NM;
  const la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(b));
  const lo2 = lo + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2));
  return { lat: la2 * R2D, lon: ((lo2 * R2D + 540) % 360) - 180 };
}
/* cross-track (nm, + = right of course) and along-track (nm from `from`) of p relative to the great circle from→to */
function xtrack(from, to, p) {
  const d13 = distNm(from, p) / R_NM, t13 = brgTrue(from, p) * D2R, t12 = brgTrue(from, to) * D2R;
  const xt = Math.asin(Math.sin(d13) * Math.sin(t13 - t12));
  const at = Math.acos(Math.max(-1, Math.min(1, Math.cos(d13) / Math.cos(xt))));
  return { xt: xt * R_NM, at: at * R_NM * (Math.cos(t13 - t12) < 0 ? -1 : 1) };
}

/* ---- magnetic variation: AIP AD 2.2 values of the aerodromes (inverse-distance weighted); east positive ---- */
function magVar(p, db) {
  let sw = 0, sv = 0;
  for (const a of db.A) {
    if (a[5] == null) continue;
    const d = Math.max(5, distNm(p, { lat: a[2], lon: a[3] }));
    const w = 1 / (d * d); sw += w; sv += w * a[5];
  }
  return sw ? sv / sw : -0.6;
}

/* ---- UTM / MGRS (WGS 84, Krüger series; accuracy well below 1 m inside the UTM range) ---- */
const WGS = { a: 6378137, f: 1 / 298.257223563 };
WGS.n = WGS.f / (2 - WGS.f); WGS.A = WGS.a / (1 + WGS.n) * (1 + WGS.n ** 2 / 4 + WGS.n ** 4 / 64);
WGS.alpha = [WGS.n / 2 - 2 * WGS.n ** 2 / 3 + 5 * WGS.n ** 3 / 16, 13 * WGS.n ** 2 / 48 - 3 * WGS.n ** 3 / 5, 61 * WGS.n ** 3 / 240];
WGS.beta = [WGS.n / 2 - 2 * WGS.n ** 2 / 3 + 37 * WGS.n ** 3 / 96, WGS.n ** 2 / 48 + WGS.n ** 3 / 15, 17 * WGS.n ** 3 / 480];
WGS.delta = [2 * WGS.n - 2 * WGS.n ** 2 / 3 - 2 * WGS.n ** 3, 7 * WGS.n ** 2 / 3 - 8 * WGS.n ** 3 / 5, 56 * WGS.n ** 3 / 15];
const K0 = 0.9996, BANDS = 'CDEFGHJKLMNPQRSTUVWX';
function bandOf(lat) { return lat < -80 || lat > 84 ? null : BANDS[Math.min(19, Math.floor((lat + 80) / 8))]; }
function toUTM(p, zoneForce) {
  const lat = p.lat, lon = p.lon; if (lat < -80 || lat > 84) return null;
  const zone = zoneForce || (Math.floor((lon + 180) / 6) % 60) + 1, lon0 = ((zone - 1) * 6 - 180 + 3) * D2R;
  const phi = lat * D2R, lam = lon * D2R - lon0, e = Math.sqrt(WGS.f * (2 - WGS.f));
  const t = Math.sinh(Math.atanh(Math.sin(phi)) - e * Math.atanh(e * Math.sin(phi)));
  const xi = Math.atan2(t, Math.cos(lam)), eta = Math.atanh(Math.sin(lam) / Math.sqrt(1 + t * t));
  let E = eta, N = xi;
  for (let j = 1; j <= 3; j++) { E += WGS.alpha[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta); N += WGS.alpha[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta); }
  const east = 500000 + K0 * WGS.A * E; let north = K0 * WGS.A * N; if (lat < 0) north += 10000000;
  return { zone, band: bandOf(lat), east, north, south: lat < 0 };
}
function fromUTM(u) {
  const e = Math.sqrt(WGS.f * (2 - WGS.f)), lon0 = ((u.zone - 1) * 6 - 180 + 3) * D2R;
  const x = (u.east - 500000) / (K0 * WGS.A), y = (u.south ? u.north - 10000000 : u.north) / (K0 * WGS.A);
  let xi = y, eta = x;
  for (let j = 1; j <= 3; j++) { xi -= WGS.beta[j - 1] * Math.sin(2 * j * y) * Math.cosh(2 * j * x); eta -= WGS.beta[j - 1] * Math.cos(2 * j * y) * Math.sinh(2 * j * x); }
  const chi = Math.asin(Math.sin(xi) / Math.cosh(eta));
  let phi = chi; for (let j = 1; j <= 3; j++) phi += WGS.delta[j - 1] * Math.sin(2 * j * chi);
  const lam = Math.atan2(Math.sinh(eta), Math.cos(xi));
  return { lat: phi * R2D, lon: (lam + lon0) * R2D };
}
const MG_COL = ['ABCDEFGH', 'JKLMNPQR', 'STUVWXYZ'], MG_ROW = 'ABCDEFGHJKLMNPQRSTUV';
function toMGRS(p) {
  const u = toUTM(p); if (!u) return null;
  const col = MG_COL[(u.zone - 1) % 3][Math.floor(u.east / 100000) - 1];
  const row = MG_ROW[(Math.floor(u.north / 100000) + (u.zone % 2 ? 0 : 5)) % 20];
  const e = Math.floor(u.east % 100000), n = Math.floor(u.north % 100000);
  return { zone: u.zone, band: u.band, col, row, e, n };
}
function fromMGRS(m) {
  const zone = m.zone, ci = MG_COL[(zone - 1) % 3].indexOf(m.col), ri = MG_ROW.indexOf(m.row), bi = BANDS.indexOf(m.band);
  if (ci < 0 || ri < 0 || bi < 0 || zone < 1 || zone > 60) return null;
  const east = (ci + 1) * 100000 + m.e, rowBase = ((ri - (zone % 2 ? 0 : 5)) + 20) % 20;
  const latMin = -80 + bi * 8, ref = toUTM({ lat: latMin, lon: (zone - 1) * 6 - 180 + 3 }, zone);
  const minN = ref.north; let north = rowBase * 100000 + m.n; while (north < minN - 1000) north += 2000000;
  return fromUTM({ zone, east, north, south: m.band < 'N' });
}

/* ---- display and parsing of a position in the format chosen on the Location tab ---- */
const LOC_FORMATS = ['hddd.ddddd°', "hddd°mm.mmm'", "hddd°mm'ss.s\"", 'UTM/UPS', 'MGRS'];
const LOC_UNSUPPORTED = ['British Grid', 'German Grid', 'Irish Grid', 'Irish Transverse', 'Maidenhead', 'New Zealand Grid', 'Swedish Grid', 'Swiss Grid', 'Taiwan Grid', 'User Grid'];
const pad = (v, n, d) => { const s = v.toFixed(d || 0); const [i, f] = s.split('.'); return i.padStart(n, '0') + (f ? '.' + f : ''); };
function fmtPos(p, fmt) {
  const ns = p.lat >= 0 ? 'N' : 'S', ew = p.lon >= 0 ? 'E' : 'W', la = Math.abs(p.lat), lo = Math.abs(p.lon);
  if (fmt === 'hddd.ddddd°') return ns + pad(la, 2, 5) + '°  ' + ew + pad(lo, 3, 5) + '°';
  if (fmt === "hddd°mm'ss.s\"") {
    const f = v => { let d = Math.floor(v), m = Math.floor((v - d) * 60), s = Math.round(((v - d) * 60 - m) * 600) / 10; if (s >= 60) { s = 0; m++; } if (m >= 60) { m = 0; d++; } return [d, m, s]; };
    const a = f(la), b = f(lo); return ns + pad(a[0], 2) + '°' + pad(a[1], 2) + "'" + pad(a[2], 2, 1) + '"  ' + ew + pad(b[0], 3) + '°' + pad(b[1], 2) + "'" + pad(b[2], 2, 1) + '"';
  }
  if (fmt === 'UTM/UPS') { const u = toUTM(p); return u ? u.zone + u.band + '  E ' + String(Math.round(u.east)).padStart(7, '0') + '  N ' + String(Math.round(u.north)).padStart(7, '0') : 'UPS (ไม่รองรับ)'; }
  if (fmt === 'MGRS') { const m = toMGRS(p); return m ? m.zone + m.band + ' ' + m.col + m.row + ' ' + String(m.e).padStart(5, '0') + ' ' + String(m.n).padStart(5, '0') : 'UPS (ไม่รองรับ)'; }
  const f = v => { let d = Math.floor(v), m = Math.round((v - d) * 60000) / 1000; if (m >= 60) { m = 0; d++; } return [d, m]; };   // default hddd°mm.mmm'
  const a = f(la), b = f(lo); return ns + pad(a[0], 2) + '°' + pad(a[1], 2, 3) + "'  " + ew + pad(b[0], 3) + '°' + pad(b[1], 2, 3) + "'";
}
/* two-line version for narrow fields */
function fmtPos2(p, fmt) { const s = fmtPos(p, fmt); const i = s.search(/ {2}[EN]/); if (fmt === 'UTM/UPS') { const a = s.split('  '); return [a[0] + ' ' + a[1], a[2]]; } if (fmt === 'MGRS') return [s, '']; return i > 0 ? [s.slice(0, i), s.slice(i + 2)] : [s, '']; }
/* parse the same layouts back (digits only matter, hemisphere letters are read) */
function parsePos(str, fmt) {
  try {
    if (fmt === 'UTM/UPS') {
      const m = /^\s*(\d{1,2})([C-X])\s+E\s*(\d+)\s+N\s*(\d+)/i.exec(str); if (!m) return null;
      const band = m[2].toUpperCase(); if ('IO'.includes(band)) return null;
      return fromUTM({ zone: +m[1], east: +m[3], north: +m[4], south: band < 'N' });
    }
    if (fmt === 'MGRS') {
      const m = /^\s*(\d{1,2})([C-X])\s*([A-Z])([A-Z])\s*(\d{5})\s*(\d{5})/i.exec(str); if (!m) return null;
      return fromMGRS({ zone: +m[1], band: m[2].toUpperCase(), col: m[3].toUpperCase(), row: m[4].toUpperCase(), e: +m[5], n: +m[6] });
    }
    const cv = (d, mi, s) => +d + (mi ? +mi / 60 : 0) + (s ? +s / 3600 : 0);
    let lat, lon;
    if (fmt === 'hddd.ddddd°') { const n = /([NS])\s*([\d.]+)°\s*([EW])\s*([\d.]+)°/i.exec(str); if (!n) return null; lat = +n[2]; lon = +n[4]; if (n[1].toUpperCase() === 'S') lat = -lat; if (n[3].toUpperCase() === 'W') lon = -lon; }
    else {
      const m = /([NS])\s*(\d+)°\s*([\d.]+)?['"]?\s*(?:([\d.]+)")?\s*([EW])\s*(\d+)°\s*([\d.]+)?['"]?\s*(?:([\d.]+)")?/i.exec(str.replace(/\s+/g, ' ')); if (!m) return null;
      lat = cv(m[2], m[3], m[4]); lon = cv(m[6], m[7], m[8]); if (m[1].toUpperCase() === 'S') lat = -lat; if (m[5].toUpperCase() === 'W') lon = -lon; }
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null; return { lat, lon };
  } catch (e) { return null; }
}
