import {
  AssistantSettings,
  ContactItem,
  IncomingNotificationItem,
  ReminderItem,
  WeatherForecastData,
} from "../types/assistant";

export const DEFAULT_SETTINGS: AssistantSettings = {
  assistantName: "Aura",
  voiceGender: "female",
  speechRate: 1.02,
  pitch: 1.05,
  assistantVolume: 0.85,
  mediaVolume: 0.7,
  alertVolume: 0.9,
  separateVolume: true,
  autoReadNotifications: true,
  readInBackground: true,
  readOnLockscreen: true,
  drivingMode: false,
  wakeWordEnabled: true,
  wakeWordSensitivity: "medium",
  weatherAlertEnabled: true,
  weatherAlertMode: "rain_and_storm",
  weatherCheckIntervalMinutes: 30,
  locationName: "Hồ Chí Minh",
  latitude: 10.8231,
  longitude: 106.6297,
};

export const INITIAL_CONTACTS: ContactItem[] = [
  { id: "c1", name: "Mẹ", phone: "0901234567", relation: "Gia đình" },
  { id: "c2", name: "Ba", phone: "0907654321", relation: "Gia đình" },
  { id: "c3", name: "Minh Anh", phone: "0912345678", relation: "Đồng nghiệp" },
  { id: "c4", name: "Hoàng Nam", phone: "0987654321", relation: "Bạn bè" },
];

export const INITIAL_REMINDERS: ReminderItem[] = [
  {
    id: "r1",
    title: "Uống thuốc buổi sáng",
    timeLabel: "07:30",
    repeat: "Hàng ngày",
    enabled: true,
  },
  {
    id: "r2",
    title: "Họp nhóm dự án AI",
    timeLabel: "14:00",
    repeat: "Hôm nay",
    enabled: true,
  },
];

export const SAMPLE_NOTIFICATIONS: IncomingNotificationItem[] = [
  {
    id: "n1",
    appName: "Zalo",
    sender: "Minh Anh",
    title: "Tin nhắn mới từ Minh Anh",
    content: "Chiều nay 3h nhớ gửi bản báo cáo tiến độ cho mình nhé, trước đó mình có đính kèm mẫu trong nhóm dự án.",
    timestamp: "Vừa xong",
    unread: true,
    priority: "high",
  },
  {
    id: "n2",
    appName: "SMS",
    sender: "Ngân hàng VCB",
    title: "Biến động số dư",
    content: "TK 0071xxxx8899 thay đổi -125.000VND lúc 09:15. Nội dung: Thanh toán cà phê.",
    timestamp: "10 phút trước",
    unread: true,
    priority: "normal",
  },
  {
    id: "n3",
    appName: "Messenger",
    sender: "Hoàng Nam",
    title: "Hoàng Nam đã gửi tin nhắn",
    content: "Tối nay đi đá bóng sân 7 người lúc 19h30 không bạn ơi?",
    timestamp: "25 phút trước",
    unread: true,
    priority: "normal",
  },
];

function buildHourlyForecast(baseHour: number): WeatherForecastData["hourly"] {
  const slots = [
    { offset: 1, condition: "Mưa rào nhẹ", category: "rain" as const, tempC: 27, rainChance: 78, windKmh: 18 },
    { offset: 2, condition: "Mây rải rác", category: "clear" as const, tempC: 29, rainChance: 25, windKmh: 12 },
    { offset: 3, condition: "Nắng nhẹ", category: "clear" as const, tempC: 31, rainChance: 15, windKmh: 11 },
    { offset: 4, condition: "Nắng gắt", category: "hot" as const, tempC: 35, rainChance: 10, windKmh: 9 },
    { offset: 5, condition: "Mưa giông", category: "storm" as const, tempC: 26, rainChance: 88, windKmh: 26 },
    { offset: 6, condition: "Mát mẻ", category: "cold" as const, tempC: 18, rainChance: 20, windKmh: 14 },
  ];

  const now = new Date();
  return slots.map((s) => {
    const h = (baseHour + s.offset) % 24;
    const future = new Date(now.getTime() + s.offset * 3600 * 1000);
    return {
      hour: h,
      timeLabel: `${String(h).padStart(2, "0")}:00`,
      isoTime: future.toISOString(),
      condition: s.condition,
      category: s.category,
      tempC: s.tempC,
      rainChance: s.rainChance,
      windKmh: s.windKmh,
    };
  });
}

export function createSampleWeather(locationName = "Hồ Chí Minh"): WeatherForecastData {
  const hour = new Date().getHours();
  return {
    locationName,
    updatedAt: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
    current: {
      tempC: 31,
      condition: "Trời nhiều mây, có gió nhẹ",
      humidity: 74,
      windKmh: 14,
      rainChance: 35,
    },
    hourly: buildHourlyForecast(hour),
  };
}
