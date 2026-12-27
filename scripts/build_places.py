"""Builds data/us-places.json from the US Census place file.

Run: python3 scripts/build_places.py
"""
import io
import json
import re
import unicodedata
import urllib.request
import zipfile
from collections import defaultdict

URL = "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2026_Gazetteer/2026_Gaz_place_national.zip"
KIND = re.compile(
    r"\s+(city and borough|city|town|village|borough|CDP|municipality|urban county"
    r"|(consolidated|metropolitan|metro|unified) government)(\s+\(balance\))?$"
)


def clean(name):
    name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    name = re.sub(r"[.']", "", name.lower())
    name = re.sub(r"\bsaint\b", "st", name)
    return " ".join(name.split())


request = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"})
archive = zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(request, timeout=60).read()))
lines = archive.read(archive.namelist()[0]).decode("utf-8-sig").splitlines()
split = "|" if "|" in lines[0] else "\t"
header = [h.strip() for h in lines[0].split(split)]
state_at, name_at = header.index("USPS"), header.index("NAME")

places = defaultdict(set)
for line in lines[1:]:
    cells = [c.strip() for c in line.split(split)]
    name = KIND.sub("", re.sub(r"\s*\(balance\)$", "", cells[name_at]))
    name = KIND.sub("", name)
    places[cells[state_at]].add(clean(name))
    # "Nashville-Davidson" and "Louisville/Jefferson County" are also known by the first part.
    first = re.split(r"[-/]", name)[0]
    if first != name:
        places[cells[state_at]].add(clean(first))

with open("data/us-places.json", "w") as f:
    json.dump({s: sorted(n) for s, n in sorted(places.items())}, f, separators=(",", ":"))
print(sum(len(n) for n in places.values()), "names in", len(places), "states")
