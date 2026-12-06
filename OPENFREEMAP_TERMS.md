# OpenFreeMap & OpenStreetMap Terms for Production Use

> **Note:** This is a technical summary based on OpenFreeMap's published documentation (`openfreemap.org`) and OpenStreetMap's ODbL copyright guidelines (`openstreetmap.org/copyright`), not formal legal advice.

---

## 1. Quick Summary

| Item                                     | Status in Production                                                                                 |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| **Commercial use**                       | **Allowed** (free, no API key required)                                                              |
| **Public server SLA / uptime guarantee** | **None** (provided "as-is"; self-hosting is MIT-licensed)                                            |
| **Attribution**                          | **Mandatory** (`OpenFreeMap © OpenMapTiles Data from OpenStreetMap`)                                 |
| **Offline / bulk tile downloads**        | Restricted on the public instance (max 3,000 tiles, 50 MB, 4 parallel requests, unique `User-Agent`) |
| **Map data license**                     | OpenStreetMap **ODbL** (Open Database License)                                                       |
| **OpenFreeMap code license**             | **MIT License**                                                                                      |

---

## 2. Licenses Involved

1. **OpenFreeMap Software (`hyperknot/openfreemap`) — MIT License**
   - You can use, modify, and self-host the tile server stack on your own infrastructure (AWS/S3/CloudFront, etc.) for free, including in commercial applications.

2. **Map Data (OpenStreetMap) — ODbL (Open Database License)**
   - **You must credit OpenStreetMap** on every map display (`© OpenStreetMap` / `Data from OpenStreetMap`).
   - **Share-alike (ODbL) note:** Displaying OSM tiles/styles alongside your own private business data (power plants, plots, customers, sensor readings) **does not** force your proprietary data to become open source—ODbL only requires sharing modifications/derivations made _to the OSM database itself_ (a "Collective Database" vs. "Derivative Database" distinction).

3. **Schema & Vector Styles (OpenMapTiles / Liberty / Bright / Positron / Dark)**
   - OpenMapTiles schema & styles require attribution (`© OpenMapTiles`).
   - **Important when using `PNG` export in our app:** If users export static screenshots/PNGs for reports or presentations, include the attribution text on or alongside the exported image.

---

## 3. Mandatory Attribution

- **Web / MapLibre GL JS:** MapLibre automatically renders the attribution control (`AttributionControl`) from the style JSON's `sources[].attribution` metadata. **Do not hide or remove** `.maplibregl-ctrl-attrib` in CSS unless you display the same credit elsewhere on screen.
- **Static exports / Print / Video / Non-MapLibre clients:** Display:
  ```text
  OpenFreeMap © OpenMapTiles Data from OpenStreetMap
  ```
  _(Crediting `OpenFreeMap` is encouraged; crediting `© OpenMapTiles` and `OpenStreetMap` is required.)_

---

## 4. Public Instance vs. Self-Hosting in Production

### Using the Public Instance (`https://tiles.openfreemap.org`)

- **Pros:** Zero cost, no API key, handles normal interactive web/app traffic, commercial apps allowed.
- **Cons / Risks:**
  - **No SLA / warranty:** Provided "as-is" by an independent open-source maintainer funded by donations/sponsors.
  - **Strict offline/scraping limits:** At most **3,000 tiles**, **50 MB** per download, **4 parallel requests**, and a unique `User-Agent` header.

### Self-Hosting (Recommended for Mission-Critical Production)

- Because OpenFreeMap is **MIT-licensed** and builds standard static Btrfs/PMTiles/tile archives, you can host your own copy on **AWS S3 + CloudFront** (or a small VPS) so you own uptime, latency, and rate limits with zero third-party dependency.

---

## 5. Caution on Other Sources in This POC

If you move this POC to production, note that two optional sources currently wired in `MapViewMode.jsx` are **not** part of OpenFreeMap:

- **Esri World Imagery (`Satellite` style):** Governed by Esri's Master License / ArcGIS terms—free for non-commercial/POC testing, **not** blanket free for all commercial production without an ArcGIS subscription/attribution compliance.
- **AWS Elevation Tiles (`terrarium` `raster-dem`):** Hosted on AWS Open Data Registry (free to read, subject to AWS Open Data attribution and fair use).
