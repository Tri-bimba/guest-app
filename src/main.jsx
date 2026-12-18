import React from 'react';
import ReactDOM from 'react-dom/client';
import './guest.css';
import App from './App';
import { initPostHog } from './lib/posthog';
import { applyLastDesign, listenForDraft } from './lib/menuDesign';

initPostHog();
applyLastDesign();
listenForDraft();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
