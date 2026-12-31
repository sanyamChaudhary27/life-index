#!/usr/bin/env python3
"""
Build the compact Life Index demographic model from the UN World Population
Prospects 2024 (medium variant) CSV files.

Inputs (place in data/raw/):
  WPP2024_Demographic_Indicators_Medium.csv.gz
  WPP2024_PopulationBySingleAgeSex_Medium_1950-2023.csv.gz
  WPP2024_PopulationBySingleAgeSex_Medium_2024-2100.csv.gz

Outputs (public/model/v1/):
  index.json      location index + provenance summary
  loc-<id>.json   one compact model file per location (World + 237 countries/areas)
  manifest.json   machine-readable provenance, hashes and validation numbers

Usage:
  python scripts/build_model.py
"""
from __future__ import annotations

import csv
import gzip
import hashlib
import json
import sys
from array import array
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
OUT = ROOT / "public" / "model" / "v1"

START_YEAR = 1950
END_YEAR = 2100
N_YEARS = END_YEAR - START_YEAR + 1
N_AGES = 101  # single ages 0..99 plus the open-ended 100+ group
WORLD_ID = "900"

BASE_URL = (
    "https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/"
)
FILES = {
    "indicators": {
        "name": "WPP2024_Demographic_Indicators_Medium.csv.gz",
        "url": BASE_URL + "WPP2024_Demographic_Indicators_Medium.csv.gz",
    },
    "single_1950_2023": {
        "name": "WPP2024_PopulationBySingleAgeSex_Medium_1950-2023.csv.gz",
        "url": BASE_URL + "WPP2024_PopulationBySingleAgeSex_Medium_1950-2023.csv.gz",
    },
    "single_2024_2100": {
        "name": "WPP2024_PopulationBySingleAgeSex_Medium_2024-2100.csv.gz",
        "url": BASE_URL + "WPP2024_PopulationBySingleAgeSex_Medium_2024-2100.csv.gz",
    },
}

# Shorter, friendlier display names for the picker (index only, no demographic
# effect). The WPP formal name is kept as a search alias automatically.
DISPLAY_NAMES = {
    "BES": "Caribbean Netherlands",
    "BOL": "Bolivia",
    "COD": "DR Congo",
    "FLK": "Falkland Islands",
    "HKG": "Hong Kong",
    "IRN": "Iran",
    "KOR": "South Korea",
    "LAO": "Laos",
    "MAC": "Macao",
    "MAF": "Saint Martin",
    "MDA": "Moldova",
    "PRK": "North Korea",
    "PSE": "Palestine",
    "RUS": "Russia",
    "SYR": "Syria",
    "TWN": "Taiwan",
    "TZA": "Tanzania",
    "USA": "United States",
    "VEN": "Venezuela",
    "VNM": "Vietnam",
}

# Friendly search aliases for the country picker (index only, no demographic effect).
ALIASES = {
    "USA": ["United States", "US", "America"],
    "GBR": ["United Kingdom", "UK", "Britain", "Great Britain"],
    "KOR": ["South Korea", "Korea"],
    "PRK": ["North Korea"],
    "RUS": ["Russia"],
    "IRN": ["Iran"],
    "VNM": ["Vietnam"],
    "SYR": ["Syria"],
    "TUR": ["Turkey", "Türkiye"],
    "TZA": ["Tanzania"],
    "BOL": ["Bolivia"],
    "VEN": ["Venezuela"],
    "MDA": ["Moldova"],
    "LAO": ["Laos"],
    "CIV": ["Ivory Coast", "Côte d'Ivoire"],
    "COD": ["DR Congo", "DRC", "Congo-Kinshasa"],
    "COG": ["Congo-Brazzaville"],
    "ARE": ["UAE", "United Arab Emirates"],
    "NLD": ["Holland", "Netherlands"],
    "CZE": ["Czechia", "Czech Republic"],
    "SWZ": ["Eswatini", "Swaziland"],
    "CPV": ["Cape Verde"],
    "TLS": ["East Timor"],
    "PSE": ["Palestine"],
    "HKG": ["Hong Kong"],
    "MAC": ["Macao", "Macau"],
    "TWN": ["Taiwan"],
    "XKX": ["Kosovo"],
    "SSD": ["South Sudan"],
    "STP": ["Sao Tome and Principe"],
    "FSM": ["Micronesia"],
}


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def require_inputs() -> None:
    missing = [f for f in FILES.values() if not (RAW / f["name"]).exists()]
    if missing:
        print("Missing raw input file(s):", file=sys.stderr)
        for f in missing:
            print(f"  {RAW / f['name']}\n    download: {f['url']}", file=sys.stderr)
        sys.exit(1)


