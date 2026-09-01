import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Plus,
  Edit2,
  Trash2,
  X,
  Check,
  Search,
  Sparkles,
  Volume2,
  RotateCcw,
  Palette,
  Smile,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  VocabItem,
  SupportedLanguage,
  ALL_AVAILABLE_LANGUAGES,
  LANGUAGE_CONFIG,
  LanguageEntry,
} from '../types';
import { audioEngine } from '../utils/audioEngine';
import {
  generateWordDetails,
  VOCAB_DICTIONARY,
  EMOJI_CATEGORIES,
  COLOR_SWATCH_OPTIONS,
  VISUAL_SWATCH_OPTIONS,
} from '../utils/wordGenerator';
import { translateEnglishWord } from '../utils/translationService';
import { recordingsStore } from '../utils/recordingsStore';

interface VocabManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  vocabList: VocabItem[];
  onSaveVocabList: (updatedList: VocabItem[]) => void;
  onResetToDefault: () => void;
}

export const VocabManagerModal: React.FC<VocabManagerModalProps> = ({
  isOpen,
  onClose,
  vocabList,
  onSaveVocabList,
  onResetToDefault,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [editingItem, setEditingItem] = useState<VocabItem | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // User input for English word
  const [englishInput, setEnglishInput] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);

  // Auto-generated & customizable details
  const [formCategory, setFormCategory] = useState('General');
  const [formEmoji, setFormEmoji] = useState('🌟');
  const [formVisualItem, setFormVisualItem] = useState('✨');
  const [formColorHex, setFormColorHex] = useState('#3b7d80');
  const [formTranslations, setFormTranslations] = useState<Record<SupportedLanguage, LanguageEntry>>({
    en: { text: '', phonetic: '', roman: '' },
    de: { text: '', phonetic: '', roman: '' },
    es: { text: '', phonetic: '', roman: '' },
    fr: { text: '', phonetic: '', roman: '' },
    it: { text: '', phonetic: '', roman: '' },
    hi: { text: '', phonetic: '', roman: '' },
    sd: { text: '', phonetic: '', roman: '' },
    zh: { text: '', phonetic: '', roman: '' },
  });

  // Customization pickers visibility
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [emojiCategoryFilter, setEmojiCategoryFilter] = useState('all');
  const [emojiSearchTerm, setEmojiSearchTerm] = useState('');
  const [showSwatchPicker, setShowSwatchPicker] = useState(false);

  // Debounce ref for translation
  const translateTimerRef = useRef<NodeJS.Timeout | null>(null);

  if (!isOpen) return null;

  const showBanner = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(null), 3500);
  };

  // Perform translation fetch
  const triggerTranslation = async (rawWord: string) => {
    if (!rawWord.trim()) return;

    // Set immediate defaults for metadata
    const generated = generateWordDetails(rawWord);
    setFormCategory(generated.category);
    setFormEmoji(generated.emoji);
    setFormVisualItem(generated.visualItem || '✨');
    setFormColorHex(generated.colorHex || '#3b7d80');

    setIsTranslating(true);
    try {
      const translated = await translateEnglishWord(rawWord);
      setFormTranslations(translated);
    } catch {
      setFormTranslations({
        en: generated.en,
        de: generated.de,
        es: generated.es,
        fr: generated.fr,
        it: generated.it,
        hi: generated.hi,
        sd: generated.sd,
        zh: generated.zh,
      });
    } finally {
      setIsTranslating(false);
    }
  };

  // Handle English input change and auto-translate
  const handleEnglishInputChange = (value: string) => {
    setEnglishInput(value);
    if (translateTimerRef.current) {
      clearTimeout(translateTimerRef.current);
    }

    if (!value.trim()) return;

    // Instant local preview
    const generated = generateWordDetails(value);
    setFormCategory(generated.category);
    setFormEmoji(generated.emoji);
    setFormVisualItem(generated.visualItem || '✨');
    setFormColorHex(generated.colorHex || '#3b7d80');
    setFormTranslations({
      en: generated.en,
      de: generated.de,
      es: generated.es,
      fr: generated.fr,
      it: generated.it,
      hi: generated.hi,
      sd: generated.sd,
      zh: generated.zh,
    });

    // Debounced live translation lookup
    translateTimerRef.current = setTimeout(() => {
      triggerTranslation(value);
    }, 300);
  };

  const handleOpenAddForm = () => {
    audioEngine.playTapSound();
    setEnglishInput('');
    setFormCategory('Actions');
    setFormEmoji('🌟');
    setFormVisualItem('✨');
    setFormColorHex('#3b7d80');
    setShowEmojiPicker(false);
    setShowSwatchPicker(false);
    setFormTranslations({
      en: { text: '', phonetic: '', roman: '' },
      de: { text: '', phonetic: '', roman: '' },
      es: { text: '', phonetic: '', roman: '' },
      fr: { text: '', phonetic: '', roman: '' },
      it: { text: '', phonetic: '', roman: '' },
      hi: { text: '', phonetic: '', roman: '' },
      sd: { text: '', phonetic: '', roman: '' },
      zh: { text: '', phonetic: '', roman: '' },
    });
    setEditingItem(null);
    setIsAddingNew(true);
  };

  const handleOpenEditForm = (item: VocabItem) => {
    audioEngine.playTapSound();
    setEnglishInput(item.en.text);
    setFormCategory(item.category || 'General');
    setFormEmoji(item.emoji || '✨');
    setFormVisualItem(item.visualItem || '✨');
    setFormColorHex(item.colorHex || '#3b7d80');
    setShowEmojiPicker(false);
    setShowSwatchPicker(false);
    setFormTranslations({
      en: item.en || { text: '', phonetic: '', roman: '' },
      de: item.de || { text: '', phonetic: '', roman: '' },
      es: item.es || { text: '', phonetic: '', roman: '' },
      fr: item.fr || { text: '', phonetic: '', roman: '' },
      it: item.it || { text: '', phonetic: '', roman: '' },
      hi: item.hi || { text: '', phonetic: '', roman: '' },
      sd: item.sd || { text: '', phonetic: '', roman: '' },
      zh: item.zh || { text: '', phonetic: '', roman: '' },
    });
    setEditingItem(item);
    setIsAddingNew(false);
  };

  const handleCloseForm = () => {
    setEditingItem(null);
    setIsAddingNew(false);
    setShowEmojiPicker(false);
    setShowSwatchPicker(false);
  };

  const handleSaveItem = () => {
    const rawEnglish = englishInput.trim();
    if (!rawEnglish) {
      showBanner('Please enter a word in English!');
      return;
    }

    const effectiveTranslations = formTranslations.en.text.trim()
      ? formTranslations
      : generateWordDetails(rawEnglish);

    const generatedMeta = generateWordDetails(rawEnglish);
    const category = formCategory || generatedMeta.category || 'General';
    const emoji = formEmoji || generatedMeta.emoji || '🌟';
    const visualItem = formVisualItem || generatedMeta.visualItem || '✨';
    const colorHex = formColorHex || generatedMeta.colorHex || '#3b7d80';

    const internalId = editingItem ? editingItem.id : String(Date.now());

    const newItem: VocabItem = {
      id: internalId,
      category,
      emoji,
      visualItem,
      colorHex,
      en: {
        text: (effectiveTranslations.en?.text || rawEnglish).trim(),
        phonetic: effectiveTranslations.en?.phonetic?.trim() || rawEnglish.toLowerCase(),
        roman: effectiveTranslations.en?.roman?.trim() || rawEnglish.toLowerCase(),
      },
      de: {
        text: (effectiveTranslations.de?.text || rawEnglish).trim(),
        phonetic: effectiveTranslations.de?.phonetic?.trim() || rawEnglish.toLowerCase(),
        roman: effectiveTranslations.de?.roman?.trim() || rawEnglish.toLowerCase(),
      },
      es: {
        text: (effectiveTranslations.es?.text || rawEnglish).trim(),
        phonetic: effectiveTranslations.es?.phonetic?.trim() || rawEnglish.toLowerCase(),
        roman: effectiveTranslations.es?.roman?.trim() || rawEnglish.toLowerCase(),
      },
      fr: {
        text: (effectiveTranslations.fr?.text || rawEnglish).trim(),
        phonetic: effectiveTranslations.fr?.phonetic?.trim() || rawEnglish.toLowerCase(),
        roman: effectiveTranslations.fr?.roman?.trim() || rawEnglish.toLowerCase(),
      },
      it: {
        text: (effectiveTranslations.it?.text || rawEnglish).trim(),
        phonetic: effectiveTranslations.it?.phonetic?.trim() || rawEnglish.toLowerCase(),
        roman: effectiveTranslations.it?.roman?.trim() || rawEnglish.toLowerCase(),
      },
      hi: {
        text: (effectiveTranslations.hi?.text || rawEnglish).trim(),
        phonetic: effectiveTranslations.hi?.phonetic?.trim() || rawEnglish.toLowerCase(),
        roman: effectiveTranslations.hi?.roman?.trim() || rawEnglish.toLowerCase(),
      },
      sd: {
        text: (effectiveTranslations.sd?.text || rawEnglish).trim(),
        phonetic: effectiveTranslations.sd?.phonetic?.trim() || rawEnglish.toLowerCase(),
        roman: effectiveTranslations.sd?.roman?.trim() || rawEnglish.toLowerCase(),
      },
      zh: {
        text: (effectiveTranslations.zh?.text || rawEnglish).trim(),
        phonetic: effectiveTranslations.zh?.phonetic?.trim() || rawEnglish.toLowerCase(),
        roman: effectiveTranslations.zh?.roman?.trim() || rawEnglish.toLowerCase(),
      },
    };

    let updated: VocabItem[];
    if (editingItem) {
      // Invalidate recordings for any language where the text was modified
      recordingsStore.handleVocabWordUpdated(editingItem, newItem);
      updated = vocabList.map((item) => (item.id === editingItem.id ? newItem : item));
      showBanner(`Updated "${newItem.en.text}" successfully!`);
    } else {
      updated = [...vocabList, newItem];
      showBanner(`Added "${newItem.en.text}" with translations across all 8 languages!`);
    }

    onSaveVocabList(updated);
    handleCloseForm();
  };

  const handleDeleteItem = (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to remove "${name}" from vocabulary?`)) {
      audioEngine.playTapSound();
      // Purge all parent recordings for this word from memory & IndexedDB
      recordingsStore.deleteRecordingsForWord(id);
      const updated = vocabList.filter((item) => item.id !== id);
      onSaveVocabList(updated);
      showBanner(`Removed "${name}" and its voice recordings from vocabulary.`);
    }
  };

  // Filter list
  const categories = Array.from(new Set(vocabList.map((item) => item.category)));

  const filteredVocab = vocabList.filter((item) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      item.en.text.toLowerCase().includes(term) ||
      (item.es?.text && item.es.text.toLowerCase().includes(term)) ||
      (item.de?.text && item.de.text.toLowerCase().includes(term)) ||
      (item.fr?.text && item.fr.text.toLowerCase().includes(term)) ||
      (item.it?.text && item.it.text.toLowerCase().includes(term)) ||
      (item.hi?.text && item.hi.text.toLowerCase().includes(term)) ||
      (item.sd?.text && item.sd.text.toLowerCase().includes(term)) ||
      (item.zh?.text && item.zh.text.toLowerCase().includes(term)) ||
      (item.category && item.category.toLowerCase().includes(term));
    const matchesCat = selectedCategory === 'all' || item.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  // Filter all emojis for emoji picker
  const allFlattenedEmojis = EMOJI_CATEGORIES.flatMap((c) => c.emojis);
  const activeEmojiList =
    emojiCategoryFilter === 'all'
      ? allFlattenedEmojis
      : EMOJI_CATEGORIES.find((c) => c.name === emojiCategoryFilter)?.emojis || [];

  return (
    <div
      id="vocab-manager-overlay"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="vocab-manager-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-white rounded-[32px] border border-[#e4e3d5] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Modal Header */}
        <div className="p-5 sm:p-6 bg-[#faf9f3] border-b border-[#eceae0] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#e29578] text-white flex items-center justify-center shadow-sm">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-[#2d312e] tracking-tight">
                  Vocabulary Manager
                </h2>
                <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-[#fbf0ec] text-[#c86b4f] border border-[#e29578]/40">
                  {vocabList.length} Words
                </span>
              </div>
              <p className="text-xs text-[#666] font-medium mt-0.5">
                Add words in English — automatic translations, phonetic guides, and customizable emojis & color swatches.
              </p>
            </div>
          </div>

          <button
            id="close-vocab-modal-btn"
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white border border-[#d8d6cb] flex items-center justify-center text-[#666] hover:text-black hover:bg-[#eceae0] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notification Banner */}
        {statusBanner && (
          <div className="bg-[#f0f7ef] border-b border-[#b2c9ab] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#4a6b5d] flex items-center justify-between">
            <span>{statusBanner}</span>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="text-[#666] hover:text-black font-black text-xs ml-2"
            >
              ✕
            </button>
          </div>
        )}

        {/* Modal Content */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-6 bg-[#fdfcf7]">
          {/* Main Controls & Search (List View) */}
          {!editingItem && !isAddingNew && (
            <>
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-60">
                    <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#999]" />
                    <input
                      type="text"
                      placeholder="Search words..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-white border border-[#eceae0] rounded-full focus:outline-none focus:ring-2 focus:ring-[#b2c9ab] font-medium"
                    />
                  </div>

                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="text-xs sm:text-sm bg-white border border-[#eceae0] rounded-full px-3.5 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-[#b2c9ab]"
                  >
                    <option value="all">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    id="add-new-vocab-btn"
                    onClick={handleOpenAddForm}
                    className="flex items-center gap-1.5 bg-[#4a6b5d] hover:bg-[#3d5a4e] text-white font-black px-4 py-2 rounded-full text-xs shadow-sm transition active:scale-95"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New Word</span>
                  </button>
                </div>
              </div>

              {/* Vocab Cards List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredVocab.map((vocab) => (
                  <div
                    key={vocab.id}
                    className="p-4 bg-white rounded-2xl border border-[#eceae0] shadow-xs flex flex-col justify-between hover:shadow-sm transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <span className="text-3xl">{vocab.emoji}</span>
                          {vocab.colorHex && (
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white shadow-xs absolute -bottom-1 -right-1"
                              style={{ backgroundColor: vocab.colorHex }}
                            />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-black text-base text-[#222]">
                              {vocab.en.text}
                            </h3>
                            {vocab.visualItem && (
                              <span className="text-xs text-[#888]">
                                ({vocab.visualItem})
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-bold text-[#888] flex items-center gap-2 mt-0.5">
                            <span className="bg-[#f7f6ed] text-[#666] px-2 py-0.5 rounded-full">
                              {vocab.category}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEditForm(vocab)}
                          className="p-2 text-[#4a6b5d] hover:bg-[#f0f7ef] rounded-full transition"
                          title="Edit word & translations"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(vocab.id, vocab.en.text)}
                          className="p-2 text-[#e63946] hover:bg-red-50 rounded-full transition"
                          title="Delete word"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Compact translation badges preview */}
                    <div className="mt-3 pt-2.5 border-t border-[#f0eee4] grid grid-cols-4 gap-1.5 text-[11px]">
                      {ALL_AVAILABLE_LANGUAGES.map((lang) => {
                        const tr = (vocab as any)[lang];
                        const cfg = LANGUAGE_CONFIG[lang];
                        return (
                          <div
                            key={lang}
                            className="bg-[#faf9f5] px-2 py-1 rounded-lg border border-[#eceae0] flex items-center justify-between"
                            title={`${cfg.label}: ${tr?.text || '-'}`}
                          >
                            <span className="text-xs">{cfg.flag}</span>
                            <span className="font-bold text-[#444] truncate max-w-[60px]">
                              {tr?.text || '-'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* EDIT / ADD FORM VIEW */}
          {(editingItem || isAddingNew) && (
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#eceae0] shadow-sm flex flex-col gap-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#eceae0]">
                <div>
                  <h3 className="text-base sm:text-lg font-black text-[#222] flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[#e29578]" />
                    {isAddingNew ? 'Add New Word' : `Edit "${editingItem?.en.text}"`}
                  </h3>
                  <p className="text-xs text-[#777]">
                    Type in English to auto-translate across all 8 languages. Customize the emoji, visual badge, and color swatch below.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCloseForm}
                  className="text-xs font-bold text-[#666] hover:text-black px-3 py-1.5 bg-[#f0eee4] rounded-full"
                >
                  Cancel
                </button>
              </div>

              {/* PRIMARY ENGLISH INPUT & AUTO-TRANSLATE HERO */}
              <div className="p-4 bg-[#faf9f3] rounded-2xl border border-[#eceae0] flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-black uppercase tracking-wider text-[#4a6b5d]">
                    English Word
                  </label>
                  {isTranslating ? (
                    <span className="text-xs font-bold text-[#3b7d80] flex items-center gap-1.5 animate-pulse">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Translating to 8 languages...
                    </span>
                  ) : englishInput ? (
                    <span className="text-xs font-bold text-[#4a6b5d] flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      Translated in 8 languages
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      autoFocus
                      placeholder="Type word (e.g. Apple, Cookie, Dog, Water, Jump, Sleep, Happy)..."
                      value={englishInput}
                      onChange={(e) => handleEnglishInputChange(e.target.value)}
                      className="w-full px-4 py-3 text-base sm:text-lg font-black bg-white border-2 border-[#b2c9ab] rounded-xl focus:outline-none focus:border-[#4a6b5d] text-[#222] shadow-xs"
                    />
                  </div>

                  {/* Active Emoji & Swatch Controls */}
                  <div className="flex items-center gap-2">
                    {/* Emoji selector button */}
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playTapSound();
                        setShowEmojiPicker(!showEmojiPicker);
                        setShowSwatchPicker(false);
                      }}
                      className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border transition shadow-xs ${
                        showEmojiPicker
                          ? 'bg-[#f0f7ef] border-[#4a6b5d] ring-2 ring-[#b2c9ab]'
                          : 'bg-white border-[#d8d6cb] hover:bg-[#faf9f5]'
                      }`}
                      title="Select Emoji"
                    >
                      <span className="text-2xl select-none">{formEmoji}</span>
                      <div className="text-left">
                        <span className="text-[10px] font-bold text-[#888] block uppercase leading-none">Emoji</span>
                        <span className="text-xs font-bold text-[#333] flex items-center gap-0.5">
                          Change {showEmojiPicker ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </span>
                      </div>
                    </button>

                    {/* Swatch & Color selector button */}
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playTapSound();
                        setShowSwatchPicker(!showSwatchPicker);
                        setShowEmojiPicker(false);
                      }}
                      className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border transition shadow-xs ${
                        showSwatchPicker
                          ? 'bg-[#f0f7ef] border-[#4a6b5d] ring-2 ring-[#b2c9ab]'
                          : 'bg-white border-[#d8d6cb] hover:bg-[#faf9f5]'
                      }`}
                      title="Select Color Swatch & Badge"
                    >
                      <div className="flex items-center -space-x-1">
                        <div
                          className="w-5 h-5 rounded-full border border-white shadow-xs"
                          style={{ backgroundColor: formColorHex }}
                        />
                        <span className="text-base select-none">{formVisualItem}</span>
                      </div>
                      <div className="text-left">
                        <span className="text-[10px] font-bold text-[#888] block uppercase leading-none">Swatch</span>
                        <span className="text-xs font-bold text-[#333] flex items-center gap-0.5">
                          Customize {showSwatchPicker ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </span>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Quick Suggestion Pills */}
                {isAddingNew && !englishInput && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <span className="text-[11px] font-bold text-[#888]">Quick suggestions:</span>
                    {['Cookie', 'Apple', 'Water', 'Cat', 'Dog', 'Car', 'Ball', 'Sleep', 'Hug', 'Smile', 'Duck', 'Milk'].map(
                      (suggest) => (
                        <button
                          key={suggest}
                          type="button"
                          onClick={() => handleEnglishInputChange(suggest)}
                          className="px-2.5 py-1 text-xs font-bold bg-white hover:bg-[#f0f7ef] border border-[#d8d6cb] rounded-full text-[#444] transition active:scale-95"
                        >
                          {VOCAB_DICTIONARY[suggest.toLowerCase()]?.emoji} {suggest}
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>

              {/* EXPANDABLE EMOJI PICKER WITH FULL OPTIONS */}
              {showEmojiPicker && (
                <div className="p-4 bg-white rounded-2xl border-2 border-[#b2c9ab] shadow-sm flex flex-col gap-3 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Smile className="w-4 h-4 text-[#e29578]" />
                      <h4 className="text-xs font-black uppercase tracking-wider text-[#333]">
                        Choose an Emoji (All options available)
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowEmojiPicker(false)}
                      className="text-xs font-bold text-[#888] hover:text-black"
                    >
                      Close Picker ✕
                    </button>
                  </div>

                  {/* Category Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEmojiCategoryFilter('all')}
                      className={`px-3 py-1 text-xs font-bold rounded-full border transition ${
                        emojiCategoryFilter === 'all'
                          ? 'bg-[#4a6b5d] text-white border-[#4a6b5d]'
                          : 'bg-[#faf9f5] text-[#555] border-[#eceae0] hover:bg-[#f0eee4]'
                      }`}
                    >
                      All Emojis ({allFlattenedEmojis.length})
                    </button>
                    {EMOJI_CATEGORIES.map((cat) => (
                      <button
                        key={cat.name}
                        type="button"
                        onClick={() => setEmojiCategoryFilter(cat.name)}
                        className={`px-3 py-1 text-xs font-bold rounded-full border transition flex items-center gap-1 ${
                          emojiCategoryFilter === cat.name
                            ? 'bg-[#4a6b5d] text-white border-[#4a6b5d]'
                            : 'bg-[#faf9f5] text-[#555] border-[#eceae0] hover:bg-[#f0eee4]'
                        }`}
                      >
                        <span>{cat.icon}</span>
                        <span>{cat.name}</span>
                      </button>
                    ))}
                  </div>

                  {/* Emoji Grid */}
                  <div className="p-2 bg-[#faf9f5] rounded-xl border border-[#eceae0] max-h-56 overflow-y-auto grid grid-cols-8 sm:grid-cols-12 md:grid-cols-16 gap-1.5">
                    {activeEmojiList.map((emojiChar, idx) => {
                      const isSelected = formEmoji === emojiChar;
                      return (
                        <button
                          key={`${emojiChar}-${idx}`}
                          type="button"
                          onClick={() => {
                            audioEngine.playTapSound();
                            setFormEmoji(emojiChar);
                          }}
                          className={`w-9 h-9 rounded-lg flex items-center justify-center text-xl hover:scale-125 transition-transform ${
                            isSelected
                              ? 'bg-[#b2c9ab] ring-2 ring-[#4a6b5d] shadow-sm'
                              : 'hover:bg-white'
                          }`}
                          title={emojiChar}
                        >
                          {emojiChar}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* EXPANDABLE SWATCH PICKER (COLOR PALETTES & VISUAL BADGES) */}
              {showSwatchPicker && (
                <div className="p-4 bg-white rounded-2xl border-2 border-[#b2c9ab] shadow-sm flex flex-col gap-4 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Palette className="w-4 h-4 text-[#3b7d80]" />
                      <h4 className="text-xs font-black uppercase tracking-wider text-[#333]">
                        Customize Swatch & Badge
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowSwatchPicker(false)}
                      className="text-xs font-bold text-[#888] hover:text-black"
                    >
                      Close ✕
                    </button>
                  </div>

                  {/* Color Palette Swatches */}
                  <div>
                    <span className="text-[11px] font-bold uppercase text-[#777] block mb-2">
                      1. Card Theme Color Swatch (Default selected automatically, click to change):
                    </span>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {COLOR_SWATCH_OPTIONS.map((swatch) => {
                        const isSelected = formColorHex.toLowerCase() === swatch.hex.toLowerCase();
                        return (
                          <button
                            key={swatch.hex}
                            type="button"
                            onClick={() => {
                              audioEngine.playTapSound();
                              setFormColorHex(swatch.hex);
                            }}
                            className={`p-2 rounded-xl border flex items-center gap-2 transition ${
                              isSelected
                                ? 'border-[#4a6b5d] ring-2 ring-[#4a6b5d] bg-[#f0f7ef]'
                                : 'border-[#eceae0] bg-white hover:bg-[#faf9f5]'
                            }`}
                          >
                            <span
                              className="w-4 h-4 rounded-full border border-white shadow-xs shrink-0"
                              style={{ backgroundColor: swatch.hex }}
                            />
                            <span className="text-[11px] font-bold text-[#333] truncate">
                              {swatch.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Visual Secondary Badge Swatches */}
                  <div>
                    <span className="text-[11px] font-bold uppercase text-[#777] block mb-2">
                      2. Visual Badge Icon (Optional corner badge):
                    </span>
                    <div className="p-2 bg-[#faf9f5] rounded-xl border border-[#eceae0] flex flex-wrap gap-1.5">
                      {VISUAL_SWATCH_OPTIONS.map((vIcon) => {
                        const isSelected = formVisualItem === vIcon;
                        return (
                          <button
                            key={vIcon}
                            type="button"
                            onClick={() => {
                              audioEngine.playTapSound();
                              setFormVisualItem(vIcon);
                            }}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center text-base hover:scale-125 transition ${
                              isSelected
                                ? 'bg-[#b2c9ab] ring-2 ring-[#4a6b5d] shadow-sm'
                                : 'bg-white border border-[#eceae0] hover:bg-[#fff]'
                            }`}
                          >
                            {vIcon}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* AUTO-GENERATED 8 LANGUAGES PREVIEW MATRIX */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-black uppercase tracking-wider text-[#333] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#3b7d80]" />
                    <span>Multilingual Translations & Phonetics (8 Languages)</span>
                  </h4>
                  <span className="text-[11px] font-bold text-[#4a6b5d] bg-[#f0f7ef] px-2.5 py-0.5 rounded-full border border-[#b2c9ab]/40">
                    Category: {formCategory}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ALL_AVAILABLE_LANGUAGES.map((lang) => {
                    const cfg = LANGUAGE_CONFIG[lang];
                    const entry = formTranslations[lang] || { text: '', phonetic: '', roman: '' };

                    return (
                      <div
                        key={lang}
                        className="p-3 bg-[#faf9f5] rounded-xl border border-[#eceae0] flex flex-col justify-between hover:border-[#d8d6cb] transition"
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-base">{cfg.flag}</span>
                            <span className="font-black text-xs text-[#222]">
                              {cfg.label}
                            </span>
                            <span className="text-[10px] text-[#888]">
                              ({cfg.nativeName})
                            </span>
                          </div>

                          {entry.text && (
                            <button
                              type="button"
                              onClick={() =>
                                audioEngine.playAudioOrTTS(
                                  `preview_${lang}`,
                                  entry.text || entry.roman || entry.phonetic,
                                  lang
                                )
                              }
                              className="p-1 hover:bg-white rounded-full text-[#666] hover:text-[#3b7d80] transition"
                              title="Listen pronunciation (TTS)"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 text-xs">
                          <div className="col-span-1 bg-white p-2 rounded-lg border border-[#eceae0]">
                            <span className="text-[9px] font-bold uppercase text-[#888] block">
                              Word
                            </span>
                            <input
                              type="text"
                              value={entry.text}
                              onChange={(e) =>
                                setFormTranslations((prev) => ({
                                  ...prev,
                                  [lang]: { ...prev[lang], text: e.target.value },
                                }))
                              }
                              placeholder="—"
                              className="font-black text-[#222] w-full bg-transparent focus:outline-none focus:ring-1 focus:ring-[#b2c9ab] rounded px-0.5"
                            />
                          </div>
                          <div className="col-span-1 bg-white p-2 rounded-lg border border-[#eceae0]">
                            <span className="text-[9px] font-bold uppercase text-[#888] block">
                              Phonetic
                            </span>
                            <input
                              type="text"
                              value={entry.phonetic}
                              onChange={(e) =>
                                setFormTranslations((prev) => ({
                                  ...prev,
                                  [lang]: { ...prev[lang], phonetic: e.target.value },
                                }))
                              }
                              placeholder="—"
                              className="font-semibold text-[#555] w-full bg-transparent focus:outline-none focus:ring-1 focus:ring-[#b2c9ab] rounded px-0.5"
                            />
                          </div>
                          <div className="col-span-1 bg-white p-2 rounded-lg border border-[#eceae0]">
                            <span className="text-[9px] font-bold uppercase text-[#888] block">
                              Roman
                            </span>
                            <input
                              type="text"
                              value={entry.roman}
                              onChange={(e) =>
                                setFormTranslations((prev) => ({
                                  ...prev,
                                  [lang]: { ...prev[lang], roman: e.target.value },
                                }))
                              }
                              placeholder="—"
                              className="font-semibold text-[#555] italic w-full bg-transparent focus:outline-none focus:ring-1 focus:ring-[#b2c9ab] rounded px-0.5"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#eceae0]">
                <button
                  type="button"
                  onClick={handleCloseForm}
                  className="px-4 py-2 text-xs font-bold text-[#666] hover:text-black rounded-full"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveItem}
                  className="px-6 py-2.5 bg-[#4a6b5d] hover:bg-[#3d5a4e] text-white text-xs sm:text-sm font-black rounded-full shadow-md active:scale-95 transition flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Done</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 bg-[#faf9f3] border-t border-[#eceae0] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset all vocabulary back to the default words?')) {
                audioEngine.playTapSound();
                onResetToDefault();
                showBanner('Vocabulary restored to standard default set.');
              }
            }}
            className="flex items-center gap-1.5 text-xs font-bold text-[#c86b4f] hover:text-[#b0583d] px-3.5 py-2 rounded-full bg-[#fbf0ec] border border-[#e29578]/40 shadow-xs active:scale-95 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Default Words</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 rounded-full bg-[#42473e] text-white text-xs font-bold hover:bg-black transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
