const REGION = { center: [-81.0, 46.5], zoom: 7.2, bounds: [[-82.2,45.9],[-79.8,47.2]] };
const OGS_LAYER = "https://ws.lioservices.lrc.gov.on.ca/arcgis1071a/rest/services/GeologyOntario/GeologyOntario_Map/MapServer/57";
const FIELDS = ["OBJECTID","TYPE_P","UNITNAME_P","ROCKTYPE_P","STRAT_P","SUPEREON_P","EON_P","ERA_P","PERIOD_P","PROVINCE_P"];

const map = new maplibregl.Map({
  container: "map",
  style: {
    version: 8,
    sources: {
      osm: {
        type: "raster",
        tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
        tileSize: 256,
        attribution: "© OpenStreetMap contributors"
      }
    },
    layers: [
      { id: "background", type: "background", paint: { "background-color": "#e9ece5" } },
      { id: "osm-base", type: "raster", source: "osm" }
    ]
  },
  center: REGION.center,
  zoom: REGION.zoom,
  maxBounds: REGION.bounds
});
map.addControl(new maplibregl.NavigationControl(), "top-right");

const rockFilter = document.querySelector("#rock-filter");
const ageFilter = document.querySelector("#age-filter");
const unitFilter = document.querySelector("#unit-filter");
const legend = document.querySelector("#legend");
const count = document.querySelector("#unit-count");
const details = document.querySelector("#details");
let features = [];
const colorPalette = ["#0072B2", "#E69F00", "#009E73", "#CC79A7", "#D55E00", "#56B4E9", "#8C6BB1", "#6B8E23", "#A64B00", "#4C78A8"];
const colorByUnit = new Map();
const unitName = f => f.properties.UNITNAME_P || f.properties.ROCKTYPE_P || "Unclassified unit";
const value = (f, field) => String(f.properties[field] ?? "Unknown").trim();

function escapeHtml(input) {
  return String(input).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "\"":"&quot;", "'":"&#39;" }[char]));
}

function fillSelect(select, values, label) {
  const previous = select.value;
  select.replaceChildren(new Option(`All ${label}`, "all"));
  values.forEach(item => select.add(new Option(item, item)));
  if (values.includes(previous)) select.value = previous;
}

function visibleFeatures() {
  return features.filter(feature =>
    (rockFilter.value === "all" || value(feature, "ROCKTYPE_P") === rockFilter.value) &&
    (ageFilter.value === "all" || value(feature, "ERA_P") === ageFilter.value) &&
    (unitFilter.value === "all" || unitName(feature) === unitFilter.value)
  );
}

function updateMapAndLegend() {
  const shown = visibleFeatures();
  const shownUnits = [...new Set(shown.map(unitName))].sort((a,b) => a.localeCompare(b));
  count.textContent = `${shown.length.toLocaleString()} mapped polygons`;
  legend.replaceChildren();

  if (!shownUnits.length) {
    legend.innerHTML = '<div class="empty-state">No units match these filters.</div>';
  }

  shownUnits.forEach(name => {
    if (!colorByUnit.has(name)) colorByUnit.set(name, colorPalette[colorByUnit.size % colorPalette.length]);
    const item = document.createElement("div");
    item.className = "legend-item";
    const swatch = document.createElement("span");
    swatch.className = "swatch";
    swatch.style.backgroundColor = colorByUnit.get(name);
    const label = document.createElement("span");
    label.textContent = name;
    item.append(swatch, label);
    legend.append(item);
  });

  const colorExpression = ["match", ["get", "_map_unit"]];
  shownUnits.forEach(name => colorExpression.push(name, colorByUnit.get(name)));
  colorExpression.push("#d0d2cc");
  if (map.getLayer("bedrock-fill")) map.setPaintProperty("bedrock-fill", "fill-color", colorExpression);
  if (map.getSource("bedrock")) map.getSource("bedrock").setData({ type: "FeatureCollection", features: shown });

  fillSelect(unitFilter, [...new Set(features.map(unitName))].sort((a,b) => a.localeCompare(b)), "units");
}

function showDetails(properties) {
  const displayUnit = properties.UNITNAME_P || properties.ROCKTYPE_P || "Bedrock unit";
  const age = properties.ERA_P || properties.PERIOD_P || "Not populated";
  const explanation = `OGS classifies this regional polygon as ${properties.ROCKTYPE_P || "a bedrock unit"}. Its mapped age is ${age}. The polygon summarizes a regional compilation; it is not a site-scale field observation.`;
  details.innerHTML = `<p class="eyebrow">MAP INSPECTOR</p>
    <h3>${escapeHtml(displayUnit)}</h3>
