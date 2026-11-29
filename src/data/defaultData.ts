import {
  AssistantSettings,
  ContactItem,
  IncomingNotificationItem,
  ReminderItem,
  WeatherForecastData,
} from "../types/assistant";

export function createDefaultSettings(): AssistantSettings {
  return {
    assistantName: "Aura",
    voiceGender: "female",
    assistantVolume: 0.9,
    alertVolume: 1.0,
    speechRate: 1.0,
    autoReadNotifications: true,
    readWhenLocked: true,
    wakeWordEnabled: true,
    drivingMode: false,
    weatherAlertMode: "smart",
  };
}

export function createSampleReminders(): ReminderItem[] {
  return [
    {
      id: "rem_1",
      title: "Kiểm tra máy móc và đơn hàng",
      timeLabel: "08:30",
      repeat: "weekdays",
      enabled: true,
    },
    {
      id: "rem_2",
      title: "Cho chim ăn và kiểm tra ổ",
      timeLabel: "17:00",
      repeat: "daily",
      enabled: true,
    },
  ];
}

export function createSampleContacts(): ContactItem[] {
  return [
    {
      id: "ct_1",
      name: "Khương Mai HR",
      phone: "0900000001",
      relation: "Đối tác tuyển dụng",
    },
    {
      id: "ct_2",
      name: "Kỹ thuật xưởng",
      phone: "0900000002",
      relation: "Kỹ thuật",
    },
  ];
}

export function createSampleNotifications(): IncomingNotificationItem[] {
  return [
    {
      id: "noti_1",
      appName: "Zalo",
      sender: "Khách hàng máy giày",
      content: "Anh ơi báo giá giúp em bộ linh kiện và lịch giao hàng tuần này nhé.",
      timeLabel: "Vừa xong",
      unread: true,
      priority: "high",
    },
    {
      id: "noti_2",
      appName: "Messenger",
      sender: "Hội sản xuất giày dép",
      content: "Có bài đăng mới cần duyệt trong nhóm quản trị.",
      timeLabel: "10 phút trước",
      unread: true,
      priority: "normal",
    },
  ];
}

export function createSampleWeather(locationName = "Hồ Chí Minh"): WeatherForecastData {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");

  const hourly = Array.from({ length: 6 }, (_, idx) => {
    const slotDate = new Date(now.getTime() + (idx + 1) * 3600 * 1000);
    const sHh = String(slotDate.getHours()).padStart(2, "0");
    const sMm = String(slotDate.getMinutes()).padStart(2, "0");
    return {
      isoTime: slotDate.toISOString(),
      timeLabel: `${sHh}:${sMm}`,
      tempC: idx === 0 ? 30 : 31 - (idx % 2),
      rainChance: idx === 0 ? 25 : 20 + idx * 5,
      condition: idx === 0 ? "Ít mây" : "Trời quang",
    };
  });

  return {
    locationName,
    updatedAt: `${hh}:${mm}`,
    current: {
      tempC: 31,
      condition: "Ít mây",
      humidity: 72,
      windKmh: 11,
      rainChance: 25,
    },
    hourly,
  };
}
