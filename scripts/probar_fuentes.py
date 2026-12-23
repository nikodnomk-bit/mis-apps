#!/usr/bin/env python3
"""Prueba temporal: revisa qué fuentes RSS responden desde GitHub Actions."""
import json, re, sys, time, urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
def prueba(u):
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=25)
        b = r.read()
        x = ET.fromstring(b)
        it = x.findall(".//item") or x.findall(".//{http://www.w3.org/2005/Atom}entry")
        img = sum(1 for i in it if re.search(rb"(media:content|media:thumbnail|enclosure|<img)", ET.tostring(i)))
        links = [ (i.findtext("link") or "")[:90] for i in it[:2]]
        return f"OK {len(it):3d} img={img:3d} {u} {links}"
    except Exception as e:
        return f"FALLA {u} {type(e).__name__}: {str(e)[:70]}"
urls = [l.strip() for l in open(sys.argv[1]) if l.strip() and not l.startswith("#")]
with ThreadPoolExecutor(6) as ex:
    for r in ex.map(prueba, urls): print(r)
