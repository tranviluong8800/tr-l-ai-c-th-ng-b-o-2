import { SmartFilterConfig } from "../types/assistant";

const DIGIT_WORDS: Record<string, string> = {
  "0": "không",
  "1": "một",
  "2": "hai",
  "3": "ba",
  "4": "bốn",
  "5": "năm",
  "6": "sáu",
  "7": "bảy",
  "8": "tám",
  "9": "chín",
};

const EMOJI_MAP: Record<string, string> = {
  "😂": "cười",
  "🤣": "cười nghiêng ngả",
  "❤️": "thả tim",
  "♥️": "thả tim",
  "💖": "thả tim",
  "💕": "thả tim",
  "💗": "thả tim",
  "😍": "yêu thích",
  "🥰": "thương mến",
  "😡": "tức giận",
  "🤬": "rất tức giận",
  "😭": "khóc lớn",
  "😢": "buồn",
  "😔": "buồn bã",
  "👍": "thích",
  "👎": "không thích",
  "🙏": "cảm ơn",
  "🎉": "chúc mừng",
  "🔥": "tuyệt vời",
  "😊": "mỉm cười",
  "😅": "cười ngượng",
  "😮": "ngạc nhiên",
  "🤔": "suy nghĩ",
  "😴": "buồn ngủ",
  "🥳": "ăn mừng",
  "👏": "vỗ tay",
  "💸": "chuyển tiền",
  "📞": "cuộc gọi",
};

function digitsToVietnameseWords(digits: string, groupPause = true): string {
  const words = digits
    .split("")
    .map((ch) => DIGIT_WORDS[ch] ?? ch)
    .filter(Boolean);

  if (!groupPause || words.length <= 4) {
    return words.join(" ");
  }

  return words.join(", ");
}

function formatVietnameseAmount(rawDigits: string, hasCurrencySuffix: boolean): string {
  const value = Number(rawDigits);
  if (!Number.isFinite(value) || value <= 0) {
    return rawDigits + (hasCurrencySuffix ? " đồng" : "");
  }

  const parts: string[] = [];
  let remaining = value;

  const ty = Math.floor(remaining / 1_000_000_000);
  if (ty > 0) {
    parts.push(`${ty} tỷ`);
    remaining %= 1_000_000_000;
  }

  const trieu = Math.floor(remaining / 1_000_000);
  if (trieu > 0) {
    parts.push(`${trieu} triệu`);
    remaining %= 1_000_000;
  }

  const nghin = Math.floor(remaining / 1_000);
  if (nghin > 0) {
    parts.push(`${nghin} nghìn`);
    remaining %= 1_000;
  }

  if (remaining > 0) {
    parts.push(`${remaining}`);
  }

  const formatted = parts.join(" ");
  return hasCurrencySuffix ? `${formatted} đồng` : formatted;
}

export interface NormalizationResult {
  spokenText: string;
  fullSpokenText: string;
  isLongMessage: boolean;
  appliedRules: string[];
}

export function normalizeVietnameseForSpeech(
  rawText: string,
  config: SmartFilterConfig,
  senderName = "người gửi"
): NormalizationResult {
  let text = rawText.trim();
  const appliedRules: string[] = [];

  if (config.formatCurrency && /bạn nhận được\s+\d/i.test(text)) {
    text = text.replace(/bạn nhận được/gi, "Bạn vừa nhận được");
  }

  if (config.replaceLinks) {
    const linkRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
    if (linkRegex.test(text)) {
      text = text.replace(linkRegex, ", có kèm đường link, ");
      appliedRules.push("Rút gọn đường link");
    }
  }

  if (config.translateEmojis) {
    let emojiMatched = false;
    for (const [emoji, label] of Object.entries(EMOJI_MAP)) {
      if (text.includes(emoji)) {
        text = text.split(emoji).join(` ${label} `);
        emojiMatched = true;
      }
    }
    if (emojiMatched) {
      appliedRules.push("Đọc biểu tượng cảm xúc");
    }
  }

  if (config.spellOtpCodes) {
    const otpRegex = /(?:mã\s*otp|otp|mã\s*xác\s*(?:thực|nhận)|code)\s*(?:là|:|=)?\s*(\d{4,8})\b/gi;
    if (otpRegex.test(text)) {
      text = text.replace(otpRegex, (_match, code: string) => {
        return `mã OTP là ${digitsToVietnameseWords(code, false)}`;
      });
      appliedRules.push("Đọc từng số mã OTP");
    }
  }

  if (config.spellPhoneNumbers) {
    const phoneRegex = /(?:\+84|0)(?:[\s.-]?\d){8,10}\b/g;
    if (phoneRegex.test(text)) {
      text = text.replace(phoneRegex, (match) => {
        const cleanDigits = match.replace(/[^\d]/g, "");
        const normalized = cleanDigits.startsWith("84") ? "0" + cleanDigits.slice(2) : cleanDigits;
        return digitsToVietnameseWords(normalized, true);
      });
      appliedRules.push("Đọc từng số điện thoại");
    }
  }

  if (config.formatCurrency) {
    const moneyRegex = /(\d{1,3}(?:[.,]\d{3})+|\d+)\s*(đồng|vnđ|vnd|đ)\b/gi;
    if (moneyRegex.test(text)) {
      text = text.replace(moneyRegex, (_match, numStr: string) => {
        const digits = numStr.replace(/[.,]/g, "");
        return formatVietnameseAmount(digits, true);
      });
      appliedRules.push("Đọc số tiền chuẩn tự nhiên");
    }

    const groupedNumberRegex = /\b(\d{1,3}(?:[.,]\d{3})+)\b/g;
    if (groupedNumberRegex.test(text)) {
      text = text.replace(groupedNumberRegex, (_match, numStr: string) => {
        const digits = numStr.replace(/[.,]/g, "");
        return formatVietnameseAmount(digits, false);
      });
      if (!appliedRules.includes("Đọc số tiền chuẩn tự nhiên")) {
        appliedRules.push("Đọc số lớn tự nhiên");
      }
    }
  }

  if (config.punctuationPauses) {
    text = text
      .replace(/[*_~`#]+/g, " ")
      .replace(/\s*([.!?:;,])\s*/g, "$1 ")
      .replace(/([.!?:;,])\1+/g, "$1")
      .replace(/\s{2,}/g, " ")
      .trim();
    appliedRules.push("Ngắt nhịp dấu câu tự nhiên");
  }

  const threshold = config.longMessageThreshold || 120;
  const isLongMessage = config.summarizeLongMessages && rawText.trim().length > threshold;
  const spokenText = isLongMessage
    ? `Tin nhắn dài từ ${senderName}, bạn có muốn nghe hết không?`
    : text;

  if (isLongMessage) {
    appliedRules.push("Tóm tắt tin nhắn dài");
  }

  return {
    spokenText,
    fullSpokenText: text,
    isLongMessage,
    appliedRules,
  };
}
