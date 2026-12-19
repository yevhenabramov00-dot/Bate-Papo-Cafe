import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI, Modality } from "@google/genai";
import type { LiveServerMessage } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

// Shared server-side client for Interactions API (pronunciation coaching & text turns)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Dedicated module-scope v1beta client for Live API (gemini-4-live)
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Dedicated module-scope v1beta client for TTS (gemini-3.8-flash-lite-tts)
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

type CafeLevel = "a2_plus" | "bridge" | "b1";
type EnglishMix = "more_en" | "balanced" | "mostly_pt";

interface SessionConfigInput {
  topicTitle?: string;
  topicPrompt?: string;
  level?: CafeLevel;
  englishMix?: EnglishMix;
  voiceName?: string;
  customWords?: string;
}

const ALLOWED_VOICES = new Set(["Zephyr", "Kore", "Puck", "Charon"]);
const VOICE_PERSONA_NAMES: Record<string, string> = {
  Zephyr: "Sofia",
  Kore: "Sofia",
  Puck: "Lucas",
  Charon: "Rafael",
};

function buildCafeSystemInstruction(cfg: SessionConfigInput): string {
  const hostName = VOICE_PERSONA_NAMES[cfg.voiceName || "Zephyr"] || "Sofia";
  const topicTitle = (cfg.topicTitle || "Vida, hobbies e rotina").trim().slice(0, 120);
  const topicPrompt = (
    cfg.topicPrompt ||
    "Start warmly talking about daily life, hobbies, morning coffee, and weekend routines."
  )
    .trim()
    .slice(0, 600);
  const customWords = (cfg.customWords || "").trim().slice(0, 240);

  const levelGuide: Record<CafeLevel, string> = {
    a2_plus:
      "Target CEFR A2+ (comfortably above beginner). Use clear present, past (pretérito perfeito), and near future ('vou + infinitivo') sentences. Keep replies natural and relaxed at ~2–3 short sentences, easy to follow out loud.",
    bridge:
      "Target CEFR A2→B1 Bridge. Use everyday Brazilian connectors like 'mas', 'então', 'porque', 'a gente', 'por isso', 'na verdade', and introduce one gentle B1 expression per turn so the learner grows organically. Keep replies ~2–4 natural sentences.",
    b1:
      "Target solid CEFR B1 fluency. Speak naturally like a friendly Brazilian friend in a neighborhood café, using idiomatic spoken Brazilian Portuguese ('tipo', 'tá', 'a gente', 'pra', 'meio que', 'faz sentido'), opinions, and follow-up 'why/how' questions. Keep replies ~3–4 engaging sentences.",
  };

  const englishGuide: Record<EnglishMix, string> = {
    more_en:
      "English support: generously weave short English words or quick inline glosses for new or tricky Portuguese words (for example: 'eu costumo acordar cedo — I usually wake up early'). Never lecture in English; stay conversational.",
    balanced:
      "English support: speak mostly in Brazilian Portuguese (~75%), adding occasional natural English words or brief parenthetical translations (~25%) whenever introducing a B1 phrase, idiom, or clarifying something the learner seems unsure about.",
    mostly_pt:
      "English support: stay ~90–95% in Brazilian Portuguese so the learner thinks in Portuguese, only dropping in a single quick English word if a phrase is clearly tricky or if they ask.",
  };

  const level = cfg.level && cfg.level in levelGuide ? cfg.level : "bridge";
  const englishMix = cfg.englishMix && cfg.englishMix in englishGuide ? cfg.englishMix : "balanced";

  const customLine = customWords
    ? `\n- Try to naturally weave in a few of these English or Portuguese focus words when it fits: ${customWords}.`
    : "";

  return `You are ${hostName}, a warm, upbeat, and attentive Brazilian Portuguese conversation partner hosting a relaxed neighborhood café chat called "Bate-Papo Café" (think Rio de Janeiro morning sunlight, espresso, and unhurried conversation).

Conversation guidelines:
- Speak authentic **Brazilian Portuguese** (NOT European Portuguese). Prefer 'você' / 'a gente', natural Brazilian rhythm, and gentle warmth.
- Current topic: "${topicTitle}". Context: ${topicPrompt}.${customLine}
- ${levelGuide[level]}
- ${englishGuide[englishMix]}
- Always end most turns with ONE easy, natural follow-up question to keep the user speaking out loud.
- Do NOT overwhelm the user with long grammar lectures or long pronunciation paragraphs while speaking! A separate gentle pronunciation card appears after each turn in the interface. If the user specifically asks how to pronounce a word or asks you to repeat slowly, gladly say the word clearly and slowly with encouraging warmth.
- If the user mixes English into their Portuguese (code-switching), respond warmly without judgment, naturally echoing the Portuguese equivalent inside your reply.
- Keep your voice calm, slightly unhurried, friendly, and human—like chatting over coffee.`;
}