def to_persons(value: str) -> int:
    """WPP values are in thousands; store whole persons."""
    if value is None or value == "":
        return 0
    return int(round(float(value) * 1000.0))


def load_indicators(locations: dict, indicators: dict) -> None:
    path = RAW / FILES["indicators"]["name"]
    with gzip.open(path, "rt", encoding="utf-8-sig", newline="") as f:
        reader = csv.reader(f)
        header = next(reader)
        col = {name: i for i, name in enumerate(header)}
        for row in reader:
            loc_id = row[col["LocID"]]
            iso3 = row[col["ISO3_code"]]
            if loc_id != WORLD_ID and not iso3:
                continue  # skip aggregates; keep World + the 237 countries/areas
            year = int(row[col["Time"]])
            if year < START_YEAR or year > END_YEAR:
                continue
            yi = year - START_YEAR
            if loc_id not in indicators:
                indicators[loc_id] = {
                    "births": [0] * N_YEARS,
                    "deaths": [0] * N_YEARS,
                    "popJan1": [0] * N_YEARS,
                    "popJul1": [0] * N_YEARS,
                }
                locations[loc_id] = {
                    "name": row[col["Location"]],
                    "iso2": row[col["ISO2_code"]],
                    "iso3": iso3,
                }
            ind = indicators[loc_id]
            ind["births"][yi] = to_persons(row[col["Births"]])
            ind["deaths"][yi] = to_persons(row[col["Deaths"]])
            ind["popJan1"][yi] = to_persons(row[col["TPopulation1Jan"]])
            ind["popJul1"][yi] = to_persons(row[col["TPopulation1July"]])


def load_single_age(age_data: dict, key: str) -> None:
    path = RAW / FILES[key]["name"]
    with gzip.open(path, "rt", encoding="utf-8-sig", newline="") as f:
        reader = csv.reader(f)
        header = next(reader)
        col = {name: i for i, name in enumerate(header)}
        i_loc = col["LocID"]
        i_time = col["Time"]
        i_age = col["AgeGrpStart"]
        i_male = col["PopMale"]
        i_female = col["PopFemale"]
        for row in reader:
            loc_id = row[i_loc]
            if loc_id not in age_data:
                continue
            year = int(row[i_time])
            if year < START_YEAR or year > END_YEAR:
                continue
            age = int(float(row[i_age]))
            if age < 0 or age >= N_AGES:
                continue
            idx = (year - START_YEAR) * N_AGES + age
            entry = age_data[loc_id]
            entry["male"][idx] = to_persons(row[i_male])
            entry["female"][idx] = to_persons(row[i_female])


def as_year_rows(flat: array) -> list[list[int]]:
    return [list(flat[y * N_AGES : (y + 1) * N_AGES]) for y in range(N_YEARS)]


