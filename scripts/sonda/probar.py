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
