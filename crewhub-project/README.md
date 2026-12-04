# CrewHub – gestione turni (RTC Information Technology)

App per gestire i turni del servizio di customer care (Compass Mediobanca):
generazione turni, assenze e richieste, saldi, ufficio / smart working, clienti.

## Struttura

```
crewhub-project/
├── README.md
├── prototype/                    Prototipo completo (solo browser, dati in memoria)
│   ├── index.html
│   ├── css/styles.css
│   ├── js/app.js
│   └── assets/logo.png
└── firebase/                     Versione con login reali e database (fase 1)
    ├── index.html
    ├── css/styles.css
    ├── js/app.js                 (modulo ES, usa Firebase Auth + Firestore)
    ├── assets/logo.png
    ├── config.js                 da compilare con i dati del progetto Firebase
    ├── firestore.rules           regole di sicurezza del database
    ├── firebase.json             configurazione di Firebase Hosting
    ├── manifest.webmanifest      installazione come app (PWA)
    ├── sw.js
    ├── icon-192.png
    └── icon-512.png
```

## Prototipo

Aprire `prototype/index.html` in un browser (meglio servirlo da un server locale,
ad esempio `python3 -m http.server` nella cartella `prototype`). Accesso: pulsanti
«Entra come responsabile» / «Entra come collega». I dati non vengono salvati.

## Versione Firebase

1. Creare un progetto Firebase, attivare Authentication (email/password) e Firestore.
2. Incollare le regole di `firestore.rules` (sostituendo l'email del responsabile).
3. Compilare `config.js`.
4. Dalla cartella `firebase`: `firebase deploy --only hosting`.

La versione Firebase è ferma alla prima fase: login, anagrafica, assenze, turni.
Le funzioni più recenti (richieste e approvazioni, ufficio/smart working, saldi,
clienti, dashboard) esistono solo nel prototipo.
