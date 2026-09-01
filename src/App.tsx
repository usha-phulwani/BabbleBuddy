/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Volume2,
  Mic,
  Sparkles,
  Radio,
  Settings,
  RefreshCw,
  Award,
  BookOpen,
  Headphones,
  CheckCircle2,
  Lock,
  Unlock,
  Globe,
  RotateCcw,
} from 'lucide-react';

import {
  VocabItem,
  SupportedLanguage,
  DEFAULT_ACTIVE_LANGUAGES,
  ALL_AVAILABLE_LANGUAGES,
  LANGUAGE_CONFIG,
  AppMode,
  LoopStage,
  ParentStatsMap,
} from './types';

import { DEFAULT_VOCABULARY, normalizeVocabItem } from './data/defaultVocab';
import { audioEngine } from './utils/audioEngine';
import { micRecognizer } from './utils/speechRecognition';
import { recordingsStore } from './utils/recordingsStore';
import { transientChildAudio } from './utils/childAudioStore';

import { ErrorBanner } from './components/ErrorBanner';
import { ModeSelector } from './components/ModeSelector';
import { FlashCard } from './components/FlashCard';
import { InteractionLoopDisplay } from './components/InteractionLoopDisplay';
import { VoiceSetupStudio } from './components/VoiceSetupStudio';
import { ParentTracker } from './components/ParentTracker';
import { LanguageSelectorModal } from './components/LanguageSelectorModal';
import { VocabManagerModal } from './components/VocabManagerModal';

