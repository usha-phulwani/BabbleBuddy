import { SupportedLanguage, LanguageEntry } from '../types';
import { generateWordDetails, VOCAB_DICTIONARY } from './wordGenerator';

// Language code mapping for external translation APIs
const API_LANG_MAP: Record<SupportedLanguage, string> = {
  en: 'en',
  de: 'de',
  es: 'es',
  fr: 'fr',
  it: 'it',
  hi: 'hi',
  sd: 'sd',
  zh: 'zh-CN',
};

/**
 * Transliterator for Sindhi Arabic script to Sindhi Devanagari script.
 */
export function sindhiArabicToDevanagari(arabicText: string): string {
  if (!arabicText) return '';
  // Check if string contains Arabic/Persian/Sindhi Arabic characters
  if (!/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(arabicText)) {
    return arabicText;
  }

  let text = arabicText;

  // Digraphs & contextual combinations
  const multiMap: [RegExp, string][] = [
    [/گھ|گه/g, 'घ'],
    [/جھ|جه/g, 'झ'],
    [/ٿ|تھ|ته/g, 'थ'],
    [/ڦ|پھ|په/g, 'फ'],
    [/ڇ|چھ|چه/g, 'छ'],
    [/ڌ|دھ|ده/g, 'ध'],
    [/ڍ|ڊھ|ڊه/g, 'ढ'],
    [/ڀ|بھ|به/g, 'भ'],
    [/ک|ڪھ|ڪه/g, 'ख'],
    [/آ/g, 'आ'],
    [/اِي|ائي/g, 'ई'],
    [/اُو|ائو/g, 'ऊ'],
    [/اِ/g, 'इ'],
    [/اُ/g, 'उ'],
    [/اي/g, 'ए'],
    [/او/g, 'ओ'],
  ];

  for (const [regex, repl] of multiMap) {
    text = text.replace(regex, repl);
  }

  // Single characters
  const charMap: Record<string, string> = {
    'ا': 'ा',
    'ب': 'ब',
    'ٻ': 'ब',
    'ت': 'त',
    'ٽ': 'ट',
    'ٺ': 'ठ',
    'ث': 'स',
    'پ': 'प',
    'ج': 'ज',
    'ڄ': 'ज',
    'ڃ': 'ञ',
    'چ': 'च',
    'ح': 'ह',
    'خ': 'ख',
    'د': 'द',
    'ڏ': 'द',
    'ڊ': 'ड',
    'ذ': 'ज़',
    'ر': 'र',
    'ڙ': 'ड़',
    'ز': 'ज़',
    'ژ': 'ज़',
    'س': 'स',
    'श': 'श',
    'ص': 'स',
    'ض': 'ज़',
    'ط': 'त',
    'ظ': 'ज़',
    'ع': '',
    'غ': 'ग़',
    'ف': 'फ़',
    'ق': 'क़',
    'ڪ': 'क',
    'ک': 'ख',
    'گ': 'ग',
    'ڳ': 'ग',
    'ڱ': 'ङ',
    'ل': 'ल',
    'म': 'म',
    'ن': 'न',
    'ڻ': 'ण',
    'ں': 'ं',
    'و': 'ो',
    'ه': 'ह',
    'ھ': 'ह',
    'ء': '',
    'ي': 'ी',
    'ى': 'ी',
    'ئ': 'इ',
    'ے': 'े',
    'َ': '',
    'ِ': 'ि',
    'ُ': 'ु',
    'ً': 'ं',
    'ٌ': 'ं',
    'ٍ': 'ं',
    'ّ': '',
  };

  let devanagari = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (charMap[ch] !== undefined) {
      if (ch === 'ا' && (i === 0 || text[i - 1] === ' ' || text[i - 1] === '\n')) {
        devanagari += 'अ';
      } else if (ch === 'و' && (i === 0 || text[i - 1] === ' ' || text[i - 1] === '\n')) {
        devanagari += 'ओ';
      } else if (ch === 'ي' && (i === 0 || text[i - 1] === ' ' || text[i - 1] === '\n')) {
        devanagari += 'इ';
      } else {
        devanagari += charMap[ch];
      }
    } else {
      devanagari += ch;
    }
  }

  return devanagari.trim() || arabicText;
}

/**
 * Approximate Roman phonetic representation generator for non-Latin / Latin scripts
 */
function createApproximateRoman(text: string, lang: SupportedLanguage): string {
  if (lang === 'en' || lang === 'es' || lang === 'de' || lang === 'fr' || lang === 'it') {
    return text.toLowerCase();
  }
  return text;
}

/**
 * Live translator that checks local dictionary first, then falls back to live translation API
 */
export async function translateEnglishWord(
  englishWord: string
): Promise<Record<SupportedLanguage, LanguageEntry>> {
  const clean = englishWord.trim().toLowerCase();
  if (!clean) {
    const fallback = generateWordDetails('word');
    return {
      en: fallback.en,
      de: fallback.de,
      es: fallback.es,
      fr: fallback.fr,
      it: fallback.it,
      hi: fallback.hi,
      sd: fallback.sd,
      zh: fallback.zh,
    };
  }

  // 1. Check local comprehensive dictionary first for instant zero-latency return
  if (VOCAB_DICTIONARY[clean]) {
    const dict = VOCAB_DICTIONARY[clean];
    return {
      en: dict.en,
      de: dict.de,
      es: dict.es,
      fr: dict.fr,
      it: dict.it,
      hi: dict.hi,
      sd: dict.sd,
      zh: dict.zh,
    };
  }

  // Base fallback from rule-based generator
  const baseGen = generateWordDetails(englishWord);
  const result: Record<SupportedLanguage, LanguageEntry> = {
    en: { text: englishWord.trim(), phonetic: clean, roman: clean },
    de: { ...baseGen.de },
    es: { ...baseGen.es },
    fr: { ...baseGen.fr },
    it: { ...baseGen.it },
    hi: { ...baseGen.hi },
    sd: { ...baseGen.sd },
    zh: { ...baseGen.zh },
  };

  // 2. Fetch live translations in parallel for all target languages
  const targetLanguages: SupportedLanguage[] = ['de', 'es', 'fr', 'it', 'hi', 'sd', 'zh'];

  await Promise.allSettled(
    targetLanguages.map(async (lang) => {
      try {
        const targetCode = API_LANG_MAP[lang];
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${targetCode}&dt=t&q=${encodeURIComponent(
          englishWord.trim()
        )}`;
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3500);

        const res = await fetch(url, { signal: controller.signal });
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json();
          if (data && data[0] && data[0][0] && data[0][0][0]) {
            let translatedText = String(data[0][0][0]).trim();
            if (lang === 'sd') {
              translatedText = sindhiArabicToDevanagari(translatedText);
            }
            if (translatedText) {
              result[lang] = {
                text: translatedText,
                phonetic: translatedText.toLowerCase(),
                roman: createApproximateRoman(translatedText, lang),
              };
            }
          }
        }
      } catch {
        // Keep rule-based fallback if offline or network error
      }
    })
  );

  return result;
}
