/**
 * BreatheWise — Frontend Air Quality API Client
 *
 * Communicates with the backend proxy (/api/aqi/*) to fetch real
 * air-quality data. Never contacts external APIs directly (the
 * backend holds all credentials).
 *
 * When the backend is unreachable the client returns a clear
 * error so the app can fall back to demonstration mode.
 */

const SERVER_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || '';
const API_BASE = `${SERVER_URL}/api/aqi`;

// Render free instances can take a while to wake up, so allow a generous timeout.
const REQUEST_TIMEOUT_MS = 45000;

async function fetchJson(url, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetch air quality for a city name (primarily CPCB, with OpenAQ fallback).
 *
 * @param {string} city – City name, e.g. "Delhi"
 * @param {Object} [opts]
 * @param {string} [opts.state] – Optional state, to tell apart same-named cities
 * @param {number} [opts.lat] – Optional latitude for OpenAQ fallback
 * @param {number} [opts.lon] – Optional longitude for OpenAQ fallback
 * @returns {Promise<Object>}
 */
export async function fetchAqiForCity(city, opts = {}) {
  try {
    const params = new URLSearchParams({ city });
    if (opts.state) params.set('state', opts.state);
    if (opts.lat) params.set('lat', opts.lat);
    if (opts.lon) params.set('lon', opts.lon);

    const response = await fetchJson(`${API_BASE}/city?${params.toString()}`);

    if (!response.ok) {
      return { error: `Backend returned HTTP ${response.status}`, dataType: 'unavailable' };
    }

    return await response.json();
  } catch (err) {
    return {
      error: `Backend unreachable: ${err.message}`,
      dataType: 'unavailable',
      message: 'The backend server is not running. Using demonstration mode.'
    };
  }
}

/**
 * Fetch air quality for coordinates (uses OpenAQ nearby-station search).
 *
 * @param {number} lat
 * @param {number} lon
 * @returns {Promise<Object>}
 */
export async function fetchAqiNearby(lat, lon) {
  try {
    const response = await fetchJson(`${API_BASE}/nearby?lat=${lat}&lon=${lon}`);

    if (!response.ok) {
      return { error: `Backend returned HTTP ${response.status}`, dataType: 'unavailable' };
    }

    return await response.json();
  } catch (err) {
    return { error: `Backend unreachable: ${err.message}`, dataType: 'unavailable' };
  }
}

let cityListCache = null; // { at, data }
const CITY_LIST_TTL_MS = 10 * 60 * 1000;

/**
 * Fetch every Indian city that has CPCB monitoring stations, with live AQI.
 * Cached in memory for 10 minutes so reopening the picker is instant.
 *
 * @returns {Promise<{ cities: Array, fetchedAt?: string, error?: string }>}
 */
export async function fetchCityList() {
  if (cityListCache && Date.now() - cityListCache.at < CITY_LIST_TTL_MS) {
    return cityListCache.data;
  }
  try {
    const response = await fetchJson(`${API_BASE}/cities`);
    if (!response.ok) {
      // The backend explains why in its JSON body (e.g. data.gov.in HTTP 403 or a timeout)
      let detail = '';
      try {
        const body = await response.json();
        if (body && body.error) detail = `: ${body.error}`;
      } catch { /* body was not JSON, e.g. a gateway error page */ }
      return { cities: [], error: `Backend returned HTTP ${response.status}${detail}` };
    }
    const json = await response.json();
    if (!Array.isArray(json.cities)) {
      return { cities: [], error: json.error || 'Unexpected response from backend' };
    }
    // While the server is still filling its station cache the list is partial: do not cache it
    if (!(json.snapshot && json.snapshot.warming)) cityListCache = { at: Date.now(), data: json };
    return json;
  } catch (err) {
    return {
      cities: [],
      error: err.name === 'AbortError' ? 'Backend took too long to respond' : `Backend unreachable: ${err.message}`
    };
  }
}

/**
 * Check which providers are configured on the backend.
 *
 * @returns {Promise<Object>}
 */
export async function fetchProviderStatus() {
  try {
    const response = await fetch(`${API_BASE}/providers`, {
      headers: { 'Accept': 'application/json' }
    });

    if (!response.ok) return { error: 'Backend unavailable' };
    return await response.json();
  } catch {
    return { error: 'Backend unreachable' };
  }
}

/**
 * Check backend health.
 *
 * @returns {Promise<Object>}
 */
export async function checkBackendHealth() {
  try {
    const response = await fetchJson(`${SERVER_URL}/api/health`, 15000);
    if (!response.ok) return { status: 'error', reachable: false };
    const data = await response.json();
    return { ...data, reachable: true };
  } catch {
    return { status: 'offline', reachable: false };
  }
}

/**
 * Select the best station from an API response for use in the dashboard.
 * Prefers: closest station with the most pollutants measured.
 *
 * @param {Object} apiResponse – Response from fetchAqiForCity or fetchAqiNearby
 * @returns {Object|null} – A single normalised station object, or null
 */
export function pickBestStation(apiResponse) {
  if (!apiResponse || apiResponse.dataType === 'unavailable' || !apiResponse.stations) {
    return null;
  }

  // Filter stations with usable freshness
  const stations = apiResponse.stations.filter(
    s => s.freshness && s.freshness.status !== 'unavailable'
  );

  if (stations.length === 0) return null;

  // City-level selection (no user coordinates): use the city-average entry when it has an AQI
  const hasDistance = stations.some(s => s.distanceKm !== null && s.distanceKm !== undefined);
  if (!hasDistance) {
    const aggregate = stations.find(s => s.isCityAggregate && s.aqi !== null && s.aqi !== undefined);
    if (aggregate) return aggregate;
  }

  // Prefer stations that actually have an overall AQI (a nearer station without one is skipped)
  const withAqi = stations.filter(s => s.aqi !== null && s.aqi !== undefined);
  const pool = withAqi.length > 0 ? withAqi : stations;

  // Sort by priority:
  // 1. Shortest known distance (stations without distance are placed after those with distance)
  // 2. AQI availability (prefer stations with a computed AQI)
  // 3. Pollutant count (more pollutants measured is better)
  // 4. Freshness (lower ageMinutes is fresher)
  pool.sort((a, b) => {
    const aHasDist = a.distanceKm !== null && a.distanceKm !== undefined;
    const bHasDist = b.distanceKm !== null && b.distanceKm !== undefined;
    if (aHasDist && !bHasDist) return -1;
    if (!aHasDist && bHasDist) return 1;
    if (aHasDist && bHasDist && a.distanceKm !== b.distanceKm) {
      return a.distanceKm - b.distanceKm;
    }

    // AQI availability
    if (a.aqi !== null && b.aqi === null) return -1;
    if (a.aqi === null && b.aqi !== null) return 1;

    // Pollutant coverage
    const countDiff = (b.pollutantCount || 0) - (a.pollutantCount || 0);
    if (countDiff !== 0) return countDiff;

    // Freshness
    return (a.freshness?.ageMinutes ?? 999) - (b.freshness?.ageMinutes ?? 999);
  });

  return pool[0];
}

/**
 * Convert a live station object into the shape that existing
 * BreatheWise components (Dashboard, DailyRoutine, etc.) expect.
 *
 * This bridges the new normalised format with the old `currentCity`
 * object structure used throughout the app.
 *
 * @param {Object} station – From pickBestStation()
 * @param {Object} baseCity – The demo city object for city metadata
 * @returns {Object} – City-shaped object compatible with existing components
 */
export function stationToCityFormat(station, baseCity) {
  if (!station) return null;

  return {
    ...baseCity,
    id: baseCity?.id || 'live',
    name: baseCity?.name || station.city || station.station,

    // Real data fields
    aqi:  station.aqi,                              // may be null
    pm25: station.pollutants?.pm25 ?? null,
    pm10: station.pollutants?.pm10 ?? null,
    no2:  station.pollutants?.no2  ?? null,
    o3:   station.pollutants?.o3   ?? null,
    so2:  station.pollutants?.so2  ?? null,
    co:   station.pollutants?.co   ?? null,
    nh3:  station.pollutants?.nh3  ?? null,

    // Units
    pollutantUnits: station.pollutantUnits || {},

    // Weather: only keep baseCity weather if baseCity is not a synthetic geo station
    temp: (baseCity && baseCity.temp !== undefined && !baseCity.id?.startsWith('geo-'))
      ? baseCity.temp
      : (station.temp ?? null),
    humidity: (baseCity && baseCity.humidity !== undefined && !baseCity.id?.startsWith('geo-'))
      ? baseCity.humidity
      : (station.humidity ?? null),

    // Metadata
    primaryPollutant: station.dominantPollutant
      ? station.dominantPollutant.toUpperCase().replace('PM25', 'PM2.5')
      : baseCity?.primaryPollutant || 'PM2.5',
    lastUpdated: station.freshness?.label || 'Unknown',
    dataSource:  station.provider || 'Live Data',
    dataType:    station.dataType || 'live_measurement',

    // Live data flags (used by components to show/hide banners)
    isLiveData:          true,
    liveStation:         station.station,
    liveStationCoords:   station.coordinates,
    liveDistanceKm:      station.distanceKm,
    liveFreshness:       station.freshness,
    liveAqiLabel:        station.aqiLabel,
    liveAttribution:     station.attribution,
    liveIsCpcb:          station.isCpcbSource,
    liveMeasurementTime: station.measurementTimestamp,
    liveSubIndices:      station.subIndices || null,
    livePollutantCount:  station.pollutantCount,
    averagingPeriodNote: station.averagingPeriodNote || null
  };
}

function parseOpenMeteoResponse(json) {
  const now = json?.current?.time;
  const hourPrefix = typeof now === 'string' ? now.slice(0, 13) : null;
  const hourIndex = Array.isArray(json?.hourly?.time) && hourPrefix
    ? json.hourly.time.findIndex((t) => typeof t === 'string' && t.startsWith(hourPrefix))
    : -1;
  return {
    provider: 'Open-Meteo',
    temperature: json?.current?.temperature_2m ?? null,
    humidity: json?.current?.relative_humidity_2m ?? null,
    windSpeed: json?.current?.wind_speed_10m ?? null,
    windDirection: json?.current?.wind_direction_10m ?? null,
    boundaryLayerHeight: hourIndex >= 0 ? (json.hourly.boundary_layer_height?.[hourIndex] ?? null) : null,
    visibility: hourIndex >= 0 ? (json.hourly.visibility?.[hourIndex] ?? null) : null,
    observedAt: now || null
  };
}

export async function fetchWeather(lat, lon) {
  const numLat = Number(lat);
  const numLon = Number(lon);
  if (!Number.isFinite(numLat) || !Number.isFinite(numLon)) return null;

  // 1. Try backend proxy first
  try {
    const response = await fetchJson(`${API_BASE}/weather?lat=${encodeURIComponent(numLat)}&lon=${encodeURIComponent(numLon)}`, 8000);
    if (response.ok) {
      const data = await response.json();
      if (data && data.temperature !== undefined) return data;
    }
  } catch { /* fall through to direct Open-Meteo fallback */ }

  // 2. Direct keyless Open-Meteo fallback (CORS-enabled, avoids shared backend IP rate limits)
  try {
    const params = new URLSearchParams({
      latitude: String(numLat),
      longitude: String(numLon),
      current: 'temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m',
      hourly: 'boundary_layer_height,visibility',
      forecast_days: '1',
      timezone: 'auto'
    });
    const directRes = await fetchJson(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, 10000);
    if (!directRes.ok) return null;
    const json = await directRes.json();
    return parseOpenMeteoResponse(json);
  } catch { return null; }
}
