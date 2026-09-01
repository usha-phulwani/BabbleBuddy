import React, { useState, useEffect } from 'react';
import {
  Mic,
  Square,
  Play,
  Download,
  CheckCircle2,
  Trash2,
  Volume2,
  Sparkles,
  ChevronDown,
  ChevronUp,
  FolderDown,
  Search,
  Globe,
} from 'lucide-react';
import {
  VocabItem,
  SupportedLanguage,
  LANGUAGE_CONFIG,
  DEFAULT_ACTIVE_LANGUAGES,
  ALL_AVAILABLE_LANGUAGES,
} from '../types';
import {
  recordingsStore,
  GLOBAL_PROMPTS,
  GlobalPromptKey,
} from '../utils/recordingsStore';
import { audioEngine } from '../utils/audioEngine';

interface VoiceSetupStudioProps {
  vocabList: VocabItem[];
  isOpen: boolean;
  onToggleOpen: () => void;
  activeLanguages?: SupportedLanguage[];
  onOpenLanguageSelector?: () => void;
  onOpenVocabManager?: () => void;
}

export const VoiceSetupStudio: React.FC<VoiceSetupStudioProps> = ({
  vocabList,
  isOpen,
  onToggleOpen,
  activeLanguages = DEFAULT_ACTIVE_LANGUAGES,
  onOpenLanguageSelector,
  onOpenVocabManager,
}) => {
  const [activeRecordingKey, setActiveRecordingKey] = useState<string | null>(null);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [recordedCount, setRecordedCount] = useState(recordingsStore.getCount());
  const [isZipping, setIsZipping] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showAllLanguages, setShowAllLanguages] = useState(false);

  // Sync state with recordingsStore
  useEffect(() => {
    const unsubscribe = recordingsStore.subscribe(() => {
      setRecordedCount(recordingsStore.getCount());
      setActiveRecordingKey(recordingsStore.getCurrentRecordingKey());
    });
    return unsubscribe;
  }, []);

  const handleStartRecord = async (key: string) => {
    try {
      setStatusMessage(null);
      await recordingsStore.startRecording(key);
      setActiveRecordingKey(key);
    } catch (err: any) {
      setStatusMessage(`Microphone error: ${err?.message || 'Access denied'}`);
    }
  };

  const handleStopRecord = async () => {
    try {
      const rec = await recordingsStore.stopRecording();
      setActiveRecordingKey(null);
      if (rec) {
        setStatusMessage(`Saved recording for "${rec.key}"!`);
        setTimeout(() => setStatusMessage(null), 3000);
      }
    } catch (err: any) {
      setStatusMessage(`Recording error: ${err?.message}`);
    }
  };

  const handlePlayPreview = async (
    key: string,
    fallbackText: string,
    langCode: string = 'en'
  ) => {
    if (playingKey) {
      audioEngine.cancelSpeech();
      recordingsStore.stopActivePlayback();
      setPlayingKey(null);
      return;
    }

    setPlayingKey(key);
    try {
      if (recordingsStore.has(key)) {
        await recordingsStore.playRecording(key);
      } else {
        await audioEngine.speak(fallbackText, langCode);
      }
    } finally {
      setPlayingKey(null);
    }
  };

  const handleDelete = (key: string) => {
    recordingsStore.deleteRecording(key);
    setStatusMessage(`Removed recording for "${key}"`);
    setTimeout(() => setStatusMessage(null), 2500);
  };

  const handleDownloadAll = async () => {
    if (recordedCount === 0) {
      setStatusMessage('Please record at least one prompt or word before downloading.');
      return;
    }

    try {
      setIsZipping(true);
      await recordingsStore.downloadAllRecordingsZip('parent_voice_pack');
      setStatusMessage('Downloaded all recordings to ZIP successfully!');
      setTimeout(() => setStatusMessage(null), 4000);
    } catch (err: any) {
      setStatusMessage(`Export failed: ${err?.message}`);
    } finally {
      setIsZipping(false);
    }
  };

  const filteredVocab = vocabList.filter((item) => {
    const term = searchTerm.toLowerCase();
    return (
      item.en.text.toLowerCase().includes(term) ||
      item.es.text.toLowerCase().includes(term) ||
      item.hi.text.toLowerCase().includes(term) ||
      (item.hi.roman && item.hi.roman.toLowerCase().includes(term)) ||
      item.sd.text.toLowerCase().includes(term) ||
      (item.sd.roman && item.sd.roman.toLowerCase().includes(term)) ||
      item.category.toLowerCase().includes(term)
    );
  });

  return (
    <div
      id="voice-setup-studio-container"
      className="w-full max-w-5xl mx-auto mb-6 bg-white rounded-[32px] border border-[#e4e3d5] shadow-[0_12px_40px_rgba(0,0,0,0.06)] overflow-hidden transition-all duration-300"
    >
      {/* Header Bar with Toggle */}
      <div
        id="voice-setup-studio-header"
        onClick={onToggleOpen}
        className="w-full p-5 sm:p-6 bg-[#faf9f3] flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-[#f6f5ec] transition select-none border-b border-[#eceae0]"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#e29578] text-white flex items-center justify-center shadow-md shadow-[#e29578]/30">
            <Mic className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-black text-[#2d312e] tracking-tight">
                Parent Voice Recording Studio
              </h2>
              <span className="bg-[#b2c9ab]/30 text-[#2d312e] border border-[#b2c9ab] text-[11px] font-black px-2.5 py-0.5 rounded-full">
                {recordedCount} Voice Slots Active
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#666] font-medium mt-0.5">
              Record your real voice for prompts and words. All audio is automatically saved to your device database and persists across app visits!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleDownloadAll();
            }}
            disabled={recordedCount === 0 || isZipping}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-black transition shadow-sm ${
              recordedCount > 0
                ? 'bg-[#3b7d80] text-white hover:bg-[#2c5f61] shadow-[#3b7d80]/20 active:scale-95'
                : 'bg-[#e0ded5] text-[#888] cursor-not-allowed'
            }`}
          >
            <FolderDown className="w-4 h-4" />
            <span>{isZipping ? 'Packaging ZIP...' : 'Download All Recordings (.ZIP)'}</span>
          </button>

          <button
            type="button"
            className="w-9 h-9 rounded-full bg-white border border-[#d8d6cb] flex items-center justify-center text-[#555] shadow-xs"
            aria-label="Toggle Voice Studio"
          >
            {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Studio Content */}
      {isOpen && (
        <div className="p-5 sm:p-7 flex flex-col gap-8 bg-white">
          {/* Status / Alert Banner if active */}
          {statusMessage && (
            <div className="p-3.5 bg-[#f0f7ef] border border-[#b2c9ab] text-[#2c5f61] rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-between">
              <span>{statusMessage}</span>
              <button
                type="button"
                onClick={() => setStatusMessage(null)}
                className="text-[#666] hover:text-black font-black text-xs ml-2"
              >
                ✕
              </button>
            </div>
          )}

          {/* SECTION A: GLOBAL SYSTEM PROMPTS */}
          <div id="studio-section-global-prompts" className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-black uppercase tracking-wider text-[#e29578]">
                  Section A
                </span>
                <h3 className="text-base sm:text-lg font-black text-[#222]">
                  Global System Voice Prompts
                </h3>
                <p className="text-xs text-[#777]">
                  These 4 overarching prompts guide the toddler during Interactive Loop Mode (Mode A).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {GLOBAL_PROMPTS.map((prompt) => {
                const isRec = activeRecordingKey === prompt.key;
                const hasVoice = recordingsStore.has(prompt.key);
                const isPlaying = playingKey === prompt.key;

                return (
                  <div
                    key={prompt.key}
                    className={`rounded-2xl p-4 border transition-all flex flex-col justify-between ${
                      isRec
                        ? 'bg-[#ffe8e8] border-[#e63946] ring-2 ring-[#e63946]/30'
                        : hasVoice
                        ? 'bg-[#f4f9f4] border-[#b2c9ab]'
                        : 'bg-[#faf9f5] border-[#eceae0]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-black uppercase tracking-wider text-[#888]">
                          {prompt.id}
                        </span>
                        {hasVoice ? (
                          <span className="flex items-center gap-1 text-[11px] font-bold text-[#2a9d8f] bg-[#e6f4f1] px-2 py-0.5 rounded-full border border-[#2a9d8f]/30">
                            <CheckCircle2 className="w-3 h-3" />
                            Parent Voice
                          </span>
                        ) : (
                          <span className="text-[11px] font-bold text-[#888] bg-[#eee] px-2 py-0.5 rounded-full">
                            TTS Fallback
                          </span>
                        )}
                      </div>

                      <h4 className="font-black text-[#222] text-sm sm:text-base">
                        {prompt.title}
                      </h4>
                      <p className="text-sm font-bold text-[#e29578] italic mt-1">
                        "{prompt.text}"
                      </p>
                      <p className="text-[11px] text-[#777] mt-1.5 leading-relaxed">
                        {prompt.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#eceae0] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {!isRec ? (
                          <button
                            type="button"
                            onClick={() => handleStartRecord(prompt.key)}
                            className="flex items-center gap-1 bg-[#e63946] hover:bg-[#d62828] text-white text-xs font-black px-3 py-1.5 rounded-full shadow-xs active:scale-95 transition"
                            title="Record your voice"
                          >
                            <Mic className="w-3.5 h-3.5" />
                            <span>Record</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleStopRecord}
                            className="flex items-center gap-1 bg-[#222] hover:bg-black text-white text-xs font-black px-3 py-1.5 rounded-full animate-pulse active:scale-95 transition"
                            title="Stop Recording"
                          >
                            <Square className="w-3.5 h-3.5 fill-current" />
                            <span>Stop</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            handlePlayPreview(prompt.key, prompt.text, 'en')
                          }
                          className={`flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-full border transition ${
                            isPlaying
                              ? 'bg-[#3b7d80] text-white border-[#3b7d80]'
                              : 'bg-white text-[#444] border-[#d8d6cb] hover:bg-[#f5f5f0]'
                          }`}
                          title="Play preview"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{isPlaying ? 'Playing...' : 'Play'}</span>
                        </button>
                      </div>

                      {hasVoice && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              recordingsStore.downloadSingleRecording(prompt.key)
                            }
                            className="p-1.5 text-[#666] hover:text-[#222] rounded-full hover:bg-black/5"
                            title="Download audio file"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(prompt.key)}
                            className="p-1.5 text-[#e63946] hover:text-red-700 rounded-full hover:bg-red-50"
                            title="Delete recording"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SECTION B: VOCABULARY MATRIX */}
          <div id="studio-section-vocab-matrix" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-black uppercase tracking-wider text-[#3b7d80]">
                  Section B
                </span>
                <h3 className="text-base sm:text-lg font-black text-[#222]">
                  Vocabulary Matrix ({showAllLanguages ? 'All 8 Languages' : `${activeLanguages.length} Active Languages`})
                </h3>
                <p className="text-xs text-[#777]">
                  Record parent voice audio for each word.
                </p>
              </div>

              {/* Action buttons & Search filter */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAllLanguages(!showAllLanguages)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-white border border-[#d8d6cb] hover:bg-[#faf9f5] transition"
                >
                  <Globe className="w-3.5 h-3.5 text-[#3b7d80]" />
                  <span>
                    {showAllLanguages
                      ? `Show ${activeLanguages.length} Active Only`
                      : 'Show All 8 Languages'}
                  </span>
                </button>

                {onOpenLanguageSelector && (
                  <button
                    type="button"
                    onClick={onOpenLanguageSelector}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#f0f7ef] text-[#4a6b5d] border border-[#b2c9ab]/40 hover:bg-[#e4f1e2] transition"
                  >
                    <span>Change Active ({activeLanguages.length}) Languages</span>
                  </button>
                )}

                {onOpenVocabManager && (
                  <button
                    type="button"
                    onClick={onOpenVocabManager}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#fbf0ec] text-[#c86b4f] border border-[#e29578]/40 hover:bg-[#f6e2da] transition"
                  >
                    <span>Manage Words</span>
                  </button>
                )}

                <div className="relative w-full sm:w-56">
                  <Search className="w-4 h-4 text-[#888] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Filter vocabulary words..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs rounded-full border border-[#d8d6cb] bg-[#faf9f5] focus:outline-none focus:border-[#3b7d80] text-[#333]"
                  />
                </div>
              </div>
            </div>

            {/* Matrix Table */}
            {(() => {
              const displayedLangs = showAllLanguages ? ALL_AVAILABLE_LANGUAGES : activeLanguages;
              const langCount = displayedLangs.length;
              
              // Dynamic max width to hug columns comfortably based on number of active languages
              const maxWidthClass = 
                langCount === 1 
                  ? 'max-w-md' 
                  : langCount === 2 
                  ? 'max-w-2xl' 
                  : langCount === 3 
                  ? 'max-w-4xl' 
                  : 'max-w-full';

              return (
                <div className={`w-full ${maxWidthClass} overflow-x-auto rounded-2xl border border-[#eceae0] bg-white transition-all duration-200`}>
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#faf9f3] border-b border-[#eceae0] text-[#555] font-black uppercase tracking-wider text-[10px]">
                        <th className="py-3 px-4 w-40 sm:w-48 whitespace-nowrap">Word Item</th>
                        {displayedLangs.map((langCode) => {
                          const cfg = LANGUAGE_CONFIG[langCode] || LANGUAGE_CONFIG.en;
                          return (
                            <th key={langCode} className="py-3 px-3 min-w-[170px] sm:min-w-[200px]">
                              <div className="flex items-center gap-1.5">
                                <span>{cfg.flag}</span>
                                <span>{cfg.label}</span>
                              </div>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eceae0]">
                      {filteredVocab.map((vocab) => (
                        <tr key={vocab.id} className="hover:bg-[#faf9f5] transition">
                          {/* Word Title & Emoji */}
                          <td className="py-3 px-4 w-40 sm:w-48 align-top">
                            <div className="flex items-center gap-2">
                              <span className="text-2xl flex-shrink-0">{vocab.emoji}</span>
                              <div className="min-w-0">
                                <div className="font-black text-[#222] text-sm truncate">
                                  {vocab.en.text}
                                </div>
                                <div className="text-[10px] text-[#888] uppercase font-bold">
                                  {vocab.category}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Language Recording Columns */}
                          {displayedLangs.map((langCode) => {
                            const entry = (vocab as any)[langCode] || vocab.en;
                            const audioKey = `${vocab.id}_${langCode}`;
                            const isRec = activeRecordingKey === audioKey;
                            const hasVoice = recordingsStore.has(audioKey);
                            const isPlaying = playingKey === audioKey;

                            return (
                              <td key={langCode} className="py-2.5 px-3 align-top min-w-[170px] sm:min-w-[200px]">
                                <div
                                  className={`p-2.5 rounded-xl border flex flex-col justify-between h-full min-h-[90px] transition ${
                                    isRec
                                      ? 'bg-[#ffe8e8] border-[#e63946]'
                                      : hasVoice
                                      ? 'bg-[#f4f9f4] border-[#b2c9ab]'
                                      : 'bg-white border-[#eceae0]'
                                  }`}
                                >
                                  <div>
                                    <div className="font-bold text-[#222] text-xs">
                                      {entry.text}
                                    </div>
                                    <div className="text-[10px] text-[#777] italic">
                                      {entry.roman || entry.phonetic}
                                    </div>
                                  </div>

                                  <div className="mt-2 flex items-center justify-between gap-1 pt-1.5 border-t border-[#f0eee4]">
                                    <div className="flex items-center gap-1">
                                      {!isRec ? (
                                        <button
                                          type="button"
                                          onClick={() => handleStartRecord(audioKey)}
                                          className="p-1.5 bg-[#e63946] hover:bg-[#d62828] text-white rounded-full transition active:scale-95"
                                          title="Record"
                                        >
                                          <Mic className="w-3 h-3" />
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={handleStopRecord}
                                          className="p-1.5 bg-[#222] text-white rounded-full animate-pulse active:scale-95"
                                          title="Stop"
                                        >
                                          <Square className="w-3 h-3 fill-current" />
                                        </button>
                                      )}

                                      <button
                                        type="button"
                                        onClick={() =>
                                          handlePlayPreview(
                                            audioKey,
                                            entry.text || entry.roman || entry.phonetic,
                                            langCode
                                          )
                                        }
                                        className={`p-1.5 rounded-full border transition ${
                                          isPlaying
                                            ? 'bg-[#3b7d80] text-white border-[#3b7d80]'
                                            : 'bg-[#faf9f5] text-[#444] border-[#d8d6cb] hover:bg-[#eceae0]'
                                        }`}
                                        title={hasVoice ? 'Play recorded parent voice' : 'Play backup TTS voice'}
                                      >
                                        <Play className="w-3 h-3 fill-current" />
                                      </button>
                                    </div>

                                    {hasVoice && (
                                      <button
                                        type="button"
                                        onClick={() => handleDelete(audioKey)}
                                        className="p-1 text-[#e63946] hover:bg-red-50 rounded-full"
                                        title="Delete voice"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