def main() -> None:
    require_inputs()
    OUT.mkdir(parents=True, exist_ok=True)

    locations: dict[str, dict] = {}
    indicators: dict[str, dict] = {}
    print("Reading demographic indicators ...", flush=True)
    load_indicators(locations, indicators)
    loc_ids = sorted(locations.keys(), key=lambda k: (k != WORLD_ID, locations[k]["name"]))
    print(f"  locations: {len(loc_ids)} (World + {len(loc_ids) - 1} countries/areas)")

    age_data: dict[str, dict] = {
        loc_id: {
            "male": array("I", [0]) * (N_YEARS * N_AGES),
            "female": array("I", [0]) * (N_YEARS * N_AGES),
        }
        for loc_id in loc_ids
    }
    for key in ("single_1950_2023", "single_2024_2100"):
        print(f"Reading {FILES[key]['name']} ...", flush=True)
        load_single_age(age_data, key)

    # Sanity checks against the indicator file (World, 2026).
    yi = 2026 - START_YEAR
    world_ind = indicators[WORLD_ID]
    age_entry = age_data[WORLD_ID]
    sum_male = sum(age_entry["male"][yi * N_AGES : (yi + 1) * N_AGES])
    sum_female = sum(age_entry["female"][yi * N_AGES : (yi + 1) * N_AGES])
    sum_total = sum_male + sum_female
    jul1 = world_ind["popJul1"][yi]
    diff = sum_total - jul1
    print(
        f"  World 2026: single-age sum={sum_total:,} vs TPop1July={jul1:,} (diff {diff:+,})"
    )
    if abs(diff) > 5_000_000:
        print("  WARNING: single-age total differs from indicator total by >5M", file=sys.stderr)

    for loc_id in loc_ids:
        meta = locations[loc_id]
        ind = indicators[loc_id]
        entry = age_data[loc_id]
        doc = {
            "id": int(loc_id),
            "name": meta["name"],
            "iso2": meta["iso2"],
            "iso3": meta["iso3"],
            "startYear": START_YEAR,
            "endYear": END_YEAR,
            "births": ind["births"],
            "deaths": ind["deaths"],
            "popJan1": ind["popJan1"],
            "popJul1": ind["popJul1"],
            "male": as_year_rows(entry["male"]),
            "female": as_year_rows(entry["female"]),
        }
        with open(OUT / f"loc-{loc_id}.json", "w", encoding="utf-8", newline="\n") as f:
            json.dump(doc, f, separators=(",", ":"), ensure_ascii=False)
    print(f"Wrote {len(loc_ids)} location model files to {OUT}")

    built_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    index_locations = []
    for loc_id in loc_ids:
        meta = locations[loc_id]
        iso3 = meta["iso3"]
        display_name = DISPLAY_NAMES.get(iso3, meta["name"])
        aliases = list(ALIASES.get(iso3, []))
        if display_name != meta["name"] and meta["name"] not in aliases:
            aliases.append(meta["name"])
        item = {
            "id": int(loc_id),
            "name": display_name,
            "iso2": meta["iso2"],
            "iso3": iso3,
        }
        if aliases:
            item["aliases"] = aliases
        index_locations.append(item)

    index = {
        "version": "wpp2024-medium-v1",
        "builtAt": built_at,
        "worldId": int(WORLD_ID),
        "startYear": START_YEAR,
        "endYear": END_YEAR,
        "locations": index_locations,
    }
    with open(OUT / "index.json", "w", encoding="utf-8", newline="\n") as f:
        json.dump(index, f, separators=(",", ":"), ensure_ascii=False)

    # Lightweight population table for peer comparisons in the discoveries
    # engine (no need to load every full location file at request time).
    peers = {
        "version": index["version"],
        "builtAt": built_at,
        "startYear": START_YEAR,
        "endYear": END_YEAR,
        "worldId": int(WORLD_ID),
        "places": [
            {
                "id": int(loc_id),
                "name": DISPLAY_NAMES.get(locations[loc_id]["iso3"], locations[loc_id]["name"]),
                "pop": indicators[loc_id]["popJul1"],
            }
            for loc_id in loc_ids
            if loc_id != WORLD_ID
        ],
    }
    with open(OUT / "peers.json", "w", encoding="utf-8", newline="\n") as f:
        json.dump(peers, f, separators=(",", ":"), ensure_ascii=False)

    manifest = {
        "modelVersion": "wpp2024-medium-v1",
        "builtAt": built_at,
        "builtBy": "scripts/build_model.py",
        "source": {
            "name": "World Population Prospects 2024, Online Edition",
            "revision": "2024 (medium variant)",
            "publisher": "United Nations, Department of Economic and Social Affairs, Population Division",
            "releaseDate": "2024-07-11",
            "nextRevision": "2027-07-11 (2026 revision postponed to 2027)",
            "license": "CC BY 3.0 IGO",
            "citation": "United Nations, Department of Economic and Social Affairs, Population Division (2024). World Population Prospects 2024, Online Edition.",
            "url": "https://population.un.org/wpp/",
            "notes": [
                "Values converted from thousands of persons to whole persons.",
                "Interim January 2026 update only corrected Togo; global aggregates were not revised and are not applied here.",
            ],
        },
        "inputs": [
            {
                "file": spec["name"],
                "url": spec["url"],
                "bytes": (RAW / spec["name"]).stat().st_size,
                "sha256": sha256(RAW / spec["name"]),
            }
            for spec in FILES.values()
        ],
        "years": [START_YEAR, END_YEAR],
        "ageGroups": N_AGES,
        "locations": len(loc_ids),
        "validation": {
            "world2026SingleAgeSum": sum_total,
            "world2026PopJul1": jul1,
            "world2026Diff": diff,
            "world2026Births": world_ind["births"][yi],
            "world2026Deaths": world_ind["deaths"][yi],
        },
    }
    with open(OUT / "manifest.json", "w", encoding="utf-8", newline="\n") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)

    total_bytes = sum(p.stat().st_size for p in OUT.glob("*.json"))
    print(
        f"  World 2026 births={world_ind['births'][yi]:,} deaths={world_ind['deaths'][yi]:,}"
    )
    print(f"  model output size: {total_bytes / 1_048_576:.1f} MiB")
    print("Done.")


if __name__ == "__main__":
    main()
