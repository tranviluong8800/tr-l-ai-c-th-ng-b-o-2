import { AssistantActionType, ContactItem, ParsedCommand } from "../types/assistant";
import { normalizeCommandText, stripVietnameseAccents } from "../utils/vietnameseNormalizer";

function extractTimeLabel(normalized: string): string | undefined {
  const hhmm = normalized.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (hhmm) {
    return `${hhmm[1].padStart(2, "0")}:${hhmm[2]}`;
  }

  const hMatch = normalized.match(/\b([01]?\d|2[0-3])\s*(?:h|gio)\s*([0-5]?\d)?\b/);
  if (hMatch) {
    const hour = hMatch[1].padStart(2, "0");
    const min = (hMatch[2] ?? "0").padStart(2, "0");
    return `${hour}:${min}`;
  }

  return undefined;
}

function matchContact(normalized: string, contacts: ContactItem[]): ContactItem | undefined {
  return contacts.find((c) => {
    const cleanName = stripVietnameseAccents(c.name).trim();
    return cleanName.length > 0 && normalized.includes(cleanName);
  });
}

export function parseVoiceCommand(rawText: string, contacts: ContactItem[] = []): ParsedCommand {
  const cleaned = rawText.trim();
  const norm = normalizeCommandText(cleaned);

  if (!norm) {
    return {
      intent: "unknown",
      rawText: cleaned,
      normalizedText: norm,
      confidence: 0,
      replyText: "Em chưa nghe rõ anh nói gì, anh thử nhắc lại nhé.",
    };
  }

  // 1. Thời tiết / dự báo / mưa nắng
  if (/\b(thoi tiet|du bao|mua|nang|nhiet do|gio|ap thap|bao)\b/.test(norm)) {
    const nextHourOnly = /\b(1 gio|mot gio|tieng nua|sap mua|co mua khong)\b/.test(norm);
    return {
      intent: "weather" as AssistantActionType,
      rawText: cleaned,
      normalizedText: norm,
      confidence: 0.92,
      payload: { nextHourOnly },
      replyText: nextHourOnly
        ? "Để em kiểm tra thời tiết trong 1 giờ tới cho anh."
        : "Để em cập nhật thời tiết hiện tại và dự báo các giờ tới cho anh.",
    };
  }

  // 2. Đọc thông báo / tin nhắn đến
  if (/\b(doc thong bao|thong bao|tin nhan moi|doc tin|co ai nhan)\b/.test(norm)) {
    return {
      intent: "read_notifications" as AssistantActionType,
      rawText: cleaned,
      normalizedText: norm,
      confidence: 0.9,
      replyText: "Để em đọc các thông báo mới cho anh nghe.",
    };
  }

  // 3. Gọi điện
  if (/\b(goi dien|goi cho|call|dien thoai cho)\b/.test(norm)) {
    const found = matchContact(norm, contacts);
    const phoneMatch = norm.match(/\b0\d{8,10}\b/);
    const phone = found?.phone ?? phoneMatch?.[0];
    const contactName = found?.name ?? cleaned.replace(/.*(gọi cho|gọi điện cho|gọi)\s*/i, "").trim();

    return {
      intent: "call" as AssistantActionType,
      rawText: cleaned,
      normalizedText: norm,
      confidence: found || phone ? 0.9 : 0.72,
      payload: { contactName: contactName || undefined, phone },
      replyText: contactName
        ? `Đang chuẩn bị gọi cho ${contactName}${phone ? ` (${phone})` : ""}.`
        : "Anh muốn gọi cho ai, nói tên hoặc số giúp em nhé.",
    };
  }

  // 4. Nhắc hẹn / báo thức
  if (/\b(nhac|bao thuc|hen gio|lich hen|nho)\b/.test(norm)) {
    const timeLabel = extractTimeLabel(norm);
    const title = cleaned
      .replace(/^(nhắc tôi|nhắc em|nhắc mình|đặt báo thức|hẹn giờ|nhắc)\s*/i, "")
      .trim();

    return {
      intent: "reminder" as AssistantActionType,
      rawText: cleaned,
      normalizedText: norm,
      confidence: 0.88,
      payload: {
        timeLabel,
        title: title || "Nhắc việc quan trọng",
      },
      replyText: timeLabel
        ? `Em đã lưu nhắc hẹn "${title || "Nhắc việc quan trọng"}" lúc ${timeLabel}.`
        : `Em đã lưu nhắc hẹn "${title || "Nhắc việc quan trọng"}".`,
    };
  }

  // 5. Điều chỉnh âm lượng
  if (/\b(am luong|tang am|giam am|to len|nho lai|tat tieng|bat tieng)\b/.test(norm)) {
    let direction: "up" | "down" | "mute" | "max" = "up";
    if (/\b(giam|nho lai|ha am)\b/.test(norm)) direction = "down";
    else if (/\b(tat tieng|im lang|mute)\b/.test(norm)) direction = "mute";
    else if (/\b(toi da|max|to nhat)\b/.test(norm)) direction = "max";

    return {
      intent: "volume" as AssistantActionType,
      rawText: cleaned,
      normalizedText: norm,
      confidence: 0.86,
      payload: { volumeDirection: direction },
      replyText: "Đã điều chỉnh âm lượng theo yêu cầu của anh.",
    };
  }

  // 6. Chế độ lái xe
  if (/\b(lai xe|driving|di duong)\b/.test(norm)) {
    const enabled = !/\b(tat|ngung|thoat)\b/.test(norm);
    return {
      intent: "driving_mode" as AssistantActionType,
      rawText: cleaned,
      normalizedText: norm,
      confidence: 0.85,
      payload: { drivingEnabled: enabled },
      replyText: enabled
        ? "Đã bật chế độ lái xe, em sẽ ưu tiên đọc nhanh và rõ ràng."
        : "Đã tắt chế độ lái xe.",
    };
  }

  // 7. Mở ứng dụng
  if (/\b(mo ung dung|mo app|mo )\b/.test(norm)) {
    const appName = cleaned.replace(/^mở(\s+ứng dụng|\s+app)?\s*/i, "").trim();
    return {
      intent: "open_app" as AssistantActionType,
      rawText: cleaned,
      normalizedText: norm,
      confidence: 0.82,
      payload: { appName: appName || "ứng dụng" },
      replyText: appName ? `Đang mở ${appName} cho anh.` : "Anh muốn mở ứng dụng nào?",
    };
  }

  return {
    intent: "unknown",
    rawText: cleaned,
    normalizedText: norm,
    confidence: 0.4,
    replyText: `Em đã nhận câu "${cleaned}". Anh có thể bảo em xem thời tiết, đọc thông báo, đặt nhắc hẹn hoặc gọi điện nhé.`,
  };
}
