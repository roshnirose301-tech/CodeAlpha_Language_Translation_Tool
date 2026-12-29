export interface Language {
  code: string;
  name: string;
  native: string;
  bcp47: string;
}

export const LANGUAGES: Language[] = [
  { code: "en", name: "English", native: "English", bcp47: "en-US" },
  { code: "ta", name: "Tamil", native: "தமிழ்", bcp47: "ta-IN" },
  { code: "hi", name: "Hindi", native: "हिन्दी", bcp47: "hi-IN" },
  { code: "fr", name: "French", native: "Français", bcp47: "fr-FR" },
  { code: "de", name: "German", native: "Deutsch", bcp47: "de-DE" },
  { code: "es", name: "Spanish", native: "Español", bcp47: "es-ES" },
  { code: "ja", name: "Japanese", native: "日本語", bcp47: "ja-JP" },
  { code: "zh", name: "Chinese (Simplified)", native: "中文", bcp47: "zh-CN" },
  { code: "ar", name: "Arabic", native: "العربية", bcp47: "ar-SA" },
  { code: "ru", name: "Russian", native: "Русский", bcp47: "ru-RU" },
  { code: "pt", name: "Portuguese", native: "Português", bcp47: "pt-BR" },
  { code: "it", name: "Italian", native: "Italiano", bcp47: "it-IT" },
  { code: "ko", name: "Korean", native: "한국어", bcp47: "ko-KR" },
  { code: "te", name: "Telugu", native: "తెలుగు", bcp47: "te-IN" },
  { code: "ml", name: "Malayalam", native: "മലയാളം", bcp47: "ml-IN" },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ", bcp47: "kn-IN" },
  { code: "bn", name: "Bengali", native: "বাংলা", bcp47: "bn-IN" },
  { code: "mr", name: "Marathi", native: "मराठी", bcp47: "mr-IN" },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી", bcp47: "gu-IN" },
  { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ", bcp47: "pa-IN" },
  { code: "ur", name: "Urdu", native: "اردو", bcp47: "ur-PK" },
  { code: "tr", name: "Turkish", native: "Türkçe", bcp47: "tr-TR" },
  { code: "nl", name: "Dutch", native: "Nederlands", bcp47: "nl-NL" },
  { code: "pl", name: "Polish", native: "Polski", bcp47: "pl-PL" },
  { code: "sv", name: "Swedish", native: "Svenska", bcp47: "sv-SE" },
  { code: "id", name: "Indonesian", native: "Bahasa Indonesia", bcp47: "id-ID" },
  { code: "th", name: "Thai", native: "ไทย", bcp47: "th-TH" },
  { code: "vi", name: "Vietnamese", native: "Tiếng Việt", bcp47: "vi-VN" },
  { code: "el", name: "Greek", native: "Ελληνικά", bcp47: "el-GR" },
  { code: "he", name: "Hebrew", native: "עברית", bcp47: "he-IL" },
  { code: "uk", name: "Ukrainian", native: "Українська", bcp47: "uk-UA" },
  { code: "ms", name: "Malay", native: "Bahasa Melayu", bcp47: "ms-MY" },
  { code: "fa", name: "Persian", native: "فارسی", bcp47: "fa-IR" },
  { code: "sw", name: "Swahili", native: "Kiswahili", bcp47: "sw-KE" },
];

export const QUICK_CODES = ["en", "ta", "hi", "fr", "de", "es", "ja"];

export const LANG_BY_CODE: Record<string, Language> = Object.fromEntries(
  LANGUAGES.map((l) => [l.code, l]),
);

export const langLabel = (code: string) =>
  code === "auto"
    ? "Auto Detect"
    : (LANG_BY_CODE[code]?.name ?? code.toUpperCase());

export interface TranslateRequest {
  text: string;
  source_lang: string;
  target_lang: string;
}

export interface TranslateResponse {
  translated_text: string;
  source_lang: string;
  target_lang: string;
  detected_language: string | null;
  provider: string;
}
