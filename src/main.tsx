import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Fonts
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css';
import '@fontsource-variable/atkinson-hyperlegible-mono/wght.css';
import '@fontsource-variable/lexend/wght.css';
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/jetbrains-mono/wght.css';

import './index.css'
import App from './App.tsx'
import { pipelineStore } from './store/pipelineStore';
import { startDisplaySettings } from './ui/displaySettings.ts';

startDisplaySettings();

if (import.meta.env.DEV) {
  Object.assign(window, { pipelineStore });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

