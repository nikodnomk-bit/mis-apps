#!/usr/bin/env python3
"""Prueba temporal: revisa qué fuentes públicas de precios mayoristas responden sin clave."""
import re, sys, urllib.request, ssl, json, signal
def _alarma(*a): raise TimeoutError('más de 45 s')
signal.signal(signal.SIGALRM,_alarma)
UA={"User-Agent":"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36","Accept-Language":"es,en;q=0.8"}
URLS=[l.strip() for l in open(sys.argv[1]) if l.strip() and not l.startswith('#')]
ctx=ssl.create_default_context(); ctx.check_hostname=False; ctx.verify_mode=ssl.CERT_NONE
for u in URLS:
    print("="*100); print(u)
    signal.alarm(45)
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40,context=ctx)
        b=r.read(3_000_000); ct=r.headers.get('content-type','')
        print("OK",r.status,ct,len(b),"bytes final:",r.geturl())
        if b[:4]==b'%PDF': print("PDF"); continue
        t=b.decode('utf-8','replace')
        if 'json' in ct or t[:1] in '{[':
            print(t[:2500]); continue
        links=sorted(set(re.findall(r'href=["\']([^"\']+\.(?:csv|xlsx?|pdf|json|txt|zip)[^"\']*)',t,re.I)))[:40]
        print("LINKS:",*links,sep="\n  ")
        txt=re.sub(r'<script.*?</script>|<style.*?</style>','',t,flags=re.S|re.I)
        txt=re.sub(r'<[^>]+>',' ',txt); txt=re.sub(r'\s+',' ',txt)
        print("TEXT:",txt[:1800])
    except Exception as e:
        print("ERROR",type(e).__name__,str(e)[:300])
    finally:
        signal.alarm(0)
    sys.stdout.flush()
