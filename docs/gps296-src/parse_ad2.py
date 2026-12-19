import json,re
d=json.load(open('/home/claude/ctr/ad2md.json'))
def dm(s):
    m=re.match(r'(\d+)(?:\.(\d+))?([NSEW])$',s.strip())
    ip,fp,h=m[1],m[2],m[3]
    lon=h in 'EW'; dl=3 if lon else 2
    deg=int(ip[:dl]); mi=int(ip[dl:dl+2]) if len(ip)>dl else 0
    se=float(ip[dl+2:dl+4]+('.'+fp if fp else '')) if len(ip)>dl+2 else 0.0
    v=deg+mi/60+se/3600
    return -v if h in 'SW' else v
def sec(t,n):
    m=re.search(r'AD\u00a02\.%s\s\s?[A-Z]'%n,t) or re.search(r'AD\u00a02\.%s\s'%n,t)
    if not m: return ''
    s=m.start(); e=re.search(r'AD\u00a02\.%d\s'%(int(n)+1),t[s+5:])
    return t[s:s+5+(e.start() if e else 3000)]
out={}
for icao,t in d.items():
    a={'id':icao}
    m=re.search(r'###\s*\w{4}\s*\u00a0?\s*\u2014\u00a0?\s*(.+)',t)
    a['name']=m[1].strip() if m else icao
    s2=sec(t,'2')
    m=re.search(r'ARP coordinates[^|]*\|\s*(\d+(?:\.\d+)?[NS])\s*(\d+(?:\.\d+)?[EW])',s2)
    if m: a['lat']=round(dm(m[1]),6); a['lon']=round(dm(m[2]),6)
    m=re.search(r'Elevation/Reference temperature\s*\|\s*([\d,.\-]+)\s*(ft|m)',s2,re.I)
    if m:
        v=float(m[1].replace(',','')); a['elev']=round(v if m[2].lower()=='ft' else v*3.28084)
    m=re.search(r'MAG VAR[^|]*\|\s*([^|]+)\|',s2)
    a['mv']=m[1].strip() if m else ''
    m=re.search(r'Types of traffic permitted[^|]*\|\s*([^|]+)\|',s2); a['tr']=m[1].strip() if m else ''
    # runways AD 2.12
    s12=sec(t,'12'); rw=[]
    for r in s12.split('\n'):
        if not r.startswith('|'): continue
        c=[x.strip() for x in r.strip('|').split(' | ')]
        if len(c)>=5 and re.match(r'^\d{2}[LRC]?$',c[0]) and re.match(r'^\d{3}',c[1]):
            co=re.search(r'(\d+(?:\.\d+)?[NS])\s*(\d+(?:\.\d+)?[EW])',c[4])
            dims=re.match(r'(\d+)\s*[xX]\s*(\d+)',c[2].replace(' ',''))
            surf=re.sub(r'<br>',' ',c[3]); sf=('Asphalt' if re.search('asph',surf,re.I) else 'Concrete' if re.search('conc',surf,re.I) else 'Other')
            rw.append({'d':c[0],'brg':float(re.match(r'[\d.]+',c[1])[0]),'len':int(dims[1]) if dims else 0,'wid':int(dims[2]) if dims else 0,'sf':sf,
              'lat':round(dm(co[1]),6) if co else None,'lon':round(dm(co[2]),6) if co else None})
    a['rw']=rw
    # frequencies AD 2.18
    s18=sec(t,'18'); fr=[]
    for r in s18.split('\n'):
        if not r.startswith('|'): continue
        c=[x.strip() for x in r.strip('|').split(' | ')]
        if len(c)>=3 and re.match(r'^[A-Z/ ]{2,12}$',c[0]) and re.search(r'MHz',c[2],re.I):
            fs=[x for x in re.findall(r'(\*?)(\d{3}\.\d+)\s*MHz',c[2].replace('<br>',' '),re.I)]
            fr.append([c[0].strip(),[f[1] for f in fs]])
    a['fq']=fr
    # navaids AD 2.19
    s19=sec(t,'19'); nv=[]
    for r in s19.split('\n'):
        if not r.startswith('|'): continue
        c=[x.strip() for x in r.strip('|').split(' | ')]
        if len(c)>=5 and re.search(r'(VOR|NDB|DME|ILS|LOC|TACAN|GP|LLZ|GS)',c[0],re.I) and not c[0].startswith('Type'):
            co=re.search(r'(\d+(?:\.\d+)?[NS])\s*(\d+(?:\.\d+)?[EW])',c[4])
            nv.append({'t':re.sub(r'<br>',' ',c[0]),'id':c[1],'f':re.sub(r'<br>',' ',c[2]),
               'lat':round(dm(co[1]),5) if co else None,'lon':round(dm(co[2]),5) if co else None})
    a['nv']=nv
    # charts AD 2.24: approach names
    ch=re.findall(r'^\|\s*([^|\[]*?)\s*\|\s*\[([^\]]+)\]\(https://[^)]+\.pdf\)',sec(t,'24'),re.M)
    a['ch']=[x[0].replace('\u00a0',' ') for x in ch]
    out[icao]=a
json.dump(out,open('apts.json','w'),ensure_ascii=False)
bad=[k for k,v in out.items() if 'lat' not in v]; print('no ARP',bad)
print(sum(len(v['rw']) for v in out.values()),'runway ends;',sum(len(v['nv']) for v in out.values()),'aids;',sum(len(v['fq']) for v in out.values()),'freq rows')
for k in ['VTBD','VTBP','VTPH']: print(json.dumps(out[k],ensure_ascii=False)[:1500])
