import { TranscriptionProvider } from '../types';

/**
 * Language information
 */
export interface LanguageInfo {
  /** Language code (e.g., 'en-US') */
  code: string;
  /** English name */
  name: string;
  /** Native name */
  nativeName: string;
  /** Provider that supports this language */
  provider: TranscriptionProvider;
}

/**
 * Common language codes with their names
 */
const LANGUAGE_MAP: Record<string, { name: string; nativeName: string }> = {
  'en': { name: 'English', nativeName: 'English' },
  'en-US': { name: 'English (US)', nativeName: 'English (US)' },
  'en-GB': { name: 'English (UK)', nativeName: 'English (UK)' },
  'en-AU': { name: 'English (Australia)', nativeName: 'English (Australia)' },
  'en-CA': { name: 'English (Canada)', nativeName: 'English (Canada)' },
  'en-IN': { name: 'English (India)', nativeName: 'English (India)' },
  'es': { name: 'Spanish', nativeName: 'Español' },
  'es-ES': { name: 'Spanish (Spain)', nativeName: 'Español (España)' },
  'es-MX': { name: 'Spanish (Mexico)', nativeName: 'Español (México)' },
  'es-419': { name: 'Spanish (Latin America)', nativeName: 'Español (Latinoamérica)' },
  'fr': { name: 'French', nativeName: 'Français' },
  'fr-FR': { name: 'French (France)', nativeName: 'Français (France)' },
  'fr-CA': { name: 'French (Canada)', nativeName: 'Français (Canada)' },
  'de': { name: 'German', nativeName: 'Deutsch' },
  'de-DE': { name: 'German (Germany)', nativeName: 'Deutsch (Deutschland)' },
  'it': { name: 'Italian', nativeName: 'Italiano' },
  'it-IT': { name: 'Italian (Italy)', nativeName: 'Italiano (Italia)' },
  'pt': { name: 'Portuguese', nativeName: 'Português' },
  'pt-BR': { name: 'Portuguese (Brazil)', nativeName: 'Português (Brasil)' },
  'pt-PT': { name: 'Portuguese (Portugal)', nativeName: 'Português (Portugal)' },
  'nl': { name: 'Dutch', nativeName: 'Nederlands' },
  'nl-NL': { name: 'Dutch (Netherlands)', nativeName: 'Nederlands (Nederland)' },
  'ja': { name: 'Japanese', nativeName: '日本語' },
  'ja-JP': { name: 'Japanese (Japan)', nativeName: '日本語 (日本)' },
  'ko': { name: 'Korean', nativeName: '한국어' },
  'ko-KR': { name: 'Korean (Korea)', nativeName: '한국어 (대한민국)' },
  'zh': { name: 'Chinese', nativeName: '中文' },
  'zh-CN': { name: 'Chinese (Simplified)', nativeName: '中文 (简体)' },
  'zh-TW': { name: 'Chinese (Traditional)', nativeName: '中文 (繁體)' },
  'ru': { name: 'Russian', nativeName: 'Русский' },
  'ru-RU': { name: 'Russian (Russia)', nativeName: 'Русский (Россия)' },
  'ar': { name: 'Arabic', nativeName: 'العربية' },
  'ar-SA': { name: 'Arabic (Saudi Arabia)', nativeName: 'العربية (السعودية)' },
  'hi': { name: 'Hindi', nativeName: 'हिन्दी' },
  'hi-IN': { name: 'Hindi (India)', nativeName: 'हिन्दी (भारत)' },
  'tr': { name: 'Turkish', nativeName: 'Türkçe' },
  'tr-TR': { name: 'Turkish (Turkey)', nativeName: 'Türkçe (Türkiye)' },
  'pl': { name: 'Polish', nativeName: 'Polski' },
  'pl-PL': { name: 'Polish (Poland)', nativeName: 'Polski (Polska)' },
  'uk': { name: 'Ukrainian', nativeName: 'Українська' },
  'uk-UA': { name: 'Ukrainian (Ukraine)', nativeName: 'Українська (Україна)' },
  'sv': { name: 'Swedish', nativeName: 'Svenska' },
  'sv-SE': { name: 'Swedish (Sweden)', nativeName: 'Svenska (Sverige)' },
  'da': { name: 'Danish', nativeName: 'Dansk' },
  'da-DK': { name: 'Danish (Denmark)', nativeName: 'Dansk (Danmark)' },
  'no': { name: 'Norwegian', nativeName: 'Norsk' },
  'no-NO': { name: 'Norwegian (Norway)', nativeName: 'Norsk (Norge)' },
  'fi': { name: 'Finnish', nativeName: 'Suomi' },
  'fi-FI': { name: 'Finnish (Finland)', nativeName: 'Suomi (Suomi)' },
};

/**
 * Languages supported by each provider
 */
