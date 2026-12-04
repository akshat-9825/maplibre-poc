export const TECHNOLOGY_COLORS = {
  nuclear: [168, 85, 247], // purple
  hydro: [56, 189, 248], // sky blue
  gas: [245, 158, 11], // amber
  hard_coal: [148, 163, 184], // slate
  wind: [16, 185, 129], // emerald
  solar: [250, 204, 21], // yellow
  oil: [244, 63, 94], // rose
  marine: [20, 184, 166], // teal
  waste: [236, 72, 153], // pink
  biomass: [132, 204, 22], // lime
  other: [251, 146, 60], // orange
};

const GRID_HUBS = [
  { name: "Paris Grid Hub", coordinates: [2.3522, 48.8566] },
  { name: "Lyon Grid Hub", coordinates: [4.8357, 45.764] },
  { name: "Marseille Grid Hub", coordinates: [5.3698, 43.2965] },
  { name: "Bordeaux Grid Hub", coordinates: [-0.5792, 44.8378] },
  { name: "Lille Grid Hub", coordinates: [3.0573, 50.6292] },
  { name: "Strasbourg Grid Hub", coordinates: [7.7521, 48.5734] },
  { name: "Nantes Grid Hub", coordinates: [-1.5536, 47.2184] },
  { name: "Toulouse Grid Hub", coordinates: [1.4442, 43.6047] },
];

function parseCsvLine(line) {
  const fields = [];
  let current = "";
  let inQuotes = false;

  for (const char of line) {
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      fields.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  fields.push(current.trim());
  return fields;
}

export function parsePlantsCsv(csvText) {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]);
  const idx = Object.fromEntries(headers.map((h, i) => [h, i]));

  const plants = [];
  for (let i = 1; i < lines.length; i++) {
    const row = parseCsvLine(lines[i]);
    if (row.length < headers.length) continue;

    const location = row[idx.location];
    if (!location) continue;
    const [lngStr, latStr] = location.split(",");
    const lng = Number(lngStr);
    const lat = Number(latStr);
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;

    const capacityMw = Number(row[idx.capacity_mw]) || 0;
    const units = Number(row[idx.units]) || 0;
    const technology = row[idx.technology] || "other";

    plants.push({
      id: row[idx.data_id],
      name: row[idx.common_name] || row[idx.name],
      technology,
      capacityMw,
      units,
      coordinates: [lng, lat],
    });
  }

  return plants;
}

function squaredDistance(a, b) {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  return dx * dx + dy * dy;
}

/**
 * Generates grid transmission arcs and animated trip paths from power plants
 * to their nearest major regional grid hub.
 */
export function buildGridFlows(plants) {
  const STEPS = 24;
  const flows = [];

  plants.forEach((plant, index) => {
    let nearestHub = GRID_HUBS[0];
    let bestDist = Number.POSITIVE_INFINITY;

    for (const hub of GRID_HUBS) {
      const d = squaredDistance(plant.coordinates, hub.coordinates);
      if (d < bestDist) {
        bestDist = d;
        nearestHub = hub;
      }
    }

    // Skip plants right on top of a hub
    if (bestDist < 0.02) return;

    const start = plant.coordinates;
    const end = nearestHub.coordinates;
    const distKm = Math.sqrt(bestDist) * 111;
    const maxAlt = Math.min(Math.max(distKm * 250, 12000), 90000);
    const offset = (index % 10) * 10;

    const path2d = [];
    const path3d = [];
    const timestamps = [];

    for (let s = 0; s <= STEPS; s++) {
      const t = s / STEPS;
      const lng = start[0] + (end[0] - start[0]) * t;
      const lat = start[1] + (end[1] - start[1]) * t;
      const alt = 4 * maxAlt * t * (1 - t);
      path2d.push([lng, lat]);
      path3d.push([lng, lat, alt]);
      timestamps.push(offset + t * 100);
    }

    flows.push({
      id: plant.id,
      name: plant.name,
      hubName: nearestHub.name,
      technology: plant.technology,
      capacityMw: plant.capacityMw,
      from: start,
      to: end,
      path2d,
      path3d,
      timestamps,
    });
  });

  return flows;
}
