# Schachtrainer für Anfänger: Plan

Stand: 27.12.2026. Status: **Freigegeben am 27.12.2026.** Etappe 1 und 2 sind umgesetzt, Etappe 2 wartet auf das OK von Maik.

## 1. Entscheidungen von Maik

- Das Repository darf öffentlich sein. Die Web-App läuft über GitHub Pages.
- Hauptgerät ist ein Android-Handy mit der APK, ab und zu der PC. Der Fortschritt wandert nur per Export und Import zwischen den Geräten.
- Die App steht unter der GPL-3.0.
- Rückmeldung nach Etappe 1: Lernen kommt vor dem Spielen. Zuerst die Gangart der Figuren, dann, wann welcher Zug sinnvoll ist. Etappe 2 wurde deshalb umgebaut.

## 2. Technische Entscheidungen

Versionen und Lizenzen am 27.12.2026 in der npm-Registry geprüft.

| Baustein | Wahl | Lizenz | Anmerkung |
|---|---|---|---|
| Oberfläche | React 19.3.1, Vite 8.4.6 | MIT | |
| Sprache | TypeScript 6.0.x | Apache-2.0 | 7.1.2 ist aktuell, aber typescript-eslint 8.77.0 unterstützt nur Versionen unter 6.1 |
| Schachregeln | chess.js 1.4.0 | BSD-2-Clause | |
| Brett | @lichess-org/chessground 10.5.0 | GPL-3.0-or-later | Begründung unten |
| Figuren | cburnett, in chessground enthalten | GPL-2.0-or-later | laut Lizenzliste von Lichess |
| Engine | stockfish 19.0.2, `lite-single` | GPL-3.0 | etwa 1,8 MB, braucht keine COOP/COEP-Header |
| Speicher | IndexedDB über idb 8.0.4 | ISC | |
| PWA | vite-plugin-pwa 2.0.0 | MIT | |
| Android | Capacitor 9.2.1 | MIT | ab Android 8, Build braucht Node 24 |
| Tests | Vitest 5.1.2, Playwright 1.66.1 | MIT, Apache-2.0 | |
| Aufgaben | Lichess-Aufgabendatenbank | CC0 1.0 | rund 6 Millionen Aufgaben |

**Warum chessground?** Es ist das Brett von Lichess, hat keine Abhängigkeiten und unterstützt Touch, Tippen und Ziehen, legale Zielfelder sowie Pfeile und Markierungen. Letztere brauchen wir für Lektionen und Erklärungen. Eingebunden wird es über eine kleine eigene React-Komponente. Die Alternative ist react-chessboard 5.12.4 (MIT). Da Stockfish ohnehin unter der GPL steht, bringt die MIT-Lizenz hier wenig.

## 3. Architektur

```
src/
  domain/      reine Logik ohne React: Notation, Bewertung, Fehlererkennung,
               Aufgaben, Wiederholungsplanung, Tagestraining
  engine/      Stockfish-Worker, UCI-Protokoll, Warteschlange, Spielstufen
  explain/     Schnittstelle "Explainer" und regelbasierte Umsetzung
  storage/     IndexedDB mit Schemaversionen, Export und Import
  ui/          Brett, Seiten, Komponenten
content/
  lessons/     Lektionen als JSON
  puzzles/     ausgewählte Aufgaben als JSON
scripts/       Aufgabenauswahl, Inhaltsprüfung
```

- **Bewertungen:** Stockfish bewertet aus Sicht der Seite am Zug. Umgerechnet wird an genau einer Stelle in `engine/`. Überall sonst gilt die Sicht von Weiß.
- **Engine:** Sie läuft im Web Worker. Eine Warteschlange bricht veraltete Berechnungen ab, damit eine alte Antwort nie in einer neuen Stellung landet.
- **Erklärungen:** Der Explainer bekommt geprüfte Fakten (zum Beispiel „Springer auf e5 hängt“) und liefert Text. Eine KI-API ließe sich später als zweite Umsetzung ergänzen.
- **Keine erfundenen Gründe:** Jeder Fakt wird durch Zugfolgen oder die Engine bestätigt. Sonst erscheint nur die Zugfolge.
- **Notation:** intern Standard-SAN, Umwandlung nach K, D, T, L, S nur in der Anzeige. PGN-Dateien bleiben international lesbar.

### Spielstufen

