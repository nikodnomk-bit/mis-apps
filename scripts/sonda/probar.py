#!/usr/bin/env python3
"""Prueba temporal: qué fuentes RSS y servicios responden desde el robot de noticias."""
import sys, json, re, urllib.request, concurrent.futures as cf, xml.etree.ElementTree as ET
sys.path.insert(0,'scripts')
import noticias as N
L=[l.strip() for l in open('scripts/sonda/urls.txt') if l.strip() and not l.startswith('#')]
def una(l):
    g,u=l.split(' ',1)
    try:
        its=N.leer_rss({"url":u,"fuente":g,"tema":"x","idioma":"es"},"nacional")
        ds=sorted(x['d'] for x in its)
        v=[x for x in its if N.fecha(x['d'])>=N.LIMITE]
        return f"OK   {g} {u} n={len(its)} 7d={len(v)} img={sum('i' in x for x in its)} ult={ds[-1] if ds else '-'} | {(its[0]['t'][:60]) if its else ''}"
    except Exception as e: return f"FALLA {g} {u} {type(e).__name__} {str(e)[:70]}"
with cf.ThreadPoolExecutor(16) as ex:
    for r in ex.map(una,L): print(r)
def ver(u,n=900):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={"Origin":"http://localhost","User-Agent":N.UA}),timeout=40); b=r.read(200000)
        print('\n##',u[:170],r.status,'CORS=',r.headers.get('access-control-allow-origin'),len(b)); print(b[:n].decode('utf-8','ignore'))
    except Exception as e: print('\n## FALLA',u[:150],e, getattr(e,'read',lambda:b'')()[:300])
import time
ver('https://api.worldbank.org/v2/country/COL;MEX;ARG;CHL;PER;ECU;BRA;URY;BOL;PRY;CRI;PAN;ESP;USA/indicator/FP.CPI.TOTL.ZG?format=json&per_page=60&date=2022:2026',5000)
ver('https://api.open-meteo.com/v1/forecast?latitude=4.14&longitude=-73.63&daily=temperature_2m_max,temperature_2m_min,shortwave_radiation_sum,precipitation_sum&timezone=auto&forecast_days=3',900)
for q in ['acuicultura sourcelang:spanish','"cambio climatico" sourcecountry:CO','aquaculture sourcelang:english']:
    ver('https://api.gdeltproject.org/api/v2/doc/doc?query='+urllib.request.quote(q)+'&mode=artlist&format=json&maxrecords=8&timespan=7d&sort=datedesc',1800); time.sleep(7)
