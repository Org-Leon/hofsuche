import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { startHomeServerSync } from './core/sync';
import { applyTheme, readStoredTheme } from './core/theme';
import './index.css';
import './styles/flow.css';
import './styles/companions.css';
import './styles/landscape.css';
import './styles/homes.css';

applyTheme(readStoredTheme());
startHomeServerSync();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
