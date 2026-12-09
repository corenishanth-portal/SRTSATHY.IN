import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const rootEl = document.getElementById('root')!;
const path = window.location.pathname.replace(/\/+$/, '') || '/';
const hash = window.location.hash;

const isClientOnlyRoute =
  path === '/admin' ||
  path === '/apply' ||
  hash === '#admin' ||
  hash === '#apply-admission' ||
  hash === '#alumni-toppers' ||
  hash.startsWith('#event-gallery') ||
  new URLSearchParams(window.location.search).has('code') ||
  (() => {
    try {
      return window.sessionStorage.getItem('srt_admin_oauth_pending') === '1';
    } catch {
      return false;
    }
  })();

if (rootEl.hasChildNodes() && !isClientOnlyRoute) {
  hydrateRoot(rootEl, <App />);
} else {
  if (rootEl.hasChildNodes()) {
    rootEl.innerHTML = '';
  }
  createRoot(rootEl).render(<App />);
}
