import { useEffect, useState } from "react";
import {
  fetchTomorrowWeather,
  getCachedTomorrowWeather,
  type TomorrowWeather,
} from "../utils/weatherForecast";

type WeatherState = {
  key: string;
  weather: TomorrowWeather | null;
  settled: boolean;
};

export default function useTomorrowWeather(
  enabled: boolean,
  lat?: number | null,
  lng?: number | null,
): { weather: TomorrowWeather | null; loading: boolean } {
  const latKey =
    typeof lat === "number" && Number.isFinite(lat) ? lat.toFixed(2) : "default";
  const lngKey =
    typeof lng === "number" && Number.isFinite(lng) ? lng.toFixed(2) : "default";
  const requestKey = `${latKey}:${lngKey}`;

  const cached = enabled ? getCachedTomorrowWeather(lat, lng) : null;

  const [state, setState] = useState<WeatherState>(() => ({
    key: requestKey,
    weather: cached,
    settled: Boolean(cached),
  }));

  useEffect(() => {
    if (!enabled) return;
    if (getCachedTomorrowWeather(lat, lng)) return;

    let active = true;
    fetchTomorrowWeather(lat, lng)
      .then((data) => {
        if (!active) return;
        setState({ key: requestKey, weather: data, settled: true });
      })
      .catch(() => {
        if (!active) return;
        setState({ key: requestKey, weather: null, settled: true });
      });

    return () => {
      active = false;
    };
  }, [enabled, lat, lng, requestKey]);

  if (!enabled) {
    return { weather: null, loading: false };
  }

  if (cached) {
    return { weather: cached, loading: false };
  }

  const isCurrent = state.key === requestKey;
  return {
    weather: isCurrent ? state.weather : null,
    loading: !isCurrent || !state.settled,
  };
}
