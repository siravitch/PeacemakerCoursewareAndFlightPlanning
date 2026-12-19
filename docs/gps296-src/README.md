Source of the GPSMAP 296 training model embedded in index.html (module "GPS", between "MODULE — GPSMAP 296" and "APP — part 3").
Parts g1..g7 are concatenated inside one IIFE; `gps_db` is embedded as `const GPS_DB`. After editing a part, re-embed it in index.html.
AIRAC update: refresh ENR 4.1 / ENR 4.4 / AD 2 text, run parse_ad2.py then build_db.py (inputs in /home/claude/gps in the session that built it), replace the `const GPS_DB = {...}` literal.
Not a Garmin product; not for navigation.

## Keypad skin (2026-12-19)
The key layout follows a photo of the real GPSMAP 296 keypad (462x878 px): round black domes, OUT/IN pair joined by a rubber ridge, one large round ROCKER (no centre key), separate ENTER/MARK, POWER (red icon) and DIRECT TO (icon). Positions are percentages of that photo (`patch_skin.py` in /home/claude/gps was the one-off patcher; edit `gps.css` / `g7_shell.js` by hand now).
**Do not re-run `assemble.py`/`build.sh` on a newer index.html**: it rebuilds from an old clean base and drops later commits. Patch `index.html` in place instead.
