[README.md](https://github.com/user-attachments/files/36615498/README.md)
# Bate-Papo Café 🇧🇷

An AI-powered Brazilian Portuguese conversation café for learners moving from A2+ toward confident B1 fluency. Practice speaking with a friendly, real-time conversation partner, get gentle pronunciation feedback, and save useful phrases for later.

![Bate-Papo Café interface](./docs/images/bate-papo-cafe.png)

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

Download the project and install packages

Open a terminal inside the project folder and run:

```bash
npm install
```

### Add your Gemini API key
This app reads your API key from a private local `.env` file on your machine. **Never paste your real key into source files or commit `.env` to GitHub** (`.gitignore` already excludes `.env*`).

Create `.env` by copying `.env.example`:

- **macOS / Linux:**
  ```bash
  cp .env.example .env
  ```
- **Windows (PowerShell):**
  ```powershell
  Copy-Item .env.example .env
  ```

Open the new `.env` file and replace `"MY_GEMINI_API_KEY"` with your actual key:

```env
GEMINI_API_KEY="paste-your-real-gemini-api-key-here"
```

### Start the app
Run:

```bash
npm run dev
```

Then open **`http://localhost:3000`** in your browser (allow microphone access when prompted for live voice chat).

---

## Running a Production Build

To build the frontend and run the server in production mode:

```bash
npm run build
NODE_ENV=production npx tsx server/index.ts
```

> If you are using Node.js 22.6+ / 23+ with native TypeScript execution, `NODE_ENV=production npm start` also runs `server/index.ts` directly.

---

## Features

- **Live Voice Conversation:** Press **Start Voice** to chat naturally in Brazilian Portuguese with English scaffolding as needed.
- **Gentle Pronunciation Notes:** After each turn, get one warm highlight, plain-English syllable guides, and natural B1 phrasing upgrades.
- **Listen & Slow Audio:** Replay individual partner phrases or pronunciation tips at natural or slower pace directly in the browser (cached per session so replays don’t make extra API calls).
- **Custom Topics & Level Tuning:** Warm up with *Vida, hobbies e rotina*, switch to travel/work/food/culture, or create custom topics—and adjust CEFR level (`A2+`, `A2–B1`, `B1`) and English hint balance live.
- **Phrasebook & Progress:** Save individual expressions and track completed speaking sessions locally in your browser.

---

## API Key & Usage Notes

- **Where the key lives:** All Gemini API calls run on the backend (`server/index.ts`). The browser never receives your API key.
- **Self-hosting vs. sharing a live link:**
  - When someone runs this repo on their **own machine**, they use their own `GEMINI_API_KEY` inside their local `.env`.
  - When deployed to a **single public URL** (including AI Studio via **Settings > Secrets**), every visitor shares the server’s configured `GEMINI_API_KEY`.
- **Quota awareness:** Live voice chat, automatic per-turn audio pronunciation notes, and newly generated **Listen / Slow** clips all count toward your Gemini API limits. If you hit a `429` rate-limit message on a free-tier key, pause briefly before sending the next turn or use a billed key for longer sessions.

---

## Troubleshooting

- **“GEMINI_API_KEY is not configured”**  
  Double-check that your file is named `.env` (not `.env.txt` or `.env.example`), lives in the project root next to `package.json`, contains `GEMINI_API_KEY="..."`, and restart `npm run dev`.
- **Microphone not working**  
  Make sure your browser allowed microphone access for `http://localhost:3000`. You can also type replies in the message box below the chat.
- **Port 3000 already in use**  
  Stop any other app running on port 3000, or start with `PORT=3001 npm run dev` and open `http://localhost:3001`.
- **Rate limit (`429`) error**  
  Free-tier Gemini API keys have tighter per-minute and daily audio limits. Wait a minute and try again—replaying phrases you already listened to uses the in-browser cache and won’t trigger another API call.

## Project structure

```text
docs/
├── IDEAS_FOR_DEVELOPMENT.md  # Suggested improvements and next steps
└── images/                   # Documentation screenshots
server/
└── index.ts                  # Express API and Gemini Live WebSocket bridge
src/
├── App.tsx                   # Main application and tab navigation
├── main.tsx                  # React entry point
├── assets/                   # Topic cards and host avatar images
├── components/
│   ├── cafe/                 # Conversation stage and live coaching deck
│   ├── layout/               # Top header and navigation bar
│   ├── phrasebook/           # Saved phrases manager
│   ├── progress/             # Session history and practice stats
│   └── topics/               # Topic picker and custom topic form
├── data/                     # Preset topics and voice options
├── hooks/                    # Live conversation and speech playback hooks
├── styles/                   # Global styles and Tailwind entry point
├── types/                    # Shared TypeScript types
└── utils/                    # Audio, sentence splitting, and storage helpers
```

## Notes

- The microphone permission is needed for real-time voice practice.
- Preferences, saved phrases, and practice sessions are stored in the browser's local storage.
- Keep `.env` private and never commit API keys.