const PROVIDER_LANGUAGES: Record<TranscriptionProvider, string[]> = {
  [TranscriptionProvider.WebSpeechAPI]: [
    'en-US', 'en-GB', 'en-AU', 'en-CA', 'en-IN',
    'es-ES', 'es-MX', 'fr-FR', 'de-DE', 'it-IT',
    'pt-BR', 'pt-PT', 'ja-JP', 'ko-KR', 'zh-CN',
    'zh-TW', 'ru-RU', 'ar-SA', 'hi-IN', 'nl-NL',
  ],
  [TranscriptionProvider.Deepgram]: [
    'en', 'en-US', 'en-GB', 'en-AU', 'en-IN',
    'es', 'es-ES', 'es-419',
    'fr', 'fr-FR', 'fr-CA',
    'de', 'de-DE',
    'it', 'it-IT',
    'pt', 'pt-BR', 'pt-PT',
    'nl', 'nl-NL',
    'ja', 'ja-JP',
    'ko', 'ko-KR',
    'zh', 'zh-CN', 'zh-TW',
    'ru', 'ru-RU',
    'uk', 'uk-UA',
    'hi', 'hi-IN',
    'tr', 'tr-TR',
    'pl', 'pl-PL',
    'sv', 'sv-SE',
    'da', 'da-DK',
    'no', 'no-NO',
    'fi', 'fi-FI',
  ],
  [TranscriptionProvider.AssemblyAI]: [
    'en', 'en-US', 'en-GB', 'en-AU',
  ],
  [TranscriptionProvider.Custom]: [],
};

/**
 * Get supported languages for a provider
 * @param provider - Transcription provider
 * @returns Array of language info
 */
export function getSupportedLanguages(provider: TranscriptionProvider): LanguageInfo[] {
  const codes = PROVIDER_LANGUAGES[provider] || [];
  return codes.map(code => {
    const info = LANGUAGE_MAP[code] || { name: code, nativeName: code };
    return {
      code,
      name: info.name,
      nativeName: info.nativeName,
      provider,
    };
  });
}

/**
 * Normalize language code to standard format
 * @param code - Language code to normalize
 * @returns Normalized code
 */
export function normalizeLanguageCode(code: string): string {
  if (!code) return 'en-US';

  // Handle common variations
  const normalized = code.trim();

  // Split into parts
  const parts = normalized.split(/[-_]/);

  if (parts.length === 1) {
    // Just language code
    return parts[0].toLowerCase();
  }

  // Language and region
  const language = parts[0].toLowerCase();
  const region = parts[1].toUpperCase();

  return `${language}-${region}`;
}

/**
 * Get human-readable language name
 * @param code - Language code
 * @returns Language name or code if unknown
 */
export function getLanguageName(code: string): string {
  const normalized = normalizeLanguageCode(code);
  const info = LANGUAGE_MAP[normalized];
  return info?.name || code;
}

/**
 * Get native language name
 * @param code - Language code
 * @returns Native name or code if unknown
 */
export function getNativeLanguageName(code: string): string {
  const normalized = normalizeLanguageCode(code);
  const info = LANGUAGE_MAP[normalized];
  return info?.nativeName || code;
}

/**
 * Detect browser language
 * @returns Detected language code
 */
export function detectBrowserLanguage(): string {
  if (typeof navigator === 'undefined') {
    return 'en-US';
  }

  const browserLang = navigator.language || (navigator as { userLanguage?: string }).userLanguage;
  return normalizeLanguageCode(browserLang || 'en-US');
}

/**
 * Check if language is supported by provider
 * @param code - Language code
 * @param provider - Transcription provider
 * @returns True if supported
 */
export function isLanguageSupported(code: string, provider: TranscriptionProvider): boolean {
  const normalized = normalizeLanguageCode(code);
  const supported = PROVIDER_LANGUAGES[provider] || [];

  // Check exact match
  if (supported.includes(normalized)) {
    return true;
  }

  // Check base language
  const baseLang = normalized.split('-')[0];
  return supported.includes(baseLang);
}

/**
 * Get best matching language for provider
 * @param code - Preferred language code
 * @param provider - Transcription provider
 * @returns Best matching language code or default
 */
export function getBestMatchingLanguage(code: string, provider: TranscriptionProvider): string {
  const normalized = normalizeLanguageCode(code);
  const supported = PROVIDER_LANGUAGES[provider] || [];

  // Check exact match
  if (supported.includes(normalized)) {
    return normalized;
  }

  // Check base language match
  const baseLang = normalized.split('-')[0];
  if (supported.includes(baseLang)) {
    return baseLang;
  }

  // Find any match with same base language
  const match = supported.find(s => s.startsWith(baseLang + '-'));
  if (match) {
    return match;
  }

  // Default to en-US or first supported
  return supported.includes('en-US') ? 'en-US' : (supported[0] || 'en-US');
}
