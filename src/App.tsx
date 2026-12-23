import { useCallback, useEffect, useMemo, useState } from "react";
import { Header } from "./components/layout/Header";
import { CafeStage } from "./components/cafe/CafeStage";
import { CoachingDeck } from "./components/cafe/CoachingDeck";
import { TopicsView } from "./components/topics/TopicsView";
import { PhrasebookView } from "./components/phrasebook/PhrasebookView";
import { ProgressView } from "./components/progress/ProgressView";
import { useLiveCafe } from "./hooks/useLiveCafe";
import { useSpeechPlayback } from "./hooks/useSpeechPlayback";
import { PRESET_TOPICS, VOICE_OPTIONS } from "./data/presets";
import {
  loadCustomTopics,
  loadPreferences,
  loadSavedPhrases,
  loadSessions,
  saveCustomTopics,
  savePhrases,
  savePreferences,
  saveSessions,
} from "./utils/storage";
import type {
  AppTab,
  CafeLevel,
  CafePreferences,
  CafeTopic,
  EnglishMix,
  PracticeSessionRecord,
  SavedPhrase,
  SavedPhraseKind,
  VoiceOptionId,
} from "./types/cafe";

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>("cafe");
  const [prefs, setPrefs] = useState<CafePreferences>(() => loadPreferences());
  const [customTopics, setCustomTopics] = useState<CafeTopic[]>(() => loadCustomTopics());
  const [savedPhrases, setSavedPhrases] = useState<SavedPhrase[]>(() => loadSavedPhrases());
  const [sessions, setSessions] = useState<PracticeSessionRecord[]>(() => loadSessions());

  const allTopics = useMemo(
    () => [...PRESET_TOPICS, ...customTopics],
    [customTopics]
  );

  const activeTopic = useMemo(
    () => allTopics.find((t) => t.id === prefs.activeTopicId) || PRESET_TOPICS[0],
    [allTopics, prefs.activeTopicId]
  );

  const hostOption = useMemo(
    () => VOICE_OPTIONS.find((v) => v.id === prefs.voiceName) || VOICE_OPTIONS[0],
    [prefs.voiceName]
  );

  useEffect(() => {
    savePreferences(prefs);
  }, [prefs]);

  useEffect(() => {
    saveCustomTopics(customTopics);
  }, [customTopics]);

  useEffect(() => {
    savePhrases(savedPhrases);
  }, [savedPhrases]);

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  const handleSessionFinished = useCallback(
    (summary: {
      topicTitle: string;
      level: CafeLevel;
      turns: number;
      durationSec: number;
      focusTags: string[];
      samplePhrase?: string;
    }) => {
      const record: PracticeSessionRecord = {
        id: `session-${Date.now()}`,
        date: Date.now(),
        topicTitle: summary.topicTitle,
        level: summary.level,
        turns: summary.turns,
        durationSec: summary.durationSec,
        focusTags: summary.focusTags,
        samplePhrase: summary.samplePhrase,
      };
      setSessions((prev) => [record, ...prev]);
    },
    []
  );

  const cafe = useLiveCafe({
    config: {
      topic: activeTopic,
      level: prefs.level,
      englishMix: prefs.englishMix,
      voiceName: prefs.voiceName,
    },
    onSessionFinished: handleSessionFinished,
  });

  const speech = useSpeechPlayback(prefs.voiceName);

  const handleToggleVoice = () => {
    speech.stop();
    if (cafe.isLive || cafe.connectionState === "connecting") {
      cafe.disconnect();
    } else {
      setActiveTab("cafe");
      void cafe.connect();
    }
  };

  const handleSelectTopic = (topic: CafeTopic) => {
    const isSwitch = topic.id !== prefs.activeTopicId;
    const nextPrefs = { ...prefs, activeTopicId: topic.id };
    setPrefs(nextPrefs);
    setActiveTab("cafe");
    if (isSwitch && cafe.isLive) {
      cafe.pushContextUpdate(
        {
          topic,
          level: prefs.level,
          englishMix: prefs.englishMix,
          voiceName: prefs.voiceName,
        },
        true
      );
    }
  };

  const handleCreateCustomTopic = (topic: CafeTopic) => {
    setCustomTopics((prev) => [topic, ...prev]);
    handleSelectTopic(topic);
  };

  const handleDeleteCustomTopic = (id: string) => {
    setCustomTopics((prev) => prev.filter((t) => t.id !== id));
    if (prefs.activeTopicId === id) {
      setPrefs((prev) => ({ ...prev, activeTopicId: PRESET_TOPICS[0].id }));
    }
  };

  const handleChangeLevel = (level: CafeLevel) => {
    setPrefs((prev) => ({ ...prev, level }));
    cafe.pushContextUpdate(
      {
        topic: activeTopic,
        level,
        englishMix: prefs.englishMix,
        voiceName: prefs.voiceName,
      },
      false
    );
  };

  const handleChangeEnglishMix = (englishMix: EnglishMix) => {
    setPrefs((prev) => ({ ...prev, englishMix }));
    cafe.pushContextUpdate(
      {
        topic: activeTopic,
        level: prefs.level,
        englishMix,
        voiceName: prefs.voiceName,
      },
      false
    );
  };

  const handleChangeVoice = (voiceName: VoiceOptionId) => {
    setPrefs((prev) => ({ ...prev, voiceName }));
  };

  const handleSavePhrase = useCallback(
    (payload: {
      kind: SavedPhraseKind;
      pt: string;
      en: string;
      guide: string;
      note: string;
    }) => {
      setSavedPhrases((prev) => {
        const exists = prev.some(
          (item) => item.pt.trim().toLowerCase() === payload.pt.trim().toLowerCase()
        );
        if (exists) return prev;
        const entry: SavedPhrase = {
          id: `phrase-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: payload.kind,
          pt: payload.pt,
          en: payload.en,
          guide: payload.guide,
          note: payload.note,
          topicTitle: activeTopic.title,
          savedAt: Date.now(),
        };
        return [entry, ...prev];
      });
    },
    [activeTopic.title]
  );

  const handleDeletePhrase = (id: string) => {
    setSavedPhrases((prev) => prev.filter((p) => p.id !== id));
  };

  const handlePracticePhrase = (phrase: SavedPhrase) => {
    setActiveTab("cafe");
    void cafe.sendTextMessage(
      `Quero praticar falar "${phrase.pt}" (${phrase.en}) naturalmente. Pode dizer devagar primeiro e depois fazer uma pergunta para eu usar ela?`,
      `Practice: "${phrase.pt}"`
    );
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        connectionState={cafe.connectionState}
        onToggleVoice={handleToggleVoice}
        phraseCount={savedPhrases.length}
      />

      <main className="mx-auto max-w-[1380px] px-4 py-6 sm:px-6 lg:px-8">
        {activeTab === "cafe" && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(340px,1fr)] lg:items-start">
            <CafeStage
              topic={activeTopic}
              level={prefs.level}
              englishMix={prefs.englishMix}
              hostLabel={hostOption.label}
              connectionState={cafe.connectionState}
              isMuted={cafe.isMuted}
              elapsedSec={cafe.elapsedSec}
              activeAudioLevel={cafe.activeAudioLevel}
              messages={cafe.messages}
              errorMessage={cafe.errorMessage || speech.speechError}
              textReplyLoading={cafe.textReplyLoading}
              speechLoadingKey={speech.loadingKey}
              speechPlayingKey={speech.playingKey}
              onDismissError={() => {
                cafe.setErrorMessage(null);
                speech.setSpeechError(null);
              }}
              onConnect={() => void cafe.connect()}
              onDisconnect={cafe.disconnect}
              onToggleMute={cafe.toggleMute}
              onSendText={(txt) => void cafe.sendTextMessage(txt)}
              onPlaySpeech={(req) => void speech.speak(req)}
              onCheckLatestTurn={() => void cafe.checkLatestTurn()}
              onResetConversation={cafe.resetConversation}
              onOpenTopics={() => setActiveTab("topics")}
              onQuickSave={handleSavePhrase}
            />

            <CoachingDeck
              level={prefs.level}
              englishMix={prefs.englishMix}
              voiceName={prefs.voiceName}
              isLive={cafe.isLive}
              notes={cafe.coachingNotes}
              loading={cafe.coachingLoading}
              speechLoadingKey={speech.loadingKey}
              speechPlayingKey={speech.playingKey}
              onChangeLevel={handleChangeLevel}
              onChangeEnglishMix={handleChangeEnglishMix}
              onChangeVoice={handleChangeVoice}
              onPlaySpeech={(req) => void speech.speak(req)}
              onSavePhrase={handleSavePhrase}
            />
          </div>
        )}

        {activeTab === "topics" && (
          <TopicsView
            topics={allTopics}
            activeTopicId={activeTopic.id}
            onSelectTopic={handleSelectTopic}
            onCreateCustomTopic={handleCreateCustomTopic}
            onDeleteCustomTopic={handleDeleteCustomTopic}
          />
        )}

        {activeTab === "phrasebook" && (
          <PhrasebookView
            phrases={savedPhrases}
            speechLoadingKey={speech.loadingKey}
            speechPlayingKey={speech.playingKey}
            onPlaySpeech={(req) => void speech.speak(req)}
            onAddPhrase={handleSavePhrase}
            onDeletePhrase={handleDeletePhrase}
            onPracticePhrase={handlePracticePhrase}
          />
        )}

        {activeTab === "progress" && (
          <ProgressView
            sessions={sessions}
            phrases={savedPhrases}
            activeTurnsCount={cafe.coachingNotes.length}
            onStartSpeaking={() => setActiveTab("cafe")}
          />
        )}
      </main>
    </div>
  );
}
