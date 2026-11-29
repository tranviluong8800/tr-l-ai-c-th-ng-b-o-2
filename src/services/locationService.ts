import { HourlyWeatherSlot, LocationInfo, WeatherForecastData } from "../types/assistant";
import { createSampleWeather } from "../data/defaultData";

export async function detectCurrentLocation(): Promise<LocationInfo> {
  const fallback: LocationInfo = {
    name: "Hồ Chí Minh",
    latitude: 10.8231,
    longitude: 106.6297,
  };

  if (typeof window === "undefined" || !("geolocation" in navigator)) {
    return fallback;
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          name: "Vị trí hiện tại",
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      },
      () => resolve(fallback),
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 300000 }
    );
  });
}

function mapWeatherCode(code: number): string {
  if (code === 0) return "Trời quang";
  if (code === 1 || code === 2) return "Ít mây";
  if (code === 3) return "Nhiều mây";
  if (code === 45 || code === 48) return "Có sương mù";
  if (code >= 51 && code <= 57) return "Mưa phùn";
  if (code >= 61 && code <= 67) return "Có mưa";
  if (code >= 71 && code <= 77) return "Mưa tuyết / băng";
  if (code >= 80 && code <= 82) return "Mưa rào";
  if (code >= 95) return "Giông bão";
  return "Thời tiết ổn định";
}

export async function fetchWeatherByCoordinates(
  locationName: string,
  latitude: number,
  longitude: number
): Promise<WeatherForecastData> {
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
      `&current=temperature_2m,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m` +
      `&hourly=temperature_2m,precipitation_probability,weather_code&timezone=auto&forecast_days=2`;

    const res = await fetch(url);
    if (!res.ok) {
      return createSampleWeather(locationName);
    }

    const data = await res.json();
    const now = Date.now();
    const times: string[] = data?.hourly?.time ?? [];
    const temps: number[] = data?.hourly?.temperature_2m ?? [];
    const rains: number[] = data?.hourly?.precipitation_probability ?? [];
    const codes: number[] = data?.hourly?.weather_code ?? [];

    const hourly: HourlyWeatherSlot[] = [];
    for (let i = 0; i < times.length && hourly.length < 6; i++) {
      const slotMs = new Date(times[i]).getTime();
      if (Number.isNaN(slotMs) || slotMs <= now) continue;
      const d = new Date(slotMs);
      const hh = String(d.getHours()).padStart(2, "0");
      const mm = String(d.getMinutes()).padStart(2, "0");
      hourly.push({
        isoTime: times[i],
        timeLabel: `${hh}:${mm}`,
        tempC: Math.round(temps[i] ?? data?.current?.temperature_2m ?? 30),
        rainChance: Math.round(rains[i] ?? data?.current?.precipitation_probability ?? 20),
        condition: mapWeatherCode(codes[i] ?? 1),
      });
    }

    const currentTemp = Math.round(data?.current?.temperature_2m ?? 31);
    const currentCode = Number(data?.current?.weather_code ?? 1);
    const currentRain = Math.round(
      data?.current?.precipitation_probability ?? hourly[0]?.rainChance ?? 20
    );

    const nowDate = new Date();
    const updatedAt = `${String(nowDate.getHours()).padStart(2, "0")}:${String(
      nowDate.getMinutes()
    ).padStart(2, "0")}`;

    return {
      locationName,
      updatedAt,
      current: {
        tempC: currentTemp,
        condition: mapWeatherCode(currentCode),
        humidity: Math.round(data?.current?.relative_humidity_2m ?? 72),
        windKmh: Math.round(data?.current?.wind_speed_10m ?? 10),
        rainChance: currentRain,
      },
      hourly: hourly.length > 0 ? hourly : createSampleWeather(locationName).hourly,
    };
  } catch {
    return createSampleWeather(locationName);
  }
}
