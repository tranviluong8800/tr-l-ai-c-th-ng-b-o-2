import { WeatherAlertMode, WeatherForecastData, WeatherForecastHour } from "../types/assistant";

export function buildTodayWeatherSpeech(weather: WeatherForecastData): string {
  const c = weather.current;
  const tempRounded = Math.round(c.tempC);
  const humidityRounded = Math.round(c.humidity);
  const windRounded = Math.round(c.windKmh);
  const rainRounded = Math.round(c.rainChance);

  return `Thời tiết hiện tại ở ${weather.locationName} đang ${c.condition}, nhiệt độ ${tempRounded} độ, độ ẩm ${humidityRounded} phần trăm, gió ${windRounded} ki lô mét một giờ, khả năng mưa ${rainRounded} phần trăm.`;
}

export interface WeatherAlertResult {
  shouldAlert: boolean;
  alertKey: string;
  spokenText: string;
  targetHour: number;
  forecastHour?: WeatherForecastHour;
}

export function evaluateOneHourAheadWeatherAlert(
  weather: WeatherForecastData,
  mode: WeatherAlertMode,
  currentHour: number
): WeatherAlertResult {
  const nextHour = (currentHour + 1) % 24;
  const target =
    weather.hourly.find((h) => h.hour === nextHour) ||
    weather.hourly[1] ||
    weather.hourly[0];

  if (!target) {
    return { shouldAlert: false, alertKey: "", spokenText: "", targetHour: nextHour };
  }

  const city = weather.locationName || "khu vực của bạn";
  const temp = Math.round(target.tempC);
  const rainPct = Math.round(target.rainChance);

  if (target.category === "storm") {
    return {
      shouldAlert: true,
      alertKey: `storm-${target.isoTime}`,
      targetHour: target.hour,
      forecastHour: target,
      spokenText: `Trong 1 tiếng nữa, lúc ${target.hour} giờ ở ${city} sẽ có mưa giông, khả năng mưa ${rainPct} phần trăm, bạn nhớ mang theo áo mưa và chú ý an toàn nhé.`,
    };
  }

  if (target.category === "rain" || rainPct >= 50) {
    return {
      shouldAlert: true,
      alertKey: `rain-${target.isoTime}`,
      targetHour: target.hour,
      forecastHour: target,
      spokenText: `Trong 1 tiếng nữa, lúc ${target.hour} giờ ở ${city} sẽ có mưa, bạn nhớ mang theo áo mưa nhé.`,
    };
  }

  if (mode === "all_changes" && (target.category === "hot" || temp >= 35)) {
    return {
      shouldAlert: true,
      alertKey: `hot-${target.isoTime}`,
      targetHour: target.hour,
      forecastHour: target,
      spokenText: `Trong 1 tiếng nữa, lúc ${target.hour} giờ ở ${city} trời sẽ nắng gắt ${temp} độ, bạn nhớ che nắng và uống đủ nước nhé.`,
    };
  }

  if (mode === "all_changes" && (target.category === "cold" || temp <= 18)) {
    return {
      shouldAlert: true,
      alertKey: `cold-${target.isoTime}`,
      targetHour: target.hour,
      forecastHour: target,
      spokenText: `Trong 1 tiếng nữa, lúc ${target.hour} giờ ở ${city} trời sẽ chuyển lạnh ${temp} độ, bạn nhớ mặc thêm áo ấm nhé.`,
    };
  }

  return {
    shouldAlert: false,
    alertKey: "",
    spokenText: "",
    targetHour: target.hour,
    forecastHour: target,
  };
}

export function buildSimulatedWeatherScenario(
  scenario: "rain" | "hot" | "cold" | "storm",
  locationName: string,
  currentHour: number
): string {
  const nextHour = (currentHour + 1) % 24;
  const city = locationName || "Hồ Chí Minh";
  switch (scenario) {
    case "rain":
      return `Trong 1 tiếng nữa, lúc ${nextHour} giờ ở ${city} sẽ có mưa, bạn nhớ mang theo áo mưa nhé.`;
    case "storm":
      return `Trong 1 tiếng nữa, lúc ${nextHour} giờ ở ${city} sẽ có mưa giông và gió mạnh, bạn nhớ mang theo áo mưa và tìm chỗ trú an toàn nhé.`;
    case "hot":
      return `Trong 1 tiếng nữa, lúc ${nextHour} giờ ở ${city} trời sẽ nắng gắt 36 độ, bạn nhớ đội mũ và uống nhiều nước nhé.`;
    case "cold":
      return `Trong 1 tiếng nữa, lúc ${nextHour} giờ ở ${city} trời sẽ chuyển lạnh 17 độ, bạn nhớ mặc thêm áo ấm nhé.`;
  }
}