export default function App() {
  // --- STATE MANAGEMENT ---
  const [vocabList, setVocabList] = useState<VocabItem[]>([]);
  const [isLoadingVocab, setIsLoadingVocab] = useState(true);
  const [vocabError, setVocabError] = useState<string | null>(null);

  // Active 4 Languages State (persisted in localStorage)
  const [activeLanguages, setActiveLanguages] = useState<SupportedLanguage[]>(() => {
    try {
      const saved = localStorage.getItem('babblebuddy_active_languages');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 1) {
          return parsed;
        }
      }
    } catch {}
    return DEFAULT_ACTIVE_LANGUAGES;
  });

  // Modal Open States
  const [isLangSelectorOpen, setIsLangSelectorOpen] = useState(false);
  const [isVocabManagerOpen, setIsVocabManagerOpen] = useState(false);
  const [isStudioOpen, setIsStudioOpen] = useState(false);

  // App Playback State
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasPlayedAnyWord, setHasPlayedAnyWord] = useState(false);
  const [loopSessionKey, setLoopSessionKey] = useState(0);
  const [mode, setMode] = useState<AppMode>('interactive');
  const [wordIndex, setWordIndex] = useState(0);
  const [langIndex, setLangIndex] = useState(0); // Index into activeLanguages (0..3)
  const [attemptCount, setAttemptCount] = useState(1);
  const [loopStage, setLoopStage] = useState<LoopStage>('idle');

  // Timers and interactive feedback
  const [timerSeconds, setTimerSeconds] = useState(10);
  const [maxTimerSeconds, setMaxTimerSeconds] = useState(10);
  const [audioLevel, setAudioLevel] = useState(0);
  const [lastSpokenTranscript, setLastSpokenTranscript] = useState<string>('');
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  // Transient instant replay indicator
  const [isPlayingChildPlayback, setIsPlayingChildPlayback] = useState(false);

  // Parental Progress Tracker
  const [parentStats, setParentStats] = useState<ParentStatsMap>(() => {
    try {
      const saved = localStorage.getItem('toddler_parent_stats');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Active loop tracking refs to prevent race conditions
  const isRunningRef = useRef(false);
  const abortControllerRef = useRef<boolean>(false);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Persist parent stats
  useEffect(() => {
    try {
      localStorage.setItem('toddler_parent_stats', JSON.stringify(parentStats));
    } catch {}
  }, [parentStats]);

  // Persist active languages
  useEffect(() => {
    try {
      localStorage.setItem('babblebuddy_active_languages', JSON.stringify(activeLanguages));
    } catch {}
  }, [activeLanguages]);

  // --- 1. DECOUPLED DATA LOADING ARCHITECTURE ---
  const loadVocabFile = useCallback(async (forcedUrl?: string) => {
    setIsLoadingVocab(true);
    setVocabError(null);

    // Check if custom vocabulary has been saved locally first
    try {
      const savedCustom = localStorage.getItem('babblebuddy_custom_vocab');
      if (savedCustom) {
        const parsed = JSON.parse(savedCustom);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const normalized = parsed.map((item, idx) => normalizeVocabItem(item, idx));
          setVocabList(normalized);
          window.toddlerVocab = normalized;
          setIsLoadingVocab(false);
          setVocabError(null);
          return;
        }
      }
    } catch {}

    const urlsToTry = forcedUrl
      ? [forcedUrl]
      : ['vocab.json', '/vocab.json', './vocab.json'];

    let loadedData: VocabItem[] | null = null;
    let lastErrMsg = '';

    for (const url of urlsToTry) {
      try {
        const res = await fetch(url, { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json) && json.length > 0 && json[0].en) {
            loadedData = json;
            break;
          }
        }
      } catch (err: any) {
        lastErrMsg = err?.message || 'Network request failed';
      }
    }

    if (loadedData) {
      const normalized = loadedData.map((item, idx) => normalizeVocabItem(item, idx));
      setVocabList(normalized);
      window.toddlerVocab = normalized; // Global tracking variable
      setIsLoadingVocab(false);
      setVocabError(null);
    } else {
      // Use built-in default vocabulary
      setVocabList(DEFAULT_VOCABULARY);
      window.toddlerVocab = DEFAULT_VOCABULARY;
      setVocabError('Error loading vocab.json. Using default vocabulary list.');
      setIsLoadingVocab(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadVocabFile();
  }, [loadVocabFile]);

  // Handle saving new languages
  const handleSaveLanguages = (newActiveLanguages: SupportedLanguage[]) => {
    setActiveLanguages(newActiveLanguages);
    setLangIndex(0);
  };

  // Handle saving updated vocabulary list
  const handleSaveVocabList = (newVocab: VocabItem[]) => {
    setVocabList(newVocab);
    window.toddlerVocab = newVocab;
    try {
      localStorage.setItem('babblebuddy_custom_vocab', JSON.stringify(newVocab));
    } catch {}
    // Clean up any recordings for deleted words
    recordingsStore.syncWithVocabList(newVocab);
    setWordIndex(0);
    setLangIndex(0);
  };

  // Reset to default vocabulary
  const handleResetVocabToDefault = () => {
    localStorage.removeItem('babblebuddy_custom_vocab');
    setVocabList(DEFAULT_VOCABULARY);
    window.toddlerVocab = DEFAULT_VOCABULARY;
    // Clean up recordings for words that don't exist in standard defaults
    recordingsStore.syncWithVocabList(DEFAULT_VOCABULARY);
    setWordIndex(0);
    setLangIndex(0);
  };

  // --- 2. HARDWARE AUDIO HANDSHAKING & UNLOCK ---
  const handleExplicitUnlock = async () => {
    const success = await audioEngine.unlockAudio();
    if (success) {
      setAudioUnlocked(true);
    }
  };

  // Confetti helper
  const triggerCelebration = () => {
    try {
      audioEngine.playCheerChime();
      confetti({
        particleCount: 50,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#b2c9ab', '#e29578', '#f4d35e', '#3b7d80', '#c86b4f'],
      });
    } catch {}
  };

  // Helper to safely step word/language indices forward
  const advanceLanguageOrWord = useCallback(() => {
    setAttemptCount(1);
    setLangIndex((prevLang) => {
      const nextLang = prevLang + 1;
      if (nextLang < activeLanguages.length) {
        return nextLang;
      } else {
        // Advanced through all 4 languages for this word! Advance word index
        setWordIndex((prevWord) => (prevWord + 1) % (vocabList.length || 1));
        return 0;
      }
    });
  }, [activeLanguages.length, vocabList.length]);

  // Manual Previous Word/Language
  const stepPrevious = () => {
    setAttemptCount(1);
    setLangIndex((prevLang) => {
      if (prevLang > 0) {
        return prevLang - 1;
      } else {
        setWordIndex((prevWord) =>
          prevWord > 0 ? prevWord - 1 : Math.max(0, vocabList.length - 1)
        );
        return Math.max(0, activeLanguages.length - 1);
      }
    });
  };

  // Manual Next Word/Language
  const stepNext = () => {
    advanceLanguageOrWord();
  };

  // Manual "Child Spoke" Breakout Button (Parent verified)
  // Stops listening, plays "Child said...", plays raw recording, plays "Great job!", pauses for 2 seconds, then advances
  const handleToddlerSpokeManual = async () => {
    if (!isPlaying || vocabList.length === 0) return;

    // 1. Stop mic and get transient audio
    const transientClip = await micRecognizer.stop();

    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }

    const currentWord = vocabList[wordIndex];
    if (currentWord) {
      setParentStats((prev) => {
        const existing = prev[currentWord.id] || { heard: 0, spoken: 0 };
        return {
          ...prev,
          [currentWord.id]: {
            ...existing,
            spoken: existing.spoken + 1,
            lastInteracted: Date.now(),
          },
        };
      });
    }

    setLastSpokenTranscript('Child Spoke! 🌟');
    triggerCelebration();

    // 2. Play reward prompt ("Great job!") immediately upon child speaking confirmation
    setLoopStage('speaking_success_prompt');
    await audioEngine.playAudioOrTTS('prompt_reward', 'Great job!', 'en');

    // 3. Play "Child said..." prompt, then immediately play back the child's recorded voice
    if (transientClip && transientClip.audioUrl) {
      setIsPlayingChildPlayback(true);
      setLoopStage('speaking_childsaid_prompt');
      await audioEngine.playAudioOrTTS('prompt_childsaid', 'Child said...', 'en');
      await transientChildAudio.playAndForget(transientClip.audioUrl);
      setIsPlayingChildPlayback(false);
    }

    // 4. 2-second pause before playing next word/language
    setTimerSeconds(2);
    setMaxTimerSeconds(2);
    const pauseStart = Date.now();
    timerIntervalRef.current = setInterval(() => {
      const elapsed = (Date.now() - pauseStart) / 1000;
      const remain = Math.max(0, 2 - elapsed);
      setTimerSeconds(remain);
    }, 100);

    await new Promise((res) => setTimeout(res, 2000));
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }

    // 5. Advance to next word/language
    advanceLanguageOrWord();
  };

  // Manual Replay Word Audio
  const handleManualReplay = () => {
    if (vocabList.length === 0) return;
    const currentWord = vocabList[wordIndex];
    const currentLangKey = activeLanguages[langIndex] || activeLanguages[0] || 'en';
    const audioKey = `${currentWord.id}_${currentLangKey}`;
    const langEntry = (currentWord as any)[currentLangKey] || currentWord.en;
    const textToSpeak = langEntry?.text || langEntry?.roman || langEntry?.phonetic || '';

    audioEngine.playAudioOrTTS(audioKey, textToSpeak, currentLangKey);
  };

  // Restart learning loop from the 1st word
  const handleRestartLoop = async () => {
    if (!audioUnlocked) {
      await handleExplicitUnlock();
    }
    audioEngine.playTapSound();

    // Stop current speech, mic & timer
    micRecognizer.stop();
    audioEngine.cancelSpeech();
    transientChildAudio.cleanupCurrentAudio();
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }

    // Reset loop pointers to word 1 (index 0) and language 1 (index 0)
    setWordIndex(0);
    setLangIndex(0);
    setAttemptCount(1);
    setHasPlayedAnyWord(true);
    setLoopSessionKey((prev) => prev + 1);
    setIsPlaying(true);
  };

  // --- 3. PSYCHOLOGICAL PROMPT-STITCHING & LOOPING ENGINE ---
  useEffect(() => {
    if (!isPlaying || vocabList.length === 0 || vocabError) {
      micRecognizer.stop();
      audioEngine.cancelSpeech();
      transientChildAudio.cleanupCurrentAudio();
      setLoopStage('idle');
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      return;
    }

    let isAborted = false;
    abortControllerRef.current = false;
    setHasPlayedAnyWord(true);

    const currentWord = vocabList[wordIndex];
    if (!currentWord) return;

    const currentLangKey = activeLanguages[langIndex] || activeLanguages[0] || 'en';
    const langEntry = (currentWord as any)[currentLangKey] || currentWord.en;
    const textToSpeak = langEntry?.text || langEntry?.roman || langEntry?.phonetic || '';
    const audioWordKey = `${currentWord.id}_${currentLangKey}`;

    // Record "Heard Count" once per word pass
    setParentStats((prev) => {
      const existing = prev[currentWord.id] || { heard: 0, spoken: 0 };
      return {
        ...prev,
        [currentWord.id]: {
          ...existing,
          heard: existing.heard + 1,
          lastInteracted: Date.now(),
        },
      };
    });

    const runInteractiveStep = async () => {
      if (isAborted) return;

      // a. Play Global Prompt 1 ("Can you say...")
      setLoopStage('speaking_intro_prompt');
      await audioEngine.playAudioOrTTS('prompt_intro', 'Can you say...', 'en');
      if (isAborted) return;

      // b. The absolute instant Global Prompt 1 ends, automatically play the target word
      setLoopStage('speaking_word');
      await audioEngine.playAudioOrTTS(audioWordKey, textToSpeak, currentLangKey);
      if (isAborted) return;

      // c. The absolute instant the word audio ends, open device microphone for listening & transiently record child voice
      setLoopStage('listening');
      setTimerSeconds(10);
      setMaxTimerSeconds(10);

      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      const startTime = Date.now();
      timerIntervalRef.current = setInterval(() => {
        const elapsed = (Date.now() - startTime) / 1000;
        const remain = Math.max(0, 10 - elapsed);
        setTimerSeconds(remain);
      }, 100);

      let handled = false;

      // Start microphone listening window with live sound level meter and transient voice capture
      await micRecognizer.startListening({
        timeoutSeconds: 10,
        onAudioLevel: (level) => {
          setAudioLevel(level);
        },
        onTimeout: async () => {
          if (handled || isAborted) return;
          handled = true;
          if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);

          // Discard unused clip
          transientChildAudio.cleanupCurrentAudio();

          // e. 10 seconds pass without parent validating: play Prompt 3 ("Let's try again!"), wait for it to finish
          setLoopStage('speaking_retry_prompt');
          await audioEngine.playAudioOrTTS('prompt_tryagain', "Let's try again!", 'en');
          if (isAborted) return;

          if (attemptCount < 5) {
            setAttemptCount((prev) => prev + 1);
            // Repeat steps (a) through (e) for the same word
            runInteractiveStep();
          } else {
            // Hit 5 attempts, advance to next language/word
            setAttemptCount(1);
            advanceLanguageOrWord();
          }
        },
      });
    };

    const runBroadcastStep = async () => {
      if (isAborted) return;

      // Mode B (Continuous Broadcast):
      // a. Completely disable and bypass the microphone (no speech recognition)
      micRecognizer.stop();
      transientChildAudio.cleanupCurrentAudio();

      // b. Sequentially play parent recordings back-to-back across active languages (No global prompts)
      setLoopStage('speaking_word');
      await audioEngine.playAudioOrTTS(audioWordKey, textToSpeak, currentLangKey);
      if (isAborted) return;

      // c. Mandatory 4-second padding delay after each word audio ends
      setLoopStage('broadcast_padding');
      setTimerSeconds(4);
      setMaxTimerSeconds(4);

      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      const startTime = Date.now();
      timerIntervalRef.current = setInterval(() => {
        const elapsed = (Date.now() - startTime) / 1000;
        const remain = Math.max(0, 4 - elapsed);
        setTimerSeconds(remain);
      }, 100);

      await new Promise((res) => setTimeout(res, 4000));
      if (isAborted) return;

      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      advanceLanguageOrWord();
    };

    if (mode === 'interactive') {
      runInteractiveStep();
    } else {
      runBroadcastStep();
    }

    return () => {
      isAborted = true;
      abortControllerRef.current = true;
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      micRecognizer.stop();
      audioEngine.cancelSpeech();
      transientChildAudio.cleanupCurrentAudio();
    };
  }, [
    isPlaying,
    wordIndex,
    langIndex,
    mode,
    vocabList,
    activeLanguages,
    advanceLanguageOrWord,
    loopSessionKey,
  ]);

  // Current word & language
  const currentWordItem = vocabList[wordIndex];
  const currentLanguageKey = activeLanguages[langIndex] || activeLanguages[0] || 'en';

  return (
    <div
      id="babblebuddy-app-root"
      className="min-h-screen bg-[#faf9f5] text-[#2b2b2b] flex flex-col justify-between p-3 sm:p-6 select-none font-sans"
    >
      {/* Top Header & Quick Actions */}
      <header
        id="app-header"
        className="w-full max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#e4e3d5]"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#e29578] flex items-center justify-center text-white shadow-md shadow-[#e29578]/25 font-black text-xl">
            👶
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-[#2b2b2b] tracking-tight">
                BabbleBuddy
              </h1>
              <span className="bg-[#b2c9ab]/30 text-[#4a6b5d] border border-[#b2c9ab]/40 text-[10px] font-black uppercase px-2 py-0.5 rounded-full">
                Multilingual
              </span>
            </div>
            <p className="text-xs text-[#777] font-medium hidden sm:block">
              Cognitive Word Acquisition & Multilingual Speech Studio
            </p>
          </div>
        </div>

        {/* Action Buttons: Language Selector, Vocabulary Manager, Voice Studio, Unlock Audio */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            id="open-language-selector-btn"
            type="button"
            onClick={() => setIsLangSelectorOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-full text-xs sm:text-sm font-bold bg-white text-[#444] border border-[#d8d6cb] hover:bg-[#faf9f5] transition shadow-xs"
            title="Configure Active Languages (1 to 4)"
          >
            <Globe className="w-3.5 h-3.5 text-[#3b7d80]" />
            <span>Languages ({activeLanguages.length})</span>
          </button>

          <button
            id="open-vocab-manager-btn"
            type="button"
            onClick={() => setIsVocabManagerOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-full text-xs sm:text-sm font-bold bg-white text-[#444] border border-[#d8d6cb] hover:bg-[#faf9f5] transition shadow-xs"
            title="Vocabulary Manager (Add words in English, Edit, Delete)"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#e29578]" />
            <span>Vocabulary</span>
          </button>

          <button
            id="toggle-voice-studio-btn"
            type="button"
            onClick={() => setIsStudioOpen(!isStudioOpen)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-black transition shadow-xs ${
              isStudioOpen
                ? 'bg-[#e29578] text-white shadow-[#e29578]/30'
                : 'bg-white text-[#444] border border-[#d8d6cb] hover:bg-[#faf9f5]'
            }`}
          >
            <Mic className="w-3.5 h-3.5 text-[#e29578] group-hover:text-white" />
            <span>Voice Studio</span>
          </button>

          {!audioUnlocked ? (
            <button
              id="unlock-audio-banner-btn"
              type="button"
              onClick={handleExplicitUnlock}
              className="flex items-center gap-1.5 bg-[#b2c9ab] hover:bg-[#a1ba9a] text-white font-black px-3.5 py-2 rounded-full shadow-md shadow-[#b2c9ab]/25 animate-bounce text-xs sm:text-sm transition active:scale-95"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Unlock Audio</span>
            </button>
          ) : (
            <span className="hidden md:inline-flex items-center gap-1 text-xs font-bold text-[#4a6b5d] bg-[#f0f7ef] px-3 py-1.5 rounded-full border border-[#b2c9ab]/40">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Audio Active
            </span>
          )}

          <button
            id="reload-vocab-btn"
            type="button"
            onClick={() => loadVocabFile()}
            title="Reload default vocabulary"
            className="p-2 rounded-full bg-white hover:bg-[#faf9f5] text-[#666] border border-[#eceae0] shadow-xs transition active:scale-95"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Learning Canvas & Studio */}
      <main className="w-full max-w-5xl mx-auto flex-1 flex flex-col items-center justify-center my-4">
        {/* Error Banner if vocab.json failed to fetch */}
        {vocabError && (
          <ErrorBanner
            error={vocabError}
            onRetry={() => loadVocabFile()}
            onLoadFallback={() => {
              setVocabList(DEFAULT_VOCABULARY);
              window.toddlerVocab = DEFAULT_VOCABULARY;
              setVocabError(null);
            }}
          />
        )}

        {/* 2. PARENT RECORDING STUDIO (SECTION A: PROMPTS & SECTION B: VOCAB MATRIX) */}
        <VoiceSetupStudio
          vocabList={vocabList}
          isOpen={isStudioOpen}
          onToggleOpen={() => setIsStudioOpen(!isStudioOpen)}
          activeLanguages={activeLanguages}
          onOpenLanguageSelector={() => setIsLangSelectorOpen(true)}
          onOpenVocabManager={() => setIsVocabManagerOpen(true)}
        />

        {/* Mode Selector: Interactive Loop vs Continuous Broadcast */}
        <div className="w-full mb-4">
          <ModeSelector
            currentMode={mode}
            onModeChange={(newMode) => {
              audioEngine.playTapSound();
              setMode(newMode);
              setAttemptCount(1);
            }}
          />
        </div>

        {/* Flashcard Area */}
        {currentWordItem && !vocabError && (
          <div className="w-full">
            <FlashCard
              vocab={currentWordItem}
              currentLanguage={currentLanguageKey}
              activeLanguages={activeLanguages}
              wordIndex={wordIndex}
              totalWords={vocabList.length}
              isPlaying={isPlaying}
              onManualSpeak={handleManualReplay}
              mode={mode}
              attemptCount={attemptCount}
              onPrevious={stepPrevious}
              onNext={stepNext}
            />

            {/* Interaction Loop Status Banner */}
            <InteractionLoopDisplay
              mode={mode}
              stage={loopStage}
              timeRemaining={timerSeconds}
              maxTime={maxTimerSeconds}
              attemptCount={attemptCount}
              maxAttempts={5}
              audioLevel={audioLevel}
              onToddlerSpokeManual={handleToddlerSpokeManual}
              lastTranscript={lastSpokenTranscript}
              isPlayingChildPlayback={isPlayingChildPlayback}
              currentWord={currentWordItem}
              currentLanguage={currentLanguageKey}
            />
          </div>
        )}

        {/* Hands-Free Transport Controls (Big Tactile Play/Pause & Step Buttons) */}
        <div
          id="playback-controls-bar"
          className="mt-6 flex flex-row items-center justify-center gap-3 sm:gap-4 w-full max-w-lg mx-auto"
        >
          <button
            id="main-play-pause-btn"
            type="button"
            onClick={async () => {
              if (!audioUnlocked) {
                await handleExplicitUnlock();
              }
              audioEngine.playTapSound();
              if (!isPlaying) {
                setHasPlayedAnyWord(true);
              }
              setIsPlaying(!isPlaying);
            }}
            className={`flex-1 flex items-center justify-center gap-2.5 sm:gap-3 py-4 px-6 sm:px-8 rounded-full font-black text-base sm:text-xl text-white shadow-lg transition-all transform active:scale-95 ${
              isPlaying
                ? 'bg-[#e63946] shadow-[#e63946]/30'
                : 'bg-[#b2c9ab] shadow-[#b2c9ab]/30 ring-4 ring-[#b2c9ab]/30'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="w-5 h-5 sm:w-7 sm:h-7 fill-white" />
                <span>Pause Loop</span>
              </>
            ) : hasPlayedAnyWord ? (
              <>
                <Play className="w-5 h-5 sm:w-7 sm:h-7 fill-white" />
                <span>Continue Loop</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5 sm:w-7 sm:h-7 fill-white" />
                <span>Start Learning Loop</span>
              </>
            )}
          </button>

          <button
            id="restart-loop-btn"
            type="button"
            onClick={handleRestartLoop}
            title="Restart learning loop from the 1st word"
            className="flex items-center justify-center gap-2 py-4 px-4 sm:px-6 rounded-full font-black text-sm sm:text-base text-[#3d423f] bg-white border-2 border-[#d8d6cb] hover:border-[#b2c9ab] hover:bg-[#faf9f5] shadow-md transition-all transform active:scale-95 shrink-0"
          >
            <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 text-[#3b7d80]" />
            <span>Restart</span>
          </button>
        </div>
      </main>

      {/* Parental Progress Tracking Dashboard */}
      <footer className="w-full">
        <ParentTracker
          vocabList={vocabList}
          stats={parentStats}
          activeLanguages={activeLanguages}
          onOpenLanguageSelector={() => setIsLangSelectorOpen(true)}
          onOpenVocabManager={() => setIsVocabManagerOpen(true)}
          onResetStats={() => {
            if (window.confirm('Reset all parent progress counters?')) {
              setParentStats({});
            }
          }}
        />
      </footer>

      {/* Language Selector Modal (Choose 4 Languages from 8 options) */}
      <LanguageSelectorModal
        isOpen={isLangSelectorOpen}
        onClose={() => setIsLangSelectorOpen(false)}
        activeLanguages={activeLanguages}
        onSaveLanguages={handleSaveLanguages}
      />

      {/* Vocabulary Manager Modal (Add, Edit, Replace, Delete, Import/Export JSON) */}
      <VocabManagerModal
        isOpen={isVocabManagerOpen}
        onClose={() => setIsVocabManagerOpen(false)}
        vocabList={vocabList}
        onSaveVocabList={handleSaveVocabList}
        onResetToDefault={handleResetVocabToDefault}
      />
    </div>
  );
}
