# Dokumentation – Workout Builder

Hier liegt alles, was wir in der Grundlagenphase festlegen. Die Dokumente sind **lebende Entwürfe**: Sie werden mit jeder Antwort und jeder Entscheidung aktualisiert.

## Phasen und Freigaben

| Phase | Inhalt | Ergebnis | Freigabe durch |
|---|---|---|---|
| **1 – Grundlagen** (aktuell) | Vision, Ziele, Zielgruppe, Domänenwissen, ATP-Modell, Workout-Editor und Bibliothek, Begleitung/Timer, Code-Leitlinien, Anforderungen, Leitlinien, Referenzen | Freigegebene Dokumente in `docs/grundlagen/` | Tobi (ausdrücklich) |
| 2 – Konzept | MVP-Schnitt [F-83], Design-Grundlagen [F-69], Informationsarchitektur, Wireframes/Klick-Prototyp, Datenmodell; dazu drei Wegwerf-Versuche (Timer am Handy, GitHub-Sync, Intervals-CORS), die nie in `main` landen ([16](grundlagen/16-code-leitlinien.md#phase-2-erst-prüfen-dann-bauen)) | Konzept-Dokumente, ggf. Mockups | Tobi |
| 3 – MVP | Erste nutzbare Version (Umfang laut Anforderungen „Muss“) | Lauffähige App | Tobi |
| 4 – Ausbau | „Soll“/„Kann“-Anforderungen, Feinschliff, ggf. KI-Funktionen | Releases | Tobi |

Vor dem Wechsel in die nächste Phase gibt Tobi die aktuelle Phase ausdrücklich frei; das wird im Entscheidungslog festgehalten.

## Inhalt

| Dokument | Worum es geht | Stand |
|---|---|---|
| [Projektanweisungen](projektanweisungen.md) | Aktueller Text der Projektanweisungen (Spiegel) | laufend |
| [Offene Fragen](offene-fragen.md) | Fragenkatalog an Tobi, nach Themen | F-01 bis F-112, Status je Frage |
| [Entscheidungslog](entscheidungen/README.md) | Alle getroffenen Entscheidungen | 147 Einträge |
| [Spezifikation](spezifikation/README.md) | **Bauanleitung je Tab:** was jede Seite zeigt, was jede Taste tut, Zustände, Grenzfälle; erst sie ändern, dann den Code (E-147) | Heute, Start, Danach; Rest folgt |
| [Fehlerlog](fehlerlog.md) | Inhaltliche Fehler mit Ursache und Lehre, daraus Prüfregeln P-xx für jeden PR (E-132) | laufend |
| [01 Vision und Ziele](grundlagen/01-vision-und-ziele.md) | Warum, für wen, was heißt „klug“, Erfolgskriterien | Entwurf |
| [02 Nutzer und Szenarien](grundlagen/02-nutzer-und-szenarien.md) | Personas, typische Abläufe | Entwurf |
| [03 Domäne CrossFit](grundlagen/03-domaene-crossfit.md) | Methodik, Modalitäten, Formate, Variablen, Glossar | Entwurf |
| [04 Annual Training Plan](grundlagen/04-annual-training-plan.md) | Tobis ATP: Struktur, Größen, Rechenregeln, Schnittstelle | Entwurf v0.2 |
| [05 WOD-Generierung](grundlagen/05-wod-generierung.md) | Eingaben, Ablauf, Regeln, „Intelligenz“ | zurückgestellt (E-053) |
| [06 Workout-Begleitung](grundlagen/06-workout-begleitung.md) | Timer, Anzeige, Interaktion im Training | Entwurf |
| [07 Anforderungen](grundlagen/07-anforderungen.md) | Funktionale und nicht-funktionale Anforderungen mit Priorität | Entwurf |
| [08 Leitlinien](grundlagen/08-leitlinien.md) | Produkt-, Trainings-, Design- und Entwicklungsprinzipien | Entwurf |
| [09 Technik-Optionen](grundlagen/09-technik-optionen.md) | Plattform, Hosting, Daten-Repo und Sync, Integrationen (entschieden: Web-App E-030, Svelte E-079) | Entwurf |
| [10 Referenzen](grundlagen/10-referenzen.md) | Quellen, Fachliteratur, vergleichbare Apps | Entwurf |
| [11 Kalender und Belastung](grundlagen/11-belastung-und-kalender.md) | MC-Kalender, Belastungsprotokoll nach Mustern, Belastungssteuerung | Entwurf |
| [12 Bewegungsbibliothek](grundlagen/12-bewegungsbibliothek.md) | Übungsattribute, Referenzwerte (1RM u. a.), Arbeitsgewichte, e1RM, Ziel-RPE je Übung | Entwurf |
| [13 Bewegungsmuster](grundlagen/13-bewegungsmuster.md) | Neun MC-Muster, Push/Pull-Regler, Zählregeln, Gait vs. Jump | Entwurf |
| [14 Ausstattung](grundlagen/14-ausstattung.md) | Trainingsorte, Geräte, Gewichte und Übung-Gerät-Zuordnung nach Liftosaur | Entwurf |
| [15 Workout-Editor und Bibliothek](grundlagen/15-workout-editor-und-bibliothek.md) | Eigene Workouts aus Modulen bauen (Editor von oben nach unten, Drag & Drop), Workout-Bibliothek, Planen, Bewerten (E-053, E-056) | Entwurf |
| [16 Code-Leitlinien](grundlagen/16-code-leitlinien.md) | Grundsätze, Tobis Leitlinien übertragen, Stack, Architektur, Datenmodell-Skizze, Tests, Qualität, Sicherheit (E-069, E-078) | Entwurf |
| [17 MVP](grundlagen/17-mvp.md) | Erste nutzbare Version: Kernkreislauf, Umfang Stufe 1/2/später, Meilensteine, Erfolgskriterien (E-086) | bestätigt (E-088) |
| [18 Design-Grundlagen](grundlagen/18-design-grundlagen.md) | Design-Ziele, Nutzungssituationen, Aufbau der App, Bildschirme des MVP, Bedienmuster, Gestaltungsregeln, Referenz-Auswertung, Schrift, Akzent, Übungsbilder, Stilrichtung, Weg zum Design (F-69, E-089, E-090, E-093) | Entwurf v0.4 |
| [19 Übungsbilder](grundlagen/19-uebungsbilder.md) | Standard ohne Bild; optional eigene Figur (Regeln) oder eigenes Bild (Vorgaben) (E-091, E-092) | Entwurf v0.2 |
| [ATP-Kontext](referenzen/atp-kontext.md) | Snapshot von Tobis ATP-Konzept (ohne persönliche Daten) | 15.12.2026 |
| [Beispiel-Workouts](referenzen/beispiel-workouts.md) | Goldstandard für Tests, Text-Parser und Startbestand: Tobis Workouts, KB-Komplexe, Benchmarks, Heroes (E-036) | v0.1 |
| [The WOD Generator](referenzen/thewodgenerator.md) | Auswertung der App als Referenz: Funktionen, Vergleich, Übernahmen (E-041) | v0.1 |
| [Vergleich Workout-Editoren](referenzen/vergleich-workout-editoren.md) | Wie Wodify, TrainHeroic, Hevy, Liftosaur Workouts aufbauen; Review unseres Konzepts, Leitbild (E-065) | v0.1 |
| [Tobis Code-Leitlinien](referenzen/code-leitlinien-tobi.md) | Originaltext von Tobi (E-078) | 15.12.2026 |
| [CrossFit-Timer](referenzen/crossfit-timer.md) | Vergleich gängiger Timer, Vorschläge für unseren Timer (E-044) | v0.1 |

## Kennzeichnung in den Entwürfen

- **[Annahme]** – Vorschlag von Claude, noch nicht von Tobi bestätigt.
- **[F-xx]** – hängt an einer offenen Frage aus [offene-fragen.md](offene-fragen.md).
- **[E-xxx]** – festgelegt, siehe [Entscheidungslog](entscheidungen/README.md).

## So arbeiten wir

1. Claude stellt Fragen (gesammelt in `offene-fragen.md`) und schreibt Entwürfe mit klar markierten Annahmen.
2. Tobi beantwortet Fragen, korrigiert Annahmen, ergänzt eigenes Wissen und Referenzen (z. B. den eigenen ATP).
3. Jede Festlegung wird als Entscheidung geloggt, in die betroffenen Dokumente übernommen und in den Projektanweisungen nachgezogen.
4. Änderungen laufen über Pull Requests, die Claude selbst merged (E-008). Tobi bekommt jeweils den Link und kann nachträglich prüfen.
