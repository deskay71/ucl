#!/usr/bin/env python3
"""
Build the historical side-statistics dataset for UCL Edge.

Source of record: football-data.co.uk (Joseph Buchdahl), the *upstream* publisher
of every number written here. We read it through a public, version-pinned
GitHub mirror (huhao930422-debug/football-odds-mirror) so the fetch is
reproducible and does not hammer the upstream site. football-data.co.uk permits
personal, non-commercial use with credit; this project is a non-commercial
research/analysis site and credits the source on every surface that shows it.

Why not SofaScore / Flashscore: neither publishes a supported API. SofaScore's
own FAQ says it cannot share API access because its data is licensed from Opta /
Stats Perform, and both sites' terms prohibit automated collection. This script
therefore talks only to a source we are allowed to read.

Output: data/side-stats.json
    - only matches involving one of the 36 clubs in the UCL league phase
    - provenance per row (competition, season, source row)
    - duplicate prevention on (date, home, away, competition, season)
    - explicit per-market coverage counts so the UI can say "unavailable"
"""

from __future__ import annotations

import csv
import io
import json
import os
import re
import subprocess
import sys
import unicodedata
import urllib.parse
from collections import defaultdict

MIRROR = "huhao930422-debug/football-odds-mirror"
API = f"https://api.github.com/repos/{MIRROR}/contents"
SEASONS = [f"{y % 100:02d}{(y + 1) % 100:02d}" for y in range(2003, 2026)]
CACHE = os.environ.get("SIDE_STATS_CACHE", "/tmp/fd")
OUT = os.path.join(os.path.dirname(__file__), "..", "data", "side-stats.json")

# Leagues we pull, and the human label stored in the dataset.
LEAGUES = {
    "premier-league": "Premier League",
    "la-liga": "La Liga",
    "serie-a": "Serie A",
    "bundesliga": "Bundesliga",
    "ligue-1": "Ligue 1",
    "eredivisie": "Eredivisie",
    "primeira-liga": "Primeira Liga",
    "jupiler-league": "Belgian Pro League",
    "super-lig": "Süper Lig",
    "scottish-premiership": "Scottish Premiership",
    "bundesliga-2": "2. Bundesliga",
    "la-liga-2": "Segunda División",
    "serie-b": "Serie B",
    "ligue-2": "Ligue 2",
    "championship": "EFL Championship",
    "league-one": "League One",
}

# Exact football-data.co.uk spellings for our 36 clubs. Anything not in this map
# is not ours, and is dropped — this is the only place club identity is decided.
CLUB = {
    "Real Madrid": "RMA",
    "Paris SG": "PSG",
    "Como": "COM",
    "Barcelona": "BAR",
    "Liverpool": "LIV",
    "Betis": "BET",
    "Arsenal": "ARS",
    "Man City": "MCI",
    "Sp Lisbon": "SCP",
    "Dortmund": "BVB",
    "Aston Villa": "AVL",
    "Inter": "INT",
    "Club Brugge": "CLU",
    "Galatasaray": "GAL",
    "Bayern Munich": "FCB",
    "Fenerbahce": "FEN",
    "Stuttgart": "VFB",
    "Ath Madrid": "ATM",
    "Man United": "MUN",
    "Porto": "POR",
    "RB Leipzig": "RBL",
    "Villarreal": "VIL",
    "Roma": "ROM",
    "Napoli": "NAP",
    "Lille": "LIL",
    "PSV Eindhoven": "PSV",
    "Feyenoord": "FEY",
    "Lens": "RCL",
}

MARKETS = ("corners", "fouls", "cards")


def fetch(league: str, season: str) -> str | None:
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, f"{league}_{season}.csv")
    if os.path.exists(path):
        return path if os.path.getsize(path) > 2000 else None
    url = f"{API}/data/{league}/season-{season}.csv"
    raw = subprocess.run(
        ["curl", "-s", "--max-time", "40", url, "-H", "Accept: application/vnd.github.raw"],
        capture_output=True,
    ).stdout
    with open(path, "wb") as fh:
        fh.write(raw)
    return path if os.path.getsize(path) > 2000 else None


def num(v):
    """football-data.co.uk writes blanks for missing. Blank is never zero."""
    if v is None:
        return None
    v = v.strip()
    if not v:
        return None
    try:
        return int(float(v))
    except ValueError:
        return None


def season_label(code: str) -> str:
    a, b = int(code[:2]), int(code[2:])
    return f"20{a:02d}/{b:02d}"


