

## Bundled Local GeoJSON Files
CivicConnect bundles local GeoJSON layers directly inside `public/geo/` so the interactive map works reliably offline and on Vercel without external GitHub fetches:

- `public/geo/karnataka-districts.geojson`: Schematic boundary zones for all 31 districts listed in `src/lib/karnataka-data.ts` (`KARNATAKA_DISTRICTS`).
- `public/geo/raichur-taluks.geojson`: Schematic boundary zones for the 7 Raichur taluks listed in `src/lib/karnataka-data.ts` (`RAICHUR_TALUK_CENTERS`): Raichur, Devadurga, Lingasugur, Manvi, Maski, Sindhanur, and Sirwar.

## Basemap Attribution
- OpenStreetMap standard raster tiles (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`), © OpenStreetMap contributors.
- If OpenStreetMap tiles are unavailable in an offline environment, `CivicMap` keeps the bundled district/taluk GeoJSON polygons and complaint pins functional.

## Academic Disclaimer
The bundled polygons are simplified academic zones centered on district and taluk coordinates for educational grievance-mapping demonstration. They are **not** official Survey of India or Karnataka State Remote Sensing Applications Centre (KSRSAC) administrative boundaries. Replace `public/geo/*.geojson` with verified official shapefiles before any government or operational deployment.