import React from 'react';
import {
  VocabItem,
  SupportedLanguage,
  LANGUAGE_CONFIG,
  LANGUAGE_ORDER,
  AppMode,
} from '../types';
import { 
  SkipForward,
  SkipBack,
  Volume2 } from 'lucide-react';

interface FlashCardProps {
  vocab: VocabItem;
  currentLanguage: SupportedLanguage;
  activeLanguages?: SupportedLanguage[];
  wordIndex: number;
  totalWords: number;
  isPlaying: boolean;
  onManualSpeak?: () => void;
  mode: AppMode;
  attemptCount: number;
  onPrevious?: () => void;
  onNext?: () => void;
}

export const FlashCard: React.FC<FlashCardProps> = ({
  vocab,
  currentLanguage,
  activeLanguages = LANGUAGE_ORDER,
  wordIndex,
  totalWords,
  isPlaying,
  onManualSpeak,
  mode,
  attemptCount,
  onPrevious,
  onNext,
}) => {
  const langMeta = LANGUAGE_CONFIG[currentLanguage] || LANGUAGE_CONFIG.en;
  const currentLangData = vocab[currentLanguage] || vocab.en;
  const anchorData = vocab.en;

  return (
    <div
      id="toddler-flashcard"
      className="relative w-full max-w-xl mx-auto rounded-[32px] bg-white border border-[#e4e3d5]/80 shadow-[0_8px_30px_rgba(0,0,0,0.04)] p-6 sm:p-8 flex flex-col justify-between h-[490px] sm:h-[510px] select-none"
    >
      {/* Top Tag */}
      <div className="w-full flex items-center justify-between gap-2 border-b border-[#f0eee4] pb-3 flex-shrink-0">
        <span className="text-[11px] sm:text-xs uppercase font-black tracking-[0.2em] text-[#e29578] truncate">
          Word {wordIndex + 1} of {totalWords} • {vocab.category}
        </span>

        {mode === 'interactive' && attemptCount > 0 ? (
          <span className="text-xs font-black text-[#c86b4f] bg-[#fbf0ec] px-3 py-1 rounded-full border border-[#e29578]/40 flex-shrink-0">
            Attempt {attemptCount} of 5
          </span>
        ) : (
          <span className="text-xs font-black text-[#4a6b5d] bg-[#f0f7ef] px-3 py-1 rounded-full border border-[#b2c9ab]/40 flex-shrink-0">
            {mode === 'broadcast' ? 'Continuous' : 'Ready'}
          </span>
        )}
      </div>

      {/* Center Hero: Giant Emoji, Picture Asset & Word with fixed height slots */}
      <div className="flex-1 flex flex-col items-center justify-center w-full py-1">
        {/* Visual Picture Badge / Swatch & Animated Big Emoji */}
        <div
          id="flashcard-visual-container"
          className="h-20 flex items-center justify-center gap-3 select-none cursor-pointer group"
          onClick={onManualSpeak}
          title="Tap to hear again!"
        >
          {/* Main Emoji with interactive scale */}
          <div
            id="flashcard-emoji"
            className="text-6xl sm:text-7xl transform transition-transform group-hover:scale-110 group-active:scale-95 duration-200 drop-shadow-sm"
          >
            {vocab.emoji}
          </div>

          {/* Color swatch or Number visual picture representation */}
          {vocab.colorHex && (
            <div
              id="flashcard-color-swatch"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl shadow-inner border-4 border-white shadow-black/10 flex items-center justify-center text-xl transition-transform group-hover:scale-105"
              style={{ backgroundColor: vocab.colorHex }}
            >
              {vocab.visualItem && (
                <span className="drop-shadow filter drop-shadow-sm">
                  {vocab.visualItem}
                </span>
              )}
            </div>
          )}

          {/* If Number with count visual items */}
          {!vocab.colorHex && vocab.visualItem && (
            <div
              id="flashcard-visual-items"
              className="bg-[#f7f6ed] px-3 py-1.5 rounded-2xl border border-[#eceae0] text-lg sm:text-xl font-bold tracking-wider"
            >
              {vocab.visualItem}
            </div>
          )}
        </div>

        {/* Target Word in Large Typography with auto-scale for longer phrases */}
        <div className="h-20 sm:h-24 flex items-center justify-center w-full px-2 text-center">
          <h1
            id="flashcard-word-title"
            className={`font-black text-[#333] tracking-tight leading-tight drop-shadow-sm line-clamp-2 ${
              currentLangData.text.length > 12
                ? 'text-3xl sm:text-4xl'
                : currentLangData.text.length > 7
                ? 'text-4xl sm:text-5xl'
                : 'text-5xl sm:text-6xl'
            }`}
            dir={currentLanguage === 'sd' ? 'rtl' : 'ltr'}
          >
            {currentLangData.text}
          </h1>
        </div>

        {/* Transliteration / Romanized reading (Fixed Height Container to prevent layout shifts) */}
        <div className="h-8 flex items-center justify-center w-full">
          {(currentLangData.roman || currentLangData.phonetic) &&
          currentLangData.phonetic !== currentLangData.text ? (
            <div
              id="flashcard-phonetic"
              className="text-sm sm:text-base font-bold text-[#e29578] bg-[#fbf0ec] px-4 py-0.5 rounded-full border border-[#e29578]/30 truncate max-w-full"
            >
              "{currentLangData.roman || currentLangData.phonetic}"
            </div>
          ) : (
            <div className="h-0 opacity-0 pointer-events-none" aria-hidden="true" />
          )}
        </div>

        {/* Anchor English Subtitle (Fixed Height Container to prevent layout shifts) */}
        <div className="h-6 flex items-center justify-center w-full">
          {currentLanguage !== 'en' ? (
            <div
              id="flashcard-anchor"
              className="text-xs sm:text-sm font-semibold text-[#888] truncate"
            >
              Anchor English: <span className="text-[#4a4a4a] font-bold">{anchorData.text}</span>
            </div>
          ) : (
            <div className="h-0 opacity-0 pointer-events-none" aria-hidden="true" />
          )}
        </div>
      </div>

      {/* 4-Language Sequence Indicators & Bottom Buttons (Strict Fixed Layout) */}
      <div className="w-full pt-3 border-t border-[#f0eee4] flex flex-col gap-3 flex-shrink-0">
        <div className="flex gap-2 sm:gap-3 w-full justify-center">
          {activeLanguages.map((langKey) => {
            const isCurrent = langKey === currentLanguage;
            const isCompleted =
              activeLanguages.indexOf(langKey) <
              activeLanguages.indexOf(currentLanguage);
            const cfg = LANGUAGE_CONFIG[langKey] || LANGUAGE_CONFIG.en;

            return (
              <div
                key={langKey}
                className={`flex-1 flex flex-col items-center justify-center py-2 px-1 sm:px-2.5 rounded-2xl sm:rounded-full border-2 transition-all duration-200 ${
                  isCurrent
                    ? 'border-[#b2c9ab] bg-[#f0f7ef] text-[#4a6b5d] font-black scale-105 shadow-sm'
                    : isCompleted
                    ? 'border-[#a8dadc]/60 bg-[#edf6f7] text-[#3b7d80] font-bold'
                    : 'border-transparent bg-[#fafafa] text-[#aaa] font-medium'
                }`}
              >
                <div className="flex items-center gap-1 text-xs sm:text-sm">
                  <span>{cfg.flag}</span>
                  <span className="font-extrabold truncate">{cfg.label}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Audio repeat & Navigation triggers */}
        <div className="flex items-center justify-center gap-3 h-12">
          {onPrevious && (
            <button
              id="step-previous-word-btn"
              type="button"
              onClick={onPrevious}
              className="p-3 rounded-full bg-white hover:bg-[#faf9f5] text-[#4a4a4a] border border-[#eceae0] shadow-sm transition active:scale-95 flex items-center justify-center"
              title="Previous language / word"
            >
              <SkipBack className="w-5 h-5" />
            </button>
          )}

          <button
            id="repeat-speech-btn"
            type="button"
            onClick={onManualSpeak}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#4a6b5d] bg-[#f0f7ef] hover:bg-[#e4f1e2] px-4 py-2.5 rounded-full border border-[#b2c9ab]/40 transition active:scale-95"
          >
            <Volume2 className="w-4 h-4" />
            <span>Tap to Replay Sound</span>
          </button>

          {onNext && (
            <button
              id="step-next-word-btn"
              type="button"
              onClick={onNext}
              className="p-3 rounded-full bg-white hover:bg-[#faf9f5] text-[#4a4a4a] border border-[#eceae0] shadow-sm transition active:scale-95 flex items-center justify-center"
              title="Next language / word"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
