export type WeatherCategory =
  | "thunderstorm"
  | "rain"
  | "hot"
  | "sunny"
  | "cloudy"
  | "fog";

export type TomorrowWeather = {
  dateKey: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  precipitationProbability: number | null;
  precipitationSum: number | null;
  uvIndexMax: number | null;
  category: WeatherCategory;
  conditionLabel: string;
  headline: string;
  advice: string;
};

type CachedWeatherEntry = {
  dateKey: string;
  latKey: string;
  lngKey: string;
  fetchedAt: number;
  weather: TomorrowWeather;
};

type OpenMeteoDailyResponse = {
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: Array<number | null>;
    precipitation_sum?: Array<number | null>;
    uv_index_max?: Array<number | null>;
  };
};

// Default koordinat RSUD Merauke bila koordinat lokasi belum termuat dari /me
const DEFAULT_LAT = -8.499112;
const DEFAULT_LNG = 140.404984;
const CACHE_STORAGE_KEY = "maro_tomorrow_weather_v3";
const CACHE_TTL_MS = 3 * 60 * 60 * 1000; // 3 jam
const FETCH_TIMEOUT_MS = 8000;

const THUNDERSTORM_CODES = new Set([95, 96, 99]);
const DRIZZLE_CODES = new Set([51, 53, 55, 56, 57]);
const LIGHT_RAIN_CODES = new Set([61, 80]);
const HEAVY_RAIN_CODES = new Set([65, 82]);
const RAIN_CODES = new Set([
  51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82,
]);
const FOG_CODES = new Set([45, 48]);
const CLEAR_CODES = new Set([0, 1]);

const memoryCache = new Map<string, CachedWeatherEntry>();
const inflightRequests = new Map<string, Promise<TomorrowWeather | null>>();