| Stufe | Verhalten |
|---|---|
| 1 bis 5 | Mehrere Kandidatenzüge per MultiPV, dann gewichtete Auswahl. Typische Anfängerfehler sind wahrscheinlicher, etwa eine Drohung zu übersehen. Einzügiges Matt und das Schlagen hängender Figuren gelingen mit steigender Stufe öfter. |
| 6 bis 8 | Stockfish mit begrenzter Spielstärke und Rechentiefe |

Selbstspielserien prüfen, ob jede Stufe die darunterliegende klar schlägt. Eine echte Elo-Zahl zeige ich nicht an, weil sie nicht belegt wäre.

## 4. Etappen

Nach jeder Etappe: Tests, Prüfung im Browser, Commit, kurze Ausprobierliste für dich. Weiter geht es erst mit deinem OK.

### Etappe 1: Grundgerüst und erste Partie
Projekt, CLAUDE.md, Brett, Umwandlungsdialog, Stockfish im Worker, vollständige Partie mit vorläufiger Spielstärke, automatische Speicherung, Hell und Dunkel, deutsche Notation. Dazu ein erster APK-Testbuild über GitHub Actions.
**Fertig, wenn** du eine Partie bis Matt oder Remis spielst, die Seite mittendrin neu lädst und weiterspielen kannst.

### Etappe 2: Erst lernen, dann spielen
Startseite mit Lernpfad und gespeichertem Lernstand. Lektionen 1 bis 3 sowie die vorgezogene Lektion 4 „Welcher Zug ist sinnvoll?“, zusammen 18 kurze Kapitel. Beim Spielen: Erklärung jeder angetippten Figur, Kommentar zum eigenen Zug, Tipp, rote Markierung gefährdeter Figuren, Zurücknehmen und die Stufe „Einsteiger“.
**Fertig, wenn** jede Übung die automatische Prüfung besteht und sich jedes Kapitel im Browser durchspielen lässt.

### Etappe 3: Spielstufen und Taktikaufgaben
Acht Spielstufen statt der vorläufigen vier, im Selbstspiel auf ihre Reihenfolge geprüft.
Skript, das die Datenbank als Stream liest und etwa 4.000 Aufgaben nach Thema und Schwierigkeit auswählt, Aufgabenansicht, angepasste Schwierigkeit, Wiederholung in wachsenden Abständen. Bei Mattaufgaben zählt jeder Zug, der matt setzt.
**Fertig, wenn** falsch gelöste Aufgaben planmäßig wiederkommen und die Engine alle ausgewählten Lösungen bestätigt hat.

### Etappe 4: Coach und Partieanalyse
Warnung vor groben Fehlern schon vor dem Zug und mit Engine geprüft, Hinweise in drei Stufen, höchstens drei lehrreiche Momente je Partie mit Nachspielen, PGN-Import und -Export.
**Fertig, wenn** die Fehlererkennung eine Sammlung von Teststellungen besteht, auch solche, in denen sie bewusst keinen Grund nennen darf.

### Etappe 5: Lektionen 5 bis 8, Tagestraining, Fortschritt
Vier Lektionen, „Heute trainieren“ mit etwa 15 Minuten, Übersicht über Lektionen, Taktikthemen und Fehlerarten, JSON-Export und -Import.
**Fertig, wenn** ein Export auf einem zweiten Gerät denselben Stand herstellt.

### Etappe 6: PWA, APK und Feinschliff
Offline-Betrieb, Installation, signierte APK, Prüfung auf kleinen Bildschirmen, README mit Handy-Anleitung und Lizenzliste.
**Fertig, wenn** PWA und APK im Flugmodus vollständig funktionieren.

## 5. Risiken

- **Offline-Speicher:** Browser können Daten löschen, wenn der Platz knapp wird. Die App bittet um dauerhaften Speicher und erinnert gelegentlich an einen Export.
- **APK-Updates:** Android installiert ein Update nur bei gleicher Signatur. Andernfalls muss man die App deinstallieren und verliert den Fortschritt. Deshalb brauchen wir einen festen Schlüssel als GitHub-Secret, den du einmal anlegst. Eine Anleitung bekommst du vor der ersten APK, die du dauerhaft nutzt.
- **Export in der APK:** Normale Downloads funktionieren in Android-Apps oft nicht. Dort nutzt die App den Teilen-Dialog.
- **Zugriff auf die Aufgabendatenbank:** `database.lichess.org` ist in meiner Arbeitsumgebung noch gesperrt. Vor Etappe 3 bitte ich dich um die Freigabe.

## 6. Nicht enthalten

Online-Mehrspieler, Benutzerkonten, Eröffnungsdatenbank, KI-API.
