import json,re,math
A=json.load(open('apts.json')); NAV=json.load(open('navaids.json')); SIG=json.load(open('sigpts.json'))
def mvp(s):
    m=re.search(r"(\d+)\s*°?\s*(\d+)?\s*['’′]?\s*([EW])",s or '')
    if not m: return None
    v=int(m[1])+(int(m[2])/60 if m[2] else 0); return round(-v if m[3]=='W' else v,2)
R=3440.065
def dest(lat,lon,brg,nm):
    la=math.radians(lat);lo=math.radians(lon);b=math.radians(brg);d=nm/R
    la2=math.asin(math.sin(la)*math.cos(d)+math.cos(la)*math.sin(d)*math.cos(b))
    lo2=lo+math.atan2(math.sin(b)*math.sin(d)*math.cos(la),math.cos(d)-math.sin(la)*math.sin(la2))
    return math.degrees(la2),math.degrees(lo2)
apts=[]
for k,v in sorted(A.items()):
    rw=v['rw']
    if 'lat' not in v:
        pts=[(r['lat'],r['lon']) for r in rw if r['lat']]
        v['lat']=round(sum(p[0] for p in pts)/len(pts),6); v['lon']=round(sum(p[1] for p in pts)/len(pts),6); v['arpApprox']=1
    rws=[]
    for r in rw:
        ap=0
        if r['lat'] is None:
            # threshold approximated: ARP shifted half a runway length back along the opposite direction
            la,lo=dest(v['lat'],v['lon'],(r['brg']+180)%360,r['len']/2/1852); ap=1
        else: la,lo=r['lat'],r['lon']
        rws.append([r['d'],r['brg'],r['len'],r['wid'],r['sf'],round(la,6),round(lo,6),ap])
    # local aids
    aids=[];ils=[]
    for n in v['nv']:
        t=n['t']
        if re.match(r'(ILS|LOC|LLZ)',t,re.I) and n['id']:
            m=re.search(r'(\d{2}[LRC]?)\s*$',t.strip()) or re.search(r'RWY\s*(\d{2}[LRC]?)',t)
            cat=re.search(r'CAT\s*(I{1,3}|l{1,3})\b',t)
            if not m and n['lat']:
                best=None
                for r in rws:
                    # LOC sits beyond the far end: closest to the OPPOSITE threshold of the runway it serves
                    op=[q for q in rws if q[0]!=r[0] and abs(((q[1]-r[1]+180)%360)-180)>170]
                    if not op: continue
                    d=math.hypot(n['lat']-op[0][5],(n['lon']-op[0][6])*math.cos(math.radians(n['lat'])))
                    if best is None or d<best[0]: best=(d,r[0])
                if best and best[0]<0.02: m=[None,best[1]]
            ils.append([n['id'],re.search(r'([\d.]+)\s*MHz',n['f'],re.I)[1] if re.search(r'([\d.]+)\s*MHz',n['f'],re.I) else n['f'],m[1] if m else '',(cat[1].upper().replace('L','I') if cat else '')])
        elif re.match(r'(DVOR|VOR|NDB|TACAN|DME)',t,re.I) and n['id']:
            aids.append([re.sub(r'\s+',' ',t),n['id'],n['f'],n['lat'],n['lon']])
    # approaches
    apps={}
    for c in v['ch']:
        if not c.startswith('Instrument Approach Chart') or re.search(r'Tabular|point list|table',c,re.I): continue
        m=re.match(r'([A-Za-z/ ()]+?)\s*(?:[xyza]\s+)?RWY\s*(\d{2}[LRC]?)',c.split(' - ICAO - ')[-1] if ' - ICAO - ' in c else c)
        if not m: continue
        ty=m[1].strip(); ty=re.sub(r'\s+[xyza]$','',ty)
        ty={'ILS or LOC':'ILS','LLZ/DME':'LOC/DME','RNAV (GNSS)':'RNAV'}.get(ty,ty)
        apps[(ty,m[2])]=1
    for i_,f_,r_,c_ in ils:
        if r_: apps[('ILS',r_)]=1
    freqs=[]
    for t,fl in v['fq']:
        seen=[]
        for f in fl:
            if f not in seen: seen.append(f)
        freqs.append([t,seen])
    apts.append([k,v['name'],v['lat'],v['lon'],v.get('elev',0),mvp(v['mv']),v['tr'],rws,freqs,aids,ils,[[a,b] for a,b in sorted(apps)]])
# navaids: ENR 4.1 + aerodrome aids
navs={}
for n in NAV:
    nm=re.sub(r'\s*(International )?Airport','',n['name'].split('|')[0].strip()); ty='NDB' if 'NDB' in n['name'] else 'VOR'
    f=n['f']; fm=re.search(r'([\d.]+)\s*MHz',f); fk=re.search(r'([\d.]+)\s*kHz',f)
    fr=fm[1] if fm else (fk[1]+'k' if fk else f)
    navs[(n['id'],round(n['lat'],1),round(n['lon'],1))]=[n['id'],nm.title(),ty,fr,n['lat'],n['lon'],'DME' if 'DME' in n['name'] else '']
for a in apts:
    for t,i,f,la,lo in a[9]:
        if la is None: continue
        ty='NDB' if t.upper().startswith('NDB') else ('VOR' if re.match(r'(DVOR|VOR|TACAN)',t,re.I) else None)
        if not ty: continue
        key=(i,round(la,1),round(lo,1))
        if any(k[0]==i and abs(k[1]-la)<0.15 and abs(k[2]-lo)<0.15 for k in navs): continue
        fm=None if 'TACAN' in t.upper() else re.search(r'([\d.]+)\s*MHz',f,re.I); fk=re.search(r'([\d.]+)\s*kHz',f,re.I)
        fr=fm[1] if fm else (fk[1]+'k' if fk else (re.search(r'CH\s*\d+[XY]',f) or [f.split('TX')[0].strip()])[0])
        navs[key]=[i,re.sub(r'\s*(International )?Airport','',a[1].split('/')[-1].strip()).title()+(' TACAN' if 'TACAN' in t.upper() else ''),ty,fr,la,lo,'DME' if 'DME' in t.upper() else ('TACAN' if 'TACAN' in t.upper() else '')]
nav=sorted(navs.values(),key=lambda x:(x[2],x[0]))
db={'airac':'26 NOV 2026','A':apts,'N':nav,'I':[[n,round(la,5),round(lo,5)] for n,la,lo in SIG]}
s=json.dumps(db,ensure_ascii=False,separators=(',',':'))
open('gps_db.json','w').write(s); print(len(s),'bytes;',len(apts),'apts;',len(nav),'navaids;',len(SIG),'int;', sum(len(a[11]) for a in apts),'approaches')
print([a[0] for a in apts if not a[11]][:60])
print(nav[:3], apts[1][9][:2], apts[1][10][:3], apts[1][11][:3])
