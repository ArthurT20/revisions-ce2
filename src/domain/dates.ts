// Outils de dates, toujours en heure locale de l'appareil.

/** "AAAA-MM-JJ" pour une date donnée (heure locale). */
export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Lundi 00:00 (heure locale) de la semaine qui contient d. */
export function startOfWeek(d: Date): Date {
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const offset = (s.getDay() + 6) % 7; // lundi = 0 … dimanche = 6
  s.setDate(s.getDate() - offset);
  return s;
}

/** Les 7 jours (lundi → dimanche) de la semaine de d. */
export function weekDays(d: Date): Date[] {
  const start = startOfWeek(d);
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(start);
    x.setDate(start.getDate() + i);
    return x;
  });
}

/** Affiche une durée en minutes : "25 min", "1h30", "2h". */
export function formatMinutes(total: number): string {
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
}
