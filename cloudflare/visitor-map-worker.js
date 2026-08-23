const STATS_KEY = "visitor-stats-v1";
const MAX_LOCATIONS = 200;
const ALLOWED_ORIGINS = new Set([
  "https://yuxiangzhang-bit.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000",
]);

function corsHeaders(origin) {
  if (!ALLOWED_ORIGINS.has(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
  };
}

function json(data, origin) {
  return new Response(JSON.stringify(data), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(origin),
    },
  });
}

async function recordVisit(kv, cf = {}) {
  const stored = await kv.get(STATS_KEY, "json");
  const stats = stored && typeof stored === "object"
    ? stored
    : { pageviews: 0, locations: {}, updated: null };

  stats.pageviews = Number(stats.pageviews || 0) + 1;
  stats.locations ||= {};

  const country = String(cf.country || "Unknown").slice(0, 64);
  const city = String(cf.city || country).slice(0, 96);
  const latitude = Number(cf.latitude);
  const longitude = Number(cf.longitude);

  if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
    const key = `${country}|${city}|${latitude.toFixed(2)}|${longitude.toFixed(2)}`;
    const location = stats.locations[key] || { country, city, latitude, longitude, count: 0 };
    location.count = Number(location.count || 0) + 1;
    stats.locations[key] = location;
  }

  const trimmed = Object.entries(stats.locations)
    .sort(([, a], [, b]) => Number(b.count || 0) - Number(a.count || 0))
    .slice(0, MAX_LOCATIONS);
  stats.locations = Object.fromEntries(trimmed);
  stats.updated = new Date().toISOString();
  await kv.put(STATS_KEY, JSON.stringify(stats));
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (url.pathname === "/track") {
      if (request.method !== "POST" || !ALLOWED_ORIGINS.has(origin)) {
        return new Response("Forbidden", { status: 403, headers: corsHeaders(origin) });
      }
      ctx.waitUntil(recordVisit(env.VISITORS, request.cf));
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (url.pathname === "/stats") {
      if (!ALLOWED_ORIGINS.has(origin)) {
        return new Response("Forbidden", { status: 403 });
      }
      const stored = await env.VISITORS.get(STATS_KEY, "json");
      const stats = stored && typeof stored === "object" ? stored : { pageviews: 0, locations: {}, updated: null };
      return json({
        pageviews: Number(stats.pageviews || 0),
        locations: Object.values(stats.locations || {}),
        updated: stats.updated,
      }, origin);
    }

    return json({ service: "Yuxiang Zhang visitor statistics", status: "ok" }, origin);
  },
};
