import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CSV_PATH = path.resolve(__dirname, "../../ml-service/data/destinations.csv");

const CATEGORIES = ["beach", "city", "nature", "culture", "adventure", "luxury", "romantic", "party", "history"];
const INTERESTS = ["beach", "relaxation", "culture", "adventure", "food", "shopping", "history", "nightlife", "nature", "hiking", "diving", "skiing", "art", "technology", "wildlife", "photography", "romance"];
const TRIP_TYPES = ["solo", "couple", "family", "friends"];
// Region options for the "local area" filter.
const REGIONS = ["anywhere", "pakistan"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function parseCSV(text) {
  // Minimal CSV parser that respects double-quoted fields (no escaped quotes needed here).
  const lines = text.trim().split(/\r?\n/);
  const headers = splitCSVLine(lines[0]);
  return lines.slice(1).map((line) => {
    const cells = splitCSVLine(line);
    const row = {};
    headers.forEach((h, i) => (row[h] = cells[i]));
    return row;
  });
}

function splitCSVLine(line) {
  const out = [];
  let cur = "";
  let inQuotes = false;
  for (const ch of line) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function list(value) {
  if (!value) return [];
  const sep = value.includes(";") ? ";" : ",";
  return value.split(sep).map((s) => s.trim().toLowerCase()).filter(Boolean);
}

const DESTINATIONS = parseCSV(fs.readFileSync(CSV_PATH, "utf8")).map((r) => ({
  id: Number(r.id),
  name: r.name,
  country: r.country,
  continent: r.continent,
  cpd: Number(r.avg_cost_per_day),
  recommended_days: Number(r.recommended_days),
  months: list(r.best_months).map(Number),
  categories: list(r.categories),
  interests: list(r.interests),
  trips: list(r.trip_types),
  pop: Number(r.popularity),
  safety: Number(r.safety),
}));

function score(user, d) {
  const estTotal = d.cpd * user.days * user.travelers;
  let s = 0;
  if (user.budget >= estTotal) s += 0.3;
  else s += 0.3 * Math.max(0, user.budget / estTotal);
  if (d.months.includes(user.month)) s += 0.15;
  if (d.categories.includes(user.category)) s += 0.15;
  if (d.trips.includes(user.trip_type)) s += 0.1;
  if (user.interests.length) {
    const overlap = d.interests.filter((i) => user.interests.includes(i)).length;
    s += 0.2 * (overlap / user.interests.length);
  }
  s += 0.05 * (d.pop / 100);
  s += 0.05 * (d.safety / 100);
  return Math.min(s, 1);
}

function reason(user, d, estTotal) {
  const bits = [];
  bits.push(user.budget >= estTotal ? "fits your budget" : "is slightly above budget");
  if (d.months.includes(user.month)) bits.push(`great to visit in ${MONTHS[user.month - 1]}`);
  if (d.categories.includes(user.category)) bits.push(`strong for ${user.category} trips`);
  const shared = d.interests.filter((i) => user.interests.includes(i));
  if (shared.length) bits.push(`matches interests: ${shared.join(", ")}`);
  if (d.trips.includes(user.trip_type)) bits.push(`ideal for ${user.trip_type} travel`);
  return `${d.name} is recommended because it ${bits.join("; ")}.`;
}

/** Drop-in replacement for the Python ML service response shape. */
export function localPredict(payload) {
  const user = {
    budget: Number(payload.budget),
    trip_type: String(payload.trip_type).toLowerCase(),
    travelers: Number(payload.travelers) || 1,
    days: Number(payload.days),
    month: Number(payload.month),
    category: String(payload.category).toLowerCase(),
    interests: (payload.interests || []).map((i) => String(i).toLowerCase()),
    region: String(payload.region || "anywhere").toLowerCase(),
    search: String(payload.search || "").toLowerCase().trim(),
  };
  const topN = Number(payload.top_n) || 6;

  // "local area" filter: when Pakistan is selected, only show Pakistani places.
  let pool =
    user.region === "pakistan"
      ? DESTINATIONS.filter((d) => d.country.toLowerCase() === "pakistan")
      : DESTINATIONS;

  // Search filter: match by destination name or country.
  if (user.search) {
    pool = pool.filter(
      (d) =>
        d.name.toLowerCase().includes(user.search) ||
        d.country.toLowerCase().includes(user.search)
    );
  }

  const recs = pool.map((d) => {
    const estTotal = Math.round(d.cpd * user.days * user.travelers);
    return {
      id: d.id,
      name: d.name,
      country: d.country,
      continent: d.continent,
      suitability: Math.round(score(user, d) * 1000) / 10,
      estimated_cost: estTotal,
      estimated_cost_per_person: Math.round(d.cpd * user.days),
      avg_cost_per_day: d.cpd,
      recommended_days: d.recommended_days,
      best_months: d.months,
      attractions: d.interests,
      categories: d.categories,
      popularity: d.pop,
      safety: d.safety,
      within_budget: user.budget >= estTotal,
      reason: reason(user, d, estTotal),
    };
  }).sort((a, b) => b.suitability - a.suitability);

  const top = recs[0];
  if (!top) {
    return { model: "node_local", count: 0, recommendations: [], budget_breakdown: null };
  }
  const daily = top.avg_cost_per_day;
  return {
    model: "node_local",
    count: topN,
    recommendations: recs.slice(0, topN),
    budget_breakdown: {
      destination: top.name,
      days: user.days,
      travelers: user.travelers,
      per_day_total: Math.round(daily * user.travelers * 100) / 100,
      split: {
        accommodation: Math.round(daily * 0.4 * 100) / 100,
        food: Math.round(daily * 0.25 * 100) / 100,
        activities: Math.round(daily * 0.2 * 100) / 100,
        transport: Math.round(daily * 0.15 * 100) / 100,
      },
      total_estimate: top.estimated_cost,
      your_budget: user.budget,
      remaining: Math.round((user.budget - top.estimated_cost) * 100) / 100,
    },
  };
}

export const localOptions = () => ({
  categories: CATEGORIES,
  interests: INTERESTS,
  trip_types: TRIP_TYPES,
  regions: REGIONS,
  currency: "PKR",
  months: Array.from({ length: 12 }, (_, i) => i + 1),
});
