export type WeatherAlertMode = "rain_and_storm" | "all_changes";

export type WeatherCategory = "clear" | "cloudy" | "rain" | "storm" | "hot" | "cold";

export interface WeatherCurrentData {
  tempC: number;
  humidity: number;
  windKmh: number;
  rainChance: number;
  condition: string;
}

export interface WeatherForecastHour {
  hour: number;
  isoTime: string;
  tempC: number;
  rainChance: number;
  category: WeatherCategory;
}

export interface WeatherForecastData {
  locationName: string;
  current: WeatherCurrentData;
  hourly: WeatherForecastHour[];
}
