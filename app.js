const REGION = { center: [-81.0, 46.5], zoom: 7.2, bounds: [[-82.2,45.9],[-79.8,47.2]] };
const DATA_URL = "data/bedrock-sudbury.geojson";
const FIELD = { rock: "ROCKTYPE_P", age: "ERA_P", unit: "UNITNAME_P", strat: "STRAT_P", source: "DATA_SOURCE" };

const map = new maplibregl.Map({
  container: "map",
  style: { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": "#e9ece5" } }] },
  center: REGION.center,
  zoom: REGION.zoom,
  maxBounds: REGION.bounds
});
map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");

const rockFilter = document.querySelector("#rock-filter");
const ageFilter = document.querySelector("#age-filter");
const unitFilter = document.querySelector("#unit-filter");
const legend = document.querySelector("#legend");
const count = document.querySelector("#unit-count");
const details = document.querySelector("#details");
let features = [];

// Categorical palette selected for contrast and color-vision accessibility.
const palette = ["#0072B2", "#E69F00", "#009E73", "#CC79A7", "#D55E00", "#56B4E9", "#8C6BB1", "#6B8E23", "#A64B00", "#4C78A8"];
const colorByUnit = new Map();
const unitName = f => f.properties[FIELD.unit] || f.properties.UNITNAME || f.properties.ROCKTYPE_P || "Unclassified unit";
const val = (f, key) => String(f.properties[key] ?? "Unknown").trim();
const unique = (key) => [...new Set(features.map(f => val(f, key)).filter(v => v && v !== "Unknown"))].sort((a,b)=>a.localeCompare(b));

function fillSelect(select, values, label) {
  const previous = select.value;
  select.replaceChildren(new Option(`All ${label}`, "all"));
  for (const value of values) select.add(new Option(value, value));
  if (values.includes(previous)) select.value = previous;
}
function visibleFeatures() {
  return features.filter(f => (rockFilter.value === "all" || val(f, FIELD.rock) === rockFilter.value)
    && (ageFilter.value === "all" || val(f, FIELD.age) === ageFilter.value)
    && (unitFilter.value === "all" || unitName(f) === unitFilter.value));
}
function updateMapAndLegend() {
  const shown = visibleFeatures();
  const shownUnits = [...new Set(shown.map(unitName))].sort((a,b)=>a.localeCompare(b));
  count.textContent = `${shown.length.toLocaleString()} polygons`;
  legend.replaceChildren();
  if (!shownUnits.length) legend.innerHTML = '<div class="empty-state">No units match these filters.</div>';
  shownUnits.forEach((name, i) => {
    if (!colorByUnit.has(name)) colorByUnit.set(name, palette[colorByUnit.size % palette.length]);
    const item = document.createElement("div"); item.className = "legend-item";
    const swatch = document.createElement("span"); swatch.className = "swatch"; swatch.style.backgroundColor = colorByUnit.get(name);
    const label = document.createElement("span"); label.textContent = name;
    item.append(swatch,label); legend.append(item);
  });
  const colors = ["match", ["get", "_map_unit"]];
  shownUnits.forEach(name => colors.push(name, colorByUnit.get(name)));
  colors.push("#d0d2cc");
  if (map.getLayer("bedrock-fill")) map.setPaintProperty("bedrock-fill", "fill-color", colors);
  if (map.getSource("bedrock")) map.getSource("bedrock").setData({ type:"FeatureCollection", features:shown });
  fillSelect(unitFilter, [...new Set(features.map(unitName))].sort((a,b)=>a.localeCompare(b)), "units");
}
function explain(p) {
  const rock = p[FIELD.rock] || "The source does not specify a primary rock type.";
  const age = p[FIELD.age] || p.PERIOD_P || "The source does not specify an age in this field.";
  return `This mapped polygon is classified by OGS as “${rock}” and assigned to ${age}. The classification summarizes the mapped bedrock unit; it is a regional compilation, not a site-scale field observation.`;
}
function showDetails(p) {
  details.innerHTML = `<p class="eyebrow">MAP INSPECTOR</p><h3>${escapeHtml(unitName({properties:p}))}</h3><dl class="detail-grid">
    <dt>Rock type</dt><dd>${escapeHtml(p[FIELD.rock] || "Not populated")}</dd>
    <dt>Age</dt><dd>${escapeHtml(p[FIELD.age] || p.PERIOD_P || "Not populated")}</dd>
    <dt>Unit</dt><dd>${escapeHtml(p[FIELD.unit] || "Not populated")}</dd>
    <dt>Stratigraphy</dt><dd>${escapeHtml(p[FIELD.strat] || "Not populated")}</dd>
    <dt>Data source</dt><dd>Ontario Geological Survey, MRD126-REV1 (2011)</dd>
  </dl><p style="margin-top:10px">${escapeHtml(explain(p))}</p>`;
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c])); }

map.on("load", async () => {
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`${DATA_URL} returned ${response.status}`);
    const data = await response.json();
    features = data.features.map(f => ({ ...f, properties: { ...f.properties, _map_unit: unitName(f) } }));
    fillSelect(rockFilter, unique(FIELD.rock), "rock types");
    fillSelect(ageFilter, unique(FIELD.age), "ages");
    map.addSource("bedrock", { type:"geojson", data:{ type:"FeatureCollection", features } });
    map.addLayer({ id:"bedrock-fill", type:"fill", source:"bedrock", paint:{ "fill-color":"#0072B2", "fill-opacity":0.76, "fill-outline-color":"#26382e" } });
    map.addLayer({ id:"bedrock-outline", type:"line", source:"bedrock", paint:{ "line-color":"#24382e", "line-width":0.45, "line-opacity":0.7 } });
    map.on("click", "bedrock-fill", e => { if (e.features?.[0]) showDetails(e.features[0].properties); });
    map.on("mouseenter", "bedrock-fill", () => map.getCanvas().style.cursor = "pointer");
    map.on("mouseleave", "bedrock-fill", () => map.getCanvas().style.cursor = "");
    [rockFilter,ageFilter,unitFilter].forEach(el => el.addEventListener("change", updateMapAndLegend));
    document.querySelector("#reset-filters").addEventListener("click", () => { rockFilter.value=ageFilter.value=unitFilter.value="all"; updateMapAndLegend(); });
    map.fitBounds(REGION.bounds, { padding:30, duration:0 });
    updateMapAndLegend();
  } catch (error) {
    console.error(error);
    count.textContent = "Data not installed";
    legend.innerHTML = '<div class="empty-state">Add the processed OGS GeoJSON using the steps in README.md. No demonstration shapes are used.</div>';
    details.innerHTML = '<p class="eyebrow">DATA NEEDED</p><h3>OGS bedrock layer not found</h3><p>Prepare the MRD126-REV1 Geopoly layer for the Sudbury view, then save it as <code>data/bedrock-sudbury.geojson</code>. See README.md.</p>';
  }
});
