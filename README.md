# Schachtrainer

Persönlicher Schachtrainer für Anfänger. Läuft vollständig auf dem eigenen Gerät, ohne Konto und ohne Server.

**Stand:** Etappe 2 von 6. Der Lernpfad beginnt ohne Vorwissen beim Brett und der Gangart jeder Figur. Danach kannst du gegen den Computer spielen, mit Erklärungen, Tipps und Warnungen. Den weiteren Ablauf beschreibt [PLAN.md](PLAN.md).

## Lokal starten

Voraussetzung ist Node.js ab Version 22.12.

```bash
npm install
npm run dev
```

## Auf dem Android-Handy

Jeder Stand auf `main` erzeugt über GitHub Actions eine Test-APK. Sie liegt neben der Web-App unter `schachtrainer-test.apk` und als Artefakt beim jeweiligen Lauf.

Die Test-APK ist noch nicht dauerhaft signiert. Vor der Installation einer neueren Version muss man die alte deinstallieren, dabei gehen Lernstand und Partien verloren. Die fest signierte APK und die Installation als PWA folgen in Etappe 6.

## Bibliotheken und Lizenzen

Geprüft am 27.12.2026.

| Baustein | Version | Lizenz |
|---|---|---|
| [Stockfish.js](https://github.com/nmrugg/stockfish.js) (Lite, ein Thread) | 19.0.2 | GPL-3.0 |
| [chessground](https://github.com/lichess-org/chessground) | 10.5.0 | GPL-3.0-or-later |
| Figuren „cburnett“ von Colin M. L. Burnett, in chessground enthalten | | GPL-2.0-or-later |
| [chess.js](https://github.com/jhlywa/chess.js) | 1.4.0 | BSD-2-Clause |
| [React](https://react.dev) | 19.3.1 | MIT |
| [idb](https://github.com/jakearchibald/idb) | 8.0.4 | ISC |
| [Capacitor](https://capacitorjs.com) | 9.2.1 | MIT |

chessground ist das Brett von Lichess. Es kommt ohne Abhängigkeiten aus, funktioniert per Touch und kann Pfeile und Markierungen zeichnen, die die Lektionen brauchen.

Der Schachtrainer steht unter der [GPL-3.0](LICENSE) oder einer späteren Version.