export function getTomorrowKey(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const bulan = String(d.getMonth() + 1).padStart(2, "0");
  const tanggal = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${bulan}-${tanggal}`;
}

function resolveCoords(lat?: number | null, lng?: number | null) {
  const validLat =
    typeof lat === "number" && Number.isFinite(lat) && lat !== 0
      ? lat
      : DEFAULT_LAT;
  const validLng =
    typeof lng === "number" && Number.isFinite(lng) && lng !== 0
      ? lng
      : DEFAULT_LNG;

  return {
    lat: validLat,
    lng: validLng,
    latKey: validLat.toFixed(2),
    lngKey: validLng.toFixed(2),
  };
}

function makeCacheKey(dateKey: string, latKey: string, lngKey: string): string {
  return `${dateKey}:${latKey}:${lngKey}`;
}

function isValidEntry(
  entry: CachedWeatherEntry | null | undefined,
  dateKey: string,
  latKey: string,
  lngKey: string,
): entry is CachedWeatherEntry {
  if (!entry) return false;
  if (
    entry.dateKey !== dateKey ||
    entry.latKey !== latKey ||
    entry.lngKey !== lngKey
  ) {
    return false;
  }
  return Date.now() - entry.fetchedAt < CACHE_TTL_MS;
}

export function classifyTomorrowWeather(input: {
  weatherCode: number;
  tempMax: number;
  precipitationProbability: number | null;
  precipitationSum: number | null;
  uvIndexMax: number | null;
}): {
  category: WeatherCategory;
  conditionLabel: string;
  headline: string;
  advice: string;
} {
  const {
    weatherCode,
    tempMax,
    precipitationProbability,
    precipitationSum,
    uvIndexMax,
  } = input;

  if (THUNDERSTORM_CODES.has(weatherCode)) {
    return {
      category: "thunderstorm",
      conditionLabel: "Hujan Petir",
      headline: "Ramalanku besok hujan petir loh.. 😟",
      advice:
        "Kamu jangan lupa bawa payung dan jas hujan yah, trus pake jaket biar gak dingin dan tetap hati-hati di jalan..",
    };
  }

  if (RAIN_CODES.has(weatherCode)) {
    const conditionLabel = DRIZZLE_CODES.has(weatherCode)
      ? "Gerimis"
      : HEAVY_RAIN_CODES.has(weatherCode)
        ? "Hujan Lebat"
        : LIGHT_RAIN_CODES.has(weatherCode)
          ? "Hujan Ringan"
          : "Hujan";

    const headline =
      conditionLabel === "Gerimis"
        ? "Ramalanku besok gerimis loh.. 😟"
        : conditionLabel === "Hujan Lebat"
          ? "Ramalanku besok hujan lebat loh.. 😟"
          : conditionLabel === "Hujan Ringan"
            ? "Ramalanku besok hujan ringan loh.. 😟"
            : "Ramalanku besok hujan loh.. 😟";

    const advice =
      conditionLabel === "Hujan Lebat"
        ? "Kamu jangan lupa bawa payung dan jas hujan yah, trus pake jaket biar gak dingin dan hati-hati di jalan.."
        : "Kamu jangan lupa bawa payung dan jas hujan yah, trus pake jaket biar gak dingin..";

    return {
      category: "rain",
      conditionLabel,
      headline,
      advice,
    };
  }

  if (
    (precipitationProbability !== null && precipitationProbability >= 60) ||
    (precipitationSum !== null && precipitationSum >= 2)
  ) {
    return {
      category: "rain",
      conditionLabel: "Berpotensi Hujan",
      headline: "Ramalanku besok kayaknya bakal hujan loh.. 😟",
      advice:
        "Kamu jangan lupa bawa payung dan jas hujan yah, trus pake jaket biar gak dingin..",
    };
  }

  if (FOG_CODES.has(weatherCode)) {
    return {
      category: "fog",
      conditionLabel: "Berkabut",
      headline: "Ramalanku besok agak berkabut loh.. 😟",
      advice:
        "Kamu hati-hati di jalan pas berangkat kerja yah, trus pake jaket biar gak kedinginan..",
    };
  }

  const isHot =
    tempMax >= 32 || (uvIndexMax !== null && uvIndexMax >= 7);

  if (isHot) {
    const conditionLabel =
      weatherCode === 0
        ? "Cerah Panas"
        : weatherCode === 1
          ? "Cerah Berawan & Panas"
          : "Cukup Panas";

    const headline =
      weatherCode === 0
        ? "Ramalanku besok cerah panas loh.. 😟"
        : "Ramalanku besok bakal panas loh.. 😟";

    return {
      category: "hot",
      conditionLabel,
      headline,
      advice:
        "Kamu jangan lupa pake dan bawa sunscreen yah, trus banyakin minum air biar gak dehidrasi..",
    };
  }

  if (CLEAR_CODES.has(weatherCode)) {
    const conditionLabel = weatherCode === 0 ? "Cerah" : "Cerah Berawan";
    return {
      category: "sunny",
      conditionLabel,
      headline:
        weatherCode === 0
          ? "Ramalanku besok cerah banget loh.. 😊"
          : "Ramalanku besok cerah berawan loh.. 😊",
      advice:
        "Kamu jangan lupa pake atau bawa sunscreen yah biar kulit tetap aman pas di luar..",
    };
  }

  if (precipitationProbability !== null && precipitationProbability >= 35) {
    return {
      category: "cloudy",
      conditionLabel: "Berawan",
      headline: "Ramalanku besok berawan, tapi kayaknya bisa hujan loh.. 😟",
      advice:
        "Jaga-jaga aja, kamu bawa payung atau jas hujan yah biar aman di jalan..",
    };
  }

  return {
    category: "cloudy",
    conditionLabel: "Berawan",
    headline: "Ramalanku besok berawan teduh loh.. 😊",
    advice:
      "Cuacanya enak buat aktivitas, tetap jaga kesehatan dan semangat buat besok yah..",
  };
}

export function getCachedTomorrowWeather(
  lat?: number | null,
  lng?: number | null,
): TomorrowWeather | null {
  const dateKey = getTomorrowKey();
  const { latKey, lngKey } = resolveCoords(lat, lng);
  const key = makeCacheKey(dateKey, latKey, lngKey);

  const inMem = memoryCache.get(key);
  if (isValidEntry(inMem, dateKey, latKey, lngKey)) {
    return inMem.weather;
  }

  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedWeatherEntry;
    if (isValidEntry(parsed, dateKey, latKey, lngKey)) {
      memoryCache.set(key, parsed);
      return parsed.weather;
    }
  } catch {
    // Abaikan storage yang tidak dapat dibaca
  }

  return null;
}

function writeCache(
  dateKey: string,
  latKey: string,
  lngKey: string,
  weather: TomorrowWeather,
): void {
  const entry: CachedWeatherEntry = {
    dateKey,
    latKey,
    lngKey,
    fetchedAt: Date.now(),
    weather,
  };
  const key = makeCacheKey(dateKey, latKey, lngKey);
  memoryCache.set(key, entry);
  try {
    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(entry));
  } catch {
    // Abaikan bila quota localStorage penuh
  }
}

export async function fetchTomorrowWeather(
  lat?: number | null,
  lng?: number | null,
): Promise<TomorrowWeather | null> {
  const cached = getCachedTomorrowWeather(lat, lng);
  if (cached) return cached;

  const dateKey = getTomorrowKey();
  const coords = resolveCoords(lat, lng);
  const cacheKey = makeCacheKey(dateKey, coords.latKey, coords.lngKey);

  const existing = inflightRequests.get(cacheKey);
  if (existing) return existing;

  const request = (async (): Promise<TomorrowWeather | null> => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const params = new URLSearchParams({
        latitude: String(coords.lat),
        longitude: String(coords.lng),
        daily:
          "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,uv_index_max",
        timezone: "auto",
        forecast_days: "3",
      });

      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?${params.toString()}`,
        { signal: controller.signal },
      );
      if (!response.ok) return null;

      const json = (await response.json()) as OpenMeteoDailyResponse;
      const daily = json.daily;
      const times = daily?.time;
      if (!daily || !times || times.length < 2) return null;

      const exactIdx = times.indexOf(dateKey);
      const idx = exactIdx >= 0 ? exactIdx : 1;

      const weatherCode = daily.weather_code?.[idx];
      const tempMax = daily.temperature_2m_max?.[idx];
      const tempMin = daily.temperature_2m_min?.[idx];

      if (
        typeof weatherCode !== "number" ||
        typeof tempMax !== "number" ||
        typeof tempMin !== "number"
      ) {
        return null;
      }

      const rawProb = daily.precipitation_probability_max?.[idx];
      const rawSum = daily.precipitation_sum?.[idx];
      const rawUv = daily.uv_index_max?.[idx];

      const precipitationProbability =
        typeof rawProb === "number" && Number.isFinite(rawProb)
          ? rawProb
          : null;
      const precipitationSum =
        typeof rawSum === "number" && Number.isFinite(rawSum) ? rawSum : null;
      const uvIndexMax =
        typeof rawUv === "number" && Number.isFinite(rawUv) ? rawUv : null;

      const classified = classifyTomorrowWeather({
        weatherCode,
        tempMax,
        precipitationProbability,
        precipitationSum,
        uvIndexMax,
      });

      const weather: TomorrowWeather = {
        dateKey: times[idx] ?? dateKey,
        weatherCode,
        tempMax,
        tempMin,
        precipitationProbability,
        precipitationSum,
        uvIndexMax,
        ...classified,
      };

      writeCache(dateKey, coords.latKey, coords.lngKey, weather);
      return weather;
    } catch {
      return null;
    } finally {
      window.clearTimeout(timer);
      inflightRequests.delete(cacheKey);
    }
  })();

  inflightRequests.set(cacheKey, request);
  return request;
}
