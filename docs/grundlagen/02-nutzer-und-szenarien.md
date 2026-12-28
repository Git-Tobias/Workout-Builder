# 02 – Nutzer und Nutzungsszenarien

_Status: gültig. Die App ist für Tobi, bleibt aber offen für andere [E-116]._

## Mögliche Nutzergruppen

| Gruppe | Bedürfnis | Konsequenz für die App |
|---|---|---|
| **A – Tobi selbst** (Athlet:in mit eigenem ATP) | Tägliche Umsetzung des Plans, Timer im Training | Einzelnutzer, lokale Daten genügen, Fokus auf Qualität |
| B – Coach für einzelne Athleten | Eigene Workouts für mehrere Personen, Plan je Athlet | Mehrere Profile, Teilen/Export, ggf. Konten |
| C – Box / Kursbetrieb | Ein Workout für die ganze Gruppe mit Scaling-Stufen, Anzeige auf großem Bildschirm | Scaling, TV-Modus, Mehrgeräte |
| D – Öffentliche Nutzer (App-Store) | Selbstständig trainieren ohne Coach | Onboarding, Sicherheitshinweise, Rechtliches, Support |

**Entschieden [E-116]:** Gebaut wird für Gruppe A, ohne Konten und Server. Wer die Seite öffnet, hat eine eigene, leere App auf dem eigenen Gerät. B bis D sind keine Ziele; nichts im Code setzt voraus, dass die Person Tobi ist.

## Persona

**Tobi, fortgeschrittener Hybridathlet** (Details nur in den Projektdateien, nicht im öffentlichen Repo)
- Ziel „maximale Fitness“: Ausdauer (Run, Ruck, Ride, Swim, Row, AirBike) und Kraft/Muskelaufbau gleichzeitig, mit Blick auf Gesundheit und Langlebigkeit.
- 10–14 h pro Woche, Doppeleinheiten morgens/abends möglich; aktuell ca. 60–70 % Ausdauer, 30–40 % Kraft.
- Plant mit eigenem ATP in Excel; setzt Ausdauer in Intervals.icu und Kraft in Liftosaur um.
- Trainiert im Fitnessstudio (Langhantel, Kettlebells, Rudergerät), Schwimmbad, zu Hause auf dem Smarttrainer; Sportuhr und Brustgurt. Orte und Gewichte trägt Tobi in der App ein [E-035, E-168].
- Arbeitet evidenzbasiert (Evidenzstufen, Quellen) und legt Wert auf saubere Begriffe.
- Trainiert mit dem Smartphone oder mit Laptop/PC und großem Bildschirm [E-016].

## Kernszenarien

### S1 – Workout bauen [E-053, E-056]
1. Neues Workout: leer, als Text eingefügt oder als Kopie eines vorhandenen [E-252].
2. Module von oben nach unten anlegen (z. B. Buy-in, AMRAP, Buy-out), je Modul Timer und Runden.
3. Übungen aus der Bibliothek suchen, filtern, antippen (am PC auch ziehen); Menge, Gewicht oder Ziel-RPE anpassen.
4. Gesamtbilanz prüfen (Dauer, Muster, Belastung, Equipment) → speichern.

### S2 – „Was passt heute?“ [E-063]
1. „Heute“ öffnen: Die App schlägt vorhandene Workouts vor, die am besten in die Woche passen, mit Grund (E-217, E-218). Trainingstage und Dauer stehen im Profil.
2. Workout ansehen und starten, einplanen oder nur für diesen Tag anpassen (Kopie, E-061, E-183).
3. Oder selbst suchen: Bibliothek mit Filtern nach Ort, Dauer, Timer, Muster und Kategorie (E-244).

_Frühere Szenarien „Vorschlag aus dem ATP“ und „Gib mir ein WOD“ ruhen mit dem Generator (E-053)._

### S3 – Workout durchführen
1. Briefing: Ablauf, Übungen, Gewichte, was bereitliegen muss. Passt die Form heute nicht, ein Tipp für leichter oder schwerer [E-298].
2. Vorlauf 10 s (einstellbar) → Start.
3. Während des Workouts: Zeit und Runde groß, die Übung im Fokus, die nächste klein; Tippen für „Runde fertig“; Klänge und Vibration.
4. Danach: Ergebnis je Modul (Zeit, Runden und Wdh), echtes Gewicht und echte Wdh je Übung statt Rx/Scaled (E-213), RPE, Sterne, Notiz (E-059).
5. Optional: Wdh, Gewicht, Tempo oder Runden für das nächste Mal ändern [E-288]; das Workout als Kopie weiterentwickeln.

### S4 – Fremdes Workout abspielen
Text aus dem Netz oder vom Whiteboard einfügen („Als Text“, E-140, E-246) oder ein Benchmark aus dem Startbestand wählen → mit demselben Begleiter durchführen.

### S5 – Rückblick
Kalender öffnen: Was wurde trainiert, Einheiten, Minuten und Belastung je Woche, Fortschritt je Bewegungsmuster, bestes Ergebnis je Workout, Verlauf je Übung.

### S6 – Woche planen [E-119]
Wochenziele aus dem ATP von Hand eintragen oder aus der Vorwoche kopieren, dann Workouts auf die Tage legen und sehen, welche Muster noch fehlen.

## Kontext der Nutzung (wichtig für das Design)

- Hände sind verschwitzt, Magnesia, ggf. Handschuhe → große Tippflächen, jede Geste hat auch eine Taste.
- Gerät liegt 1–3 m entfernt auf dem Boden oder steht an der Wand → sehr große Schrift, hoher Kontrast.
- Laute Umgebung, Musik → deutliche Klänge, dazu Vibration.
- Schlechtes Netz in Boxen/Kellern → Offline-Fähigkeit.
