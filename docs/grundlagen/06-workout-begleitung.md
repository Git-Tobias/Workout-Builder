# 06 – Workout-Begleitung (Timer und Anzeige)

_Status: Entwurf v0.1._

## Grundidee: Ein Workout ist eine Abfolge von Abschnitten

Statt für jedes Format einen eigenen Timer zu bauen, beschreiben wir jedes Workout als **Sequenz von Segmenten**. Jedes Segment hat:

- eine **Art** (Arbeit, Pause, Vorbereitung/Countdown, Übergang),
- eine **Endbedingung** (feste Dauer, „bis erledigt“ mit optionalem Cap, „bis Tippen“),
- einen **Inhalt** (Übung(en) mit Variablen, Anzeige-Text),
- optional **Wiederholung** (Runden, steigende Reps wie bei Death By/Ladder).

Damit lassen sich alle Formate aus [03](03-domaene-crossfit.md) abbilden, auch Kombinationen (z. B. Kraftteil mit Pausen-Timer → 3 min Pause → AMRAP 12 → Cash-out). [Annahme – technische Ausgestaltung folgt in Phase 2]

## Timer-Funktionen

| Funktion | Muss/Soll/Kann [Annahme] |
|---|---|
| Hochzählen mit Time Cap (For Time, RFT, Chipper) | Muss |
| Countdown (AMRAP) | Muss |
| Intervalle: EMOM, E2MOM, EXOY, Tabata, frei definierbar | Muss |
| Vorlauf-Countdown (z. B. 10 s, letzte 3 s mit Signal) | Muss |
| Pausen-Timer für Kraftteile (zwischen Sätzen) | Muss |
| Kombinierte Abschnitte in einer Einheit | Soll |
| Death By / steigende Reps automatisch | Soll |
| Partner-Modus (wer ist dran) | Kann |
| Pausieren/Fortsetzen, Zeitkorrektur | Muss |

## Anzeige während des Workouts

Priorität von oben nach unten (Lesbarkeit aus 2–3 m):

1. **Zeit** (verbleibend oder gelaufen) – sehr groß.
2. **Aktuelle Übung** mit Wiederholungen und Last, z. B. „15 Wall Balls · 9 kg · 3 m“.
3. **Runde x / y** bzw. Intervall x / y.
4. **Nächste Übung** (kleiner).
5. Standard/Scaling-Hinweis auf Wunsch einblendbar.
6. Fortschrittsbalken für Segment und gesamtes Workout.

Farbcodierung [Annahme]: Arbeit / Pause / Countdown in klar unterscheidbaren Farben, auch für Farbsehschwäche geeignet (zusätzlich Text/Form, nicht nur Farbe).

## Interaktion

- **Großer Tipp-Bereich** (halber Bildschirm) für „Runde/Übung erledigt“ – liefert Splits.
- Schutz gegen versehentliches Tippen (z. B. kurze Sperre nach Tippen, Pause nur per Halten).
- Bildschirm bleibt an (Wake Lock).
- Optional Bedienung über Kopfhörer-Tasten oder Smartwatch [F-17].

## Audio und Haptik [F-18]

- Signaltöne: Start, letzte 3 Sekunden, Intervallwechsel, Halbzeit, letzte Minute, Ende.
- Optional Sprachansagen („Noch 10 Sekunden“, „Runde 4“, „Nächste Übung: Burpees“) – Sprache Deutsch/Englisch.
- Musik anderer Apps leiser stellen statt stoppen.
- Vibration als Zusatzsignal.

## Brutto-Zeit und Ablauf der Einheit

Wie im ATP: geplant wird die **Formatzeit (netto inkl. Format-Pausen)**, die Einheit dauert **brutto** länger (Ein-/Auslaufen, Standard 15 min). Der Begleiter sollte daher die ganze Einheit abbilden: Warm-up → (Kraft/Ergänzung) → MetCon → Cool-down, mit Gesamtzeit-Anzeige.

## Übersicht im Intervals.icu-Kalender [E-009]

Jedes MC-Workout erscheint als geplanter Eintrag im Intervals.icu-Kalender. Beispiel von Tobi:

```
MC - E2MOM - 10 Runden
* 10 Push Ups
* 10 KB Swing
* 10 KB Snatch
```

Vorschlag für ein festes Schema [Annahme, F-36] – angelehnt an den ATP-Planname:

```
Titel:        MC · E2MOM 20 · Z3+4
Beschreibung: 10 Runden, alle 2 min:
              • 10 Push-ups
              • 10 KB Swings (24 kg)
              • 10 KB Snatches (16 kg, 5/5)
              Gruppen: Push · Hinge
              Stimulus: gleichmäßig, ca. 60–75 s Arbeit je Runde
Dauer:        35 min brutto (20 min Format + 15 min Ein-/Auslaufen)
```

- Mit **Dauer** und Zone zählt der Eintrag in Intervals.icu in die Wochenplanung, passend zu den ATP-Wochenzielen (MetCon dort nur einmal anlegen, siehe ATP 3.6).
- Technisch können geplante Workouts über die Intervals.icu-API (Events) angelegt werden; Details klären wir in Phase 2 [Annahme].
- Der Builder bleibt die Quelle: Änderungen am Workout macht man in der App, der Kalendereintrag wird aktualisiert. Änderungen direkt in Intervals.icu fließen **nicht** zurück [Annahme, F-37].

## Nach dem Workout

- Optional Ergebnis (Zeit/Runden, RPE, Notiz) an die von der Uhr aufgezeichnete Aktivität in Intervals.icu anhängen [F-38].
- Das Ergebnis füllt das Belastungsprotokoll (Soll/Ist) und den MC-Kalender [E-010, siehe [11](11-belastung-und-kalender.md)].
- Ergebnis automatisch vorbelegt (Zeit, Runden + Reps aus den Tipps), korrigierbar.
- Rx / Scaled / eigene Anpassung festhalten.
- RPE nach der ATP-Skala (@5–@10 in 0,5er-Schritten, RIR = 10 − RPE), Notiz, ggf. Gefühl („zu leicht / passend / zu schwer“) – Grundlage für das Lernen des Generators.

## Kritik und offene Punkte

- **Zeitgenauigkeit:** Timer dürfen nicht driften und müssen weiterlaufen, wenn das Gerät kurz gesperrt wird oder die App in den Hintergrund geht. Das ist je nach Plattform unterschiedlich schwer (besonders im Web auf iOS) – relevant für die Technikwahl [09].
- **Tippen pro Runde** liefert wertvolle Daten, ist aber eine Zusatzaufgabe mitten im Workout. Muss optional bleiben.
- **TV/Box-Modus** (großer Bildschirm, Steuerung vom Handy) wäre für Gruppen stark – erst klären, ob Gruppe C überhaupt relevant ist [F-01].
