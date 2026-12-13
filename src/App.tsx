// Navigation entre les écrans (machine à états simple, sans routeur).

import { useState } from 'react';
import { useApp } from './state/AppContext';
import { Home } from './screens/Home';
import { Play } from './screens/Play';
import { ParentHome, SettingsHome, SettingsMaths } from './screens/Parent';
import { ParentCode, Setup, WhoPlays } from './screens/Profiles';

type Route = 'who' | 'code' | 'home' | 'play' | 'parent' | 'settings' | 'settingsMaths';

export default function App() {
  const { state } = useApp();
  const [route, setRoute] = useState<Route>('who');
  const configured = state.settings.childName !== '' && state.settings.parentCode !== '';

  if (!configured) return <Setup onDone={() => setRoute('who')} />;

  switch (route) {
    case 'who':
      return <WhoPlays onChild={() => setRoute('home')} onParent={() => setRoute('code')} />;
    case 'code':
      return <ParentCode onOk={() => setRoute('parent')} onCancel={() => setRoute('who')} />;
    case 'home':
      return <Home onPlayMaths={() => setRoute('play')} onSwitchProfile={() => setRoute('who')} />;
    case 'play':
      return <Play onExit={() => setRoute('home')} />;
    case 'parent':
      return <ParentHome onSettings={() => setRoute('settings')} onSwitchProfile={() => setRoute('who')} />;
    case 'settings':
      return <SettingsHome onBack={() => setRoute('parent')} onMaths={() => setRoute('settingsMaths')} />;
    case 'settingsMaths':
      return <SettingsMaths onBack={() => setRoute('settings')} />;
  }
}
