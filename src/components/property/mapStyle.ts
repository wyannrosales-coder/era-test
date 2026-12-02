import type { StyleSpecification } from 'maplibre-gl';

const SOURCE = 'https://tiles.openfreemap.org/styles/positron';

/**
 * The site's palette on OpenFreeMap's Positron style: cream land, soft sage parks, a muted teal for water, warm
 * white roads and quiet brown labels, so the map belongs to the page instead of sitting on it as a grey tile.
 * Fetched once and recoloured by layer; if the fetch fails the plain style is used.
 */
const LAND = '#f3eee4';
const PAINT: Record<string, Record<string, string>> = {
  background: { 'background-color': LAND },
  park: { 'fill-color': '#dde6d0' },
  landcover_wood: { 'fill-color': '#d2dfc5' },
  landuse_residential: { 'fill-color': '#eee8db' },
  water: { 'fill-color': '#bcd5d1' },
  waterway: { 'line-color': '#b2ccc8' },
  building: { 'fill-color': '#e8dfd0', 'fill-outline-color': '#dbd0bd' },
  road_area_pier: { 'fill-color': LAND },
  road_pier: { 'line-color': LAND },
  highway_path: { 'line-color': '#e4d9c6' },
  highway_minor: { 'line-color': '#fffdf8' },
  highway_major_casing: { 'line-color': '#e2d8c5' },
  highway_major_inner: { 'line-color': '#ffffff' },
  highway_major_subtle: { 'line-color': 'rgba(255,255,255,0.7)' },
  highway_motorway_casing: { 'line-color': '#dccfb6' },
  highway_motorway_inner: { 'line-color': '#fff6e3' },
  highway_motorway_subtle: { 'line-color': 'rgba(255,246,227,0.6)' },
  highway_motorway_bridge_casing: { 'line-color': '#dccfb6' },
  highway_motorway_bridge_inner: { 'line-color': '#fff6e3' },
  tunnel_motorway_casing: { 'line-color': '#e2d8c5' },
  tunnel_motorway_inner: { 'line-color': '#f3ecde' },
  railway: { 'line-color': '#cfc4ae' },
  railway_dashline: { 'line-color': '#f8f3e8' },
  railway_transit: { 'line-color': '#cfc4ae' },
  railway_transit_dashline: { 'line-color': '#f8f3e8' },
  railway_service: { 'line-color': '#d8cfbb' },
  railway_service_dashline: { 'line-color': '#f8f3e8' },
  water_name_point_label: { 'text-color': '#4f857f' },
  water_name_line_label: { 'text-color': '#4f857f' },
  waterway_line_label: { 'text-color': '#7da39e' },
  'highway-name-path': { 'text-color': '#8c7f6c' },
  'highway-name-minor': { 'text-color': '#7a6d5a' },
  'highway-name-major': { 'text-color': '#6a5e4c' },
  label_other: { 'text-color': '#5c5143' },
  label_village: { 'text-color': '#4a4034' },
  label_town: { 'text-color': '#3d342a' },
  label_city: { 'text-color': '#2f2820' },
  label_city_capital: { 'text-color': '#2f2820' },
  label_state: { 'text-color': '#6a5e4c' },
};
const HALO = 'rgba(250,246,238,0.9)';

let cached: Promise<StyleSpecification> | null = null;

export function warmStyle(): Promise<StyleSpecification> {
  cached ??= fetch(SOURCE)
    .then((r) => {
      if (!r.ok) throw new Error(`style ${r.status}`);
      return r.json() as Promise<StyleSpecification>;
    })
    .then((style) => {
      style.layers.forEach((layer) => {
        const paint = (layer.paint ??= {}) as Record<string, unknown>;
        Object.assign(paint, PAINT[layer.id]);
        if (layer.type === 'symbol' && 'text-halo-color' in paint) paint['text-halo-color'] = HALO;
      });
      return style;
    })
    .catch((error) => {
      cached = null; // try again next time
      throw error;
    });
  return cached;
}
