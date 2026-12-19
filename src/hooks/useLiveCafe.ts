import { useCallback, useEffect, useRef, useState } from "react";
import type {
  CafeLevel,
  CafeTopic,
  ChatMessage,
  EnglishMix,
  LiveConnectionState,
  TurnCoachingNote,
  VoiceOptionId,
} from "../types/cafe";
import {
  base64Pcm16ToFloat32,
  computeRms,
  float32ToPcm16,
  int16ToBase64,
  pcmChunksToWavBase64,
} from "../utils/audio";

interface LiveConfigParams {
  topic: CafeTopic;
  level: CafeLevel;
  englishMix: EnglishMix;
  voiceName: VoiceOptionId;
}

interface UseLiveCafeOptions {
  config: LiveConfigParams;
  onSessionFinished?: (summary: {
    topicTitle: string;
    level: CafeLevel;
    turns: number;
    durationSec: number;
    focusTags: string[];
    samplePhrase?: string;
  }) => void;
}

const INPUT_SAMPLE_RATE = 16000;
const OUTPUT_SAMPLE_RATE = 24000;
const MAX_CAPTURE_SAMPLES = INPUT_SAMPLE_RATE * 14; // keep last ~14s of user speech per turn

export function useLiveCafe({ config, onSessionFinished }: UseLiveCafeOptions) {
  const [connectionState, setConnectionState] = useState<LiveConnectionState>("idle");
  const [isMuted, setIsMuted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [coachingNotes, setCoachingNotes] = useState<TurnCoachingNote[]>([]);
  const [coachingLoading, setCoachingLoading] = useState(false);
  const [textReplyLoading, setTextReplyLoading] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [activeAudioLevel, setActiveAudioLevel] = useState(0);

  // Refs to prevent stale closures inside WebSocket / ScriptProcessor callbacks
  const configRef = useRef(config);
  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef(0);
  const isMutedRef = useRef(false);
  const sessionStartRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  // Turn transcript & audio capture buffers
  const currentUserTextRef = useRef("");
  const currentAssistantTextRef = useRef("");
  const currentUserMsgIdRef = useRef<string | null>(null);
  const currentAssistantMsgIdRef = useRef<string | null>(null);
  const userPcmChunksRef = useRef<Int16Array[]>([]);
  const userPcmSamplesRef = useRef(0);
  const userSpokeThisTurnRef = useRef(false);
  const lastCoachedTranscriptRef = useRef("");
  const turnCountRef = useRef(0);
  const focusTagsRef = useRef<string[]>([]);
  const messagesRef = useRef<ChatMessage[]>([]);
  const onSessionFinishedRef = useRef(onSessionFinished);

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    onSessionFinishedRef.current = onSessionFinished;
  }, [onSessionFinished]);

  const stopAllPlayback = useCallback(() => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // already stopped
      }
    });
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  }, []);

  const clearUserAudioBuffer = useCallback(() => {
    userPcmChunksRef.current = [];
    userPcmSamplesRef.current = 0;
    userSpokeThisTurnRef.current = false;
  }, []);

  const appendOrUpdateMessage = useCallback(
    (id: string, role: "user" | "assistant", text: string, streaming: boolean) => {
      setMessages((prev) => {
        const idx = prev.findIndex((m) => m.id === id);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], text, streaming };
          return updated;
        }
        return [
          ...prev,
          { id, role, text, timestamp: Date.now(), streaming },
        ];
      });
    },
    []
  );

  const requestPronunciationNote = useCallback(
    async (params: {
      transcript: string;
      modelReply?: string;
      pcmChunks?: Int16Array[];
    }) => {
      const cleanTranscript = params.transcript.trim();
      const wavBase64 =
        params.pcmChunks && params.pcmChunks.length > 0
          ? pcmChunksToWavBase64(params.pcmChunks, INPUT_SAMPLE_RATE)
          : "";

      if (!cleanTranscript && !wavBase64) return;
      if (cleanTranscript && cleanTranscript === lastCoachedTranscriptRef.current && !wavBase64) {
        return;
      }

      lastCoachedTranscriptRef.current = cleanTranscript;
      setCoachingLoading(true);
      try {
        const cfg = configRef.current;
        const response = await fetch("/api/pronunciation-note", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            transcript: cleanTranscript,
            modelReply: params.modelReply || "",
            audioBase64: wavBase64,
            audioMimeType: "audio/wav",
            topicTitle: cfg.topic.title,
            level: cfg.level,
            englishMix: cfg.englishMix,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Could not analyze pronunciation.");
        }

        turnCountRef.current += 1;
        const focusTag = data.focusTag || "Natural rhythm";
        focusTagsRef.current.push(focusTag);

        const note: TurnCoachingNote = {
          id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          turnNumber: turnCountRef.current,
          createdAt: Date.now(),
          topicTitle: cfg.topic.title,
          heardTranscript: data.heardTranscript || cleanTranscript,
          praise: data.praise,
          focusTag,
          pronunciationTips: data.pronunciationTips || [],
          b1Upgrade: data.b1Upgrade || null,
          vocabulary: data.vocabulary || [],
          usedAudio: Boolean(data.usedAudio),
        };

        setCoachingNotes((prev) => [note, ...prev].slice(0, 20));
      } catch (err) {
        console.error("Pronunciation note failed:", err);
        setErrorMessage(
          err instanceof Error ? err.message : "Could not load pronunciation note."
        );
      } finally {
        setCoachingLoading(false);
      }
    },
    []
  );

  const playPcm24k = useCallback((base64Data: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const samples = base64Pcm16ToFloat32(base64Data);
    if (samples.length === 0) return;

    const buffer = ctx.createBuffer(1, samples.length, OUTPUT_SAMPLE_RATE);
    buffer.getChannelData(0).set(samples);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now + 0.02, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.add(source);
    setConnectionState((prev) => (prev === "idle" ? prev : "speaking"));

    const rms = computeRms(samples);
    setActiveAudioLevel((prev) => Math.max(prev * 0.4, Math.min(1, rms * 3.4)));

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0) {
        setConnectionState((prev) => (prev === "speaking" ? "listening" : prev));
        setActiveAudioLevel(0);
      }
    };
  }, []);

  const cleanupResources = useCallback(
    (notifySummary: boolean) => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }

      stopAllPlayback();

      if (processorRef.current) {
        try {
          processorRef.current.disconnect();
          processorRef.current.onaudioprocess = null;
        } catch {
          // ignore
        }
        processorRef.current = null;
      }

      if (sourceNodeRef.current) {
        try {
          sourceNodeRef.current.disconnect();
        } catch {
          // ignore
        }
        sourceNodeRef.current = null;
      }

      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }

      if (inputCtxRef.current) {
        inputCtxRef.current.close().catch(() => {});
        inputCtxRef.current = null;
      }

      if (outputCtxRef.current) {
        outputCtxRef.current.close().catch(() => {});
        outputCtxRef.current = null;
      }

      if (wsRef.current) {
        try {
          if (wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: "close" }));
          }
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }

      if (notifySummary && sessionStartRef.current && turnCountRef.current > 0) {
        const durationSec = Math.max(10, Math.round((Date.now() - sessionStartRef.current) / 1000));
        const samplePhrase = messagesRef.current.find((m) => m.role === "assistant")?.text;
        onSessionFinishedRef.current?.({
          topicTitle: configRef.current.topic.title,
          level: configRef.current.level,
          turns: turnCountRef.current,
          durationSec,
          focusTags: [...focusTagsRef.current],
          samplePhrase: samplePhrase ? samplePhrase.slice(0, 120) : undefined,
        });
      }

      sessionStartRef.current = null;
      setActiveAudioLevel(0);
    },
    [stopAllPlayback]
  );

  const disconnect = useCallback(() => {
    cleanupResources(true);
    setConnectionState("idle");
    setIsMuted(false);
    isMutedRef.current = false;
    currentUserMsgIdRef.current = null;
    currentAssistantMsgIdRef.current = null;
    currentUserTextRef.current = "";
    currentAssistantTextRef.current = "";
    clearUserAudioBuffer();
  }, [cleanupResources, clearUserAudioBuffer]);

  const connect = useCallback(async () => {
    if (wsRef.current) {
      disconnect();
      return;
    }

    setErrorMessage(null);
    setConnectionState("connecting");
    setIsMuted(false);
    isMutedRef.current = false;
    setElapsedSec(0);
    turnCountRef.current = 0;
    focusTagsRef.current = [];
    clearUserAudioBuffer();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: INPUT_SAMPLE_RATE,
        },
      });
      mediaStreamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: INPUT_SAMPLE_RATE });
      const outputCtx = new AudioContext({ sampleRate: OUTPUT_SAMPLE_RATE });
      await inputCtx.resume().catch(() => {});
      await outputCtx.resume().catch(() => {});
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
      const ws = new WebSocket(`${proto}//${window.location.host}/live`);
      wsRef.current = ws;

      ws.onopen = () => {
        const cfg = configRef.current;
        ws.send(
          JSON.stringify({
            type: "init",
            autoGreet: true,
            config: {
              topicTitle: cfg.topic.title,
              topicPrompt: cfg.topic.prompt,
              level: cfg.level,
              englishMix: cfg.englishMix,
              voiceName: cfg.voiceName,
              customWords: cfg.topic.starterWords.join(", "),
            },
          })
        );
      };

      ws.onmessage = (event) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }

        if (msg.type === "ready") {
          setConnectionState("listening");
          sessionStartRef.current = Date.now();
          timerRef.current = window.setInterval(() => {
            if (sessionStartRef.current) {
              setElapsedSec(Math.floor((Date.now() - sessionStartRef.current) / 1000));
            }
          }, 1000);

          // Begin capturing 16kHz PCM audio from microphone
          const source = inputCtx.createMediaStreamSource(stream);
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          sourceNodeRef.current = source;
          processorRef.current = processor;

          processor.onaudioprocess = (e) => {
            if (isMutedRef.current) return;
            if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

            const channel = e.inputBuffer.getChannelData(0);
            const rms = computeRms(channel);
            const pcm16 = float32ToPcm16(channel);

            // Buffer user speech PCM chunks for acoustic pronunciation analysis
            if (rms > 0.015) {
              userSpokeThisTurnRef.current = true;
            }
            if (userSpokeThisTurnRef.current && activeSourcesRef.current.size === 0) {
              userPcmChunksRef.current.push(pcm16);
              userPcmSamplesRef.current += pcm16.length;
              while (userPcmSamplesRef.current > MAX_CAPTURE_SAMPLES && userPcmChunksRef.current.length > 1) {
                const dropped = userPcmChunksRef.current.shift();
                if (dropped) userPcmSamplesRef.current -= dropped.length;
              }
            }

            if (activeSourcesRef.current.size === 0) {
              setActiveAudioLevel(Math.min(1, rms * 5.2));
            }

            wsRef.current.send(
              JSON.stringify({
                type: "audio",
                data: int16ToBase64(pcm16),
              })
            );
          };

          source.connect(processor);
          processor.connect(inputCtx.destination);
        } else if (msg.type === "audio" && typeof msg.data === "string") {
          playPcm24k(msg.data);
        } else if (msg.type === "inputTranscript" && typeof msg.text === "string") {
          if (!currentUserMsgIdRef.current) {
            currentUserMsgIdRef.current = `user-${Date.now()}`;
            currentUserTextRef.current = "";
          }
          currentUserTextRef.current += msg.text;
          appendOrUpdateMessage(
            currentUserMsgIdRef.current,
            "user",
            currentUserTextRef.current.trim(),
            true
          );
        } else if (msg.type === "outputTranscript" && typeof msg.text === "string") {
          // Finalize user bubble visually once Sofia starts replying
          if (currentUserMsgIdRef.current && currentUserTextRef.current.trim()) {
            appendOrUpdateMessage(
              currentUserMsgIdRef.current,
              "user",
              currentUserTextRef.current.trim(),
              false
            );
          }

          if (!currentAssistantMsgIdRef.current) {
            currentAssistantMsgIdRef.current = `assistant-${Date.now()}`;
            currentAssistantTextRef.current = "";
          }
          currentAssistantTextRef.current += msg.text;
          appendOrUpdateMessage(
            currentAssistantMsgIdRef.current,
            "assistant",
            currentAssistantTextRef.current.trim(),
            true
          );
        } else if (msg.type === "interrupted") {
          stopAllPlayback();
          if (currentAssistantMsgIdRef.current && currentAssistantTextRef.current.trim()) {
            appendOrUpdateMessage(
              currentAssistantMsgIdRef.current,
              "assistant",
              currentAssistantTextRef.current.trim(),
              false
            );
          }
          currentAssistantMsgIdRef.current = null;
          currentAssistantTextRef.current = "";
          setConnectionState("listening");
        } else if (msg.type === "turnComplete") {
          const finalUserText = currentUserTextRef.current.trim();
          const finalAssistantText = currentAssistantTextRef.current.trim();
          const capturedChunks = userSpokeThisTurnRef.current
            ? [...userPcmChunksRef.current]
            : [];

          if (currentUserMsgIdRef.current && finalUserText) {
            appendOrUpdateMessage(currentUserMsgIdRef.current, "user", finalUserText, false);
          }
          if (currentAssistantMsgIdRef.current && finalAssistantText) {
            appendOrUpdateMessage(
              currentAssistantMsgIdRef.current,
              "assistant",
              finalAssistantText,
              false
            );
          }

          currentUserMsgIdRef.current = null;
          currentAssistantMsgIdRef.current = null;
          currentUserTextRef.current = "";
          currentAssistantTextRef.current = "";
          clearUserAudioBuffer();

          // Trigger gentle pronunciation note after every user turn!
          if (finalUserText || capturedChunks.length > 0) {
            void requestPronunciationNote({
              transcript: finalUserText,
              modelReply: finalAssistantText,
              pcmChunks: capturedChunks,
            });
          }
        } else if (msg.type === "error") {
          setErrorMessage(String(msg.message || "Voice connection encountered an error."));
          setConnectionState("error");
        } else if (msg.type === "closed") {
          cleanupResources(true);
          setConnectionState("idle");
        }
      };

      ws.onerror = () => {
        setErrorMessage("Could not establish the live voice connection. Please try again.");
        setConnectionState("error");
      };

      ws.onclose = () => {
        if (wsRef.current === ws) {
          cleanupResources(true);
          setConnectionState((prev) => (prev === "error" ? prev : "idle"));
        }
      };
    } catch (err) {
      cleanupResources(false);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes("permission") || msg.toLowerCase().includes("denied")) {
        setErrorMessage(
          "Microphone access was blocked. Allow microphone access in your browser, or keep chatting below using text."
        );
      } else {
        setErrorMessage(msg || "Could not start voice session.");
      }
      setConnectionState("error");
    }
  }, [
    appendOrUpdateMessage,
    cleanupResources,
    clearUserAudioBuffer,
    disconnect,
    playPcm24k,
    requestPronunciationNote,
    stopAllPlayback,
  ]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;
      if (next) setActiveAudioLevel(0);
      return next;
    });
  }, []);

  // Dynamically update topic, level, or English mix mid-session without disconnecting
  const pushContextUpdate = useCallback(
    (nextCfg: LiveConfigParams, announceTopic = false) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: "contextUpdate",
            announceTopic,
            config: {
              topicTitle: nextCfg.topic.title,
              topicPrompt: nextCfg.topic.prompt,
              level: nextCfg.level,
              englishMix: nextCfg.englishMix,
              voiceName: nextCfg.voiceName,
              customWords: nextCfg.topic.starterWords.join(", "),
            },
          })
        );
      }
    },
    []
  );

  // Send a typed message or quick prompt (works both live via Gemini Live AND offline via /api/chat-turn)
  const sendTextMessage = useCallback(
    async (rawText: string, displayText?: string) => {
      const clean = rawText.trim();
      if (!clean) return;
      setErrorMessage(null);

      const userLabel = (displayText ?? clean).trim();
      const userId = `user-txt-${Date.now()}`;
      appendOrUpdateMessage(userId, "user", userLabel, false);

      // Live voice path
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "text", text: clean }));
        // Also analyze user's typed Portuguese sentence gently if it's a real reply
        if (!displayText) {
          void requestPronunciationNote({ transcript: clean });
        }
        return;
      }

      // Text café fallback path
      setTextReplyLoading(true);
      try {
        const cfg = configRef.current;
        const response = await fetch("/api/chat-turn", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: clean,
            history: messagesRef.current.slice(-10).map((m) => ({
              role: m.role,
              text: m.text,
            })),
            config: {
              topicTitle: cfg.topic.title,
              topicPrompt: cfg.topic.prompt,
              level: cfg.level,
              englishMix: cfg.englishMix,
              voiceName: cfg.voiceName,
              customWords: cfg.topic.starterWords.join(", "),
            },
          }),
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Could not get reply from Sofia.");
        }
        const assistantId = `assistant-txt-${Date.now()}`;
        appendOrUpdateMessage(assistantId, "assistant", data.reply, false);

        if (!displayText) {
          void requestPronunciationNote({
            transcript: clean,
            modelReply: data.reply,
          });
        }
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : "Could not send message.");
      } finally {
        setTextReplyLoading(false);
      }
    },
    [appendOrUpdateMessage, requestPronunciationNote]
  );

  // Ask Sofia to pronounce a word slowly during a live session
  const askToPronounceSlowly = useCallback(
    async (word: string) => {
      const prompt = `Could you please pronounce "${word}" slowly and naturally in Brazilian Portuguese, and then use it in one short café sentence?`;
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "text", text: prompt }));
      } else {
        await sendTextMessage(prompt, `Repeat slowly: "${word}"`);
      }
    },
    [sendTextMessage]
  );

  // Manual trigger if user wants fresh pronunciation note on their last turn
  const checkLatestTurn = useCallback(async () => {
    const lastUser = [...messagesRef.current].reverse().find((m) => m.role === "user");
    const lastAssistant = [...messagesRef.current]
      .reverse()
      .find((m) => m.role === "assistant");
    if (!lastUser) return;
    lastCoachedTranscriptRef.current = "";
    await requestPronunciationNote({
      transcript: lastUser.text,
      modelReply: lastAssistant?.text,
      pcmChunks: userSpokeThisTurnRef.current ? [...userPcmChunksRef.current] : undefined,
    });
  }, [requestPronunciationNote]);

  const resetConversation = useCallback(() => {
    setMessages([]);
    setCoachingNotes([]);
    setErrorMessage(null);
    lastCoachedTranscriptRef.current = "";
    clearUserAudioBuffer();
  }, [clearUserAudioBuffer]);

  useEffect(() => {
    return () => {
      cleanupResources(false);
    };
  }, [cleanupResources]);

  return {
    connectionState,
    isLive: connectionState === "listening" || connectionState === "speaking",
    isMuted,
    errorMessage,
    setErrorMessage,
    messages,
    coachingNotes,
    coachingLoading,
    textReplyLoading,
    elapsedSec,
    activeAudioLevel,
    connect,
    disconnect,
    toggleMute,
    pushContextUpdate,
    sendTextMessage,
    askToPronounceSlowly,
    checkLatestTurn,
    resetConversation,
  };
}
