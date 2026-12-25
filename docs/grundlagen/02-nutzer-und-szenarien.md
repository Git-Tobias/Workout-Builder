# 02 – Nutzer und Nutzungsszenarien

_Status: Entwurf v0.2 – Persona jetzt auf Basis des ATP-Kontexts; Zielgruppe über Tobi hinaus noch offen [F-01]._

## Mögliche Nutzergruppen

| Gruppe | Bedürfnis | Konsequenz für die App |
|---|---|---|
| **A – Tobi selbst** (Athlet:in mit eigenem ATP) | Tägliche Umsetzung des Plans, Timer im Training | Einzelnutzer, lokale Daten genügen, Fokus auf Qualität |
| B – Coach für einzelne Athleten | Individuelle WODs für mehrere Personen, Plan je Athlet | Mehrere Profile, Teilen/Export, ggf. Konten |
| C – Box / Kursbetrieb | Ein WOD für die ganze Gruppe mit Scaling-Stufen, Anzeige auf großem Bildschirm | Gruppen-Scaling, TV-Modus, Mehrgeräte |
| D – Öffentliche Nutzer (App-Store) | Selbstständig trainieren ohne Coach | Onboarding, Sicherheitshinweise, Rechtliches, Support |

**[Annahme]** Start mit Gruppe A, Datenmodell aber so, dass B und C später möglich sind (Profile, Scaling-Stufen, Anzeige auf großem Display).

## Persona (Entwurf, bitte korrigieren)

**Tobi, fortgeschrittener Hybridathlet** (Details nur in den Projektdateien, nicht im öffentlichen Repo)
- Ziel „maximale Fitness“: Ausdauer (Run, Ruck, Ride, Swim, Row, AirBike) und Kraft/Muskelaufbau gleichzeitig, mit Blick auf Gesundheit und Langlebigkeit; Wettkämpfe noch offen.
- 10–14 h pro Woche, Doppeleinheiten morgens/abends möglich; aktuell ca. 60–70 % Ausdauer, 30–40 % Kraft.
- Plant mit eigenem ATP in Excel; setzt Ausdauer in Intervals.icu und Kraft in Liftosaur um.
- Trainiert im Fitnessstudio (Langhantel, Kettlebells, Rudergerät), Schwimmbad, zu Hause auf dem Smarttrainer; Sportuhr und Brustgurt. Die genaue Ausstattung trägt Tobi in der App ein, modelliert wie in Liftosaur [E-035].
- Arbeitet evidenzbasiert (Evidenzstufen, Quellen) und legt Wert auf saubere Begriffe.
- Gerät im Training noch offen [F-17].

## Kernszenarien

### S1 – Workout bauen [E-053, E-056]
1. Neues Workout (leer, aus einem Filterprofil oder als Kopie eines gespeicherten Workouts).
2. Module von oben nach unten anlegen (z. B. Buy-in, AMRAP, Buy-out), je Modul Timer und Runden.
3. Übungen aus der Bibliothek nach Filtern hineinziehen oder antippen; Dosierung, Last, Ziel-RPE anpassen.
4. Gesamtbilanz prüfen (Dauer, Muster, Session-Load, Ausstattung) → speichern.

### S2 – „Was passt heute?“ [E-063]
1. Ort und verfügbare Zeit wählen (Filterprofile folgen).
2. Die App schlägt vorhandene Workouts vor, die am besten in die Woche passen, mit Grund (E-218).
3. Workout wählen, für heute anpassen (Kopie, E-061), starten oder einplanen.

_Frühere Szenarien „Vorschlag aus dem ATP“ und „Gib mir ein WOD“ ruhen mit dem Generator (E-053)._

### S3 – Workout durchführen
1. Vorschau: Ablauf, Übungen, Gewichte, Standards, Scaling.
2. Countdown 10 s → Start.
3. Während des Workouts: große Anzeige von Zeit, Runde, aktueller und nächster Übung; Tippen für „Runde fertig“; Audio-Signale.
4. Ende: Ergebnis je Modul (Zeit, Runden+Reps, Last), Rx/Scaled, RPE, Notiz, Bewertung (E-059).
5. Optional: Änderungen in das gespeicherte Workout übernehmen oder eine Kopie als neue Variante speichern.

### S4 – Eigenes/fremdes WOD abspielen
WOD vom Whiteboard oder aus einer anderen Quelle eingeben (oder Vorlage wählen, z. B. Benchmark) → mit dem gleichen Begleiter durchführen.

### S5 – Rückblick
Verlauf ansehen: Was wurde trainiert, Verteilung der Modalitäten/Zeitdomänen, Fortschritt bei Benchmarks und Maximalkraft.

### S6 – Plan pflegen [F-08]
ATP importieren oder anlegen, Phasen/Blöcke/Wochen mit Schwerpunkten versehen.

## Kontext der Nutzung (wichtig für das Design)

- Hände sind verschwitzt, Magnesia, ggf. Handschuhe → große Tipp-Flächen, wenig Gesten.
- Gerät liegt 1–3 m entfernt auf dem Boden oder steht an der Wand → sehr große Schrift, hoher Kontrast.
- Laute Umgebung, Musik → Audio-Signale deutlich, optional Vibration.
- Schlechtes Netz in Boxen/Kellern → Offline-Fähigkeit.
