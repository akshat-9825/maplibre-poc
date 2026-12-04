export const TECHNOLOGY_COLORS = {
  nuclear: [168, 85, 247], // purple
  hydro: [56, 189, 248], // sky blue
  gas: [245, 158, 11], // amber
  hard_coal: [148, 163, 184], // slate
  wind: [16, 185, 129], // emerald
  solar: [250, 204, 21], // yellow
  oil: [244, 63, 94], // rose
  marine: [20, 184, 166], // teal
  other: [251, 146, 60], // orange
};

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
