# Ideas for Development

This document collects observations from reviewing the **Bate-Papo Café** repository along with suggested improvements for future iterations. None of these changes were applied yet so the current application behavior remains untouched.

---

## 1. Dependency & Build Hygiene

- **Fix `npm install` peer dependency conflict (`ERESOLVE`)**
  - Currently `package.json` specifies `"esbuild": "^0.25.0"` while `"vite": "^8.3.0"` (resolving to `8.4.5`) expects `peerOptional esbuild@"^0.27.0 || ^0.28.0"`. Running a plain `npm install` (as documented in `README.md`) fails unless `--legacy-peer-deps` is used.
  - **Suggestion:** Update `"esbuild"` to match Vite 8's expected range (or remove `esbuild` from `devDependencies` if not directly imported) and verify a clean `npm install`.

- **Align `bun.lock` version**
  - The committed `bun.lock` uses `"lockfileVersion": 2`, which Bun `1.3.14` flags as `UnknownLockfileVersion` and ignores/regenerates during `bun install`.
  - **Suggestion:** Decide on one primary package manager lockfile (`package-lock.json` or a compatible `bun.lock`) and document it consistently.

- **Update `vite.config.ts` for Vite 8 native config loader**
  - `vite build` currently warns that `__dirname` (`vite.config.ts`) is unsupported by Vite's upcoming native config loader and recommends `import.meta.dirname`.
  - **Suggestion:** Replace `__dirname` with `import.meta.dirname` in `vite.config.ts`.

- **Update `package.json` metadata**
  - `package.json` still uses `"name": "react-example"` and `"version": "0.0.0"`.
  - **Suggestion:** Rename to `"bate-papo-cafe"` and add a proper version and description.

---

## 2. Backend Organization (`server/`)

- **Modularize `server/index.ts`**
  - `server/index.ts` (~636 lines) currently combines environment setup, Gemini SDK clients, prompt builders, HTTP endpoints (`/api/health`, `/api/pronunciation-note`, `/api/chat-turn`, `/api/tts`), the `/live` WebSocket bridge, and Vite/static server bootstrapping.
  - **Suggestion:** Split into focused modules as the backend grows:
    - `server/config/gemini.ts` — SDK client initialization and environment validation
    - `server/prompts/cafePrompt.ts` — `buildCafeSystemInstruction` and coaching prompt templates
    - `server/routes/` — Express routers for health, coaching, chat, and TTS
    - `server/ws/liveBridge.ts` — WebSocket lifecycle and `gemini-4-live` proxy

- **Input validation & rate limiting**
  - Add schema validation (e.g., `zod`) for POST payloads and basic rate limiting on AI endpoints if the app is deployed to a public URL where visitors share one `GEMINI_API_KEY`.

---

## 3. Frontend & Audio Improvements

- **Migrate `ScriptProcessorNode` to `AudioWorkletNode`**
  - `src/hooks/useLiveCafe.ts` uses `createScriptProcessor(4096, 1, 1)` to capture 16 kHz microphone PCM audio. `ScriptProcessorNode` is deprecated in the Web Audio API and runs on the main thread.
  - **Suggestion:** Move microphone PCM capture and RMS calculation into an `AudioWorkletProcessor` (with `ScriptProcessorNode` only as a fallback if needed) for smoother UI performance.

- **Sync "Saved" badge state with `savedPhrases`**
  - `CafeStage.tsx` (`savedIds`) and `CoachingDeck.tsx` (`savedKeys`) track saved indicators in local component state, so switching tabs or deleting a phrase in `PhrasebookView.tsx` does not update the saved state on existing messages or notes.
  - **Suggestion:** Derive the saved state directly from `savedPhrases` (e.g., comparing normalized Portuguese text) so saved indicators stay accurate across tabs.

- **Use standard Vite asset imports or `public/` for images**
  - `src/data/presets.ts` references images via root-relative strings (`/src/assets/images/...`), which requires the custom `copy-unbundled-src-assets` plugin in `vite.config.ts`.
  - **Suggestion:** Import images directly in TypeScript (so Vite bundles and content-hashes them) or move them into `public/images/`.

---

## 4. Testing, Linting & Developer Experience

- **Add automated tests (Vitest)**
  - There are currently no unit or integration tests. High-value initial targets:
    - `src/utils/sentences.ts` (`splitIntoExpressions` edge cases: abbreviations, parenthetical English glosses, short interjections)
    - `src/utils/audio.ts` (`float32ToPcm16`, `base64Pcm16ToFloat32`, `pcmChunksToWavBase64` WAV header correctness)
    - `src/utils/storage.ts` (corrupted `localStorage` fallback handling)
    - Server routes (`/api/health` and missing-key/validation responses)

- **Add ESLint + Prettier alongside TypeScript checks**
  - `"lint": "tsc --noEmit"` currently runs only TypeScript type-checking. Separating `"typecheck": "tsc --noEmit"` and adding ESLint (`eslint-plugin-react-hooks`, accessibility rules) would catch hook dependency and UI issues automatically.

---

## 5. Product & Learning Feature Ideas

- **Phrasebook review mode:** A lightweight flashcard or audio-first drill mode inside `PhrasebookView.tsx` using the saved phonetic guides and `/api/tts` slow/normal playback.
- **Export / import local data:** Allow learners to back up or transfer their `localStorage` phrasebook, custom topics, and session log as JSON.
- **Searchable coaching archive:** Persist recent `TurnCoachingNote` summaries (or key takeaways) across sessions so learners can revisit recurring pronunciation tips in `ProgressView.tsx`.
