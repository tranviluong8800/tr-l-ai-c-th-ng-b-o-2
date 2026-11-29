import {
  IncomingNotificationItem,
  ReminderItem,
  SmartSuggestionItem,
  WeatherForecastData,
} from "../types/assistant";

export function buildSmartSuggestions(
  weather: WeatherForecastData,
  notifications: IncomingNotificationItem[],
  reminders: ReminderItem[],
  now: Date = new Date()
): SmartSuggestionItem[] {
  const suggestions: SmartSuggestionItem[] = [];
  const hour = now.getHours();

  const nextSlot = weather.hourly[0];
  if (nextSlot && nextSlot.rainChance >= 50) {
    suggestions.push({
      id: "sug_rain_soon",
      title: `Khả năng mưa ${nextSlot.rainChance}% vào ${nextSlot.timeLabel}`,
      reason: `Dự báo ${nextSlot.condition.toLowerCase()}, nhiệt độ ${nextSlot.tempC}°C.`,
      actionLabel: "Đọc dự báo",
      actionType: "weather",
      priority: "high",
    });
  } else if (weather.current.tempC >= 34) {
    suggestions.push({
      id: "sug_hot_weather",
      title: `Trời đang nóng ${weather.current.tempC}°C`,
      reason: "Nên chuẩn bị nước uống và che chắn khi ra ngoài.",
      actionLabel: "Xem thời tiết",
      actionType: "weather",
      priority: "medium",
    });
  }

  const unreadCount = notifications.filter((n) => n.unread).length;
  if (unreadCount > 0) {
    suggestions.push({
      id: "sug_unread_noti",
      title: `Có ${unreadCount} thông báo chưa đọc`,
      reason: "Bấm để trợ lý đọc nhanh nội dung các tin mới.",
      actionLabel: "Đọc thông báo",
      actionType: "read_notifications",
      priority: unreadCount >= 3 ? "high" : "medium",
    });
  }

  const activeReminders = reminders.filter((r) => r.enabled);
  if (activeReminders.length > 0) {
    const nextRem = activeReminders[0];
    suggestions.push({
      id: "sug_next_reminder",
      title: `Nhắc hẹn gần nhất: ${nextRem.timeLabel}`,
      reason: `${nextRem.title} (${activeReminders.length} nhắc hẹn đang bật).`,
      actionLabel: "Mở nhắc hẹn",
      actionType: "reminders",
      priority: "low",
    });
  }

  if (hour >= 6 && hour <= 9) {
    suggestions.push({
      id: "sug_morning_brief",
      title: "Bản tin đầu ngày",
      reason: "Kiểm tra thời tiết trong ngày và lịch nhắc buổi sáng.",
      actionLabel: "Nghe bản tin",
      actionType: "weather",
      priority: "medium",
    });
  } else if (hour >= 21 || hour <= 4) {
    suggestions.push({
      id: "sug_night_check",
      title: "Kiểm tra nhanh trước khi nghỉ",
      reason: "Xem lại nhắc hẹn sáng mai và thông báo quan trọng.",
      actionLabel: "Xem nhắc hẹn",
      actionType: "reminders",
      priority: "low",
    });
  }

  return suggestions.slice(0, 4);
}
