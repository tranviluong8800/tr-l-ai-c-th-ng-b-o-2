import { AssistantSettings, WeatherForecastData } from "../types/assistant";

export interface WeatherAlertEvaluation {
  shouldAlert: boolean;
  message: string;
}

export function evaluateWeatherAlert(
  weather: WeatherForecastData,
  mode: AssistantSettings["weatherAlertMode"]
): WeatherAlertEvaluation {
  if (mode === "off") {
    return { shouldAlert: false, message: "" };
  }

  const nextSlot = weather.hourly[0];
  if (!nextSlot) {
    return { shouldAlert: false, message: "" };
  }

  const condLower = nextSlot.condition.toLowerCase();
  const hasRainWord =
    condLower.includes("mưa") ||
    condLower.includes("giông") ||
    condLower.includes("dông");

  if (mode === "rain_only") {
    if (nextSlot.rainChance >= 50 || hasRainWord) {
      return {
        shouldAlert: true,
        message: `Cảnh báo 1 giờ tới tại ${weather.locationName}: khả năng mưa ${nextSlot.rainChance}%, ${nextSlot.condition}, nhiệt độ ${nextSlot.tempC} độ.`,
      };
    }
    return { shouldAlert: false, message: "" };
  }

  if (mode === "always") {
    return {
      shouldAlert: true,
      message: `Dự báo 1 giờ tới lúc ${nextSlot.timeLabel} tại ${weather.locationName}: ${nextSlot.condition}, ${nextSlot.tempC} độ, xác suất mưa ${nextSlot.rainChance}%.`,
    };
  }

  // Chế độ "smart"
  if (hasRainWord || nextSlot.rainChance >= 55) {
    return {
      shouldAlert: true,
      message: `Cảnh báo thời tiết 1 giờ tới tại ${weather.locationName}: ${nextSlot.condition}, khả năng mưa ${nextSlot.rainChance}%, nhiệt độ ${nextSlot.tempC} độ. Anh nhớ mang áo mưa nhé.`,
    };
  }

  if (nextSlot.tempC >= 35 || weather.current.tempC >= 35) {
    return {
      shouldAlert: true,
      message: `Cảnh báo nắng nóng 1 giờ tới tại ${weather.locationName}: nhiệt độ khoảng ${nextSlot.tempC} độ, trời ${nextSlot.condition}.`,
    };
  }

  return { shouldAlert: false, message: "" };
}

export function buildWeatherSpeech(
  weather: WeatherForecastData,
  nextHourOnly = false
): string {
  const nextSlot = weather.hourly[0];

  if (nextHourOnly && nextSlot) {
    return `1 giờ tới lúc ${nextSlot.timeLabel} tại ${weather.locationName}: ${nextSlot.condition}, nhiệt độ ${nextSlot.tempC} độ, khả năng mưa ${nextSlot.rainChance}%.`;
  }

  const nextPart = nextSlot
    ? ` 1 giờ tới lúc ${nextSlot.timeLabel} dự báo ${nextSlot.condition}, ${nextSlot.tempC} độ, mưa ${nextSlot.rainChance}%.`
    : "";

  return `Thời tiết hiện tại ở ${weather.locationName}: ${weather.current.tempC} độ, ${weather.current.condition}, độ ẩm ${weather.current.humidity}%, gió ${weather.current.windKmh} km/h.${nextPart}`;
}
