// Lecture à voix haute avec la voix de synthèse de l'appareil (aucun enregistrement, aucun réseau).
//
// Contraintes des navigateurs :
// - iPhone / iPad : la voix doit être lancée pendant un appui de l'utilisateur, et elle est
//   coupée par l'interrupteur de silence. Pendant chaque appui, on passe la session audio en
//   mode « lecture » (navigator.audioSession, Safari 17+) et on joue un son silencieux très court,
//   ce qui permet à la voix de sortir même en mode silencieux.
// - Safari peut laisser la synthèse bloquée (en pause) après un retour d'arrière-plan :
//   on la relance, et on réessaie une fois si la lecture n'a pas démarré.
// - Chrome : cancel() juste avant speak() peut rendre la lecture muette, et une phrase
//   non référencée peut être effacée avant d'être lue.

const SILENT_WAV = 'data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';

let current: SpeechSynthesisUtterance | null = null; // garde une référence pendant la lecture
let silentAudio: HTMLAudioElement | null = null;
let primed = false;

export function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function isAppleTouch(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/** À appeler pendant un appui : session audio "lecture" + son silencieux (iPhone / iPad). */
function unlockAudio(): void {
  if (!isAppleTouch()) return;
  try {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';
  } catch {
    /* rien */
  }
  try {
    silentAudio ??= new Audio(SILENT_WAV);
    silentAudio.setAttribute('playsinline', '');
    void silentAudio.play().catch(() => undefined);
  } catch {
    /* rien */
  }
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
  if (!canSpeak()) return;
  unlockAudio();
  if (primed) return;
  primed = true;
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    window.speechSynthesis.speak(u);
    window.speechSynthesis.getVoices();
  } catch {
    /* rien */
  }
}

/**
 * Lit un texte. fromTap : appel direct depuis un appui (bouton haut-parleur),
 * ce qui permet de débloquer l'audio sur iPhone.
 */
export function speak(text: string, opts: { lang?: string; fromTap?: boolean } = {}): void {
  if (!canSpeak()) return;
  const lang = opts.lang ?? 'fr-FR';
  if (opts.fromTap) unlockAudio();
  const synth = window.speechSynthesis;
  primed = true;
  if (synth.speaking || synth.pending) synth.cancel();
  if (synth.paused) synth.resume();

  const say = (retry: boolean) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.85; // un peu plus lent, pour un enfant
    u.volume = 1;
    const voice = lang.startsWith('fr') ? frenchVoice() : undefined;
    if (voice) u.voice = voice;
    let started = false;
    u.onstart = () => {
      started = true;
    };
    u.onend = () => {
      if (current === u) current = null;
    };
    current = u;
    synth.speak(u);
    if (retry) {
      // Synthèse bloquée : on la réinitialise et on réessaie une fois.
      setTimeout(() => {
        if (started || current !== u) return;
        synth.cancel();
        synth.resume();
        say(false);
      }, 1500);
    }
  };
  say(true);
}

// Certains navigateurs chargent la liste des voix plus tard.
if (canSpeak()) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', () => window.speechSynthesis.getVoices());
}
