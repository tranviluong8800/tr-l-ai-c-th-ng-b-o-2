import { WeatherForecastData } from "../types/assistant";
import { createSampleWeather } from "../data/defaultData";
import { classifyWeatherCondition } from "../utils/weatherSpeech";

export interface DetectedLocation {
  name: string;
  latitude: number;
  longitude: number;
  source: "gps" | "fallback";
}

export async function detectCurrentLocation(
  fallbackName = "Hồ Chí Minh",
  fallbackLat = 10.8231,
  fallbackLon = 106.6297
): Promise<DetectedLocation> {
  if (typeof navigator !== "undefined" && "geolocation" in navigator) {
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 7000,
          maximumAge: 60000,
        });
      });

      const lat = Number(pos.coords.latitude.toFixed(4));
      const lon = Number(pos.coords.longitude.toFixed(4));
      let placeName = `Vị trí hiện tại (${lat}, ${lon})`;

      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=12&addressdetails=1`,
          { headers: { Accept: "application/json" } }
        );
        if (res.ok) {
          const data = await res.json();
          const addr = data?.address ?? {};
          placeName =
            addr.city ||
            addr.town ||
            addr.county ||
            addr.state ||
            placeName;
        }
      } catch {
        // Giữ tên tọa độ nếu reverse geocode lỗi mạng
      }

      return {
        name: placeName,
        latitude: lat,
        
