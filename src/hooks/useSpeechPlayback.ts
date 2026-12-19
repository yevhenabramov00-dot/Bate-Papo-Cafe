import { useCallback, useEffect, useRef, useState } from "react";
import type { VoiceOptionId } from "../types/cafe";

export interface SpeechRequest {
  key: string;
  text: string;
  slow?: boolean;
}

export function useSpeechPlayback(defaultVoice: VoiceOptionId) {
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cacheRef = useRef<Map<string, string>>(new Map());
  const activeKeyRef = useRef<string | null>(null);

  const stop = useCallback(() => {
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {
        // ignore
      }
      audioRef.current = null;
    }
    activeKeyRef.current = null;
    setPlayingKey(null);
    setLoadingKey(null);
  }, []);

  const speak = useCallback(
    async ({ key, text, slow = false }: SpeechRequest, voiceOverride?: VoiceOptionId) => {
      const cleanText = text.trim();
      if (!cleanText) return;

      // Toggle off if clicking the currently playing button
      if (activeKeyRef.current === key) {
        stop();
        return;
      }

      stop();
      setSpeechError(null);
      activeKeyRef.current = key;
      setLoadingKey(key);

      const voice = voiceOverride || defaultVoice;
      const cacheKey = `${voice}|${slow ? "slow" : "normal"}|${cleanText}`;

      try {
        let dataUrl = cacheRef.current.get(cacheKey);

        if (!dataUrl) {
          const response = await fetch("/api/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text: cleanText,
              voiceName: voice,
              slow,
            }),
          });
          const data = await response.json();
          if (!response.ok || !data.audioBase64) {
            throw new Error(data.error || "Could not generate spoken audio.");
          }
          dataUrl = `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`;
          cacheRef.current.set(cacheKey, dataUrl);
          // Cap cache size
          if (cacheRef.current.size > 40) {
            const firstKey = cacheRef.current.keys().next().value;
            if (firstKey) cacheRef.current.delete(firstKey);
          }
        }

        // Abort if user clicked something else or stopped while fetching
        if (activeKeyRef.current !== key) return;

        const audio = new Audio(dataUrl);
        audioRef.current = audio;

        audio.onended = () => {
          if (activeKeyRef.current === key) {
            activeKeyRef.current = null;
            setPlayingKey(null);
          }
        };

        audio.onerror = () => {
          if (activeKeyRef.current === key) {
            activeKeyRef.current = null;
            setPlayingKey(null);
            setLoadingKey(null);
            setSpeechError("Could not play the audio clip.");
          }
        };

        setLoadingKey(null);
        setPlayingKey(key);
        await audio.play();
      } catch (err) {
        if (activeKeyRef.current === key) {
          activeKeyRef.current = null;
          setLoadingKey(null);
          setPlayingKey(null);
          setSpeechError(
            err instanceof Error ? err.message : "Could not pronounce this text."
          );
        }
      }
    },
    [defaultVoice, stop]
  );

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    loadingKey,
    playingKey,
    speechError,
    setSpeechError,
    speak,
    stop,
  };
}
