# Ontario Geology Explorer — Stage 01

An early, static MapLibre GL JS portfolio map focused on the Sudbury region. The repository intentionally contains **no invented geometry** and no OGS data file yet. Add the official MRD126-REV1 polygon data locally after checking the publication's terms for the public portfolio use you intend.

## Plan review: what to adjust

1. **Use MRD126-REV1, not “MRD126 latest revision.”** OGS identifies Revision 1, issued 2011, as the updated release. I found no later MRD126 revision in the current official catalogue.
2. **Do not use MRD126-REV1 as a complete Ontario bedrock map.** OGS says southern Ontario bedrock was not compiled for this project. Its intended display scale is 1:250,000 and smaller; the readme reports historical feature positional accuracy within about 5 km. Sudbury is a sensible first region in the Precambrian compilation. This layer should not be presented as site-specific geology.
3. **Confirm reproduction terms before publishing the data.** The MRD126-REV1 publication PDF says non-commercial use is permitted for unsubstantial excerpts with attribution, while substantial reproduction or value-added products require prior written permission. A public map displaying a regional data subset may count as substantial or value-added. Ask OGS/Publication Services before committing the dataset to a public GitHub Pages repository. The app source can be public without the data; for a public map, get written guidance or permission.
4. **Keep the first stage small.** This version only supports a single polygon layer and its source attributes. Surficial geology, elevation/hillshade, hydrography, and line features can be added after the bedrock data preparation and licensing are settled.
5. **Treat rock-type buckets carefully.** The source has a primary-rock field, but its value categories may not map cleanly to just “igneous / sedimentary / metamorphic.” First inspect its distinct values and preserve the original classification. We should only add those three broad filters after writing and documenting an explicit mapping table.

## First-stage setup

Requirements: QGIS (free) or GDAL command line. Download the GIS ZIP from the official Ontario Data Catalogue resource for **1:250 000 Scale Bedrock Geology of Ontario (MRD126-REV1)**. Unzip it locally and identify `Geopoly.shp` under `ShapeFiles/Geology`. Do not use `GeopolyLOWLAND` for this Sudbury view.

Check the exact layer fields and source CRS before processing:

```bash
ogrinfo -so -al /path/to/MRD126rev1/ShapeFiles/Geology/Geopoly.shp
```

The publication readme documents `UNITNAME_P`, `ROCKTYPE_P`, `STRAT_P`, `SUPEREON_P`, `EON_P`, `ERA_P`, and `PERIOD_P`; it describes source geometry as geographic NAD83. Verify with `ogrinfo`, because the downloaded archive and field spelling are authoritative.

Create the data directory, then crop to the Sudbury viewing window and convert to web-friendly GeoJSON (WGS 84 / longitude-latitude):

```bash
mkdir -p data
ogr2ogr -f GeoJSON data/bedrock-sudbury.geojson \
  /path/to/MRD126rev1/ShapeFiles/Geology/Geopoly.shp \
  -t_srs EPSG:4326 -spat -82.2 45.9 -79.8 47.2 -spat_srs EPSG:4326 \
  -select UNITNAME_P,ROCKTYPE_P,STRAT_P,SUPEREON_P,EON_P,ERA_P,PERIOD_P
```

The clip rectangle defines the map extent; it does not create or alter geology. GeoJSON is convenient for this first local test. Before expanding, reduce size with QGIS **Vector → Geometry Tools → Simplify**, use a tolerance justified by the 1:250,000 compilation scale, and compare the simplified output against the original. For broader coverage, serve vector tiles rather than one large GeoJSON file. Keep the original source archive out of the web root and retain its citation/metadata in your project notes.

## Run and test

Serve the folder over HTTP (browsers block `fetch()` from `file://`):

```bash
python -m http.server 8000
```

Open `http://localhost:8000`. For the current stage, verify:

- the Sudbury area fills the view and polygon outlines are visible;
- the rock type and age menus are populated from actual source values;
- changing a filter updates both the visible polygons and legend;
- clicking a polygon shows its source attributes and regional-scale explanation;
- the browser Network panel loads `data/bedrock-sudbury.geojson` successfully.

When a filter seems empty, first inspect the downloaded schema and distinct values in QGIS Attribute Table or with `ogrinfo`; do not guess field names or re-label unknown values.

## Publish with GitHub Pages

This repository includes `.github/workflows/deploy-pages.yml`. It publishes the static site whenever you push to `main`.

1. Create a **public** repository on GitHub, for example `ontario-geology-explorer`. Keep it empty when creating it (do not add a README or license there).
2. In this project folder, open Terminal or PowerShell and run:

   ```bash
   git init -b main
   git add index.html app.js styles.css README.md .gitignore .github
   git commit -m "Build first Ontario geology map stage"
   git remote add origin https://github.com/YOUR-USERNAME/ontario-geology-explorer.git
   git push -u origin main
   ```

   Replace `YOUR-USERNAME` and the repository name with yours. The data folder is intentionally not included. Do not force-add it until OGS has confirmed the public redistribution terms.
3. In the GitHub repository, open **Settings → Pages**. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Open the **Actions** tab and wait for “Deploy static site to GitHub Pages” to finish. The deployment job shows the live URL. It will usually be `https://YOUR-USERNAME.github.io/ontario-geology-explorer/`.
5. After any update, commit and push it to `main`; GitHub Actions deploys the new version automatically.

At this point the site itself will be live, but it will show “OGS bedrock layer not found” until `data/bedrock-sudbury.geojson` is prepared and included in the published site. The current `.gitignore` prevents accidentally committing it. Once you have written permission (or OGS confirms your exact use is allowed), remove the `data/` ignore rule, add the processed GeoJSON, and deploy again. For a first regional slice, keep the compressed GeoJSON small; if it becomes large, switch the data delivery to vector tiles rather than checking a large file into Git.

GitHub's documented Pages flow uses a workflow to upload a static artifact and deploy it; selecting **GitHub Actions** in Pages settings enables that publishing source. See [GitHub's Pages workflow instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Interview explanation

**Geology:** MRD126-REV1 is a province-wide, 1:250,000-scale digital compilation focused on Precambrian bedrock; it combines mapped geology and interpretation. Sudbury lies in the Canadian Shield and makes a useful bounded example. A unit polygon represents a generalized mapped rock unit, not a guarantee of outcrop or exact property-scale contacts.

**Code:** MapLibre GL JS renders the GeoJSON as a fill layer. Filters use the source attributes, and a categorical palette assigns a stable color to each visible unit. The legend is rebuilt from the filtered features; clicking a feature reads its properties into the inspector. The app is static, so GitHub Pages can host it once data licensing and repository size are addressed.

## Planned follow-on stages

- Stage 02: add southern Ontario surficial geology from MRD128-REV, keeping its mapped surficial units distinct from bedrock.
- Stage 03: add Ontario GeoHub elevation (for example PDEM or an appropriate regional DEM) and derive hillshade from the DEM.
- Stage 04: add GeoHub hydrography and the OGS geological lines/faults. Eskers, drumlins, and moraines are surficial landforms and should come from the surficial dataset's actual polygon/line themes and attributes, not be inferred from bedrock.
- Stage 05: document the source licenses, attribution, preprocessing command, data date, and scale/accuracy caveats in the site.
