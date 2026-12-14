import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/manrope/wght.css';
import './styles.css';
import App from './App.jsx';
import { registerSW } from 'virtual:pwa-register';

import { applyTheme, watchSystem } from './lib/theme.js';

applyTheme();
watchSystem();
registerSW({ immediate: true });
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
);
