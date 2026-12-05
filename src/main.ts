import './styles.css';
import { initApp } from './app';
import { initPwa } from './pwa';

window.addEventListener('error', (e) => {
  const f = document.getElementById('fatal');
  if (f) {
    f.hidden = false;
    f.textContent = `Errore nell’applicazione: ${e.message}`;
  }
});

window.addEventListener('unhandledrejection', (e) => {
  const f = document.getElementById('fatal');
  if (f) {
    const msg = e.reason instanceof Error ? e.reason.message : String(e.reason);
    if (msg.includes('Firestore Error:')) {
      f.hidden = false;
      f.textContent = 'Errore di permessi o connessione Firestore. Controlla i dettagli nella console.';
    }
  }
});

const refreshUi = initApp();
initPwa(refreshUi);
