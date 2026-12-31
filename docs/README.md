# Dokumentation – MetCon Buddy

Hier steht, was für die App festgelegt ist. Die Dokumente zeigen den **aktuellen Stand**; wie es dazu kam, steht im [Entscheidungslog](entscheidungen/README.md) (E-087).

**Stand:** Phase 3, Bauen (seit 16.12.2026, E-120). Die Meilensteine 1 (Timer) und 2 (Bibliothek, Editor, Planen) sind gebaut, von Meilenstein 3 fehlen noch Sync und Export. Was sonst beschlossen, aber noch nicht gebaut ist, steht in [einer Liste](grundlagen/17-mvp.md#beschlossen-aber-noch-nicht-gebaut-stufe-2).

**Womit anfangen?** Was die App genau tut: [Spezifikation](spezifikation/README.md). Warum sie so ist: Grundlagen 01 bis 18. Was schiefging und wie wir es verhindern: [Fehlerlog](fehlerlog.md).

## Inhalt

| Dokument | Worum es geht | Stand |
|---|---|---|
| [Projektanweisungen](projektanweisungen.md) | Aktueller Text der Projektanweisungen (Spiegel) | laufend |
| [Offene Fragen](offene-fragen.md) | Fragenkatalog an Tobi, nach Themen; oben steht, was noch offen ist | laufend |
| [Entscheidungslog](entscheidungen/README.md) | Alle getroffenen Entscheidungen, auch ersetzte | laufend |
| [Spezifikation](spezifikation/README.md) | **Bauanleitung je Tab:** was jede Seite zeigt, was jede Taste tut, Zustände, Grenzfälle; erst sie ändern, dann den Code (E-147) | alle Tabs |
| [Fehlerlog](fehlerlog.md) | Inhaltliche Fehler mit Ursache und Lehre, daraus Prüfregeln P-xx für jeden PR (E-132) | laufend |
| [Handy-Test](handy-test.md) | Zehn Punkte, die nur ein echtes Handy zeigt; Tobi geht sie nach größeren Runden durch (E-332) | gültig |
| [Codex-Prompt](codex-prompt.md) | Text zum Kopieren, wenn Codex einen PR besonders gründlich prüfen soll (E-337) | gültig |
| [01 Vision und Ziele](grundlagen/01-vision-und-ziele.md) | Warum, für wen, was heißt „klug“, Erfolgskriterien | gültig |
| [02 Nutzer und Szenarien](grundlagen/02-nutzer-und-szenarien.md) | Personas, typische Abläufe | gültig |
| [03 Domäne CrossFit](grundlagen/03-domaene-crossfit.md) | Methodik, Formate und wie die App sie abbildet, Variablen, Glossar | gültig |
| [04 Annual Training Plan](grundlagen/04-annual-training-plan.md) | Tobis Jahresplan und was die App davon nutzt | gültig |
| [05 WOD-Generierung](grundlagen/05-wod-generierung.md) | Eingaben, Ablauf, Regeln, „Intelligenz“ | zurückgestellt (E-053) |
| [06 Workout-Begleitung](grundlagen/06-workout-begleitung.md) | Timer, Anzeige, Klänge, Bedienung im Training | gültig |
| [07 Anforderungen](grundlagen/07-anforderungen.md) | Alle Anforderungen mit Priorität und Stand (gebaut, teils, später, nein) | gültig |
| [08 Leitlinien](grundlagen/08-leitlinien.md) | Produkt-, Trainings-, Design- und Entwicklungsprinzipien | gültig |
| [09 Technik](grundlagen/09-technik-optionen.md) | Plattform (Web-App E-030), Hosting, geplanter Sync und Anbindungen | Sync offen |
| [10 Referenzen](grundlagen/10-referenzen.md) | Quellen, Fachliteratur, vergleichbare Apps | laufend |
| [11 Kalender und Belastung](grundlagen/11-belastung-und-kalender.md) | Kalender, Belastung nach Mustern, Rechenregeln, Vorschläge mit Quellen | gültig |
| [12 Bewegungsbibliothek](grundlagen/12-bewegungsbibliothek.md) | Steckbrief, 1RM, Arbeitsgewichte, e1RM, Ziel-RPE, Tempo und Dauer-Schätzung | gültig |
| [13 Bewegungsmuster](grundlagen/13-bewegungsmuster.md) | Neun Muster, Zählregeln, warum Ergometer keines haben | gültig |
| [14 Ausstattung](grundlagen/14-ausstattung.md) | Orte, Equipment, Gewichte, Runden auf Vorhandenes | gültig |
| [15 Workout-Editor und Bibliothek](grundlagen/15-workout-editor-und-bibliothek.md) | Workouts aus Modulen bauen, Workout-Bibliothek, Planen, Bewerten (E-053, E-056) | gültig |
| [16 Code-Leitlinien](grundlagen/16-code-leitlinien.md) | Grundsätze, Tobis Leitlinien übertragen, Stack, Architektur, Datenmodell, Tests, Qualität, Sicherheit (E-069, E-078) | gültig |
| [17 MVP](grundlagen/17-mvp.md) | Erste nutzbare Version: Umfang, Meilensteine, Erfolgskriterien und die Liste „beschlossen, noch nicht gebaut“ (E-086) | gültig |
| [18 Design-Grundlagen](grundlagen/18-design-grundlagen.md) | Design-Ziele, Aufbau der App, Bedienmuster, Gestaltungsregeln, Farben und Bausteine, Symbole, Logo, Schrift, Prüfregeln | gültig |
| [ATP-Kontext](referenzen/atp-kontext.md) | Snapshot von Tobis ATP-Konzept (ohne persönliche Daten) | 15.12.2026 |
| [Beispiel-Workouts](referenzen/beispiel-workouts.md) | Goldstandard für Tests, Text-Parser und Startbestand: Tobis Workouts, KB-Komplexe, Benchmarks, Heroes (E-036) | v0.1 |
| [The WOD Generator](referenzen/thewodgenerator.md) | Auswertung der App als Referenz: Funktionen, Vergleich, Übernahmen (E-041) | v0.1 |
| [Vergleich Workout-Editoren](referenzen/vergleich-workout-editoren.md) | Wie Wodify, TrainHeroic, Hevy, Liftosaur Workouts aufbauen; Review unseres Konzepts, Leitbild (E-065) | v0.1 |
| [Tobis Code-Leitlinien](referenzen/code-leitlinien-tobi.md) | Originaltext von Tobi (E-078) | 15.12.2026 |
| [CrossFit-Timer](referenzen/crossfit-timer.md) | Vergleich gängiger Timer, Vorschläge für unseren Timer (E-044) | v0.1 |

## Kennzeichnung

- **[Annahme]** – Vorschlag von Claude, noch nicht von Tobi bestätigt.
- **[F-xx]** – hängt an einer offenen Frage aus [offene-fragen.md](offene-fragen.md).
- **[E-xxx]** – festgelegt, siehe [Entscheidungslog](entscheidungen/README.md).
- **[später]** – beschlossen, aber noch nicht gebaut; alle Punkte stehen in [einer Liste](grundlagen/17-mvp.md#beschlossen-aber-noch-nicht-gebaut-stufe-2).

## So arbeiten wir

1. **Erst die Spezifikation, dann Tests, dann Code** (E-147). Jeder Fehler bekommt zuerst einen roten Test und eine Zeile im Fehlerlog.
2. Jede Festlegung kommt ins Entscheidungslog, in die betroffenen Dokumente und in die Projektanweisungen.
3. Was offen ist, steht in `offene-fragen.md`; Vorschläge von Claude sind als [Annahme] markiert, bis Tobi sie bestätigt.
4. Änderungen laufen über Pull Requests, die Claude selbst merged (E-008); Tobi bekommt den Link.
5. Links und Nummern (E-, F-, B-, P-) in dieser Doku prüft ein Test (`tests/app/docs.test.ts`): Ein toter Verweis macht die CI rot.
