# BabbleBuddy

A toddler vocabulary practice web app designed to help young children hear new words repeatedly in a familiar, comforting voice. Parents can record words and prompts in their own voice, configure a multilingual learning sequence, and guide practice sessions.

## Published app

- **[BabbleBuddy — Cloudflare Workers](https://babblebuddy.lanzarote.workers.dev/)**
- **[BabbleBuddy — Google AI Studio](https://babblebuddy.ai.studio/)**

## Screenshots

![BabbleBuddy — screenshot 1](./BabbleBuddy1.png)

![BabbleBuddy — screenshot 2](./BabbleBuddy2.png)

![BabbleBuddy — screenshot 3](./BabbleBuddy3.png)

![BabbleBuddy — screenshot 4](./BabbleBuddy4.png)

![BabbleBuddy — screenshot 5](./BabbleBuddy5.png)

## Project overview

BabbleBuddy was developed as an independent, AI-assisted application project exploring how browser audio, customizable vocabulary and simple interactive experiences can support everyday family language practice.

## Features

- **Parent Voice Recording Studio:** Record individual vocabulary words and guiding prompts, preview or delete recordings, and export a voice pack as a ZIP file. When no recording is available, the app uses browser text-to-speech.
- **Two practice modes:** Interactive practice with a microphone listening window and parent-confirmed responses, or continuous broadcast-style repetition of vocabulary without requiring a response.
- **Multilingual sequences:** Select and reorder one to four active languages from eight supported options: English, Spanish, German, French, Italian, Hindi, Sindhi and Simplified Chinese.
- **Custom vocabulary:** Add, edit and manage words, with a built-in dictionary, rule-based word details and optional network translation for new entries.
- **Parent dashboard:** Track words heard and parent-confirmed spoken responses.
- **Visual flashcards:** Show vocabulary with simple visual cues and easy-to-use playback controls.

## Technical implementation

| Area | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite |
| Styling and UI | Tailwind CSS, Lucide icons, Motion |
| Audio | MediaRecorder, Web Audio API, browser Speech Synthesis |
| Storage | IndexedDB for parent recordings; localStorage for vocabulary, settings and progress |
| Translation | Local dictionary and rule-based fallback, with Google Translate network requests for additional words |
| Audio export | JSZip |

The interactive practice mode captures short audio clips for immediate playback and parent feedback; it does not automatically assess pronunciation accuracy. Child clips are designed to be discarded after playback. Parent recordings are saved to the browser's IndexedDB and can be exported individually or as a ZIP.

## Run locally

Prerequisites: Node.js and npm, a modern browser with microphone and audio playback support.

```bash
git clone https://github.com/usha-phulwani/BabbleBuddy.git
cd BabbleBuddy
npm install
npm run dev
```

Navigate to the URL printed by Vite (default port 3000). Allow microphone access if you want to use recording or interactive practice, and configure the desired languages and vocabulary.

```bash
npm run build
npm run preview
npm run lint
```

Microphone access requires a secure browser context (localhost or HTTPS). Text-to-speech voices and audio recording formats vary by browser and operating system. Translation requests require network access; the app falls back to local word data when those requests fail.

## Repository structure

```text
src/App.tsx          App state and practice loop
src/components/     Flashcards, mode selector, voice studio, vocabulary manager,
                    language selector and parent tracker
src/data/           Default vocabulary
src/utils/          Audio, microphone, recording storage and translation logic
public/vocab.json   Vocabulary data served by Vite
public/manifest.json Web app metadata
```

## Privacy and project status

Parent recordings and practice settings are stored in the browser in the current implementation; clearing browser data may remove them. Custom words may be sent to a third-party translation endpoint when network translation is used. Use only non-sensitive words and obtain appropriate caregiver consent for microphone use. This is a portfolio learning prototype, not a clinically validated speech assessment or therapy tool.

Try either [published app link](#published-app) or use the local setup instructions to explore the application.
