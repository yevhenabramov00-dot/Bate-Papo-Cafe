[README.md](https://github.com/user-attachments/files/36615498/README.md)
# Bate-Papo Café 🇧🇷

An AI-powered Brazilian Portuguese conversation café for learners moving from A2+ toward confident B1 fluency. Practice speaking with a friendly, real-time conversation partner, get gentle pronunciation feedback, and save useful phrases for later.

![Bate-Papo Café interface](./bate-papo-cafe.png)

## Features

- Real-time voice conversations in Brazilian Portuguese using Gemini Live.
- Text chat fallback for practicing without opening the microphone.
- Gentle pronunciation coaching after each learner turn, including simple English-friendly pronunciation guides.
- Natural B1 phrasing upgrades and small vocabulary suggestions.
- Adjustable practice levels: A2+, A2→B1 Bridge, and B1.
- English support settings: More English, Balanced, or Mostly Portuguese.
- Preset and custom conversation topics.
- Multiple Brazilian Portuguese voice options with text-to-speech playback.
- Phrasebook for saving and practicing useful expressions.
- Local progress tracking for practice sessions and saved phrases.

## Tech stack

- React 19 + TypeScript
- Vite
- Tailwind CSS 4
- Express and WebSocket (`ws`)
- Google Gemini API via `@google/genai`
- Bun lockfile included; npm also works with the provided `package.json`

## Requirements

- Node.js 20+ (or Bun)
- A Google Gemini API key with access to the models used by the app

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

   Or with Bun:

   ```bash
   bun install
   ```

2. Create a local environment file:

   ```bash
   cp .env.example .env
   ```

3. Set `GEMINI_API_KEY` in `.env`.

4. Start the development server:

   ```bash
   npm run dev
   ```

   Or:

   ```bash
   bun run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

## Available scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Express server with Vite middleware and WebSocket support |
| `npm run build` | Build the frontend for production |
| `npm run start` | Run the server in production mode after building |
| `npm run preview` | Preview the Vite build |
| `npm run lint` | Type-check the project without emitting files |
| `npm run clean` | Remove generated build output |

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | API key used for live conversation, text turns, pronunciation coaching, and TTS |
| `APP_URL` | Optional | URL where the app is hosted; useful for deployed environments and callbacks |
| `PORT` | Optional | Server port; defaults to `3000` |

## Project structure

```text
src/
├── App.tsx              # Main application and tab navigation
├── components/          # Café, coaching, topics, phrasebook, and progress UI
├── data/                # Preset topics and voice options
├── hooks/               # Live conversation and speech playback hooks
├── types/               # Shared TypeScript types
├── utils/               # Browser persistence helpers
└── index.css            # Global styles and Tailwind entry point
server.ts                # Express API and Gemini Live WebSocket bridge
```

## Notes

- The microphone permission is needed for real-time voice practice.
- Preferences, saved phrases, and practice sessions are stored in the browser's local storage.
- Keep `.env` private and never commit API keys.

