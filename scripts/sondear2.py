#!/usr/bin/env python3
"""Prueba temporal 3."""
import re, sys, json, ssl, signal, urllib.request, urllib.parse
signal.signal(signal.SIGALRM, lambda *a: (_ for _ in ()).throw(TimeoutError('tiempo')))
UA={"User-Agent":"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36","Accept-Language":"es,en;q=0.8"}
ctx=ssl.create_default_context(); ctx.check_hostname=False; ctx.verify_mode=ssl.CERT_NONE
def get(u,data=None,n=6_000_000,h=None):
    signal.alarm(70)
    try:
        hh=dict(UA); hh.update(h or {})
        r=urllib.request.urlopen(urllib.request.Request(u,data=data,headers=hh),timeout=60,context=ctx); return r.read(n),r.headers.get('content-type',''),r.geturl()
    finally: signal.alarm(0)
def txt(b): t=b.decode('utf-8','replace'); t=re.sub(r'<script.*?</script>|<style.*?</style>','',t,flags=re.S|re.I); return re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',t))
def sec(t): print('\n'+'#'*30,t,flush=True)
def tryit(f):
    try: f()
    except Exception as e: print('ERROR',type(e).__name__,str(e)[:300])
def ceagesp():
    d=urllib.parse.urlencode({'cot_grupo':'FRUTAS','cot_data':'21/12/2026'}).encode()
    b,ct,u=get('https://ceagesp.gov.br/cotacoes/',data=d,h={'Content-Type':'application/x-www-form-urlencoded'})
    t=b.decode('utf-8','replace'); i=t.find('cotacao'); m=re.search(r'<table.*?</table>',t,re.S)
    print(re.sub(r'\s+',' ',m.group(0))[:3000] if m else txt(b)[-3000:])
def uam():
    b,ct,u=get('https://uam.com.uy/boletin-de-precios-mayoristas/'); t=b.decode('utf-8','replace')
    ls=[l for l in sorted(set(re.findall(r'href="([^"]+)"',t))) if 'boletin' in l.lower() or '.pdf' in l.lower() or 'xls' in l.lower()]; print(ls[:40])
    p=[l for l in ls if 'diciembre' in l.lower()][:1]
    if p:
        b,ct,u=get(p[0]); t=b.decode('utf-8','replace'); print(ct,u); print([l for l in set(re.findall(r'(?:href|src)="([^"]+)"',t)) if re.search(r'pdf|xls|csv|uploads',l,re.I)][:20]); m=re.search(r'<table.*?</table>',t,re.S); print(re.sub(r'\s+',' ',m.group(0))[:2500] if m else txt(b)[:2500])
def maga():
    for u in ['https://precios.maga.gob.gt/nacionales/','https://precios.maga.gob.gt/otros/datos-abiertos/']:
        b,ct,uu=get(u); t=b.decode('utf-8','replace'); print(u); print(sorted(set(re.findall(r'href="([^"]+)"',t)))[:80]); print(txt(b)[:1500])
def sisap():
    b,ct,u=get('https://sistemas.midagri.gob.pe/sisap/portal2/mayorista/'); print(ct,u,len(b)); print(txt(b)[:1500])
def finnhub_nokey():
    try: b,ct,u=get('https://finnhub.io/api/v1/quote?symbol=AAPL'); print(b[:300])
    except Exception as e: print('ERR',e)
for n,f in [('CEAGESP POST',ceagesp),('UAM',uam),('MAGA',maga),('SISAP',sisap),('Finnhub sin clave',finnhub_nokey)]:
    sec(n); tryit(f)
