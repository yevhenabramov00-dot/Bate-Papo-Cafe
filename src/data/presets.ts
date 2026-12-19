import type { CafeLevel, CafeTopic, EnglishMix, SavedPhrase, VoiceOptionId } from "../types/cafe";

export const CAFE_HOST_AVATAR = "/src/assets/images/cafe_host_avatar_1797701575613.jpg";

export const PRESET_TOPICS: CafeTopic[] = [
  {
    id: "routines",
    title: "Vida, hobbies e rotina",
    subtitle: "Life, hobbies & daily routines",
    category: "Warm-up",
    levelHint: "A2+ to B1",
    image: "/src/assets/images/topic_routines_1797701574846.jpg",
    prompt:
      "Warm up by talking casually about daily routines, morning coffee, favorite hobbies, and how the learner unwinds during the week or on weekends. Mix in helpful English glosses for everyday Brazilian expressions.",
    starterWords: ["acordar cedo", "aproveitar o dia", "no meu tempo livre", "costumo"],
  },
  {
    id: "travel",
    title: "Viagens pelo Brasil",
    subtitle: "Travel plans, airports & coast",
    category: "Travel",
    levelHint: "A2–B1 Bridge",
    image: "/src/assets/images/topic_travel_1797701575858.jpg",
    prompt:
      "Chat about travel experiences, favorite destinations, booking trips, airports, beaches, and dreaming up a relaxed trip to Rio, Salvador, or Florianópolis. Include practical English hints for travel verbs and idioms.",
    starterWords: ["fazer as malas", "passar uns dias", "ponto turístico", "vale a pena"],
  },
  {
    id: "work",
    title: "Trabalho e projetos",
    subtitle: "Work life, remote routines & goals",
    category: "Work",
    levelHint: "Bridge to B1",
    image: "/src/assets/images/topic_work_1797701574729.jpg",
    prompt:
      "Talk about work life, creative projects, meetings, remote routines, learning goals, and balancing work with rest. Gently introduce workplace phrases Brazilians actually use with clear English cues.",
    starterWords: ["bater um papo", "dar conta", "reunião rápida", "fazer sentido"],
  },
  {
    id: "food",
    title: "Café e comida de verdade",
    subtitle: "Ordering, cooking & favorite dishes",
    category: "Culture",
    levelHint: "A2+ Warm-up",
    image: "/src/assets/images/topic_food_1797704690649.jpg",
    prompt:
      "Have a delicious conversation about Brazilian coffee culture, pão de queijo, cooking at home, favorite comfort foods, and ordering naturally at a neighborhood padaria or café.",
    starterWords: ["um pingado", "pão de queijo quentinho", "dar água na boca", "temperar"],
  },
  {
    id: "culture",
    title: "Música, filmes e fins de semana",
    subtitle: "Music, cinema & social plans",
    category: "Culture",
    levelHint: "Solid B1",
    image: "/src/assets/images/topic_culture_1797704691938.jpg",
    prompt:
      "Share recommendations for Brazilian music, shows, podcasts, movies, and relaxed weekend plans with friends. Encourage expressing opinions ('eu acho que', 'na minha opinião', 'curto muito').",
    starterWords: ["curtir", "maratonar uma série", "tô a fim de", "indicar"],
  },
];

export const LEVEL_OPTIONS: Array<{
  id: CafeLevel;
  shortLabel: string;
  label: string;
  description: string;
}> = [
  {
    id: "a2_plus",
    shortLabel: "A2+",
    label: "A2+ Warm-up",
    description: "Clear pace, present & past everyday phrases",
  },
  {
    id: "bridge",
    shortLabel: "A2–B1",
    label: "Bridge to B1",
    description: "Natural connectors and one gentle new phrase per turn",
  },
  {
    id: "b1",
    shortLabel: "B1",
    label: "Solid B1",
    description: "Natural spoken flow, opinions & Brazilian idioms",
  },
];

export const ENGLISH_MIX_OPTIONS: Array<{
  id: EnglishMix;
  shortLabel: string;
  label: string;
  description: string;
}> = [
  {
    id: "more_en",
    shortLabel: "More EN",
    label: "More English",
    description: "Frequent English glosses to build comfort fast",
  },
  {
    id: "balanced",
    shortLabel: "Balanced",
    label: "Balanced blend",
    description: "Mostly PT-BR with helpful English bridges",
  },
  {
    id: "mostly_pt",
    shortLabel: "Mostly PT",
    label: "Mostly PT-BR",
    description: "Stay immersed with rare English cues",
  },
];

export const VOICE_OPTIONS: Array<{
  id: VoiceOptionId;
  label: string;
  note: string;
}> = [
  { id: "Zephyr", label: "Sofia · Warm", note: "Relaxed & bright" },
  { id: "Kore", label: "Sofia · Calm", note: "Clear & steady" },
  { id: "Puck", label: "Lucas · Upbeat", note: "Playful & casual" },
  { id: "Charon", label: "Rafael · Mellow", note: "Deep & unhurried" },
];

export const STARTER_PHRASES: SavedPhrase[] = [
  {
    id: "starter-1",
    kind: "vocab",
    pt: "No meu tempo livre",
    en: "In my free time",
    guide: "noo MEH-oo TEM-poo LEE-vree",
    note: "Easy warm-up phrase for talking about hobbies and weekends.",
    topicTitle: "Vida, hobbies e rotina",
    savedAt: Date.now() - 86400000 * 2,
  },
  {
    id: "starter-2",
    kind: "pronunciation",
    pt: "Pão de queijo",
    en: "Cheese bread",
    guide: "pown djee KAY-zhoo",
    note: "Keep 'pão' nasal and soften 'de' to 'djee' in natural Brazilian speech.",
    topicTitle: "Vida, hobbies e rotina",
    savedAt: Date.now() - 86400000,
  },
  {
    id: "starter-3",
    kind: "upgrade",
    pt: "Eu costumo acordar cedo",
    en: "I usually wake up early",
    guide: "EH-oo kohs-TOO-moo ah-kor-DAR SEH-doo",
    note: "A very natural B1 upgrade instead of always saying 'normalmente eu acordo'.",
    topicTitle: "Vida, hobbies e rotina",
    savedAt: Date.now() - 3600000 * 6,
  },
];
