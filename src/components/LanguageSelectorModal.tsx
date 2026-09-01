import React, { useState, useEffect } from 'react';
import {
  Globe,
  Check,
  Volume2,
  X,
  Sparkles,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  SupportedLanguage,
  ALL_AVAILABLE_LANGUAGES,
  DEFAULT_ACTIVE_LANGUAGES,
  LANGUAGE_CONFIG,
} from '../types';
import { audioEngine } from '../utils/audioEngine';

interface LanguageSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeLanguages: SupportedLanguage[];
  onSaveLanguages: (languages: SupportedLanguage[]) => void;
}

export const LanguageSelectorModal: React.FC<LanguageSelectorModalProps> = ({
  isOpen,
  onClose,
  activeLanguages,
  onSaveLanguages,
}) => {
  const [selected, setSelected] = useState<SupportedLanguage[]>(activeLanguages);
  const [playingCode, setPlayingCode] = useState<SupportedLanguage | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Sync state whenever modal opens or props change
  useEffect(() => {
    if (isOpen) {
      setSelected(activeLanguages.length >= 1 ? activeLanguages : DEFAULT_ACTIVE_LANGUAGES);
      setNotice(null);
    }
  }, [isOpen, activeLanguages]);

  if (!isOpen) return null;

  const handleToggle = (lang: SupportedLanguage) => {
    audioEngine.playTapSound();
    setNotice(null);

    if (selected.includes(lang)) {
      if (selected.length <= 1) {
        setNotice('At least 1 active language is required.');
        return;
      }
      setSelected(selected.filter((item) => item !== lang));
    } else {
      if (selected.length >= 4) {
        setNotice('Maximum 4 active languages allowed. Deselect one first to add another.');
        return;
      }
      setSelected([...selected, lang]);
    }
  };

  const handleRemove = (e: React.MouseEvent, lang: SupportedLanguage) => {
    e.stopPropagation();
    audioEngine.playTapSound();
    setNotice(null);
    if (selected.length <= 1) {
      setNotice('At least 1 active language is required.');
      return;
    }
    setSelected(selected.filter((item) => item !== lang));
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    audioEngine.playTapSound();
    const copy = [...selected];
    const temp = copy[index - 1];
    copy[index - 1] = copy[index];
    copy[index] = temp;
    setSelected(copy);
  };

  const handleMoveDown = (index: number) => {
    if (index === selected.length - 1) return;
    audioEngine.playTapSound();
    const copy = [...selected];
    const temp = copy[index + 1];
    copy[index + 1] = copy[index];
    copy[index] = temp;
    setSelected(copy);
  };

  const handlePreviewSample = async (e: React.MouseEvent, lang: SupportedLanguage) => {
    e.stopPropagation();
    const cfg = LANGUAGE_CONFIG[lang];
    setPlayingCode(lang);
    try {
      await audioEngine.speak(cfg.sampleWord, lang);
    } finally {
      setPlayingCode(null);
    }
  };

  const handleResetToDefault = () => {
    audioEngine.playTapSound();
    setSelected([...DEFAULT_ACTIVE_LANGUAGES]);
    setNotice(null);
  };

  const handleSave = () => {
    if (selected.length >= 1 && selected.length <= 4) {
      audioEngine.playTapSound();
      onSaveLanguages(selected);
      onClose();
    }
  };

  const isValid = selected.length >= 1 && selected.length <= 4;

  return (
    <div
      id="language-selector-overlay"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="language-selector-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white rounded-[32px] border border-[#e4e3d5] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Modal Header */}
        <div className="p-5 sm:p-6 bg-[#faf9f3] border-b border-[#eceae0] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#3b7d80] text-white flex items-center justify-center shadow-sm">
              <Globe className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-[#2d312e] tracking-tight">
                  Choose Active Languages
                </h2>
                <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-[#f0f7ef] text-[#4a6b5d] border border-[#b2c9ab]/40">
                  {selected.length} Selected
                </span>
              </div>
              <p className="text-xs text-[#666] font-medium mt-0.5">
                Select from 1 to 4 languages for the toddler learning loop sequence.
              </p>
            </div>
          </div>

          <button
            id="close-lang-modal-btn"
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white border border-[#d8d6cb] flex items-center justify-center text-[#666] hover:text-black hover:bg-[#eceae0] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-6">
          {/* Active Loop Sequence Bar */}
          <div className="bg-[#f7f6ed] p-4 rounded-2xl border border-[#eceae0]">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-[#4a4a4a]">
                  Active Sequence Order ({selected.length} of 4)
                </span>
                <span className="text-[11px] font-bold text-[#3b7d80] bg-[#edf6f7] px-2 py-0.5 rounded-full">
                  {selected.length === 1
                    ? 'Single Language Mode'
                    : `Loops in order: ${selected.map((_, i) => i + 1).join(' → ')}`}
                </span>
              </div>
              <span className="text-[11px] font-bold text-[#888] hidden sm:inline">
                Reorder or remove
              </span>
            </div>

            {/* Sequence Slots (1 to 4) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((slotIdx) => {
                const lang = selected[slotIdx];
                const cfg = lang ? LANGUAGE_CONFIG[lang] : null;

                return (
                  <div
                    key={slotIdx}
                    className={`p-2.5 rounded-xl border flex flex-col items-center justify-between text-center relative transition min-h-[135px] ${
                      cfg
                        ? 'bg-white border-[#b2c9ab] shadow-xs'
                        : 'bg-white/40 border-dashed border-[#d8d6cb] text-[#999] justify-center'
                    }`}
                  >
                    <div className="w-full flex items-center justify-between px-1">
                      
                      {cfg && (
                        <button
                          type="button"
                          onClick={(e) => handleRemove(e, lang)}
                          className="text-[#999] hover:text-[#e63946] p-0.5 rounded transition"
                          title={`Remove ${cfg.label}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {cfg ? (
                      <div className="flex flex-col items-center my-1">
                        <span className="text-2xl mb-0.5">{cfg.flag}</span>
                        <span className="text-xs font-black text-[#333]">{cfg.label}</span>
                        <span className="text-[10px] text-[#777] font-semibold">
                          {cfg.nativeName}
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center text-[#aaa] py-2">
                        <span className="text-xs font-bold italic">
                          {slotIdx === selected.length ? '+ Available' : '(Empty Slot)'}
                        </span>
                      </div>
                    )}

                    {cfg ? (
                      /* Reorder arrows */
                      <div className="flex items-center gap-1 pt-1 border-t border-[#f0eee4] w-full justify-center">
                        <button
                          type="button"
                          onClick={() => handleMoveUp(slotIdx)}
                          disabled={slotIdx === 0}
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded transition ${
                            slotIdx === 0
                              ? 'text-[#ccc] cursor-not-allowed bg-transparent'
                              : 'text-[#666] hover:text-black bg-[#f0eee4] hover:bg-[#e4e2d5]'
                          }`}
                          title="Move earlier"
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveDown(slotIdx)}
                          disabled={slotIdx === selected.length - 1}
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded transition ${
                            slotIdx === selected.length - 1
                              ? 'text-[#ccc] cursor-not-allowed bg-transparent'
                              : 'text-[#666] hover:text-black bg-[#f0eee4] hover:bg-[#e4e2d5]'
                          }`}
                          title="Move later"
                        >
                          →
                        </button>
                      </div>
                    ) : (
                      <div className="h-5" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* User Notice or Validation Message */}
          {notice && (
            <div className="p-3 bg-[#fff8e6] border border-[#f4d35e] text-[#7d5e12] rounded-2xl text-xs font-bold flex items-center justify-between animate-in fade-in">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#e29578]" />
                <span>{notice}</span>
              </div>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-[#999] hover:text-black font-black"
              >
                ✕
              </button>
            </div>
          )}

          {/* 8 Available Languages Grid */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-black text-[#333] uppercase tracking-wider">
                All Available Languages (8)
              </h3>
              <span className="text-xs text-[#777]">
                Tap to toggle (1 to 4 allowed)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ALL_AVAILABLE_LANGUAGES.map((lang) => {
                const cfg = LANGUAGE_CONFIG[lang];
                const isSelected = selected.includes(lang);
                const orderIndex = selected.indexOf(lang);
                const isPlaying = playingCode === lang;

                return (
                  <div
                    key={lang}
                    onClick={() => handleToggle(lang)}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between select-none ${
                      isSelected
                        ? 'bg-[#f0f7ef] border-[#b2c9ab] shadow-sm scale-[1.01]'
                        : 'bg-white border-[#eceae0] hover:bg-[#faf9f5]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="text-3xl">{cfg.flag}</div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-sm text-[#222]">
                            {cfg.label}
                          </span>
                          <span className="text-xs text-[#777] font-bold">
                            {cfg.nativeName}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#888] font-medium flex items-center gap-1.5 mt-0.5">
                          <span>Sample: "{cfg.sampleWord}"</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Audio Sample Button */}
                      <button
                        type="button"
                        onClick={(e) => handlePreviewSample(e, lang)}
                        className={`p-2 rounded-full border transition ${
                          isPlaying
                            ? 'bg-[#3b7d80] text-white border-[#3b7d80]'
                            : 'bg-white text-[#555] border-[#d8d6cb] hover:bg-[#faf9f5]'
                        }`}
                        title={`Listen to sample in ${cfg.label}`}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>

                      {/* Selection Badge */}
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center font-black text-xs transition ${
                          isSelected
                            ? 'bg-[#4a6b5d] text-white shadow-xs'
                            : 'bg-[#f0eee4] text-[#888]'
                        }`}
                      >
                        {isSelected ? `#${orderIndex + 1}` : <Plus className="w-3.5 h-3.5 opacity-40" />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 bg-[#faf9f3] border-t border-[#eceae0] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleResetToDefault}
            className="flex items-center gap-1.5 text-xs font-bold text-[#666] hover:text-black px-3.5 py-2 rounded-full bg-white border border-[#d8d6cb] shadow-xs active:scale-95 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Standard (4 Languages)</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              id="save-languages-btn"
              type="button"
              onClick={handleSave}
              disabled={!isValid}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-xs sm:text-sm font-black transition shadow-sm ${
                isValid
                  ? 'bg-[#4a6b5d] text-white hover:bg-[#3d5a4e] shadow-[#4a6b5d]/30 active:scale-95'
                  : 'bg-[#e0ded5] text-[#888] cursor-not-allowed'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                Apply {selected.length} Language{selected.length === 1 ? '' : 's'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
