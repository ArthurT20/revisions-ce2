// Fusion de deux états (ex. le téléphone et l'ordinateur) sans rien perdre.
//
// - Tirelire : union des lignes par identifiant (un gain fait sur le téléphone
//   et une dépense faite sur l'ordinateur sont tous les deux gardés).
// - Maîtrise : pour chaque fait, on garde la version vue le plus récemment.
// - Records : le maximum.
// - Réglages : la version modifiée le plus récemment.

import type { AppState, LedgerEntry, Mastery } from './types';

function newerMastery(a: Mastery, b: Mastery): Mastery {
  const ta = a.lastSeen ? Date.parse(a.lastSeen) : 0;
  const tb = b.lastSeen ? Date.parse(b.lastSeen) : 0;
  if (ta !== tb) return ta > tb ? a : b;
  return a.seen >= b.seen ? a : b;
}

export function mergeStates(local: AppState, remote: AppState): AppState {
  const ledgerById = new Map<string, LedgerEntry>();
  for (const e of [...remote.ledger, ...local.ledger]) ledgerById.set(e.id, e);
  const ledger = [...ledgerById.values()].sort((x, y) => Date.parse(x.at) - Date.parse(y.at));

  const mastery: Record<string, Mastery> = { ...remote.mastery };
  for (const [id, m] of Object.entries(local.mastery)) {
    mastery[id] = mastery[id] ? newerMastery(m, mastery[id]) : m;
  }

  const records = { ...local.records };
  for (const k of Object.keys(remote.records) as (keyof AppState['records'])[]) {
    records[k] = Math.max(records[k] ?? 0, remote.records[k] ?? 0);
  }

  // Réglages : le plus récent gagne. Un appareil jamais configuré (date vide) perd toujours.
  const localTime = local.settingsUpdatedAt ? Date.parse(local.settingsUpdatedAt) : 0;
  const remoteTime = remote.settingsUpdatedAt ? Date.parse(remote.settingsUpdatedAt) : 0;
  const useLocal = localTime > remoteTime;

  return {
    version: 1,
    settings: useLocal ? local.settings : remote.settings,
    settingsUpdatedAt: useLocal ? local.settingsUpdatedAt : remote.settingsUpdatedAt,
    mastery,
    ledger,
    records,
  };
}

/** Vrai si les deux états contiennent les mêmes données (pour éviter des envois inutiles). */
export function sameData(a: AppState, b: AppState): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
