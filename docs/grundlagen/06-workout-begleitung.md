# 06 – Workout-Begleitung (Timer und Anzeige)

_Status: Entwurf v0.3 – Timer-Katalog (E-012), Timer-Standard (E-014), Pulsgurt und Upload (E-015), Geräte (E-016)._

## Grundidee: Ein Workout ist eine Abfolge von Abschnitten

Statt für jedes Format einen eigenen Timer zu bauen, beschreiben wir jedes Workout als **Sequenz von Segmenten**. Jedes Segment hat:

- eine **Art** (Arbeit, Pause, Vorbereitung/Countdown, Übergang),
- eine **Endbedingung** (feste Dauer, „bis erledigt“ mit optionalem Cap, „bis Tippen“),
- einen **Inhalt** (Übung(en) mit Variablen, Anzeige-Text),
- optional **Wiederholung** (Runden, steigende Reps wie bei Death By/Ladder).

Damit lassen sich alle Formate aus [03](03-domaene-crossfit.md) abbilden, auch Kombinationen (z. B. Kraftteil mit Pausen-Timer → 3 min Pause → AMRAP 12 → Cash-out). [Annahme – technische Ausgestaltung folgt in Phase 2]

## Timer-Katalog [E-012]

Tobi braucht **alle gängigen CrossFit-Timer-Formate**, jeweils mit **Time Cap** und **gebräuchlichen Vorschlägen** (Presets). Tabata und Intervalle sind in den Einstellungen fast gleich, haben aber unterschiedliche Vorschläge (Tabata = kurze Intervalle).

**Zählrichtung:** In jedem Timer frei umschaltbar (hochzählen ab 0 oder runterzählen von der festgelegten Zeit). Der Standard folgt der CrossFit-Konvention [E-014]:
- **For Time / RFT / Chipper:** zählt **hoch** ab 0:00, endet bei Fertig oder beim Time Cap. (Runterzählen vom Cap optional.)
- **AMRAP:** zählt **runter** von der AMRAP-Zeit (sie ist zugleich das Cap). (Hochzählen optional.)

| Timer | Einstellungen | Time Cap | Vorschläge (Presets) [Annahme] |
|---|---|---|---|
| **For Time** (inkl. RFT, Chipper) | Runden (optional), Cap | ja, Pflichtfeld mit Vorschlag | Cap 5 · 8 · 10 · 12 · 15 · 20 · 25 · 30 min |
| **AMRAP** | Dauer | = Dauer | 5 · 7 · 10 · 12 · 15 · 20 min |
| **EMOM / E2MOM / E3MOM / EXMOM** | Intervall (1/2/3/x min), Runden, optional A/B-Wechsel oder mehrere Stationen | = Intervall × Runden | EMOM 10 · 12 · 16 · 20 · 30 · E2MOM 10 Runden (20 min) · E3MOM 5–8 Runden · EMOM A/B 16 |
| **Every X for Y** (EXOY) | Intervall, Runden, Cap je Runde | ja, je Runde | alle 3:00 × 5 · alle 4:00 × 5 · alle 5:00 × 4 |
| **Tabata** | Arbeit, Pause, Runden, Blöcke, Pause zwischen Blöcken | = Summe | 20/10 × 8 (klassisch, 4 min) · 2–4 Blöcke mit 1:00 Pause · 20/10 × 10 · 15/15 × 8 |
| **Intervalle** | wie Tabata, plus Stationen | = Summe | 30/30 · 40/20 · 45/15 · 60/60 · 2:00/1:00 · 3:00/1:00 × 5 · 5 Stationen × 3 Runden 40/20 |
| **Death By** | Startwiederholungen, Steigerung je Minute, Intervall | bis nicht mehr geschafft oder Cap | Start 1, +1 je Minute · Start 2, +2 · Cap 15/20 min |
| **Ladder** | Wiederholungsfolge (auf-/absteigend), Wertung For Time oder AMRAP | ja | 21-15-9 · 10-9-…-1 · 1-2-3-… (AMRAP) · 50-40-30-20-10 |
| **Pause / Rest** | Dauer | – | 1:00 · 1:30 · 2:00 · 3:00 · 5:00 |
| **Eigene Sequenz** | beliebige Segmente aneinanderreihen (z. B. „AMRAP 12 + Tabata“, Buy-in/Cash-out) | je Segment | gespeicherte eigene Vorlagen |

Für alle Timer:
- **Vorlauf-Countdown** (Standard 10 s, einstellbar), Signale in den letzten 3 s.
- **Warm-up und Cool-down als eigene Segmente**, damit die **Brutto-Zeit** direkt aus dem Workout entsteht (Netto- und Bruttozeiten legt man im Workout fest) [E-011].
- Pausieren/Fortsetzen, Zeitkorrektur, Runden-/Splits per Tippen.
- Kombinierte Abschnitte und Partner-Modus bleiben „Soll“ bzw. „Kann“.

## Geräte im Training [E-016]

Die App läuft beim Training auf **einem Smartphone** oder auf **einem Desktop-PC/Laptop mit großem Bildschirm**. Daraus folgen zwei Layouts:

