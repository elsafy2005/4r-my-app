import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

registerSW({ immediate: true });

const rootElement = document.getElementById('root')!;
rootElement.dataset.mounted = '1';

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);
