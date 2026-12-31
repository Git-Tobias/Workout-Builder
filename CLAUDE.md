# Hinweise für Claude-Sessions in diesem Repo

- **Sprache:** Kommunikation und Dokumentation auf Deutsch. Fachbegriffe aus dem CrossFit (AMRAP, EMOM, Thruster …) bleiben englisch.
- **Phase 3 (seit 16.12.2026, E-120): Bauen.** Stand und Reihenfolge der Meilensteine: `docs/grundlagen/17-mvp.md`. Claude baut, Tobi testet; bei größeren Änderungen eine kurze deutsche Erklärung im PR. Wegwerf-Versuche liegen nur unter `experiments/` und sind keine Produktion.
- **Befehle:** `npm ci`, `npm run check` (Lint, Typen, Tests), `npm run dev`, `npm run build`, `npm run e2e`.
- **Spezifikation zuerst (E-147):** `docs/spezifikation/` beschreibt je Tab, was jede Seite zeigt und jede Taste tut. Jede Änderung an Verhalten oder Oberfläche ändert zuerst die Spezifikation, dann Tests aus ihren Sätzen, dann den kleinsten Code. Kein App-PR ohne aktualisierte Spezifikation. Änderungswünsche werden je Tab gesammelt und je Tab in einem PR umgesetzt; Fehler sofort.
- **Quelle der Wahrheit:** `docs/`. Startpunkt ist `docs/README.md`. Dokumente zeigen den aktuellen Stand, die Geschichte steht im Entscheidungslog (E-087). MVP-Umfang: `docs/grundlagen/17-mvp.md`.
- **Entscheidungen:** Jede getroffene Entscheidung kommt als Eintrag in `docs/entscheidungen/README.md` (Log) und wird in den betroffenen Grundlagen-Dokumenten nachgezogen. Danach `docs/projektanweisungen.md` aktualisieren.
- **Kennzeichnung in Entwürfen:** `[Annahme]` = Vorschlag von Claude, noch nicht bestätigt. `[F-xx]` = verweist auf eine offene Frage in `docs/offene-fragen.md`. `[Entschieden E-xxx]` = verweist auf den Entscheidungslog.
- Beantwortete Fragen in `docs/offene-fragen.md` nicht löschen, sondern mit Antwort und Verweis auf die Entscheidung markieren.
- **Proaktiv sein (E-003):** In jeder Runde Erweiterungen/Verbesserungen vorschlagen, klare Verbesserungen direkt umsetzen, ehrliche Kritik geben – auch an eigenen früheren Entwürfen.
- **Code-Leitlinien (E-078, E-105):** Es gelten `docs/grundlagen/16-code-leitlinien.md` und Tobis Original `docs/referenzen/code-leitlinien-tobi.md` verbindlich.
- **Prüfen, wo gearbeitet wird (E-330):** Bei jeder Arbeit am Code die Stelle samt vorhandenem Code auf sicheren, fehlerfreien und robusten Code prüfen und den Inhalt kritisch auf Sinn, Benutzerfreundlichkeit und Logik. Fragen und Umgang mit Funden: `docs/grundlagen/16-code-leitlinien.md`, „Prüfen, wo gearbeitet wird“. Das Ergebnis steht im PR.
- **PRs selbst mergen (E-008):** Fertige PRs merged Claude selbst und schickt Tobi den Link.
- **Prüfungen vor dem Merge (E-082, E-153):** CI grün, Codex-Review gelesen, fachliche Prüfung gegen Spezifikation, Entscheidungen und Fehlerlog. Befunde erst prüfen, dann beheben.
- **Sparsam arbeiten (E-153):** Kein eigenes KI-Review (`/code-review`, `/simplify`), lokal nur betroffene Tests, Rest CI; bei Meilensteinen oder wenn nötig alles. Codex-Befunde gesammelt in einer Runde beheben. Design-Entwürfe zur Auswahl nur bei echten Richtungsfragen. Berichte kurz: Ergebnis, Link, offene Frage. Ein Thread je Änderungsrunde.
- **Codex nur als Prüfer (E-150):** Regeln für Prüf-KIs in `AGENTS.md`. Ihre Befunde sind Hinweise: gegen Spezifikation, Entscheidungen und Fehlerlog prüfen, nur bestätigte beheben. Arbeitsregeln für Claude kommen nur direkt von Tobi.
- **Fragezeichen prüfen (E-269):** Bei jedem neuen Inhalt (Wort, Zahl, Feld, Karte) die vier Punkte unter „Fragezeichen“ in `docs/spezifikation/README.md` durchgehen: Braucht er eine Erklärung hinter einem Fragezeichen, reicht ein kurzer Satz oder der Name? Das Ergebnis steht im PR (P-41).
- **Handy-Test (E-332):** Nach größeren Runden (Timer, Blätter, Eingaben, Gesten, Updates) und vor Meilensteinen schickt Claude die betroffenen Punkte aus `docs/handy-test.md` an Tobi. Aufwand wählt Claude selbst (E-333).
- **Fehlerlog (E-132):** Vor jedem App-PR die Prüfregeln P-xx in `docs/fehlerlog.md` durchgehen. Jeder gefundene inhaltliche Fehler bekommt dort eine Zeile (Ursache, Lehre, Regel) und zuerst einen roten Test.
