# Hinweise für Claude-Sessions in diesem Repo

- **Sprache:** Kommunikation und Dokumentation auf Deutsch. Fachbegriffe aus dem CrossFit (AMRAP, EMOM, Thruster …) bleiben englisch.
- **Phase 1 (aktuell): Grundlagen.** Kein App-Code, keine Projekt-Scaffolds, keine Abhängigkeiten anlegen, bis Tobi die Grundlagen ausdrücklich freigibt (siehe `docs/entscheidungen/`).
- **Quelle der Wahrheit:** `docs/`. Startpunkt ist `docs/README.md`. Dokumente zeigen den aktuellen Stand, die Geschichte steht im Entscheidungslog (E-087). MVP-Umfang: `docs/grundlagen/17-mvp.md`.
- **Entscheidungen:** Jede getroffene Entscheidung kommt als Eintrag in `docs/entscheidungen/README.md` (Log) und wird in den betroffenen Grundlagen-Dokumenten nachgezogen. Danach `docs/projektanweisungen.md` aktualisieren.
- **Kennzeichnung in Entwürfen:** `[Annahme]` = Vorschlag von Claude, noch nicht bestätigt. `[F-xx]` = verweist auf eine offene Frage in `docs/offene-fragen.md`. `[Entschieden E-xxx]` = verweist auf den Entscheidungslog.
- Beantwortete Fragen in `docs/offene-fragen.md` nicht löschen, sondern mit Antwort und Verweis auf die Entscheidung markieren.
- **Proaktiv sein (E-003):** In jeder Runde Erweiterungen/Verbesserungen vorschlagen, klare Verbesserungen direkt umsetzen, ehrliche Kritik geben – auch an eigenen früheren Entwürfen.
- **Code-Leitlinien (E-078):** Sobald Code geschrieben wird, gelten `docs/grundlagen/16-code-leitlinien.md` und Tobis Original `docs/referenzen/code-leitlinien-tobi.md` verbindlich.
- **PRs selbst mergen (E-008):** Fertige PRs merged Claude selbst und schickt Tobi den Link.
- **Prüfungen vor dem Merge (E-082):** Sobald es Code gibt, vor jedem Merge die drei Prüfstufen aus `docs/grundlagen/16-code-leitlinien.md` durchlaufen (CI grün, KI-Review mit Vereinfachungs-Durchgang, fachliche Prüfung gegen die Entscheidungen). Befunde erst prüfen, dann beheben.
