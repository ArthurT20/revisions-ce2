// Navigation entre les écrans (machine à états simple, sans routeur).

import { useEffect, useState } from 'react';
import { useApp } from './state/AppContext';
import type { Subject } from './domain/types';
import { Home } from './screens/Home';
import { Play } from './screens/Play';
import { ParentHome, SettingsHome } from './screens/Parent';
import { SettingsAnglais, SettingsFrancais, SettingsMathsFull } from './screens/SettingsSubjects';
import { AccountScreen, NewPasswordScreen, ParentCode, Setup, WhoPlays } from './screens/Profiles';

type Route = 'who' | 'code' | 'home' | 'play' | 'parent' | 'settings' | 'settingsMaths' | 'settingsFrancais' | 'settingsAnglais';

export default function App() {
  const { state, checkingAccount, sync, recoveringPassword, account } = useApp();
  const [route, setRoute] = useState<Route>('who');
  const [subject, setSubject] = useState<Subject>('maths');
  // Après une connexion ou une déconnexion, on repart de l'écran "Qui joue ?".
  useEffect(() => setRoute('who'), [account?.id]);
  const configured = state.settings.childName !== '' && state.settings.parentCode !== '';

  if (recoveringPassword) return <NewPasswordScreen />;
  if (checkingAccount) return <main className="screen" aria-busy="true" />;
  if (sync.status === 'signed-out') return <AccountScreen />;
  // Premier passage après connexion : on attend la version en ligne avant de proposer la configuration.
  if (!configured && sync.status === 'syncing') return <main className="screen" aria-busy="true"><p className="muted">Récupération des données…</p></main>;
  if (!configured) return <Setup onDone={() => setRoute('who')} />;

  switch (route) {
    case 'who':
      return <WhoPlays onChild={() => setRoute('home')} onParent={() => setRoute('code')} />;
    case 'code':
      return <ParentCode onOk={() => setRoute('parent')} onCancel={() => setRoute('who')} />;
    case 'home':
      return <Home onPlay={(s) => { setSubject(s); setRoute('play'); }} onSwitchProfile={() => setRoute('who')} />;
    case 'play':
      return <Play key={subject} subject={subject} onExit={() => setRoute('home')} />;
    case 'parent':
      return <ParentHome onSettings={() => setRoute('settings')} onSwitchProfile={() => setRoute('who')} />;
    case 'settings':
      return <SettingsHome onBack={() => setRoute('parent')} onMaths={() => setRoute('settingsMaths')} onFrancais={() => setRoute('settingsFrancais')} onAnglais={() => setRoute('settingsAnglais')} />;
    case 'settingsMaths':
      return <SettingsMathsFull onBack={() => setRoute('settings')} />;
    case 'settingsFrancais':
      return <SettingsFrancais onBack={() => setRoute('settings')} />;
    case 'settingsAnglais':
      return <SettingsAnglais onBack={() => setRoute('settings')} />;
  }
}
