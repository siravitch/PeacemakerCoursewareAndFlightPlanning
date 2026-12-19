import re,sys,json,shutil
IDX='/home/claude/peacemakercoursewareandflightplanning/index.html'
D='/home/claude/gps/'
s=open('/tmp/index.clean.html',encoding='utf-8').read()
if 'id="gps"' in s: sys.exit('already integrated')
parts=''.join(open(D+f,encoding='utf-8').read()+'\n' for f in ['g1_geo.js','g2_model.js','g3_ui.js','g4_pages.js','g5_menus.js','g6_main.js','g7_shell.js'])
db=open(D+'gps_db.json',encoding='utf-8').read().strip()
js=('/* ==========================================================================\n   MODULE — GPSMAP 296 training model (CBT): original artwork, Thai AIP data (AIRAC '+json.loads(db)['airac']+'); not a Garmin product, not for navigation\n   ========================================================================== */\n'
    'const GPS_DB = '+db+';\nconst GPS = (function () {\n"use strict";\n'+parts+'\nreturn GPS;\n}());\n\n')
def rep(old,new,cnt=1):
    global s
    assert s.count(old)==cnt, (old[:60], s.count(old))
    s=s.replace(old,new)
# 1 section
rep('  <section id="ifr" class="pointer-events-auto absolute z-10" aria-label="Instrument flying trainer"></section>\n','  <section id="ifr" class="pointer-events-auto absolute z-10" aria-label="Instrument flying trainer"></section>\n\n  <!-- module 11: GPSMAP 296 training model -->\n  <section id="gps" class="pointer-events-auto absolute z-10" aria-label="GPSMAP 296 training model"></section>\n')
# 2 css (after the frm rule block)
css=open(D+'gps.css',encoding='utf-8').read()
rep('html[data-frm="1"] #frm{display:flex}\n','html[data-frm="1"] #frm{display:flex}\n'+css+'\n')
# 3 minimap zones export
rep('MC.mm = { build, points, parseLL, knownAll, distNm, brg, autoTitle, crossedAirfields, crossLines, gciAreas, gciLines };','MC.mm = { build, points, parseLL, knownAll, distNm, brg, autoTitle, crossedAirfields, crossLines, gciAreas, gciLines, zones: () => ({ CZ: CZ.z, TM: TM.z, CTR: CTR.z }) };')
# 4 module code before APP part 3
marker='/* ==========================================================================\n   APP — part 3: application shell'
rep(marker,js+marker)
# 5 MODS/ICON
rep("ICON.frm = '","MODS.gps = { id: 'gps', en: 'GPS 296 trainer', th: 'จำลองเครื่อง GPS 296', short: 'GPS 296', isCourse: false, isGps: true, editors: [], fields: [], inputs: {}, out: L.layerGroup(), last: null };\nICON.gps = '<rect x=\"6\" y=\"2.5\" width=\"12\" height=\"19\" rx=\"2.2\"/><rect x=\"8.3\" y=\"5\" width=\"7.4\" height=\"7.2\" rx=\".8\"/><circle cx=\"12\" cy=\"16.4\" r=\"2.4\"/><path d=\"M12 14.6v-.9M12 19v.9M10.2 16.4h-.9M14.8 16.4h.9\" opacity=\".7\"/>';\nICON.frm = '")
# 6 TABS
rep("'supply', 'frm', 'ifr'];","'supply', 'frm', 'ifr', 'gps'];")
# 7 keyLab
rep("id === 'frm' ? 'O' : String(","id === 'frm' ? 'O' : id === 'gps' ? 'G' : String(")
# 8 HOME_DESC + group
rep("ifr: 'Instrument flying trainer', frm: 'Formation flying'","ifr: 'Instrument flying trainer', frm: 'Formation flying', gps: 'GPSMAP 296 simulator with step-by-step exercises (Thai AIP data)'")
rep("['course', 'ifr', 'frm']]","['course', 'ifr', 'frm', 'gps']]")
# 9 activate
rep("M.isMcd || M.isFrm) ? '1' : '0'; document.documentElement.dataset.frm","M.isMcd || M.isFrm || M.isGps) ? '1' : '0'; document.documentElement.dataset.gps = M.isGps ? '1' : '0'; document.documentElement.dataset.frm")
rep("    if (typeof IFR_UI !== 'undefined') IFR_UI.setActive(!!M.isIfr);\n","    if (typeof IFR_UI !== 'undefined') IFR_UI.setActive(!!M.isIfr);\n    if (typeof GPS !== 'undefined') GPS.setActive(!!M.isGps);\n")
rep("    if (M.isIfr) { ANIM.setPlaying(false);","    if (M.isGps) { ANIM.setPlaying(false); { const tb = $('#toast'); if (tb) tb.replaceChildren(); } return; }      // GPSMAP 296 training model (full-screen, own loop)\n    if (M.isIfr) { ANIM.setPlaying(false);")
# 10 keydown
rep("      if (A.active === 'ifr' && IFR_UI.key(ev)) return;\n","      if (A.active === 'ifr' && IFR_UI.key(ev)) return;\n      if (A.active === 'gps' && GPS.key(ev)) return;\n")
rep("      else if (ev.key === 'o' || ev.key === 'O') A.activate('frm');\n","      else if (ev.key === 'o' || ev.key === 'O') A.activate('frm');\n      else if (ev.key === 'g' || ev.key === 'G') A.activate('gps');\n")
open(IDX,'w',encoding='utf-8').write(s)
print('ok',len(s))
