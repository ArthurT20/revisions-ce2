import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AppProvider } from './state/AppContext';
import { LocalStore } from './storage/store';
import { SupabaseRemote } from './storage/remote';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider store={new LocalStore()} remote={new SupabaseRemote()}>
      <App />
    </AppProvider>
  </StrictMode>,
);
