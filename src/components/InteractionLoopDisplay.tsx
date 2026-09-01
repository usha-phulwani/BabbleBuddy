import React from 'react';
import {
  Mic,
  Volume2,
  Sparkles,
  Clock,
  CheckCircle2,
  Radio,
  Zap,
  VolumeX,
} from 'lucide-react';
import { LoopStage, AppMode, VocabItem, SupportedLanguage, LANGUAGE_CONFIG } from '../types';

interface InteractionLoopDisplayProps {
  mode: AppMode;
  stage: LoopStage;
  timeRemaining: number; // 0 to 10 for interactive, 0 to 4 for broadcast
  maxTime: number;
  attemptCount: number;
  maxAttempts: number;
  audioLevel: number;
  onToddlerSpokeManual: () => void;
  lastTranscript?: string;
  isPlayingChildPlayback?: boolean;
  currentWord?: VocabItem;
  currentLanguage?: SupportedLanguage;
}

export const InteractionLoopDisplay: React.FC<InteractionLoopDisplayProps> = ({
  mode,
  stage,
  timeRemaining,
  maxTime,
  attemptCount,
  maxAttempts,
  audioLevel,
  onToddlerSpokeManual,
  lastTranscript,
  isPlayingChildPlayback = false,
  currentWord,
  currentLanguage,
}) => {
  // Determine human-readable status text & colors with Natural Tones
  let statusTitle = '';
  let statusSubtitle = '';
  let statusBg = 'bg-[#b2c9ab]'; // Sage
  let badgeIcon = <Volume2 className="w-5 h-5 animate-pulse text-white" />;

  if (mode === 'interactive') {
    if (isPlayingChildPlayback) {
      statusTitle = "🎧 Replaying Child's Voice...";
      statusSubtitle = "Playing back what the child just spoke for you to hear";
      statusBg = 'bg-[#9c7d1e]'; // Warm Amber/Gold
      badgeIcon = <Volume2 className="w-5 h-5 animate-bounce text-white" />;
    } else {
      switch (stage) {
        case 'speaking_intro_prompt':
          statusTitle = 'Prompt 1: "Can you say..."';
          statusSubtitle = 'Playing introductory prompt to the child';
          statusBg = 'bg-[#3b7d80]'; // Deep Teal
          badgeIcon = <Volume2 className="w-5 h-5 animate-bounce text-white" />;
          break;
        case 'speaking_word':
          statusTitle = 'Speaking Word...';
          statusSubtitle = 'Playing target vocabulary audio';
          statusBg = 'bg-[#e29578]'; // Clay
          badgeIcon = <Volume2 className="w-5 h-5 animate-pulse text-white" />;
          break;
        case 'listening':
          statusTitle = '🎤 Listening to Child';
          statusSubtitle = `Recording live voice • Tap button below when child speaks! (${attemptCount}/${maxAttempts})`;
          statusBg = 'bg-[#2a9d8f]'; // Green Teal
          badgeIcon = <Mic className="w-5 h-5 animate-bounce text-white" />;
          break;
        case 'speaking_success_prompt':
          statusTitle = 'Prompt 2: 🎉 "Great job!"';
          statusSubtitle = lastTranscript
            ? `${lastTranscript}`
            : 'Parent validated pronunciation! Advancing loop...';
          statusBg = 'bg-[#2a9d8f]'; // Green Teal
          badgeIcon = <CheckCircle2 className="w-5 h-5 text-white animate-pulse" />;
          break;
        case 'speaking_childsaid_prompt':
          statusTitle = 'Prompt 3: "Child said..."';
          statusSubtitle = "Playing prompt before replaying child's voice";
          statusBg = 'bg-[#9c7d1e]'; // Warm Amber/Gold
          badgeIcon = <Volume2 className="w-5 h-5 animate-bounce text-white" />;
          break;
        case 'speaking_retry_prompt':
          statusTitle = 'Prompt 4: "Let\'s try again!"';
          statusSubtitle = `Waiting for repetition • Retrying attempt (${attemptCount}/${maxAttempts})`;
          statusBg = 'bg-[#f4d35e]'; // Sun yellow
          badgeIcon = <Clock className="w-5 h-5 animate-spin text-[#5a4816]" />;
          break;
        default:
          statusTitle = 'Interactive Mode Active';
          statusSubtitle = 'Hands-free automatic loop with instant child voice playback';
          statusBg = 'bg-[#a8dadc]'; // Sky
          badgeIcon = <Sparkles className="w-5 h-5 text-[#2c5f61]" />;
      }
    }
  } else {
    // Continuous broadcast mode
    switch (stage) {
      case 'speaking_word':
        statusTitle = 'Broadcasting Word...';
        statusSubtitle = 'Mic off • Continuous stream';
        statusBg = 'bg-[#e29578]'; // Clay
        badgeIcon = <Volume2 className="w-5 h-5 animate-pulse text-white" />;
        break;
      case 'broadcast_padding':
        statusTitle = `Echo Delay: ${Math.ceil(timeRemaining)}s`;
        statusSubtitle = '4-second safe pause for toddler repetition';
        statusBg = 'bg-[#a8dadc]'; // Sky
        badgeIcon = <Clock className="w-5 h-5 animate-pulse text-[#2c5f61]" />;
        break;
      default:
        statusTitle = 'Continuous Broadcast Mode';
        statusSubtitle = 'Looping all active languages sequentially';
        statusBg = 'bg-[#e29578]';
        badgeIcon = <Radio className="w-5 h-5 text-white" />;
    }
  }

  const isLightText = statusBg.includes('f4d35e') || statusBg.includes('a8dadc');

  return (
    <div
      id="interaction-loop-status-panel"
      className="w-full max-w-xl mx-auto rounded-[32px] bg-white border border-[#e4e3d5]/80 shadow-[0_8px_30px_rgba(0,0,0,0.04)] p-5 mt-4 transition-all"
    >
      {/* Top Banner Status */}
      <div
        className={`w-full rounded-2xl ${statusBg} ${
          isLightText ? 'text-[#333]' : 'text-white'
        } p-4 flex items-center justify-between shadow-sm transition-all duration-300`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`p-2.5 rounded-xl backdrop-blur-sm ${
              isLightText ? 'bg-black/10' : 'bg-white/20'
            }`}
          >
            {badgeIcon}
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-black leading-tight">
              {statusTitle}
            </h3>
            <p
              className={`text-xs font-semibold mt-0.5 ${
                isLightText ? 'text-[#444]' : 'text-white/90'
              }`}
            >
              {statusSubtitle}
            </p>
          </div>
        </div>

        {/* Circular / Pill countdown indicator */}
        {(stage === 'listening' || stage === 'broadcast_padding') && !isPlayingChildPlayback && (
          <div
            className={`flex flex-col items-center justify-center rounded-xl px-3 py-1 border text-center ${
              isLightText
                ? 'bg-black/10 border-black/10 text-[#333]'
                : 'bg-white/20 border-white/30 text-white'
            }`}
          >
            <span className="text-xl font-black leading-none">
              {Math.ceil(timeRemaining)}s
            </span>
            <span className="text-[9px] font-bold uppercase tracking-wider opacity-80">
              Timer
            </span>
          </div>
        )}
      </div>

      {/* Mode A Listening Visualizer & Manual Breakout Button */}
      {mode === 'interactive' && (
        <div className="mt-4 flex flex-col gap-3">
          {/* Attempt dots counter */}
          <div className="flex items-center justify-between bg-[#faf9f5] px-4 py-2.5 rounded-2xl border border-[#eceae0]">
            <span className="text-xs font-bold text-[#666] flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#e29578]" />
              Silence Attempts (Max 5):
            </span>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((num) => {
                const isUsed = num < attemptCount;
                const isCurrent = num === attemptCount;
                return (
                  <span
                    key={num}
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black transition-all ${
                      isCurrent
                        ? 'bg-[#e29578] text-white ring-2 ring-[#e29578]/40 scale-110 shadow-sm'
                        : isUsed
                        ? 'bg-[#e63946] text-white'
                        : 'bg-[#e0ded5] text-[#777]'
                    }`}
                  >
                    {num}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Live Recording Sound Wave Visualizer */}
          {stage === 'listening' && !isPlayingChildPlayback && (
            <div className="bg-[#f0f7ef] border border-[#b2c9ab]/50 rounded-2xl p-3 flex flex-col items-center justify-center">
              <div className="flex items-center justify-center gap-1.5 h-8 w-full">
                {[...Array(16)].map((_, i) => {
                  const dynamicHeight = Math.max(
                    6,
                    Math.min(
                      30,
                      Math.round(
                        (audioLevel / 100) *
                          30 *
                          (0.4 + Math.sin(i + Date.now() / 200) * 0.6)
                      )
                    )
                  );
                  return (
                    <div
                      key={i}
                      style={{ height: `${dynamicHeight}px` }}
                      className="w-1.5 sm:w-2 bg-[#2a9d8f] rounded-full transition-all duration-100"
                    />
                  );
                })}
              </div>
              <p className="text-[11px] font-extrabold text-[#4a6b5d] mt-1.5 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping inline-block" />
                Listening & buffering child's voice...
              </p>
            </div>
          )}

          {/* Instant Child Voice Playback Visual Indicator */}
          {isPlayingChildPlayback && (
            <div className="bg-[#fef9e8] border border-[#f4d35e] rounded-2xl p-3.5 flex items-center justify-center gap-2 text-[#9c7d1e] animate-pulse">
              <Volume2 className="w-5 h-5 animate-bounce" />
              <span className="text-xs font-black">
                Playing child's voice now (ephemeral instant playback)...
              </span>
            </div>
          )}

          {/* Current Target Word Card (Contextual prompt for parent & child) */}
          {currentWord && currentLanguage && (
            <div
              id="current-interactive-word-badge"
              className="bg-[#faf9f5] border border-[#eceae0] rounded-2xl p-3.5 flex items-center justify-between shadow-xs transition-all hover:border-[#d8d6cb]"
            >
              <div className="flex items-center gap-3">
                <span className="text-3xl sm:text-4xl filter drop-shadow-xs select-none">
                  {currentWord.emoji}
                </span>
                <div>
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-[10px] font-black text-[#888] uppercase tracking-wider">
                      Current Target Word:
                    </span>
                    <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-white border border-[#d8d6cb] text-[#444] inline-flex items-center gap-1">
                      <span>{LANGUAGE_CONFIG[currentLanguage]?.flag}</span>
                      <span>{LANGUAGE_CONFIG[currentLanguage]?.label}</span>
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-xl sm:text-2xl font-black text-[#2d312e] tracking-tight">
                      {currentWord[currentLanguage]?.text || currentWord.en?.text}
                    </span>
                    {currentWord[currentLanguage]?.phonetic && (
                      <span className="text-xs font-semibold text-[#3b7d80] bg-[#eef7f6] px-2 py-0.5 rounded-md">
                        /{currentWord[currentLanguage]?.phonetic}/
                      </span>
                    )}
                    {currentLanguage !== 'en' && currentWord.en?.text && (
                      <span className="text-xs font-medium text-[#777]">
                        ({currentWord.en.text})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-right hidden sm:flex flex-col items-end">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#999]">
                  Category
                </span>
                <span className="text-xs font-black text-[#555] capitalize px-2 py-0.5 rounded-full bg-[#f0eee4] mt-0.5">
                  {currentWord.category}
                </span>
              </div>
            </div>
          )}

          {/* Child Spoke Button */}
          <button
            id="manual-toddler-spoke-btn"
            type="button"
            onClick={onToddlerSpokeManual}
            disabled={isPlayingChildPlayback}
            className={`w-full flex flex-col items-center justify-center gap-0.5 font-black py-3.5 px-5 rounded-2xl shadow-md transition-all active:scale-[0.98] ${
              stage === 'listening' && !isPlayingChildPlayback
                ? 'bg-[#2a9d8f] hover:bg-[#238276] text-white ring-4 ring-[#2a9d8f]/30 shadow-[#2a9d8f]/30 scale-[1.01]'
                : 'bg-[#b2c9ab] hover:bg-[#a1ba9a] text-white shadow-[#b2c9ab]/30 opacity-90'
            }`}
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#f4d35e] animate-pulse" />
              <span className="text-base sm:text-lg font-black tracking-wide">
                Child Spoke! (Instant Replay & Advance)
              </span>
            </div>
            <span className="text-xs font-semibold text-white/90">
              Plays back child's voice instantly for you to hear, then automatically deletes it
            </span>
          </button>
        </div>
      )}

      {/* Mode B Broadcast Progress Bar */}
      {mode === 'broadcast' && (
        <div className="mt-4 flex flex-col gap-2">
          <div className="w-full bg-[#f0eee4] rounded-full h-2.5 overflow-hidden border border-[#e4e3d5]">
            <div
              className="bg-[#e29578] h-full rounded-full transition-all duration-300"
              style={{
                width:
                  stage === 'broadcast_padding'
                    ? `${((4 - timeRemaining) / 4) * 100}%`
                    : '100%',
              }}
            />
          </div>
          <div className="flex justify-between text-[11px] font-bold text-[#888]">
            <span>Audio stream keep-alive</span>
            <span>4s safe echo interval</span>
          </div>
        </div>
      )}
    </div>
  );
};
