import { HourlyWeatherSlot, WeatherAlertMode, WeatherForecastData } from "../types/assistant";

export function classifyWeatherCondition(
  condition: string,
  tempC: number,
  rainChance: number,
  windKmh: number
): HourlyWeatherSlot["category"] {
  const lower = condition.toLowerCase();
  if (lower.includes("giông") || lower.includes("dông") || lower.includes("sấm") || windKmh >= 35) {
    return "storm";
  }
  if (lower.includes("mưa") || rainChance >= 60) {
    return "rain";
  }
  if (tempC >= 35 || lower.includes("nắng gắt") || lower.includes("nóng")) {
    return "hot";
  }
  if (tempC <= 19 || lower.includes("lạnh") || lower.includes("rét")) {
    return "cold";
  }
  return "clear";
}

export function shouldAlertSlot(slot: HourlyWeatherSlot, mode: WeatherAlertMode): boolean {
  switch (mode) {
    case "rain_only":
      return slot.category === "rain" || slot.rainChance >= 65;
    case "rain_and_storm":
      return slot.category === "rain" || slot.category === "storm" || slot.rainChance >= 65;
    case "all_extreme":
      return slot.category !== "clear";
  }
}

export function findNextHourAlert(
  forecast: WeatherForecastData,
  mode: WeatherAlertMode
): HourlyWeatherSlot | null {
  if (!forecast.hourly.length) return null;
  const firstSlot = forecast.hourly[0];
  return shouldAlertSlot(firstSlot, mode) ? firstSlot : null;
}

export function buildWeatherSpeechScript(forecast: WeatherForecastData, alertOnly = false): string {
  const nextSlot = forecast.hourly[0];

  if (alertOnly && nextSlot) {
    const base = `Cảnh báo thời tiết 1 giờ tới tại ${forecast.locationName}, lúc ${nextSlot.timeLabel}: ${nextSlot.condition}, nhiệt độ khoảng ${nextSlot.tempC} độ, khả năng mưa ${nextSlot.rainChance} phần trăm.`;
    if (nextSlot.category === "storm" || nextSlot.category === "rain") {
      return `${base} Anh nhớ mang theo áo mưa hoặc ô dù khi di chuyển nhé.`;
    }
    if (nextSlot.category === "hot") {
      return `${base} Trời khá nắng nóng, anh nhớ uống đủ nước và che chắn cẩn thận.`;
    }
    if (nextSlot.category === "cold") {
      return `${base} Nhiệt độ xuống thấp, anh nhớ mặc thêm áo ấm.`;
    }
    return base;
  }

  const parts: string[] = [
    `Thời tiết hiện tại ở ${forecast.locationName}: ${forecast.current.condition}, nhiệt độ ${forecast.current.tempC} độ C, độ ẩm ${forecast.current.humidity} phần trăm.`,
  ];

  if (nextSlot) {
    parts.push(
      `Trong 1 giờ tới, khoảng ${nextSlot.timeLabel}, dự báo ${nextSlot.condition}, nhiệt độ ${nextSlot.tempC} độ, xác suất mưa ${nextSlot.rainChance} phần trăm.`
    );
  }

  const upcomingNotable = forecast.hourly
    .slice(1, 4)
    .filter((s) => s.category !== "clear")
    .map((s) => `${s.timeLabel} có ${s.condition.toLowerCase()} (${s.tempC} độ)`);

  if (upcomingNotable.length > 0) {
    parts.push(`Các mốc tiếp theo đáng chú ý: ${upcomingNotable.join(", ")}.`);
  }

  return parts.join(" ");
}
