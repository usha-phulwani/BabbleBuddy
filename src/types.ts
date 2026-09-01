export interface LanguageEntry {
  text: string;
  phonetic: string;
  roman?: string;
}

export type SupportedLanguage =
  | 'en'
  | 'es'
  | 'hi'
  | 'sd'
  | 'de'
  | 'zh'
  | 'fr'
  | 'it';

export interface VocabItem {
  id: string;
  category: string;
  emoji: string;
  visualItem?: string;
  colorHex?: string;
  en: LanguageEntry;
  es: LanguageEntry;
  hi: LanguageEntry;
  sd: LanguageEntry;
  de: LanguageEntry;
  zh: LanguageEntry;
  fr: LanguageEntry;
  it: LanguageEntry;
}

export const ALL_AVAILABLE_LANGUAGES: SupportedLanguage[] = [
  'en',
  'de',
  'es',
  'fr',
  'it',
  'hi',
  'sd',
  'zh',
];

export const DEFAULT_ACTIVE_LANGUAGES: SupportedLanguage[] = ['en'];

export const LANGUAGE_CONFIG: Record<
  SupportedLanguage,
  {
    code: SupportedLanguage;
    label: string;
    nativeName: string;
    flag: string;
    color: string;
    bgLight: string;
    borderLight: string;
    speechLang: string[];
    sampleWord: string;
  }
> = {
  en: {
    code: 'en',
    label: 'English',
    nativeName: 'English',
    flag: '🇬🇧',
    color: 'text-[#4a6b5d]',
    bgLight: 'bg-[#f0f7ef]',
    borderLight: 'border-[#b2c9ab]',
    speechLang: ['en-US', 'en-GB', 'en'],
    sampleWord: 'Hello',
  },
  de: {
    code: 'de',
    label: 'German',
    nativeName: 'Deutsch',
    flag: '🇩🇪',
    color: 'text-[#9c4221]',
    bgLight: 'bg-[#fdf2ec]',
    borderLight: 'border-[#f4a261]',
    speechLang: ['de-DE', 'de-AT', 'de-CH', 'de'],
    sampleWord: 'Hallo',
  },
  es: {
    code: 'es',
    label: 'Spanish',
    nativeName: 'Español',
    flag: '🇪🇸',
    color: 'text-[#c86b4f]',
    bgLight: 'bg-[#fbf0ec]',
    borderLight: 'border-[#e29578]',
    speechLang: ['es-ES', 'es-MX', 'es-US', 'es'],
    sampleWord: 'Hola',
  },
  fr: {
    code: 'fr',
    label: 'French',
    nativeName: 'Français',
    flag: '🇫🇷',
    color: 'text-[#2a6f97]',
    bgLight: 'bg-[#edf6fc]',
    borderLight: 'border-[#89c2d9]',
    speechLang: ['fr-FR', 'fr-CA', 'fr'],
    sampleWord: 'Bonjour',
  },
  it: {
    code: 'it',
    label: 'Italian',
    nativeName: 'Italiano',
    flag: '🇮🇹',
    color: 'text-[#2d6a4f]',
    bgLight: 'bg-[#eef8f2]',
    borderLight: 'border-[#74c69d]',
    speechLang: ['it-IT', 'it-CH', 'it'],
    sampleWord: 'Ciao',
  },
  hi: {
    code: 'hi',
    label: 'Hindi',
    nativeName: 'हिन्दी',
    flag: '🇮🇳',
    color: 'text-[#3b7d80]',
    bgLight: 'bg-[#edf6f7]',
    borderLight: 'border-[#a8dadc]',
    speechLang: ['hi-IN', 'hi'],
    sampleWord: 'नमस्ते',
  },
  sd: {
    code: 'sd',
    label: 'Sindhi',
    nativeName: 'सिन्धी',
    flag: '🌸',
    color: 'text-[#9c7d1e]',
    bgLight: 'bg-[#fef9e8]',
    borderLight: 'border-[#f4d35e]',
    speechLang: ['sd-IN', 'hi-IN', 'sd'],
    sampleWord: 'प्रणाम',
  },
  zh: {
    code: 'zh',
    label: 'Chinese (Simplified)',
    nativeName: '简体中文',
    flag: '🇨🇳',
    color: 'text-[#c1121f]',
    bgLight: 'bg-[#fdf0f0]',
    borderLight: 'border-[#f4a261]',
    speechLang: ['zh-CN', 'zh-Hans', 'zh-SG', 'zh'],
    sampleWord: '你好',
  },
};

export const LANGUAGE_ORDER: SupportedLanguage[] = DEFAULT_ACTIVE_LANGUAGES;

export type AppMode = 'interactive' | 'broadcast';

export type LoopStage =
  | 'idle'
  | 'speaking_intro_prompt'
  | 'speaking_word'
  | 'listening'
  | 'speaking_childsaid_prompt'
  | 'speaking_success_prompt'
  | 'speaking_retry_prompt'
  | 'broadcast_padding'
  | 'advancing';

export interface WordStat {
  heard: number;
  spoken: number;
  lastInteracted?: number;
}

export type ParentStatsMap = Record<string, WordStat>;

