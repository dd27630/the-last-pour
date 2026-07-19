// Browser SpeechSynthesis utility

let muted = false;
let cachedVoice: SpeechSynthesisVoice | null | undefined = undefined;

export function setMute(m: boolean) {
  muted = m;
  if (muted && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export function isMuted() {
  return muted;
}

// Known male voice name fragments — covers Chrome, Safari, Edge, macOS, Windows
const MALE_VOICE_HINTS = [
  "male", "daniel", "alex", "tom", "fred", "gordon", "reed",
  "rishi", "thomas", "arthur", "aaron", "david", "mark", "guy",
  "george", "james", "oliver", "william", "richard", "robert",
  "bruce", "ralph", "junior", "trinoids", "kathy",
];

function selectVoiceFromList(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const englishVoices = voices.filter(v => v.lang.startsWith("en"));
  const pool = englishVoices.length > 0 ? englishVoices : voices;

  const maleVoice = pool.find(v =>
    MALE_VOICE_HINTS.some(hint => v.name.toLowerCase().includes(hint))
  );

  if (maleVoice) return maleVoice;

  const fallback = pool[0] ?? voices[0] ?? null;
  if (fallback) {
    console.log(`[VOICE] No male voice found — using fallback: "${fallback.name}" (${fallback.lang})`);
  }
  return fallback;
}

function getPreferredBartenderVoice(): SpeechSynthesisVoice | null {
  if (!("speechSynthesis" in window)) return null;
  if (cachedVoice !== undefined) return cachedVoice;

  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null; // not loaded yet — resolved at speak time

  cachedVoice = selectVoiceFromList(voices);
  return cachedVoice;
}

// Pre-warm voice cache when voices become available
if ("speechSynthesis" in window) {
  window.speechSynthesis.addEventListener("voiceschanged", () => {
    if (cachedVoice === undefined) {
      cachedVoice = selectVoiceFromList(window.speechSynthesis.getVoices());
    }
  });
}

export function speakText(text: string) {
  if (muted) return;
  if (!("speechSynthesis" in window)) {
    console.warn("[VOICE] Speech synthesis not supported.");
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const voice = getPreferredBartenderVoice();
  if (voice) utterance.voice = voice;

  utterance.pitch = 0.75;
  utterance.rate = 0.88;
  utterance.volume = 0.95;

  console.log(
    `[VOICE] name: "${voice?.name ?? "default"}" | lang: ${voice?.lang ?? "unknown"} | pitch: ${utterance.pitch} | rate: ${utterance.rate}`
  );

  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}