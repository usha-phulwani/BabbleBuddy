import { recordingsStore } from './recordingsStore';

/**
 * Audio Engine and Web Speech API Handler
 * Handles SpeechSynthesis, Web Audio unlocks, Keep-Alive / WakeLock mechanisms,
 * and toddler sound effects with voice pre-loading and fallback sound synthesis.
 */

// Declare window types for Webkit speech recognition
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
    toddlerVocab?: any[];
  }
}

class AudioEngine {
  private audioCtx: AudioContext | null = null;
  private wakeLock: any = null;
  private silentOscillator: OscillatorNode | null = null;
  private dummyVideo: HTMLVideoElement | null = null;
  private isUnlocked = false;
  private voicesLoaded = false;
  private cachedVoices: SpeechSynthesisVoice[] = [];

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      // Pre-load voices on browser initialization
      this.initVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = () => {
          this.initVoices();
        };
      }
    }
  }

  private initVoices() {
    if ('speechSynthesis' in window) {
      this.cachedVoices = window.speechSynthesis.getVoices() || [];
      if (this.cachedVoices.length > 0) {
        this.voicesLoaded = true;
      }
    }
  }

  public getAudioContext(): AudioContext {
    if (!this.audioCtx) {
      const AudioContextClass =
        window.AudioContext || (window as any).webkitAudioContext;
      this.audioCtx = new AudioContextClass();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  /**
   * Unlock Audio Pipelines on first user gesture.
   * Plays a blank utterance and wakes the Web AudioContext.
   */
  public async unlockAudio(): Promise<boolean> {
    try {
      const ctx = this.getAudioContext();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      // 1. Web Speech Synthesis unlock with blank utterance
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        // Warm up voice list
        this.initVoices();
        const blank = new SpeechSynthesisUtterance('');
        blank.volume = 0.01;
        blank.rate = 1.0;
        window.speechSynthesis.speak(blank);
      }

      // 2. Play a brief chime to confirm audio device output is working
      this.playTapSound();

      // 3. Start silent keep-alive oscillator
      this.startSilentKeepAlive();

      // 4. Request WakeLock if supported
      this.enableWakeLock();

      this.isUnlocked = true;
      return true;
    } catch (e) {
      console.warn('Audio unlock warning:', e);
      return false;
    }
  }

  /**
   * Keep-Alive mechanism for continuous broadcast when screen turns off.
   * Plays a sub-audible buffer loop or oscillator on AudioContext.
   */
  private startSilentKeepAlive() {
    try {
      const ctx = this.getAudioContext();
      if (!this.silentOscillator) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        gain.gain.value = 0.0001; // inaudible
        osc.frequency.value = 40; // low sub-bass
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        this.silentOscillator = osc;
      }
    } catch (err) {
      console.warn('Silent keepalive warning:', err);
    }
  }

  /**
   * NoSleep mechanism: combines Screen Wake Lock API and fallback dummy loop video.
   */
  public async enableWakeLock() {
    try {
      if ('wakeLock' in navigator && (navigator as any).wakeLock) {
        this.wakeLock = await (navigator as any).wakeLock.request('screen');
        this.wakeLock.addEventListener('release', () => {
          this.wakeLock = null;
        });
      }
    } catch (err) {
      console.warn('Wake Lock request failed:', err);
    }

    // Fallback: Dummy inaudible tiny video loop
    if (!this.dummyVideo) {
      try {
        const video = document.createElement('video');
        video.setAttribute('playsinline', '');
        video.setAttribute('loop', '');
        video.setAttribute('muted', '');
        video.muted = true;
        video.src =
          'data:video/mp4;base64,AAAAHGZ0eXBtcDQyAAAAAG1wNDJpc29tYXZjMWFhYWFh';
        video.play().catch(() => {});
        this.dummyVideo = video;
      } catch {
        // ignore
      }
    }
  }

  public releaseWakeLock() {
    if (this.wakeLock) {
      try {
        this.wakeLock.release();
      } catch {}
      this.wakeLock = null;
    }
  }

  /**
   * Play either the parent's recorded voice (if available in recordingsStore)
   * or fall back to high-quality SpeechSynthesis.
   */
  public async playAudioOrTTS(
    audioKey: string,
    fallbackText: string,
    langCode: string = 'en',
    onEnd?: () => void
  ): Promise<void> {
    if (recordingsStore.has(audioKey)) {
      try {
        await recordingsStore.playRecording(audioKey);
        onEnd?.();
        return;
      } catch (err) {
        console.warn(`Failed to play recorded voice for ${audioKey}, falling back to TTS:`, err);
      }
    }

    // Fallback to SpeechSynthesis
    await this.speak(fallbackText, langCode, onEnd);
  }

  /**
   * Speak a text string using window.speechSynthesis with voice selection & safety timeout.
   */
  public speak(
    text: string,
    langCode: string,
    onEnd?: () => void,
    onError?: (err: any) => void
  ): Promise<void> {
    return new Promise((resolve) => {
      if (!('speechSynthesis' in window)) {
        console.warn('SpeechSynthesis not supported on this browser');
        onEnd?.();
        resolve();
        return;
      }

      // Ensure AudioContext is not suspended
      this.getAudioContext();

      // Resume speech synthesis if paused/stuck by browser
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      // Clear any pending speech queue
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.pitch = 1.2; // Natural cheerful pitch
      utterance.rate = 0.85; // Clear, articulate pace for children
      utterance.volume = 1.0;

      // Select voice appropriate for language
      const voices =
        this.cachedVoices.length > 0
          ? this.cachedVoices
          : window.speechSynthesis.getVoices();

      let matchedVoice: SpeechSynthesisVoice | undefined;

      // Clean text for speech synthesis (avoid uppercase hyphens like "MAH-mah" or symbols)
      let cleanText = text.trim();
      
      // Select best matching voice using BCP-47 tag and regional variations
      const getVoicesByLang = (prefixes: string[]) => {
        return voices.filter((v) => prefixes.some((p) => v.lang.toLowerCase().startsWith(p.toLowerCase()) || v.lang.toLowerCase().includes(p.toLowerCase())));
      };

      // Helper to prioritize natural/neural/high quality voices
      const pickBestVoice = (candidateVoices: SpeechSynthesisVoice[]) => {
        if (candidateVoices.length === 0) return undefined;
        // Prefer natural / google / siri / high quality voices
        const preferred = candidateVoices.find((v) => 
          /natural|google|siri|samantha|neural|premium|enhanced/i.test(v.name)
        );
        return preferred || candidateVoices[0];
      };

      if (langCode === 'en') {
        matchedVoice = pickBestVoice(getVoicesByLang(['en-US', 'en-GB', 'en-AU', 'en-CA', 'en']));
      } else if (langCode === 'es') {
        matchedVoice = pickBestVoice(getVoicesByLang(['es-ES', 'es-MX', 'es-US', 'es-419', 'es']));
      } else if (langCode === 'hi') {
        matchedVoice = pickBestVoice(getVoicesByLang(['hi-IN', 'hi']));
      } else if (langCode === 'sd') {
        // Sindhi TTS fallback priority: Sindhi -> Urdu -> Hindi -> Arabic
        matchedVoice = pickBestVoice(getVoicesByLang(['sd', 'sd-IN', 'sd-PK', 'ur-PK', 'ur-IN', 'ur', 'hi-IN', 'hi']));
      } else if (langCode === 'de') {
        matchedVoice = pickBestVoice(getVoicesByLang(['de-DE', 'de-AT', 'de-CH', 'de']));
      } else if (langCode === 'fr') {
        matchedVoice = pickBestVoice(getVoicesByLang(['fr-FR', 'fr-CA', 'fr-BE', 'fr']));
      } else if (langCode === 'it') {
        matchedVoice = pickBestVoice(getVoicesByLang(['it-IT', 'it-CH', 'it']));
      } else if (langCode === 'zh') {
        matchedVoice = pickBestVoice(getVoicesByLang(['zh-CN', 'zh-TW', 'zh-HK', 'zh', 'cmn']));
      }

      const langMap: Record<string, string> = {
        en: 'en-US',
        es: 'es-ES',
        hi: 'hi-IN',
        sd: 'ur-PK',
        de: 'de-DE',
        fr: 'fr-FR',
        it: 'it-IT',
        zh: 'zh-CN',
      };

      if (matchedVoice) {
        utterance.voice = matchedVoice;
        utterance.lang = matchedVoice.lang;
      } else {
        utterance.lang = langMap[langCode] || 'en-US';
      }

      let isResolved = false;

      // Keep-alive pinger for browser speech synthesis bug in Chrome / Safari
      const keepAliveInterval = setInterval(() => {
        if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        }
      }, 1400);

      const finish = () => {
        clearInterval(keepAliveInterval);
        if (!isResolved) {
          isResolved = true;
          onEnd?.();
          resolve();
        }
      };

      utterance.onend = () => {
        finish();
      };

      utterance.onerror = (e) => {
        console.warn('Speech synthesis notice:', e);
        onError?.(e);
        finish();
      };

      // Safeguard timer in case onend never fires on certain backgrounded mobile tabs
      const approxDurationMs = Math.max(1500, (cleanText.length / 3) * 1000);
      const safetyTimer = setTimeout(() => {
        finish();
      }, approxDurationMs + 3000);

      const originalOnEnd = utterance.onend;
      utterance.onend = (e) => {
        clearTimeout(safetyTimer);
        if (typeof originalOnEnd === 'function') originalOnEnd.call(utterance, e);
        finish();
      };

      window.speechSynthesis.speak(utterance);
    });
  }

  /**
   * Cancel any active speech output or recorded audio playback
   */
  public cancelSpeech() {
    recordingsStore.stopActivePlayback();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  /**
   * Hardware handshaking delay: 500ms between speechSynthesis.cancel()
   * and speechRecognition.start() to prevent audio collision.
   */
  public async prepareForRecognition(): Promise<void> {
    this.cancelSpeech();
    return new Promise((resolve) => setTimeout(resolve, 500));
  }

  /**
   * Play a celebratory chime when child speaks or successfully interacts!
   */
  public playCheerChime() {
    try {
      const ctx = this.getAudioContext();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const now = ctx.currentTime;

      // Happy Major Arpeggio (C5 -> E5 -> G5 -> C6)
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.08);

        gain.gain.setValueAtTime(0.001, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.2, now + i * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.35);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.36);
      });
    } catch (e) {
      console.warn('Cheer sound effect notice:', e);
    }
  }

  /**
   * Play gentle soft click / tap tone
   */
  public playTapSound() {
    try {
      const ctx = this.getAudioContext();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.06);

      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.07);
    } catch {}
  }
}

export const audioEngine = new AudioEngine();