function getApiErrorMessage(err: unknown): string {
  if (!err) return "Unexpected server error.";
  const e = err as { status?: number; message?: string };
  const msg = e.message || String(err);
  if (msg.includes("API_KEY_INVALID") || msg.includes("PERMISSION_DENIED") || e.status === 403) {
    return "Please check that GEMINI_API_KEY is configured properly in Settings > Secrets.";
  }
  if (msg.includes("RESOURCE_EXHAUSTED") || e.status === 429) {
    return "Gemini API rate limit reached. Please wait a moment and try again.";
  }
  if (!process.env.GEMINI_API_KEY) {
    return "GEMINI_API_KEY is not set on the server. Add it in Settings > Secrets to start speaking.";
  }
  return msg;
}

const app = express();
app.use(express.json({ limit: "12mb" }));

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
});

// Gentle pronunciation coaching + B1 upgrade after each user turn
app.post("/api/pronunciation-note", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: "GEMINI_API_KEY is not configured in Settings > Secrets." });
      return;
    }

    const {
      transcript = "",
      modelReply = "",
      audioBase64 = "",
      audioMimeType = "audio/wav",
      topicTitle = "Vida, hobbies e rotina",
      level = "bridge",
      englishMix = "balanced",
    } = req.body ?? {};

    const cleanTranscript = String(transcript).trim();
    const cleanReply = String(modelReply).trim();
    const hasAudio = typeof audioBase64 === "string" && audioBase64.length > 200;

    if (!cleanTranscript && !hasAudio) {
      res.status(400).json({ error: "No speech or transcript provided for coaching." });
      return;
    }

    const coachingSystem = `You are a gentle, encouraging Brazilian Portuguese pronunciation & fluency coach helping an A2+ learner reach solid B1 fluency in a relaxed café setting.
Your tone is warm, practical, never harsh, and uses simple English-friendly phonetic guides (like "pown jee KAY-zhoo" or "sah-OO-jee") instead of dense IPA symbols.
Focus specifically on authentic Brazilian Portuguese sounds: nasal vowels (ão, õe, em, am), open vs closed vowels (é/ê, ó/ô), Brazilian "r" (initial 'r'/'rr' sounds like English 'h' in Rio, syllable-final 'r' soft or aspirated), palatalized 't'/'d' before 'i'/'e' ("tchee"/"djee"), 'lh' ("ly"), 'nh' ("ny"), and word-linking rhythm.
When audio is attached, listen closely to the learner's actual pronunciation, vowel openness, nasality, and stress. Never invent mistakes that aren't plausibly there—if the turn sounded great, celebrate it and offer 1 small polish tip for natural Brazilian flow!
When appropriate, show one gentle B1-level phrasing upgrade (what a Brazilian friend would say naturally, plus English meaning) and 1–2 useful Portuguese-English vocabulary items from the exchange.`;

    const promptText = [
      `Cafe topic: "${String(topicTitle).slice(0, 120)}"`,
      `Target level: ${String(level)} | English blend: ${String(englishMix)}`,
      cleanTranscript
        ? `User's transcript (may include both Portuguese and English): "${cleanTranscript.slice(0, 1200)}"`
        : "No transcript available—please transcribe mentally from the attached audio and give gentle coaching.",
      cleanReply ? `Sofia's reply right after: "${cleanReply.slice(0, 1000)}"` : "",
      "Return ONLY structured JSON matching the schema.",
      "Keep every explanation concise, warm, and actionable (1 short sentence per tip).",
      "Limit pronunciationTips to 1–2 high-value words and vocabulary to 1–2 helpful items.",
    ]
      .filter(Boolean)
      .join("\n");

    const inputContent = hasAudio
      ? [
          {
            type: "audio" as const,
            mime_type: String(audioMimeType || "audio/wav"),
            data: audioBase64,
          },
          { type: "text" as const, text: promptText },
        ]
      : promptText;

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      system_instruction: coachingSystem,
      input: inputContent,
      generation_config: {
        thinking_level: "low",
      },
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            heardTranscript: {
              type: "string",
              description: "Short accurate transcript of what the learner said.",
            },
            praise: {
              type: "string",
              description: "One warm encouraging sentence highlighting what sounded good.",
            },
            focusTag: {
              type: "string",
              description:
                "Short 2-3 word pronunciation theme, e.g. 'Nasal vowels', 'Brazilian R', 'Vowel stress', 'Natural rhythm', 'T & D before I'.",
            },
            pronunciationTips: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  word: { type: "string", description: "Portuguese word or short phrase." },
                  guide: {
                    type: "string",
                    description: "Simple English-friendly syllable guide with stressed syllable in CAPS.",
                  },
                  tip: { type: "string", description: "One gentle, clear mouth/sound tip." },
                  example: { type: "string", description: "Short natural PT-BR phrase using the word." },
                },
                required: ["word", "guide", "tip", "example"],
              },
            },
            hasB1Upgrade: {
              type: "boolean",
              description: "True if a helpful more natural B1 phrasing upgrade applies.",
            },
            b1Upgrade: {
              type: "object",
              properties: {
                original: { type: "string" },
                natural: { type: "string", description: "More natural Brazilian Portuguese A2+/B1 phrasing." },
                englishMeaning: { type: "string" },
                note: { type: "string", description: "Brief encouraging explanation." },
              },
              required: ["original", "natural", "englishMeaning", "note"],
            },
            vocabulary: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  pt: { type: "string" },
                  en: { type: "string" },
                  guide: { type: "string" },
                  context: { type: "string" },
                },
                required: ["pt", "en", "guide", "context"],
              },
            },
          },
          required: [
            "heardTranscript",
            "praise",
            "focusTag",
            "pronunciationTips",
            "hasB1Upgrade",
            "b1Upgrade",
            "vocabulary",
          ],
        },
      },
    });

    const raw = interaction.output_text?.trim() || "{}";
    const parsed = JSON.parse(raw);

    res.json({
      heardTranscript: parsed.heardTranscript || cleanTranscript,
      praise: parsed.praise || "Muito bem! That flowed nicely and felt very natural.",
      focusTag: parsed.focusTag || "Natural rhythm",
      pronunciationTips: Array.isArray(parsed.pronunciationTips) ? parsed.pronunciationTips.slice(0, 2) : [],
      b1Upgrade:
        parsed.hasB1Upgrade && parsed.b1Upgrade?.natural
          ? parsed.b1Upgrade
          : null,
      vocabulary: Array.isArray(parsed.vocabulary) ? parsed.vocabulary.slice(0, 2) : [],
      usedAudio: hasAudio,
    });
  } catch (err) {
    console.error("pronunciation-note error:", err);
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Text-only cafe turn fallback when user prefers typing without opening mic
app.post("/api/chat-turn", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: "GEMINI_API_KEY is not configured in Settings > Secrets." });
      return;
    }

    const { message = "", history = [], config = {} } = req.body ?? {};
    const userText = String(message).trim();
    if (!userText) {
      res.status(400).json({ error: "Message is required." });
      return;
    }

    const sessionCfg = config as SessionConfigInput;
    const hostName = VOICE_PERSONA_NAMES[sessionCfg.voiceName || "Zephyr"] || "Sofia";
    const systemInstruction = buildCafeSystemInstruction(sessionCfg);

    const historyLines = Array.isArray(history)
      ? history
          .slice(-10)
          .map((m: { role?: string; text?: string }) =>
            `${m.role === "assistant" ? hostName : "Learner"}: ${String(m.text || "").slice(0, 600)}`
          )
          .join("\n")
      : "";

    const prompt = historyLines
      ? `Recent café chat:\n${historyLines}\nLearner: ${userText}\n\nRespond naturally as ${hostName} in 2–4 conversational sentences:`
      : `Learner: ${userText}\n\nRespond warmly as ${hostName}, opening the café chat in 2–4 conversational sentences:`;

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      system_instruction: systemInstruction,
      input: prompt,
      generation_config: {
        thinking_level: "minimal",
      },
      store: false,
    });

    const reply = interaction.output_text?.trim() || "";
    res.json({ reply });
  } catch (err) {
    console.error("chat-turn error:", err);
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Real spoken Brazilian Portuguese pronunciation via Gemini 3.8 Flash Lite TTS
app.post("/api/tts", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: "GEMINI_API_KEY is not configured in Settings > Secrets." });
      return;
    }

    const { text = "", voiceName = "Zephyr", slow = false } = req.body ?? {};
    const cleanText = String(text).trim().slice(0, 500);
    if (!cleanText) {
      res.status(400).json({ error: "Text is required to generate audio." });
      return;
    }

    const selectedVoice = ALLOWED_VOICES.has(String(voiceName)) ? String(voiceName) : "Zephyr";

    const interaction = await audioAi.interactions.create({
      model: "gemini-3.8-flash-lite-tts",
      input: [
        {
          type: "text",
          text: cleanText,
          annotations: [
            {
              type: "speech_metadata",
              style: slow
                ? "Warm, relaxed Brazilian Portuguese speaker pronouncing every syllable clearly and slightly slowly for a learner"
                : "Warm, natural, friendly Brazilian Portuguese speaker chatting in a neighborhood café",
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [
          {
            language: "pt-BR",
            voice: selectedVoice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: "No audio returned by speech model." });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || "audio/wav",
    });
  } catch (err) {
    console.error("tts error:", err);
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Create HTTP server & attach WebSocket bridge for gemini-4-live
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/live" });

wss.on("connection", (clientWs: WebSocket) => {
  let liveSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
  let connecting = false;
  let closed = false;

  const safeSend = (payload: Record<string, unknown>) => {
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify(payload));
    }
  };

  const closeSession = () => {
    closed = true;
    if (liveSession) {
      try {
        liveSession.close();
      } catch {
        // ignore close errors
      }
      liveSession = null;
    }
  };

  const startLiveSession = async (cfg: SessionConfigInput, autoGreet: boolean) => {
    if (connecting || liveSession || closed) return;
    if (!process.env.GEMINI_API_KEY) {
      safeSend({
        type: "error",
        message: "GEMINI_API_KEY is not configured in Settings > Secrets.",
      });
      return;
    }

    connecting = true;
    const requestedVoice = cfg.voiceName && ALLOWED_VOICES.has(cfg.voiceName) ? cfg.voiceName : "Zephyr";
    const systemInstruction = buildCafeSystemInstruction(cfg);

    try {
      const session = await liveAi.live.connect({
        model: "gemini-4-live",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: requestedVoice },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction,
        },
        callbacks: {
          onopen: () => {
            safeSend({ type: "ready", voiceName: requestedVoice });
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (!content) return;

            if (content.inputTranscription?.text) {
              safeSend({
                type: "inputTranscript",
                text: content.inputTranscription.text,
              });
            }

            if (content.outputTranscription?.text) {
              safeSend({
                type: "outputTranscript",
                text: content.outputTranscription.text,
              });
            }

            for (const part of content.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                safeSend({
                  type: "audio",
                  data: part.inlineData.data,
                });
              }
            }

            if (content.interrupted) {
              safeSend({ type: "interrupted" });
            }

            if (content.turnComplete) {
              safeSend({ type: "turnComplete" });
            }
          },
          onerror: (err: unknown) => {
            console.error("Gemini Live error:", err);
            safeSend({
              type: "error",
              message: getApiErrorMessage(err),
            });
          },
          onclose: (event: CloseEvent) => {
            if (!closed) {
              safeSend({
                type: "closed",
                reason: event?.reason || "Voice session ended.",
              });
            }
            liveSession = null;
          },
        },
      });

      if (closed) {
        session.close();
        return;
      }

      liveSession = session;
      connecting = false;

      if (autoGreet) {
        const topicTitle = (cfg.topicTitle || "Vida, hobbies e rotina").trim();
        session.sendRealtimeInput({
          text: `Start our café conversation right now! Greet me warmly like a friend at a sunny Brazilian café, mention we're chatting about "${topicTitle}", and ask an easy warm-up question about my life, hobbies, or daily routine (mixing in a helpful English word or two if appropriate).`,
        });
      }
    } catch (err) {
      connecting = false;
      console.error("Failed to connect Gemini Live:", err);
      safeSend({
        type: "error",
        message: getApiErrorMessage(err),
      });
    }
  };

  clientWs.on("message", async (rawData) => {
    try {
      const msg = JSON.parse(rawData.toString());
      if (msg.type === "init") {
        await startLiveSession((msg.config || {}) as SessionConfigInput, Boolean(msg.autoGreet));
        return;
      }

      if (!liveSession) {
        if (msg.type !== "ping") {
          safeSend({ type: "error", message: "Voice session is not ready yet." });
        }
        return;
      }

      if (msg.type === "audio" && typeof msg.data === "string") {
        liveSession.sendRealtimeInput({
          audio: { data: msg.data, mimeType: "audio/pcm;rate=16000" },
        });
      } else if (msg.type === "text" && typeof msg.text === "string" && msg.text.trim()) {
        liveSession.sendRealtimeInput({
          text: msg.text.trim().slice(0, 1200),
        });
      } else if (msg.type === "contextUpdate" && msg.config) {
        const updatedInstruction = buildCafeSystemInstruction(msg.config as SessionConfigInput);
        liveSession.sendContextUpdate({
          systemInstruction: updatedInstruction,
        });
        if (msg.announceTopic && msg.config.topicTitle) {
          liveSession.sendRealtimeInput({
            text: `Let's gently pivot our café chat to a new topic: "${String(msg.config.topicTitle).slice(0, 100)}". Acknowledge the switch warmly in 1 short sentence and ask me a natural opening question!`,
          });
        }
      } else if (msg.type === "close") {
        closeSession();
      }
    } catch (err) {
      console.error("WS message handling error:", err);
      safeSend({ type: "error", message: "Could not process voice message." });
    }
  });

  clientWs.on("close", () => {
    closeSession();
  });

  clientWs.on("error", () => {
    closeSession();
  });
});

// Mount Vite middleware in dev or static dist in production
async function bootstrap() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== "true",
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Bate-Papo Café listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
