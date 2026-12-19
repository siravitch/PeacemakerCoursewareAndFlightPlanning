Source of the GPSMAP 296 training model embedded in index.html (module "GPS", between "MODULE — GPSMAP 296" and "APP — part 3").
Parts g1..g7 are concatenated inside one IIFE; `gps_db` is embedded as `const GPS_DB`. After editing a part, re-embed it in index.html.
AIRAC update: refresh ENR 4.1 / ENR 4.4 / AD 2 text, run parse_ad2.py then build_db.py (inputs in /home/claude/gps in the session that built it), replace the `const GPS_DB = {...}` literal.
Not a Garmin product; not for navigation.
