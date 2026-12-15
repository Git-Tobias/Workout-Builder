# 15 – Workout-Editor, Module und Workout-Bibliothek

_Status: Entwurf v0.1 – auf Wunsch von Tobi [E-053]. Was nicht ausdrücklich entschieden ist, ist [Annahme]._

## Kurzfassung

Tobi baut seine MetCon-Workouts **selbst**: Er wählt Übungen aus seiner Auswahl und richtet sich dabei nach den Bewegungsmustern ([13](13-bewegungsmuster.md)). Ein Workout besteht aus **Modulen**, und jedes Modul hat seinen eigenen Timer. Fertige Workouts landen in der **Workout-Bibliothek**. Von dort plant oder startet er sie, wann er will, und bewertet sie nach jeder Durchführung. **Zufallsworkouts oder automatisch erzeugte Workouts gibt es vorerst nicht** [E-053]. Der Generator aus [05](05-wod-generierung.md) ist zurückgestellt.

```
Meine Übungen ──► Workout-Editor ──► Workout-Bibliothek ──► Planen (Tag) / Sofort starten ──► Timer ──► Ergebnis + Bewertung
 (nach Muster)    (Module bauen,      (Vorlagen mit            (App-Kalender,                                   │
                   Live-Bilanz)        Beschreibung,            Intervals.icu)                                  │
                                       Bewertung, Verlauf) ◄────────────────────────────────────────────────────┘
```

## Was „klug“ jetzt heißt

Ohne Generator liegt die Klugheit in der **Unterstützung beim Bauen**, nicht im Würfeln. Tobi entscheidet, die App rechnet, prüft und erinnert [Annahme]:

