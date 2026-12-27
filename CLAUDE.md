# Schachtrainer

Offline-Web-App auf Deutsch, mit der ein Anfänger Schach lernt. Anforderungen, Etappen und Entscheidungen stehen in `PLAN.md`.

## Befehle

| Befehl | Zweck |
|---|---|
| `npm run dev` | Entwicklungsserver, kopiert vorher die Engine nach `public/engine` |
| `npm run build` | Typprüfung und Produktions-Build nach `dist` |
| `npm run lint`, `npm run typecheck` | statische Prüfungen |
| `npm test` | Unit-Tests, teils mit echtem Stockfish in Node |
| `npm run build && npm run e2e` | Browsertests gegen den fertigen Build. `CHROMIUM_PATH` nutzt ein vorhandenes Chromium |
| `npm run android:sync` | Web-Build in das Android-Projekt kopieren, braucht Node 24 |

## Architektur

- `src/domain`: reine Logik ohne React und ohne Browser-APIs. `GameRecord` speichert Züge als UCI, die Stellung entsteht immer durch Nachspielen mit chess.js.
- `content/lessons`: Lektionen als JSON, das Format beschreibt `src/domain/lesson.ts`. `lesson.test.ts` prüft Legalität, Zugzahlen und Lösungen, auch mit Stockfish.
- `src/domain/facts.ts` leitet überprüfbare Fakten aus einer Stellung ab, `src/explain` macht daraus Text. Neue Erklärungen brauchen immer einen Fakt.
- `src/engine`: `Engine` arbeitet Suchen streng nacheinander ab. `browser.ts` verbindet sie mit dem Web Worker, Tests nutzen andere Transporte. `opponent.ts` wählt Computerzüge.
- `src/storage`: IndexedDB über idb. Bei Schemaänderungen `VERSION` erhöhen und einen neuen Schritt in `upgrade` ergänzen, bestehende Schritte nie ändern.
- `src/ui`: React. `Board.tsx` ist die einzige Stelle, die chessground kennt. Seiten liegen im URL-Hash (`useRoute.ts`). `useGame.ts` hält den Partiezustand.
- `android`: von Capacitor erzeugtes Projekt, `dist` wird beim Sync hineinkopiert.

## Konventionen

- Schachregeln kommen nur aus chess.js, nie selbst nachbauen.
- Bewertungen gelten überall aus Sicht von Weiß. Umgerechnet wird nur in `toWhiteScore` (`src/engine/score.ts`).
- Intern Standard-SAN und UCI, deutsche Notation nur in der Anzeige über `toGermanSan`.
- Nichts von fremden Servern laden. Ein Browsertest prüft das.
- Pfade relativ halten (`base: './'`), damit Pages und APK funktionieren.
- Oberfläche, Kommentare und Dokumentation auf Deutsch, Bezeichner auf Englisch. Fachbegriffe beim ersten Auftreten erklären.
- TypeScript bleibt bei 6.0, bis typescript-eslint Version 7 unterstützt.
- Nach jeder Etappe: Tests, Browserprüfung, Commit, kurze Ausprobierliste, auf das OK warten.
