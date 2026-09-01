/**
 * Speech Recognition and Audio Level Detection + Child Voice Recording
 * Provides real-time microphone level sensing, 10-second timer window,
 * and transiently records the child's voice during the practice window.
 */

import { audioEngine } from './audioEngine';
import { transientChildAudio, TransientChildAudio } from './childAudioStore';

export interface RecognitionOptions {
  timeoutSeconds?: number;
  onTimeout?: () => void;
  onError?: (error: any) => void;
  onAudioLevel?: (level: number) => void;
}

export class MicRecognizer {
  private isListening = false;
  private timer: NodeJS.Timeout | null = null;
  private stream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private audioLevelInterval: NodeJS.Timeout | null = null;

  public isSupported(): boolean {
    return !!(
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      navigator.mediaDevices.getUserMedia
    );
  }

  /**
   * Start listening window, microphone visualizer, and record child's voice.
   */
  public async startListening(options: RecognitionOptions): Promise<void> {
    const {
      timeoutSeconds = 10,
      onTimeout,
      onError,
      onAudioLevel,
    } = options;

    if (this.isListening) {
      await this.stop();
    }

    // Hardware handshaking: 500ms delay between speech synthesis cancel and recognition start
    await audioEngine.prepareForRecognition();

    this.isListening = true;

    // Set timeout window (parent has 10s to verify child pronunciation)
    if (timeoutSeconds > 0) {
      this.timer = setTimeout(async () => {
        if (this.isListening) {
          await this.stop();
          onTimeout?.();
        }
      }, timeoutSeconds * 1000);
    }

    // Audio Activity Analyser & Transient Voice Capture
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        this.stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });

        // 1. Hook up Transient Child Voice Recorder
        transientChildAudio.startRecording(this.stream);

        // 2. Hook up Analyser for visual feedback
        const ctx = audioEngine.getAudioContext();
        const source = ctx.createMediaStreamSource(this.stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        this.analyser = analyser;

        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        this.audioLevelInterval = setInterval(() => {
          if (!this.isListening || !this.analyser) return;
          this.analyser.getByteFrequencyData(dataArray);

          let sum = 0;
          for (let i = 0; i < bufferLength; i++) {
            sum += dataArray[i];
          }
          const average = sum / bufferLength;
          const normalized = Math.min(100, Math.round((average / 128) * 100));
          onAudioLevel?.(normalized);
        }, 100);
      }
    } catch (e) {
      console.warn('Microphone audio stream notice:', e);
      onError?.(e);
    }
  }

  /**
   * Stop active listening, finalize child recording, and clean up hardware streams
   */
  public async stop(): Promise<TransientChildAudio | null> {
    this.isListening = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.audioLevelInterval) {
      clearInterval(this.audioLevelInterval);
      this.audioLevelInterval = null;
    }

    // Stop and retrieve transient child recording
    const transientAudio = await transientChildAudio.stopRecording();

    if (this.stream) {
      try {
        this.stream.getTracks().forEach((track) => track.stop());
      } catch {}
      this.stream = null;
    }
    this.analyser = null;

    return transientAudio;
  }

  public getIsListening(): boolean {
    return this.isListening;
  }
}

export const micRecognizer = new MicRecognizer();