- **Live-Bilanz** während des Bauens: Wdh und Sätze je Muster (Haupt- und Nebenmuster mit Faktor, E-025), geschätzte Dauer und Brutto-Zeit, geschätzter Session-Load aus Ziel-RPE, Gesamtdauer mit Buy-in/Buy-out (E-040).
- **Abgleich mit der Woche:** Was ist laut Belastungsprotokoll ([11](11-belastung-und-kalender.md)) diese Woche schon gemacht, was ist noch offen? Optional die ATP-Wochenziele daneben [F-75].
- **Ausstattungs-Check** für den gewählten Ort: Gibt es die nötigen Geräte in der nötigen Anzahl (E-035)? Lasten auf vorhandene Gewichte runden, Ziel-RPE neu anzeigen (E-017).
- **Hinweise statt Verbote:** Trainingsregeln aus [05](05-wod-generierung.md#beispiel-regeln-zur-diskussion-annahme) erscheinen als Hinweis („viel Hinge vor dem Ruck morgen“), blockieren aber nie.
- **Ersetzen nach Muster:** Eine Übung tauschen und nur Übungen mit gleichem Hauptmuster angeboten bekommen, die am Ort möglich sind (E-041).

## Module

Ein **Modul** ist ein Baustein eines Workouts mit **eigenem Timer** aus dem Timer-Katalog ([06](06-workout-begleitung.md#timer-katalog-e-012)) und eigenem Inhalt. Im Timer heißt das bisher „Segment“; in der Oberfläche heißt es künftig **Modul** [Annahme].

| Feld | Inhalt |
|---|---|
| Name | frei, z. B. „Buy-in“, „Teil A“, „KB-Zirkel“ |
| Rolle | Warm-up · Buy-in · Hauptteil · Buy-out · Cool-down · Pause (bestimmt Anzeige und Zählung; Warm-up/Cool-down zählen nur zur Brutto-Zeit) |
| Timer | For Time, AMRAP, EMOM/EXMOM, EXOY, Tabata, Intervalle, Death By, Ladder, Pause … mit allen Einstellungen, Time Cap und Presets (E-012, E-045) |
| Übungen | aus „Meine Übungen“, je Übung Dosierung (Wdh, Sekunden, Cal/m, Max Reps), Last, Ziel-RPE, Seite, Notiz nur für dieses Workout (E-049) |
| Einschub | optional „alle X min Übung mit festen Wdh“ (E-042) |
| Beschreibung | optional, z. B. Pacing-Tipp für dieses Modul |
| Übergang | direkt weiter oder Übergangs-Countdown, Pause davor/danach (FA-83) |
| Fokus-Reihenfolge | bei zeitgesteuerten Modulen: welche Übung in welchem Intervall im Fokus steht (reihum, blockweise, eigene Reihenfolge), siehe [06](06-workout-begleitung.md#übung-im-fokus-bei-zeitgesteuerten-modulen-e-054) [E-054] |

**Tobis Beispiel als Module:** Buy-in (Tabata, Airbike) → Hauptteil (AMRAP 20, fünf KB- und Gymnastics-Übungen) → Buy-out (For Time, 20 cal Airbike). Genau das ist heute schon die „eigene Sequenz“ aus 06; die Module machen sie zum Normalfall.

### Zirkel: Module gruppieren und wiederholen [F-72]

„AMRAPs in einem Zirkel“ verstehe ich so [Annahme]: Mehrere Module bilden eine **Gruppe**, die X-mal durchlaufen wird, mit Pause dazwischen.

```
Zirkel × 3, 1:00 Pause zwischen den Stationen
 ├─ Station A: AMRAP 4 (KB Swing, Push-up, Air Squat)
 ├─ Pause 1:00
 ├─ Station B: AMRAP 4 (Row, Sit-up)
 └─ Pause 1:00
```

- Ergebnis je Station und Durchgang (z. B. Runden + Wdh je AMRAP) sowie Summe.
- Vorschlag: **nur eine Ebene** (Gruppe aus Modulen, keine Gruppe in der Gruppe). Das deckt Zirkel, „3 × (AMRAP 5 + 2 min Pause)“ und Stationen-Intervalle ab und bleibt am Handy bedienbar. Tiefere Verschachtelung macht Editor, Timer-Anzeige und Auswertung deutlich schwerer.

### Modul-Bibliothek [Annahme]

Einzelne Module lassen sich speichern und in andere Workouts einfügen, z. B. „Tabata Airbike“ als Buy-in oder „20 cal Airbike“ als Buy-out. Beim Einfügen wird das Modul kopiert; spätere Änderungen an der gespeicherten Fassung ändern bestehende Workouts nicht.

## Meine Übungen [F-73]

„Aus meinen ausgewählten Übungen“ heißt [Annahme]: Aus der großen Bibliothek ([12](12-bewegungsbibliothek.md)) markiert Tobi die Übungen, die er wirklich macht (**Meine Übungen**). Der Editor zeigt zuerst diese, sortiert nach Muster: erst das Muster wählen (z. B. Hinge), dann die Übung (KB Swing, Single Arm KB Swing …). Die ganze Bibliothek bleibt per Umschalter erreichbar.

## Workout-Bibliothek

Jedes gespeicherte Workout ist eine **Vorlage**.

| Bereich | Inhalt |
|---|---|
| Kopf | Name, Status (Entwurf · bereit · Archiv), Favorit, Tags (frei, z. B. „KB“, „Reise“, „kurz“) |
| Beschreibung | Ziel/Stimulus, Pacing-Tipp, Scaling-Hinweise, freier Text |
| Automatisch berechnet | Module und Timer, Gesamtdauer und Brutto-Zeit, Muster-Profil (Wdh/Sätze je Muster), Equipment-Liste mit Anzahl, an welchen Orten machbar, geschätzter Session-Load |
| Verlauf | wie oft gemacht, zuletzt am, Ergebnisse, Bestergebnis, Bewertungen und Notizen jeder Durchführung |

**Finden:** Suche und Filter nach Muster, Dauer, Timer-Art, Ort/Equipment, Tags, Bewertung, „lange nicht gemacht“. Sortieren nach Bewertung, zuletzt gemacht, Dauer.

**Duplizieren und Varianten:** Eine Vorlage kopieren und ändern (z. B. „mit 24 kg statt 32 kg“, „E2MOM statt E3MOM“). Die Kopie merkt sich, woher sie stammt [Annahme].

**Startbestand:** Tobis Beispiel-Workouts, KB-Komplexe, Benchmarks und Heroes ([Beispiel-Workouts](../referenzen/beispiel-workouts.md), E-036) kommen als Vorlagen in die Bibliothek, damit sie nicht leer startet [Annahme].

## Planen und Starten

- **Planen:** Vorlage auf einen Tag legen. Dann erscheint sie im App-Kalender und als Übersicht in Intervals.icu (E-009, E-011).
- **Sofort starten:** ohne Kalender direkt aus der Bibliothek.
- **„Was passt heute?“ [F-77]:** Auf Wunsch sortiert die App **deine eigenen Vorlagen** nach Ort, verfügbarer Zeit und den Mustern, die diese Woche noch offen sind. Das ist kein Zufall und erzeugt nichts Neues, es hilft nur beim Auswählen [Annahme].
- **Vorlage und Durchführung trennen [F-76]:** Beim Planen entsteht eine **Kopie**. Anpassungen für den Tag (anderer Ort, andere Last, eine Runde weniger) ändern nur diese Kopie. Die App fragt, ob die Änderung auch in die Vorlage soll. So bleiben Verlauf, Ergebnisse und Bewertungen einer Vorlage vergleichbar, und alte Durchführungen ändern sich nicht nachträglich (wie in [12](12-bewegungsbibliothek.md) für Steckbriefe).

## Bewertung und Beschreibungen [F-74]

Vorschlag: bewerten **je Durchführung**, an der Vorlage die Zusammenfassung zeigen [Annahme].

**Nach dem Workout** (auf demselben Bildschirm wie Ergebnis, sRPE und Notizen, E-040), alles optional und in unter 30 Sekunden:

| Kriterium | Skala | Wozu |
|---|---|---|
| Gesamt | 1–5 Sterne | Sortieren und Filtern in der Bibliothek |
| Spaß | 1–5 | Wird das Workout gern wiederholt? |
| Stimulus getroffen | zu leicht · passend · zu hart | Dosierung beim nächsten Mal anpassen |
| Ablauf | 1–5 | Übergänge, Gerätewechsel, Platz |
| Wieder machen? | ja · vielleicht · nein | „nein“ schlägt Archivieren vor |

**An der Vorlage:** Durchschnitt und Verlauf der Sterne, Anzahl Durchführungen, eigene Gesamtnote, die die berechnete überschreibt [Annahme].

**Drei Ebenen von Text:**
1. **Beschreibung der Vorlage** gilt immer (Ziel, Pacing, Scaling).
2. **Notiz der Durchführung** gilt nur für diesen Tag („Griff war schon vom Kreuzheben müde“).
3. **Hinweise je Übung**: dauerhaft im Steckbrief und nur für das Workout (E-049).

## Kritik und Risiken (ehrlich)

- **Richtige Entscheidung für den Start.** Der Generator war das größte Risiko des Projekts ([01](01-vision-und-ziele.md#kritik-und-risiken-ehrlich)). Selbst bauen plus guter Timer ist sofort nützlich, und die Bibliothek sammelt nebenbei genau die Goldstandard-Workouts, die ein späterer Generator bräuchte.
- **Neues Hauptrisiko ist der Editor.** Ein Workout mit drei Modulen und zwölf Übungen am Handy zu bauen, darf nicht mühsam sein. Vorschlag: am PC bequem bauen, am Handy vor allem anpassen und starten; Module, Duplikate und „Meine Übungen“ sparen Tipparbeit.
- **Bewertungen sind tagesformabhängig.** Ein gutes Workout an einem schlechten Tag bekommt schlechte Noten. Deshalb je Durchführung bewerten und Schnitt plus Verlauf zeigen, nicht eine einzige Note.
- **Bibliothek kann verwildern.** Ohne Tags, Status und Archiv wird sie nach 100 Workouts unübersichtlich. Archiv statt Löschen hält den Verlauf.
- **Begriffe vereinheitlichen.** Bisher stehen „Segment“, „Teil“ und „Abschnitt“ nebeneinander. Vorschlag: **Modul** in Oberfläche und Doku, „Segment“ nur noch intern für einzelne Timer-Schritte.
- **Auswirkung auf frühere Entscheidungen:** E-005 („App als Programmierer“) und der Erzeugungsteil von E-009 und E-010 ruhen. Kalender, Belastungsprotokoll, Intervals.icu und Timer bleiben unverändert gültig.

## Offene Fragen

F-72 bis F-77 in [offene-fragen.md](../offene-fragen.md#g--eigene-workouts-module-und-bibliothek-e-053).
