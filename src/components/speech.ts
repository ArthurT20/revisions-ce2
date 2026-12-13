// Lecture à voix haute avec la voix de synthèse de l'appareil (aucun enregistrement, aucun réseau).

export function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

function frenchVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang === 'fr-FR') ?? voices.find((v) => v.lang.startsWith('fr'));
}

export function speak(text: string, lang = 'fr-FR'): void {
  if (!canSpeak()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = 0.85; // un peu plus lent, pour un enfant
  const voice = lang.startsWith('fr') ? frenchVoice() : undefined;
  if (voice) u.voice = voice;
  synth.speak(u);
}