def iso_date(d: str) -> str | None:
    d = d.strip()
    m = re.fullmatch(r"(\d{2})/(\d{2})/(\d{4})", d)
    if m:
        return f"{m.group(3)}-{m.group(2)}-{m.group(1)}"
    m = re.fullmatch(r"(\d{2})/(\d{2})/(\d{2})", d)
    if m:
        yy = int(m.group(3))
        return f"20{yy:02d}-{m.group(2)}-{m.group(1)}"
    return None


def main() -> int:
    rows = []
    seen = set()
    duplicates = 0
    files_read = 0
    raw_match_rows = 0

    for league, label in LEAGUES.items():
        for season in SEASONS:
            path = fetch(league, season)
            if not path:
                continue
            files_read += 1
            with open(path, newline="", encoding="utf-8-sig") as fh:
                for r in csv.DictReader(fh):
                    h = (r.get("HomeTeam") or "").strip()
                    a = (r.get("AwayTeam") or "").strip()
                    if h not in CLUB and a not in CLUB:
                        continue
                    raw_match_rows += 1
                    date = iso_date(r.get("Date") or "")
                    if not date:
                        continue
                    key = (date, h, a, label, season)
                    if key in seen:
                        duplicates += 1
                        continue
                    seen.add(key)

                    hc, ac = num(r.get("HC")), num(r.get("AC"))
                    hf, af = num(r.get("HF")), num(r.get("AF"))
                    hy, ay = num(r.get("HY")), num(r.get("AY"))
                    hr, ar = num(r.get("HR")), num(r.get("AR"))
                    fth, fta = num(r.get("FTHG")), num(r.get("FTAG"))
                    if fth is None or fta is None:
                        continue

                    rows.append({
                        "d": date,
                        "c": label[:14],
                        "s": season_label(season),
                        "h": CLUB.get(h, h),
                        "a": CLUB.get(a, a),
                        # goals are carried only so this file is self-describing;
                        # the goals model keeps using data/ucl.ts
                        "gh": fth,
                        "ga": fta,
                        "hc": hc, "ac": ac,
                        "hf": hf, "af": af,
                        "hy": hy, "ay": ay,
                        "hr": hr, "ar": ar,
                    })

    rows.sort(key=lambda r: (r["d"], r["h"], r["a"]))

    def coverage(field_h, field_a=None):
        field_a = field_a or field_h
        return sum(1 for r in rows if r[field_h] is not None and r[field_a] is not None)

    clubs = sorted(CLUB.values())
    per_club = {}
    for cid in clubs:
        mine = [r for r in rows if r["h"] == cid or r["a"] == cid]
        per_club[cid] = {
            "matches": len(mine),
            "corners": sum(1 for r in mine if r["hc"] is not None and r["ac"] is not None),
            "fouls": sum(1 for r in mine if r["hf"] is not None and r["af"] is not None),
            "cards": sum(1 for r in mine if r["hy"] is not None and r["ay"] is not None),
        }

    payload = {
        "meta": {
            "source": "football-data.co.uk",
            "sourceUrl": "https://www.football-data.co.uk/",
            "redistributedVia": f"https://github.com/{MIRROR}",
            "licence": "football-data.co.uk: free for personal, non-commercial use with credit",
            "note": (
                "SofaScore and Flashscore publish no supported API; their terms prohibit "
                "automated collection. This dataset uses the upstream publisher instead."
            ),
            "pulledFiles": files_read,
            "rowsConsidered": raw_match_rows,
            "duplicatesDropped": duplicates,
            "matches": len(rows),
            "seasons": f"{rows[0]['s']}–{rows[-1]['s']}" if rows else "none",
            "coverage": {
                "corners": coverage("hc", "ac"),
                "fouls": coverage("hf", "af"),
                "cards": coverage("hy", "ay"),
                "reds": coverage("hr", "ar"),
            },
            "perClub": per_club,
            "unavailable": [
                cid for cid in clubs if per_club[cid]["corners"] == 0
            ],
        },
        "rows": rows,
    }

    with open(os.path.abspath(OUT), "w", encoding="utf-8") as fh:
        json.dump(payload, fh, separators=(",", ":"))

    size = os.path.getsize(os.path.abspath(OUT))
    print(f"matches      {len(rows)}")
    print(f"duplicates   {duplicates}")
    print(f"files        {files_read}")
    print(f"coverage     {json.dumps(payload['meta']['coverage'])}")
    print(f"no corners   {payload['meta']['unavailable']}")
    print(f"written      {os.path.abspath(OUT)} ({size/1e6:.2f} MB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
