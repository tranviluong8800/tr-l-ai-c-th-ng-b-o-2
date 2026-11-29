import { WeatherForecastData } from "../types/assistant";

export interface GpsPositionResult {
  granted: boolean;
  lat: number;
  lon: number;
  message: string;
}

const DEFAULT_HCMC_LAT = 10.8231;
const DEFAULT_HCMC_LON = 106.6297;

/**
 * Abstraction layer for GPS location and Hourly Weather Forecast API.
 * On native Android, replace with FusedLocationProviderClient + WorkManager.
 */
export const locationService = {
  async fetchHourlyWeather(
    lat = DEFAULT_HCMC_LAT,
    lon = DEFAULT_HCMC_LON
  ): Promise<WeatherForecastData | null> {
    try {
      const res = await fetch(`/api/weather/hourly?lat=${lat}&lon=${lon}`);
      if (res.ok) {
        return (await res.json()) as WeatherForecastData;
      }
    } catch {
      // ignore transient network errors
    }
    return null;
  },

  requestCurrentPosition(): Promise<GpsPositionResult> {
    return new Promise((resolve) => {
      if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
        resolve({
          granted: true,
          lat: DEFAULT_HCMC_LAT,
          lon: DEFAULT_HCMC_LON,
          message: "Trình duyệt không hỗ trợ GPS — đang dùng vị trí mặc định Hồ Chí Minh.",
        });
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            granted: true,
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            message: "Đã cập nhật vị trí GPS và dự báo thời tiết theo giờ.",
          });
        },
        () => {
          resolve({
            granted: false,
            lat: DEFAULT_HCMC_LAT,
            lon: DEFAULT_HCMC_LON,
            message: "Chưa cấp quyền GPS — đang hiển thị dự báo mẫu tại Hồ Chí Minh.",
          });
        },
        { enableHighAccuracy: false, timeout: 8000 }
      );
    });
  },
};
