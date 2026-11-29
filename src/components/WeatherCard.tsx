import React from "react";
import { WeatherForecastData } from "../types/assistant";

interface WeatherCardProps {
  weather: WeatherForecastData;
  onSpeakWeather: (alertOnly?: boolean) => void;
  onRefreshLocation: () => void;
  isRefreshing: boolean;
}

export const WeatherCard: React.FC<WeatherCardProps> = ({
  weather,
  onSpeakWeather,
  onRefreshLocation,
  isRefreshing,
}) => {
  const nextSlot = weather.hourly[0];

  return (
    <div className="rounded-2xl border border-slate-700/70 bg-slate-900/80 p-4 text-slate-100 shadow-lg">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-cyan-400" />
            <h3 className="text-base font-semibold text-white">
              {weather.locationName}
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Cập nhật lúc {weather.updatedAt}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefreshLocation}
            disabled={isRefreshing}
            className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700 disabled:opacity-50"
          >
            {isRefreshing ? "Đang quét..." : "GPS"}
          </button>
          <button
            type="button"
            onClick={() => onSpeakWeather(false)}
            className="rounded-lg bg-cyan-500/20 border border-cyan-400/40 px-2.5 py-1 text-xs font-medium text-cyan-200 hover:bg-cyan-500/30"
          >
            Đọc dự báo
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-800/70 p-3">
        <div>
          <div className="text-3xl font-bold text-white">
            {weather.current.tempC}°C
          </div>
          <div className="text-sm text-cyan-200">{weather.current.condition}</div>
        </div>
        <div className="text-right text-xs text-slate-300 space-y-1">
          <div>Độ ẩm: {weather.current.humidity}%</div>
          <div>Gió: {weather.current.windKmh} km/h</div>
          <div>Mưa: {weather.current.rainChance}%</div>
        </div>
      </div>

      {nextSlot && (
        <div className="mt-3 flex items-center justify-between rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs">
          <span className="text-amber-200">
            <strong>1 giờ tới ({nextSlot.timeLabel}):</strong> {nextSlot.condition} •{" "}
            {nextSlot.tempC}°C • Mưa {nextSlot.rainChance}%
          </span>
          <button
            type="button"
            onClick={() => onSpeakWeather(true)}
            className="ml-2 shrink-0 rounded bg-amber-400/20 px-2 py-0.5 font-medium text-amber-100 hover:bg-amber-400/30"
          >
            Cảnh báo
          </button>
        </div>
      )}

      <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-2">
        {weather.hourly.slice(0, 6).map((slot) => (
          <div
            key={slot.isoTime}
            className="rounded-xl border border-slate-800 bg-slate-950/70 p-2 text-center"
          >
            <div className="text-[11px] font-medium text-slate-400">
              {slot.timeLabel}
            </div>
            <div className="mt-1 text-sm font-semibold text-white">
              {slot.tempC}°
            </div>
            <div className="mt-0.5 text-[10px] text-sky-300">
              Mưa {slot.rainChance}%
            </div>
            <div className="mt-0.5 truncate text-[10px] text-slate-400">
              {slot.condition}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
