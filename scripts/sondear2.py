#!/usr/bin/env python3
"""Prueba temporal 2: detalles de fuentes de precios."""
import re, sys, json, ssl, signal, io, zipfile, urllib.request, urllib.parse
signal.signal(signal.SIGALRM, lambda *a: (_ for _ in ()).throw(TimeoutError('tiempo')))
UA={"User-Agent":"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36","Accept-Language":"es,en;q=0.8"}
ctx=ssl.create_default_context(); ctx.check_hostname=False; ctx.verify_mode=ssl.CERT_NONE
def get(u,data=None,n=4_000_000):
    signal.alarm(60)
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,data=data,headers=UA),timeout=50,context=ctx); return r.read(n),r.headers.get('content-type','')
    finally: signal.alarm(0)
def txt(b): t=b.decode('utf-8','replace'); t=re.sub(r'<script.*?</script>|<style.*?</style>','',t,flags=re.S|re.I); return re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',t))
def sec(t): print('\n'+'#'*30,t,flush=True)
def tryit(f):
    try: f()
    except Exception as e: print('ERROR',type(e).__name__,str(e)[:300])
def odepa():
    b,_=get('https://datos.odepa.gob.cl/api/3/action/package_show?id=precios-mayoristas-de-frutas-y-hortalizas')
    for r in json.loads(b)['result']['resources']: print(r.get('name'),'|',r.get('format'),'|',r.get('last_modified') or r.get('created'),'|',r.get('url'))
def odepa_sample():
    b,_=get('https://datos.odepa.gob.cl/api/3/action/package_show?id=precios-mayoristas-de-frutas-y-hortalizas')
    rs=json.loads(b)['result']['resources']; rs=[r for r in rs if (r.get('format') or '').lower() in ('csv','xlsx','xls')]
    rs.sort(key=lambda r:r.get('last_modified') or r.get('created') or '')
    u=rs[-1]['url']; print('ULTIMO',u); d,ct=get(u,n=400000); print(ct,len(d)); print(d[:1500].decode('latin-1'))
def ar():
    d,ct=get('https://mercadocentral.gob.ar/sites/default/files/precios_mayoristas/HORTALIZA_DICIEMBRE-26.zip',n=30_000_000); print(ct,len(d))
    z=zipfile.ZipFile(io.BytesIO(d)); 
    for i in z.infolist()[:40]: print(i.filename,i.file_size)
    f=z.infolist()[-1]; c=z.read(f); print(f.filename, c[:1200])
def ceagesp():
    b,_=get('https://ceagesp.gov.br/cotacoes/'); t=b.decode('utf-8','replace')
    for f in re.findall(r'<form.*?</form>',t,re.S|re.I)[:4]: print(re.sub(r'\s+',' ',f)[:2500]); print('---')
def pima():
    for u in ['https://www.pima.go.cr/boletin/','https://www.pima.go.cr/diario/','https://www.pima.go.cr/boletin-de-precios/']:
        try:
            b,_=get(u); t=b.decode('utf-8','replace'); print(u,'OK'); print(sorted(set(re.findall(r'href="([^"]+)"',t)))[:120]); print(txt(b)[:1500]); break
        except Exception as e: print(u,'ERR',e)
def maga():
    b,_=get('https://precios.maga.gob.gt/'); t=b.decode('utf-8','replace'); print(sorted(set(re.findall(r'href="([^"]+)"',t))))
def uam():
    for u in ['https://uam.com.uy/informacion-de-mercado/','https://www.uam.com.uy/informacion-de-mercado']:
        try:
            b,_=get(u); t=b.decode('utf-8','replace'); print(u,'OK'); print([l for l in sorted(set(re.findall(r'href="([^"]+)"',t))) if 'uam' in l][:120]); print(txt(b)[:1200]); break
        except Exception as e: print(u,'ERR',e)
def sniim_dest():
    b,_=get('http://www.economia-sniim.gob.mx/NUEVO/Consultas/MercadosNacionales/PreciosDeMercado/Agricolas/ConsultaFrutasYHortalizas.aspx?SubOpcion=4')
    t=b.decode('utf-8','replace'); print(re.findall(r'<select[^>]*id="([^"]+)"',t)); m=re.search(r'<select[^>]*ddlDestino.*?</select>',t,re.S); print(re.sub(r'\s+',' ',m.group(0))[:3000] if m else t[:2000])
def stooq():
    for u in ['https://stooq.com/q/l/?s=aapl.us&f=sd2t2ohlcv&h&e=csv','https://stooq.pl/q/l/?s=aapl.us&f=sd2t2ohlcv&h&e=csv','https://query2.finance.yahoo.com/v8/finance/chart/AAPL?range=5d&interval=1d']:
        try: b,ct=get(u); print(u,'OK',ct,b[:400])
        except Exception as e: print(u,'ERR',e)
for n,f in [('ODEPA',odepa),('ODEPA muestra',odepa_sample),('Argentina zip',ar),('CEAGESP',ceagesp),('PIMA',pima),('MAGA',maga),('UAM',uam),('SNIIM destinos',sniim_dest),('Acciones',stooq)]:
    sec(n); tryit(f)
