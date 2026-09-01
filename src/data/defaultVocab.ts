import { VocabItem } from '../types';
import rawVocabData from '../../public/vocab.json';

/**
 * Normalizes any incoming vocab item (whether simple string or rich object)
 */
export function normalizeVocabItem(raw: any, index: number): VocabItem {
  const id = String(raw?.id ?? index + 1);

  // Helper for converting string or object language entries
  const parseEntry = (val: any, fallbackText: string) => {
    if (typeof val === 'string') {
      return {
        text: val,
        phonetic: val,
        roman: val,
      };
    }
    if (val && typeof val === 'object') {
      return {
        text: val.text || fallbackText,
        phonetic: val.phonetic || val.text || fallbackText,
        roman: val.roman || val.phonetic || fallbackText,
      };
    }
    return {
      text: fallbackText,
      phonetic: fallbackText,
      roman: fallbackText,
    };
  };

  const enEntry = parseEntry(raw?.en, `Word ${id}`);
  const esEntry = parseEntry(raw?.es, enEntry.text);
  const hiEntry = parseEntry(raw?.hi, enEntry.text);
  const sdEntry = parseEntry(raw?.sd, enEntry.text);
  const deEntry = parseEntry(raw?.de, enEntry.text);
  const zhEntry = parseEntry(raw?.zh, enEntry.text);
  const frEntry = parseEntry(raw?.fr, enEntry.text);
  const itEntry = parseEntry(raw?.it, enEntry.text);

  // Category normalization & Capitalization
  let category = raw?.category || 'General';
  if (typeof category === 'string') {
    const lower = category.toLowerCase().trim();
    if (lower === 'number' || lower === 'numbers') category = 'Numbers';
    else if (lower === 'color' || lower === 'colors') category = 'Colors';
    else if (lower === 'action' || lower === 'actions') category = 'Actions';
    else if (lower === 'social') category = 'Social';
    else if (lower === 'feeling' || lower === 'feelings') category = 'Feelings';
    else if (lower === 'routine' || lower === 'routines') category = 'Routine';
    else {
      category = lower.charAt(0).toUpperCase() + lower.slice(1);
    }
  }

  return {
    id,
    category,
    emoji: raw?.emoji || '✨',
    visualItem: raw?.visualItem || '🌟',
    colorHex: raw?.colorHex || '#3b7d80',
    en: enEntry,
    es: esEntry,
    hi: hiEntry,
    sd: sdEntry,
    de: deEntry,
    zh: zhEntry,
    fr: frEntry,
    it: itEntry,
  };
}

/**
 * Single source of truth loaded directly from vocab.json
 */
export const DEFAULT_VOCABULARY: VocabItem[] = (rawVocabData as any[]).map((item, idx) =>
  normalizeVocabItem(item, idx)
);


