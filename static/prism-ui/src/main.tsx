import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

// Apply saved theme synchronously before mount (zero inline <script> for strict Forge CSP)
try {
  const saved = window.localStorage.getItem('dp-theme');
  if (saved === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
} catch {
  // Ignore sandboxed iframe storage restrictions; default to Warm Archival Light mode
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
