import {
  AssistantActionType,
  AssistantSettings,
  ContactItem,
  IncomingNotificationItem,
  ReminderItem,
  SmartSuggestionItem,
  WeatherForecastData,
} from "../types/assistant";
import { findNextHourAlert } from "./weatherSpeech";

interface BuildSuggestionsInput {
  settings: AssistantSettings;
  notifications: IncomingNotificationItem[];
  reminders: ReminderItem[];
  contacts: ContactItem[];
  weather: WeatherForecastData;
  now?: Date;
}

export function buildSmartSuggestions({
  settings,
  notifications,
  reminders,
  contacts,
  weather,
  now = new Date(),
}: BuildSuggestionsInput): SmartSuggestionItem[] {
  const suggestions: SmartSuggestionItem[] = [];
  const hour = now.getHours();
  const minute = now.getMinutes();

  // 1. Thời tiết 1 giờ tới
  const nextAlert = findNextHourAlert(weather, settings.weatherAlertMode);
  if (nextAlert) {
    suggestions.push({
      id: "sug-weather-1h",
      title: `Cảnh báo ${nextAlert.timeLabel}: ${nextAlert.condition}`,
      reason: `Nhiệt độ ${nextAlert.tempC}°C, mưa ${nextAlert.rainChance}% trong 1 giờ tới`,
      actionLabel: "Đọc cảnh báo",
      actionType: "weather" as AssistantActionType,
      priority: "high",
    });
  } else {
    suggestions.push({
      id: "sug-weather-now",
      title: `Thời tiết ${weather.locationName}: ${weather.current.tempC}°C`,
      reason: `${weather.current.condition} • Mưa ${weather.current.rainChance}%`,
      actionLabel: "Nghe dự báo",
      actionType: "weather" as AssistantActionType,
      priority: "low",
    });
  }

  // 2. Thông báo chưa đọc
  const unreadNotifs = notifications.filter((n) => n.unread);
  if (unreadNotifs.length > 0) {
    const top = unreadNotifs[0];
    suggestions.push({
      id: "sug-unread-notifs",
      title: `Đọc ${unreadNotifs.length} thông báo chưa đọc`,
      reason: `Mới nhất từ ${top.sender} (${top.appName})`,
      actionLabel: "Đọc ngay",
      actionType: "read_notifications" as AssistantActionType,
      priority: unreadNotifs.some((n) => n.priority === "high") ? "high" : "medium",
    });
  }

  // 3. Nhắc hẹn theo khung giờ
  const activeReminders = reminders.filter((r) => r.enabled);
  if (activeReminders.length > 0) {
    const timeStr = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
    const upcoming = activeReminders.find((r) => r.timeLabel >= timeStr) ?? activeReminders[0];
    suggestions.push({
      id: "sug-reminder-next",
      title: `Nhắc hẹn: ${upcoming.title}`,
      reason: `Lịch lúc ${upcoming.timeLabel} (${upcoming.repeat})`,
      actionLabel: "Xem lịch nhắc",
      actionType: "reminder" as AssistantActionType,
      priority: "medium",
    });
  }

  // 4. Gợi ý theo buổi trong ngày
  if (hour >= 6 && hour < 10) {
    suggestions.push({
      id: "sug-morning-brief",
      title: "Bản tin buổi sáng cho anh",
      reason: "Tóm tắt thời tiết, nhắc hẹn & thông báo đầu ngày",
      actionLabel: "Bắt đầu",
      actionType: "read_notifications" as AssistantActionType,
      priority: "medium",
    });
  } else if (hour >= 17 && hour <= 22 && contacts.length > 0) {
    const fam = contacts.find((c) => c.relation === "Gia đình") ?? contacts[0];
    suggestions.push({
      id: "sug-evening-call",
      title: `Gọi nhanh cho ${fam.name}`,
      reason: `Gợi ý buổi tối (${fam.phone})`,
      actionLabel: "Gọi điện",
      actionType: "call" as AssistantActionType,
      payload: { contactName: fam.name, phone: fam.phone },
      priority: "low",
    });
  }

  return suggestions.slice(0, 4);
}
