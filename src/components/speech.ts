// Lecture à voix haute avec la voix de synthèse de l'appareil (aucun enregistrement, aucun réseau).
//
// Contraintes des navigateurs :
// - iPhone / iPad (et parfois Chrome) : la voix est bloquée tant qu'une première lecture
//   n'a pas été lancée pendant un appui de l'utilisateur. On "débloque" donc la voix
//   au moment où l'enfant touche le bouton de la matière (primeSpeech).
// - Chrome : appeler cancel() juste avant speak() peut rendre la lecture muette,
//   et une phrase non référencée peut être effacée avant d'être lue.

let current: SpeechSynthesisUtterance | null = null; // garde une référence pendant la lecture
let primed = false;

export function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

function frenchVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === 'fr-FR' && v.localService) ??
    voices.find((v) => v.lang === 'fr-FR') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('fr'))
  );
}

/** Vrai si l'appareil propose une voix française (la liste peut arriver avec un léger retard). */
export function hasFrenchVoice(): boolean {
  return canSpeak() && !!frenchVoice();
}

/** À appeler pendant un appui (ex. bouton "Français") pour autoriser la lecture ensuite. */
export function primeSpeech(): void {
  if (!canSpeak() || primed) return;
  primed = true;
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    window.speechSynthesis.speak(u);
    window.speechSynthesis.getVoices(); // déclenche le chargement des voix
  } catch {
    /* rien */
  }
}

export function speak(text: string, lang = 'fr-FR'): void {
  if (!canSpeak()) return;
  const synth = window.speechSynthesis;
  primed = true;
  if (synth.speaking || synth.pending) synth.cancel();
  if (synth.paused) synth.resume();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = 0.85; // un peu plus lent, pour un enfant
  u.volume = 1;
  const voice = lang.startsWith('fr') ? frenchVoice() : undefined;
  if (voice) u.voice = voice;
  u.onend = () => {
    if (current === u) current = null;
  };
  current = u;
  synth.speak(u);
}

// Certains navigateurs chargent la liste des voix plus tard.
if (canSpeak()) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', () => window.speechSynthesis.getVoices());
}
