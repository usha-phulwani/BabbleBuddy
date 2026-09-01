/**
 * Transient Child Voice Capture & Instant Playback
 * Records the child during the practice window. When the parent clicks "Child Spoke!",
 * it immediately plays back the raw recorded clip so the parent hears how it sounded,
 * and then automatically discards / revokes the audio object URL from memory (no saving/history).
 */

export interface TransientChildAudio {
  audioUrl: string;
  blob: Blob;
  durationMs: number;
}

class TransientChildAudioStore {
  private activeMediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private currentRecordingStartTime = 0;
  private activePlaybackAudio: HTMLAudioElement | null = null;
  private currentAudioUrl: string | null = null;

  /**
   * Start recording audio chunks in the background during listening window.
   */
  public startRecording(stream: MediaStream) {
    this.cleanupCurrentAudio();
    this.audioChunks = [];
    this.currentRecordingStartTime = Date.now();

    try {
      let mimeType = 'audio/webm';
      if (typeof MediaRecorder !== 'undefined') {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
          mimeType = 'audio/webm;codecs=opus';
        } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
          mimeType = 'audio/mp4';
        } else if (MediaRecorder.isTypeSupported('audio/ogg')) {
          mimeType = 'audio/ogg';
        }
      }

      const recorder = new MediaRecorder(stream, { mimeType });
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      recorder.start(100);
      this.activeMediaRecorder = recorder;
    } catch (e) {
      console.warn('Child audio recording start notice:', e);
    }
  }

  /**
   * Stop active recording and generate transient audio object.
   */
  public stopRecording(): Promise<TransientChildAudio | null> {
    return new Promise((resolve) => {
      if (!this.activeMediaRecorder || this.activeMediaRecorder.state === 'inactive') {
        resolve(null);
        return;
      }

      const durationMs = Date.now() - this.currentRecordingStartTime;

      this.activeMediaRecorder.onstop = () => {
        try {
          if (this.audioChunks.length > 0) {
            const blob = new Blob(this.audioChunks, {
              type: this.activeMediaRecorder?.mimeType || 'audio/webm',
            });
            const audioUrl = URL.createObjectURL(blob);
            this.currentAudioUrl = audioUrl;

            resolve({
              audioUrl,
              blob,
              durationMs,
            });
          } else {
            resolve(null);
          }
        } catch (err) {
          console.warn('Error building transient child audio:', err);
          resolve(null);
        } finally {
          this.activeMediaRecorder = null;
          this.audioChunks = [];
        }
      };

      try {
        this.activeMediaRecorder.stop();
      } catch {
        resolve(null);
      }
    });
  }

  /**
   * Play back the transient audio immediately, and once playback finishes, revoke the URL and forget/delete it.
   */
  public playAndForget(audioUrl: string): Promise<void> {
    return new Promise((resolve) => {
      this.stopPlayback();

      const audio = new Audio(audioUrl);
      this.activePlaybackAudio = audio;

      const finishAndClean = () => {
        if (this.activePlaybackAudio === audio) {
          this.activePlaybackAudio = null;
        }
        try {
          URL.revokeObjectURL(audioUrl);
        } catch {}
        if (this.currentAudioUrl === audioUrl) {
          this.currentAudioUrl = null;
        }
        resolve();
      };

      audio.onended = finishAndClean;
      audio.onerror = finishAndClean;

      audio.play().catch((err) => {
        console.warn('Instant child playback notice:', err);
        finishAndClean();
      });

      // Safety timeout: in case audio is blocked or long
      setTimeout(() => {
        finishAndClean();
      }, 8000);
    });
  }

  public stopPlayback() {
    if (this.activePlaybackAudio) {
      try {
        this.activePlaybackAudio.pause();
        this.activePlaybackAudio.currentTime = 0;
      } catch {}
      this.activePlaybackAudio = null;
    }
  }

  public cleanupCurrentAudio() {
    this.stopPlayback();
    if (this.currentAudioUrl) {
      try {
        URL.revokeObjectURL(this.currentAudioUrl);
      } catch {}
      this.currentAudioUrl = null;
    }
  }
}

export const transientChildAudio = new TransientChildAudioStore();
