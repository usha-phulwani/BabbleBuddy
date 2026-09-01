import JSZip from 'jszip';
import { audioDb } from './audioDb';
import { VocabItem, ALL_AVAILABLE_LANGUAGES, SupportedLanguage } from '../types';

export interface AudioRecording {
  key: string;
  blob: Blob;
  url: string;
  mimeType: string;
  durationMs?: number;
  timestamp: number;
}

export type GlobalPromptKey =
  | 'prompt_intro'
  | 'prompt_childsaid'
  | 'prompt_reward'
  | 'prompt_tryagain';

export const GLOBAL_PROMPTS: {
  key: GlobalPromptKey;
  id: string;
  title: string;
  text: string;
  fileName: string;
  description: string;
}[] = [
  {
    key: 'prompt_intro',
    id: 'Prompt 1',
    title: 'Introduction Prompt',
    text: 'Can you say...',
    fileName: 'prompt_intro',
    description: 'Played right before each vocabulary word in Interactive Mode',
  },
  {
    key: 'prompt_reward',
    id: 'Prompt 2',
    title: 'Success Reward',
    text: 'Great job!',
    fileName: 'prompt_reward',
    description: 'Celebration voice played immediately when child speaks',
  },
  {
    key: 'prompt_childsaid',
    id: 'Prompt 3',
    title: 'Child Voice Intro',
    text: 'Child said...',
    fileName: 'prompt_childsaid',
    description: "Played right after Great job! to introduce the child's recorded voice",
  },
  {
    key: 'prompt_tryagain',
    id: 'Prompt 4',
    title: 'Try Again',
    text: "Let's try again!",
    fileName: 'prompt_tryagain',
    description: 'Gentle encouragement played if 10-second window expires in silence',
  },
];

class RecordingsStore {
  private recordings: Map<string, AudioRecording> = new Map();
  private activeMediaRecorder: MediaRecorder | null = null;
  private activeStream: MediaStream | null = null;
  private audioChunks: Blob[] = [];
  private currentRecordingKey: string | null = null;
  private listeners: Array<() => void> = [];
  private currentPlayingAudio: HTMLAudioElement | null = null;
  private isInitialized = false;

  constructor() {
    this.restoreFromIndexedDB();
  }