- **Smartphone:** Hochformat, ein Blick = eine Information; Bedienung per großem Tipp-Bereich.
- **Großer Bildschirm:** Querformat, aus 3–5 m lesbar; Zeit, aktuelle Übung, nächste Übung, Runde und Herzfrequenz gleichzeitig sichtbar. Bedienung per Leertaste/Tastatur oder Maus (Hände voller Magnesia: eine große Taste reicht für „Runde fertig“).

## Herzfrequenz per Pulsgurt [E-015]

- **Nur die Android-App** verbindet sich per **Bluetooth** mit einem Pulsgurt (Standard-Herzfrequenzprofil); die Web-App am PC hat keinen Gurt – dort liefert die Uhr die HF (E-024). Tobis Gurte: Garmin HRM-Pro Plus (hauptsächlich; Uhr per ANT+, App per Bluetooth) und Polar H10 [E-020].
- Live-Anzeige der Herzfrequenz (Zahl + Zone), Speicherung als Verlauf über das ganze Workout, mit Zuordnung zu Segmenten/Runden.
- Die HF ist Teil der hochgeladenen Aktivität (siehe „Nach dem Workout“).
- Technische Hürde: Bluetooth im Browser funktioniert nicht überall, siehe [09](09-technik-optionen.md#pulsgurt-und-plattform-e-015-e-016).

## Anzeige während des Workouts

Priorität von oben nach unten (Lesbarkeit aus 2–3 m, auf großem Bildschirm 3–5 m):

1. **Zeit** (verbleibend oder gelaufen) – sehr groß.
2. **Aktuelle Übung** mit Wiederholungen, Last und **Ziel-RPE**, z. B. „15 Wall Balls · 9 kg · 3 m · @7“ [E-017].
3. **Runde x / y** bzw. Intervall x / y.
4. **Nächste Übung** (kleiner).
5. Standard/Scaling-Hinweis auf Wunsch einblendbar.
6. Fortschrittsbalken für Segment und gesamtes Workout.
7. **Herzfrequenz** (falls Pulsgurt verbunden) mit Zonenfarbe.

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

Schema – von Tobi für die Anzeige bestätigt, Zone wird mit aufgeführt [E-011]:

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

- Die Zone ist im Eintrag **nur Anzeige**. Eine zonenbasierte Planung der MCs in der App ist schwieriger und hat vorerst **keinen Vorrang** [E-011].
- Mit **Dauer** und Zone zählt der Eintrag in Intervals.icu in die Wochenplanung, passend zu den ATP-Wochenzielen (MetCon dort nur einmal anlegen, siehe ATP 3.6).
- Technisch können geplante Workouts über die Intervals.icu-API (Events) angelegt werden; Details klären wir in Phase 2 [Annahme].
- Der Builder bleibt die Quelle: Änderungen am Workout macht man in der App, der Kalendereintrag wird aktualisiert. Änderungen direkt in Intervals.icu fließen **nicht** zurück [Annahme, F-37].

## Nach dem Workout

- **Rückschreiben an Intervals.icu [E-011]:** Nach dem Workout schreibt die App die notwendigen Variablen zurück: Brutto-Dauer (ergibt sich aus dem Workout), Session-RPE, Session-Load (RPE × Minuten), Ergebnis (Zeit bzw. Runden + Wdh), Rx/Scaled, Notiz. Welche Intervals-Felder genau genutzt werden, klären wir in Phase 2.
- **Upload der Aktivität [E-015]:** Ob die App eine eigene Aktivität (mit HF-Verlauf vom Pulsgurt und Runden/Segmenten als Abschnitte) hochlädt, legt man **in den Einstellungen** (Standard) fest und kann es **nach jedem Workout** noch ändern. Technisch naheliegend ist eine FIT-Datei mit Laps je Segment [Annahme].
- **Doppelte Aktivitäten vermeiden [E-020]:** Hat zusätzlich die Uhr aufgezeichnet, hängt die App ihre Daten (Ergebnis, Runden/Segmente, RPE, ggf. HF) an die Uhr-Aktivität in Intervals.icu an, statt eine zweite hochzuladen.
- Das Ergebnis füllt das Belastungsprotokoll (Soll/Ist) und den MC-Kalender [E-010, siehe [11](11-belastung-und-kalender.md)].
- Ergebnis automatisch vorbelegt (Zeit, Runden + Reps aus den Tipps), korrigierbar.
- Rx / Scaled / eigene Anpassung festhalten.
- **Ist-RPE je Übung** (ein Wert je Übung, optional je Runde [F-48]) und Session-RPE nach der ATP-Skala (@5–@10 in 0,5er-Schritten, RIR = 10 − RPE) [E-017], optional „unbroken / mit Pausen“, Notiz, ggf. Gefühl („zu leicht / passend / zu schwer“) – Grundlage für das Lernen des Generators.

## Kritik und offene Punkte

- **Zeitgenauigkeit:** Timer dürfen nicht driften und müssen weiterlaufen, wenn das Gerät kurz gesperrt wird oder die App in den Hintergrund geht. Das ist je nach Plattform unterschiedlich schwer (besonders im Web auf iOS) – relevant für die Technikwahl [09].
- **Tippen pro Runde** liefert wertvolle Daten, ist aber eine Zusatzaufgabe mitten im Workout. Muss optional bleiben.
- **Großer Bildschirm** ist jetzt Pflicht (E-016). Steuerung des PC-Timers vom Handy aus wäre eine spätere Erweiterung.
