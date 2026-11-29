import { useMemo, useState } from "react";
import { assistantAudioEngine } from "./utils/audioEngine";
import {
  buildSimulatedWeatherScenario,
  buildTodayWeatherSpeech,
  evaluateOneHourAheadWeatherAlert,
} from "./utils/weatherSpeech";
import { WeatherAlertMode, WeatherForecastData } from "./types/assistant";

const SAMPLE_WEATHER: WeatherForecastData = {
  locationName: "Hồ Chí Minh",
  current: {
    tempC: 31,
    humidity: 74,
    windKmh: 12,
    rainChance: 40,
    condition: "nhiều mây nhẹ",
  },
  hourly: [
    {
      hour: 22,
      isoTime: "2026-11-29T22:00:00+07:00",
      tempC: 29,
      rainChance: 35,
      category: "cloudy",
    },
    {
      hour: 23,
      isoTime: "2026-11-29T23:00:00+07:00",
      tempC: 28,
      rainChance: 65,
      category: "rain",
    },
  ],
};

export function App() {
  const [alertMode, setAlertMode] = useState<WeatherAlertMode>("rain_and_storm");
  const [statusText, setStatusText] = useState<string>("Sẵn sàng");

  const alertCheck = useMemo(() => {
    const nowHour = new Date().getHours();
    return evaluateOneHourAheadWeatherAlert(SAMPLE_WEATHER, alertMode, nowHour);
  }, [alertMode]);

  const speakText = (text: string) => {
    assistantAudioEngine.stop();
    setStatusText(text);
    if ("speechSynthesis" in window) {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "vi-VN";
      utter.onend = () => setStatusText("Đã đọc xong");
      window.speechSynthesis.speak(utter);
    }
  };

  const handleReadToday = () => {
    speakText(buildTodayWeatherSpeech(SAMPLE_WEATHER));
  };

  const handleTestRain = () => {
    const nowHour = new Date().getHours();
    speakText(buildSimulatedWeatherScenario("rain", SAMPLE_WEATHER.locationName, nowHour));
  };

  return (
    <main className="min-h-screen bg-[#090d16] text-slate-100 p-5 flex flex-col gap-5">
      <header className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Trợ Lý AI Việt</h1>
          <p className="text-xs text-slate-400">Capacitor + GitHub Actions</p>
        </div>
        <button
          type="button"
          onClick={() =>
            setAlertMode((prev) =>
              prev === "rain_and_storm" ? "all_changes" : "rain_and_storm"
            )
          }
          className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-medium hover:bg-slate-700"
        >
          Chế độ: {alertMode === "rain_and_storm" ? "Mưa & Giông" : "Mọi biến động"}
        </button>
      </header>

      <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-2">
        <div className="text-xs uppercase tracking-wider text-cyan-400">Thời tiết hiện tại</div>
        <div className="text-lg font-semibold">
          {SAMPLE_WEATHER.locationName} · {Math.round(SAMPLE_WEATHER.current.tempC)}°C
        </div>
        <p className="text-sm text-slate-300">
          {SAMPLE_WEATHER.current.condition} — Độ ẩm {SAMPLE_WEATHER.current.humidity}% — Mưa{" "}
          {SAMPLE_WEATHER.current.rainChance}%
        </p>
        <p className="text-xs text-amber-300/90 pt-1">
          {alertCheck.shouldAlert ? alertCheck.spokenText : "Chưa có cảnh báo đặc biệt trong 1 giờ tới."}
        </p>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleReadToday}
          className="py-3 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-sm font-semibold"
        >
          Đọc thời tiết hôm nay
        </button>
        <button
          type="button"
          onClick={handleTestRain}
          className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold"
        >
          Thử cảnh báo mưa
        </button>
      </section>

      <footer className="rounded-xl bg-slate-900/60 border border-slate-800/80 p-3 text-xs text-slate-300">
        {statusText}
      </footer>
    </main>
  );
}

export default App;