  /**
   * Automatically restore all parent recordings stored across previous sessions
   */
  public async restoreFromIndexedDB(): Promise<void> {
    if (this.isInitialized) return;
    try {
      const stored = await audioDb.loadAllAudio();
      stored.forEach((entry) => {
        if (entry.blob && entry.key) {
          const url = URL.createObjectURL(entry.blob);
          this.recordings.set(entry.key, {
            key: entry.key,
            blob: entry.blob,
            url,
            mimeType: entry.mimeType || 'audio/webm',
            timestamp: entry.timestamp || Date.now(),
          });
        }
      });
      this.isInitialized = true;
      this.notify();
    } catch (err) {
      console.warn('Failed to restore recordings from IndexedDB:', err);
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch (e) {
        console.error('Error notifying recordings store listener', e);
      }
    });
  }

  public get(key: string): AudioRecording | undefined {
    return this.recordings.get(key);
  }

  public has(key: string): boolean {
    return this.recordings.has(key);
  }

  public getAll(): Map<string, AudioRecording> {
    return this.recordings;
  }

  public getCount(): number {
    return this.recordings.size;
  }

  public getCurrentRecordingKey(): string | null {
    return this.currentRecordingKey;
  }

  public isRecording(key?: string): boolean {
    if (!this.activeMediaRecorder || this.activeMediaRecorder.state !== 'recording') {
      return false;
    }
    if (key) {
      return this.currentRecordingKey === key;
    }
    return true;
  }

  /**
   * Start recording audio for a specific key (e.g. 'prompt_intro' or '1_en')
   */
  public async startRecording(key: string): Promise<boolean> {
    try {
      // If already recording something else, stop it first
      if (this.activeMediaRecorder && this.activeMediaRecorder.state === 'recording') {
        await this.stopRecording();
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Microphone access is not supported in this browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      this.activeStream = stream;
      this.audioChunks = [];
      this.currentRecordingKey = key;

      // Select supported audio mime type
      const mimeTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4',
        'audio/wav',
      ];
      let selectedMime = '';
      for (const m of mimeTypes) {
        if (MediaRecorder.isTypeSupported(m)) {
          selectedMime = m;
          break;
        }
      }

      const recorder = selectedMime
        ? new MediaRecorder(stream, { mimeType: selectedMime })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      this.activeMediaRecorder = recorder;
      recorder.start(100); // 100ms timeslices
      this.notify();
      return true;
    } catch (err) {
      console.error('Failed to start recording:', err);
      this.cleanup();
      this.notify();
      throw err;
    }
  }

  /**
   * Stop current recording and save as Blob URL
   */
  public async stopRecording(): Promise<AudioRecording | null> {
    return new Promise((resolve) => {
      const key = this.currentRecordingKey;
      if (!this.activeMediaRecorder || !key) {
        this.cleanup();
        this.notify();
        resolve(null);
        return;
      }

      const recorder = this.activeMediaRecorder;
      const mimeType = recorder.mimeType || 'audio/webm';

      recorder.onstop = () => {
        const audioBlob = new Blob(this.audioChunks, { type: mimeType });
        const url = URL.createObjectURL(audioBlob);

        const recording: AudioRecording = {
          key,
          blob: audioBlob,
          url,
          mimeType,
          timestamp: Date.now(),
        };

        // Revoke previous URL if exists
        const prev = this.recordings.get(key);
        if (prev?.url) {
          try {
            URL.revokeObjectURL(prev.url);
          } catch {}
        }

        // Persist to IndexedDB
        audioDb.saveAudio(key, audioBlob, mimeType, recording.timestamp).catch((e) => {
          console.warn('Failed to persist audio recording to IndexedDB:', e);
        });

        this.recordings.set(key, recording);
        this.cleanup();
        this.notify();
        resolve(recording);
      };

      try {
        if (recorder.state === 'recording') {
          recorder.stop();
        } else {
          this.cleanup();
          this.notify();
          resolve(null);
        }
      } catch (err) {
        console.error('Error stopping recorder:', err);
        this.cleanup();
        this.notify();
        resolve(null);
      }
    });
  }

  private cleanup() {
    if (this.activeStream) {
      try {
        this.activeStream.getTracks().forEach((t) => t.stop());
      } catch {}
      this.activeStream = null;
    }
    this.activeMediaRecorder = null;
    this.audioChunks = [];
    this.currentRecordingKey = null;
  }

  /**
   * Delete a recording
   */
  public deleteRecording(key: string) {
    const rec = this.recordings.get(key);
    if (rec?.url) {
      try {
        URL.revokeObjectURL(rec.url);
      } catch {}
    }
    this.recordings.delete(key);
    audioDb.deleteAudio(key).catch((e) => {
      console.warn('Failed to delete audio from IndexedDB:', e);
    });
    this.notify();
  }

  /**
   * Delete all parent voice recordings for a specific word ID across all languages
   */
  public deleteRecordingsForWord(wordId: string) {
    const targetPrefix = `${wordId}_`;
    const keysToDelete: string[] = [];

    for (const key of this.recordings.keys()) {
      if (key === wordId || key.startsWith(targetPrefix)) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach((key) => {
      const rec = this.recordings.get(key);
      if (rec?.url) {
        try {
          URL.revokeObjectURL(rec.url);
        } catch {}
      }
      this.recordings.delete(key);
      audioDb.deleteAudio(key).catch((e) => {
        console.warn('Failed to delete audio from IndexedDB:', e);
      });
    });

    if (keysToDelete.length > 0) {
      this.notify();
    }
  }

  /**
   * When a word is edited, invalidate and delete recordings for any language whose text was altered
   */
  public handleVocabWordUpdated(oldItem: VocabItem, newItem: VocabItem) {
    const wordId = newItem.id || oldItem.id;
    let deletedAny = false;

    ALL_AVAILABLE_LANGUAGES.forEach((lang: SupportedLanguage) => {
      const oldText = (oldItem[lang]?.text || '').trim().toLowerCase();
      const newText = (newItem[lang]?.text || '').trim().toLowerCase();

      // If the text for this language changed, the old recording no longer matches!
      if (oldText !== newText) {
        const audioKey = `${wordId}_${lang}`;
        if (this.recordings.has(audioKey)) {
          const rec = this.recordings.get(audioKey);
          if (rec?.url) {
            try {
              URL.revokeObjectURL(rec.url);
            } catch {}
          }
          this.recordings.delete(audioKey);
          audioDb.deleteAudio(audioKey).catch((e) => {
            console.warn('Failed to delete audio from IndexedDB on edit:', e);
          });
          deletedAny = true;
        }
      }
    });

    if (deletedAny) {
      this.notify();
    }
  }

  /**
   * Sync active recordings with a vocabulary list, removing orphaned voice recordings
   * for words that have been deleted or removed from the list.
   */
  public syncWithVocabList(validVocabList: VocabItem[]) {
    const validIds = new Set(validVocabList.map((item) => String(item.id)));
    const globalPromptKeys = new Set(GLOBAL_PROMPTS.map((p) => p.key as string));
    const orphanedKeys: string[] = [];

    for (const key of this.recordings.keys()) {
      if (globalPromptKeys.has(key)) {
        continue;
      }

      // Check if key follows <wordId>_<lang> format
      const lastUnderscore = key.lastIndexOf('_');
      const wordId = lastUnderscore !== -1 ? key.substring(0, lastUnderscore) : key;

      if (!validIds.has(wordId)) {
        orphanedKeys.push(key);
      }
    }

    orphanedKeys.forEach((key) => {
      const rec = this.recordings.get(key);
      if (rec?.url) {
        try {
          URL.revokeObjectURL(rec.url);
        } catch {}
      }
      this.recordings.delete(key);
      audioDb.deleteAudio(key).catch((e) => {
        console.warn('Failed to clean up orphaned audio from IndexedDB:', e);
      });
    });

    if (orphanedKeys.length > 0) {
      this.notify();
    }
  }

  /**
   * Play a stored recording
   */
  public playRecording(key: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const rec = this.recordings.get(key);
      if (!rec) {
        reject(new Error(`Recording not found for key: ${key}`));
        return;
      }

      if (this.currentPlayingAudio) {
        try {
          this.currentPlayingAudio.pause();
          this.currentPlayingAudio.currentTime = 0;
        } catch {}
      }

      const audio = new Audio(rec.url);
      this.currentPlayingAudio = audio;

      let isFinished = false;
      const finish = () => {
        if (!isFinished) {
          isFinished = true;
          this.currentPlayingAudio = null;
          resolve();
        }
      };

      audio.onended = () => finish();
      audio.onerror = (e) => {
        console.warn('Audio playback error:', e);
        finish();
      };

      // Mobile autoplay safeguard
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((e) => {
          console.warn('Audio playback promise rejection:', e);
          finish();
        });
      }
    });
  }

  public stopActivePlayback() {
    if (this.currentPlayingAudio) {
      try {
        this.currentPlayingAudio.pause();
        this.currentPlayingAudio.currentTime = 0;
      } catch {}
      this.currentPlayingAudio = null;
    }
  }

  /**
   * Download all parent recordings packaged as a single ZIP file
   */
  public async downloadAllRecordingsZip(prefix: string = 'toddler_recordings'): Promise<void> {
    if (this.recordings.size === 0) {
      throw new Error('No voice recordings found to export. Record at least one word or prompt first!');
    }

    const zip = new JSZip();
    const audioFolder = zip.folder('audio');

    for (const [key, rec] of this.recordings.entries()) {
      // Determine file extension
      let ext = 'webm';
      if (rec.mimeType.includes('wav')) ext = 'wav';
      else if (rec.mimeType.includes('mp4')) ext = 'mp4';
      else if (rec.mimeType.includes('ogg')) ext = 'ogg';

      const fileName = `${key}.${ext}`;
      if (audioFolder) {
        audioFolder.file(fileName, rec.blob);
      } else {
        zip.file(fileName, rec.blob);
      }
    }

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${prefix}_${Date.now()}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /**
   * Download individual recording
   */
  public downloadSingleRecording(key: string): void {
    const rec = this.recordings.get(key);
    if (!rec) return;

    let ext = 'webm';
    if (rec.mimeType.includes('wav')) ext = 'wav';
    else if (rec.mimeType.includes('mp4')) ext = 'mp4';
    else if (rec.mimeType.includes('ogg')) ext = 'ogg';

    const url = rec.url;
    const a = document.createElement('a');
    a.href = url;
    a.download = `${key}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}

export const recordingsStore = new RecordingsStore();
