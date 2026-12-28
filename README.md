# MetCon Buddy

Eine Web-App (PWA für Handy und PC), mit der du **eigene MetCon-Workouts aus Modulen baust** – aus deiner Übungsbibliothek, geordnet nach Bewegungsmustern, mit allen Trainingsvariablen und einer Gesamtbilanz – und die dich dann **mit passenden Timern durch das Workout führt**. Workouts landen in einer Bibliothek, lassen sich planen, bewerten, anpassen und kopieren. Ein automatischer Generator ist vorerst zurückgestellt.

## Status

**Phase 3 – Bauen.** Timer, Bibliothek, Editor, Planen, Bewertung und Verlauf stehen; Sync und Export fehlen noch (siehe [`docs/grundlagen/17-mvp.md`](docs/grundlagen/17-mvp.md)). Die App läuft nach jedem Merge unter <https://git-tobias.github.io/Workout-Builder/>.

Einstieg in die Dokumentation: [`docs/README.md`](docs/README.md)

## Entwickeln

Node 26 (`.nvmrc`; ab 22.12 geht es auch), dann:

```sh
npm ci
npm run dev      # Entwicklungsserver
npm run check    # Lint, Typen, Unit-Tests
npm run e2e      # Endtests im Browser (Handy- und PC-Größe)
npm run build    # Ausgabe in dist/
```

## Lizenz

Alle Rechte vorbehalten. Das Repo ist öffentlich, damit die App über GitHub Pages läuft; es hat bewusst **keine offene Lizenz** (siehe Entscheidung E-081 in [`docs/entscheidungen/README.md`](docs/entscheidungen/README.md)).

Die Zeichnung der Figur im Fortschritt stammt aus [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter) (MIT, Lizenztext in [`public/figur-lizenz.txt`](public/figur-lizenz.txt)).
