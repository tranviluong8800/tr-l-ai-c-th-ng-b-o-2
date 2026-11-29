const VIETNAMESE_CHAR_MAP: Record<string, string> = {
  à: "a", á: "a", ạ: "a", ả: "a", ã: "a",
  â: "a", ầ: "a", ấ: "a", ậ: "a", ẩ: "a", ẫ: "a",
  ă: "a", ằ: "a", ắ: "a", ặ: "a", ẳ: "a", ẵ: "a",
  è: "e", é: "e", ẹ: "e", ẻ: "e", ẽ: "e",
  ê: "e", ề: "e", ế: "e", ệ: "e", ể: "e", ễ: "e",
  ì: "i", í: "i", ị: "i", ỉ: "i", ĩ: "i",
  ò: "o", ó: "o", ọ: "o", ỏ: "o", õ: "o",
  ô: "o", ồ: "o", cố: "o", ộ: "o", ổ: "o", ỗ: "o",
  ơ: "o", ờ: "o", ớ: "o", ợ: "o", ở: "o", ỡ: "o",
  ù: "u", ú: "u", ụ: "u", ủ: "u", ũ: "u",
  ư: "u", ừ: "u", ứ: "u", ự: "u", ử: "u", ữ: "u",
  ỳ: "y", ý: "y", ỵ: "y", ỷ: "y", ỹ: "y",
  đ: "d",
};

export function stripVietnameseAccents(input: string): string {
  return input
    .toLowerCase()
    .split("")
    .map((ch) => VIETNAMESE_CHAR_MAP[ch] ?? ch)
    .join("");
}

export function normalizeCommandText(raw: string): string {
  return stripVietnameseAccents(raw)
    .replace(/[^a-z0-9\s:.-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeForSpeech(text: string): string {
  return text
    .replace(/https?:\/\/\S+/gi, "liên kết")
    .replace(/([0-9]+)[.,]([0-9]{3})(?=\s|vnd|đ|usd)/gi, "$1 nghìn $2")
    .replace(/\b(\d+)\s*h\s*(\d+)?\b/gi, (_, h, m) =>
      m && Number(m) > 0 ? `${Number(h)} giờ ${Number(m)} phút` : `${Number(h)} giờ`
    )
    .replace(/\s+/g, " ")
    .trim();
}
