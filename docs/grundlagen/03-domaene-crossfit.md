# 03 – Domäne CrossFit

_Status: Entwurf v0.2 – fachliche Grundlage für Generator und Begleitung. **Wo der ATP eigene Begriffe festlegt, gelten diese** [E-004]; siehe [ATP-Kontext](../referenzen/atp-kontext.md) Abschnitte 4.8 und 9._

## Methodischer Kern

CrossFit wird in den offiziellen Lehrmaterialien beschrieben als **„ständig variierte, funktionelle Bewegungen, ausgeführt mit hoher Intensität“**. Für die App heißt das:

- **Variation** ist ein Ziel, aber keine Zufälligkeit: Variiert werden Modalitäten, Zeitdomänen, Lasten, Bewegungsmuster und Formate.
- **Funktionelle Bewegungen**: mehrgelenkig, von der Körpermitte nach außen, natürliche Bewegungsmuster.
- **Intensität** ist relativ zur Person (Leistung = Arbeit / Zeit), daher Scaling.
- Reihenfolge der Prioritäten beim Coaching: **Mechanik → Konsistenz → Intensität**. Die App darf Intensität nie über saubere Technik stellen.

## Die drei Modalitäten

| Kürzel | Modalität | Beispiele |
|---|---|---|
| **M** | Monostructural (Ausdauer, zyklisch) | Run, Row, Bike (Assault/Echo/BikeErg), SkiErg, Double/Single Unders, Schwimmen |
| **G** | Gymnastics (Körpergewicht) | Air Squat, Push-up, Pull-up, Toes-to-Bar, Handstand Push-up, Muscle-up, Rope Climb, Pistol, Box Jump, Burpee, Sit-up, Handstand Walk |
| **W** | Weightlifting (externe Last) | Deadlift, Back/Front/Overhead Squat, Press/Push Press/Jerk, Clean, Snatch, Thruster, Kettlebell Swing, Wall Ball, Dumbbell-Übungen, Sandbag, Farmers Carry |

Klassische Strukturen: **Single** (eine Modalität), **Couplet** (2 Übungen), **Triplet** (3), **Chipper** (viele Übungen, meist einmal durch).

## Zeitdomänen und Energiesysteme

Im ATP wird MetCon in **Zonen** geplant (Z3+4 oder Z5, Minuten inkl. Pausen), nicht in Zeitdomänen. Die Tabelle dient als Brücke zwischen CrossFit-Sprache und ATP-Zonen:

| Zeitdomäne [Annahme zur Abgrenzung] | Typisch | Dominantes Energiesystem | Typische Lasten/Reps |
|---|---|---|---|
| Sehr kurz (< 2 min) | Sprints, Max-Effort, „Fran“-ähnlich bei Spitzenleuten | Phosphagen / glykolytisch | Hohe Intensität, wenige Reps |
| Kurz (2–7 min) | Couplets, schnelle Triplets | Glykolytisch | Moderat-schwer |
| Mittel (8–15 min) | AMRAPs, RFT | Gemischt glykolytisch/oxidativ | Moderat |
| Lang (16–30 min) | Chipper, lange AMRAPs | Oxidativ | Leicht-moderat |
| Sehr lang (> 30 min) | Hero-WODs, Ausdauer | Oxidativ | Leicht, hohes Volumen |

Die App soll die Verteilung der Zeitdomänen über die Woche/den Block steuern bzw. nach ATP-Vorgabe ausrichten.

## Bewegungsmuster (für Balance und Verletzungsschutz)

- Kniedominant: Squat-Varianten, Lunges, Wall Balls, Thruster (teilweise)
- Hüftdominant: Deadlift, Kettlebell Swing, Clean/Snatch-Zug, Good Morning
- Drücken vertikal: Press, Push Press, Jerk, HSPU
- Drücken horizontal: Push-up, Bench Press, Dips (Mischform)
- Ziehen vertikal: Pull-up, Chest-to-Bar, Rope Climb, Muscle-up
- Ziehen horizontal: Ring Row, Bent-over Row
- Rumpf/Midline: Toes-to-Bar, Sit-up, GHD, L-Sit, Plank, Hollow
- Einbeinig/unilateral: Pistols, Lunges, Step-ups, Single-Arm-DB
- Tragen/Halten: Farmers Carry, Sandbag Carry, Overhead Walk
- Zyklisch: Laufen, Rudern, Bike, Ski, Seilspringen
- Olympisch/komplex: Clean, Snatch, Jerk und Varianten

### Verbindliche Begriffe aus dem ATP [E-004]

Für die Planung gelten die Kürzel des ATP:

- **MetCon-Bewegungsmuster (App, E-021 – ersetzt die ATP-MC-Gruppen):** Carry, Core (inkl. Rotation), Gait, Hinge, Pull (H/V), Push (H/V), Lunge, Squat, Jump. Details: [13 Bewegungsmuster](13-bewegungsmuster.md). Die ATP-Gruppen (Knee, Hinge, Push, Pull, Core, Jump) werden über eine Zuordnungstabelle weiter gelesen, bis der ATP angepasst ist.
- **Kraftmuster S/H:** SQ, DL, BP, OHP, UBP, VPU, HPU, SL, CAR · **P-Muster:** PH, PP, PJ, ROT, WL.
- **CT-Regionen** (Sehnen/Bänder) als Ermüdungs- und Schutzachsen: ACH, TIB, PAT, PHT, ADD, LBK, SHO, ELB.

Die obige Liste der Bewegungsmuster dient nur der Erklärung; in der Bewegungsbibliothek bekommt jede Übung die MC-Muster (E-021) und CT-Regionen; Muskelgruppen gibt es nicht (E-048).

Zusätzliche Ermüdungsachsen für den Generator, abgebildet über CT-Regionen [Annahme]: **Griff** (ELB), **Schulter/Overhead** (SHO), **unterer Rücken** (LBK), **Impact/Achillessehne** (ACH, TIB, PAT – Springen, Laufen, Double Unders).

## Workout-Formate

Die Formate entsprechen `tbl_MCFormat` im ATP (dort mit typischer Dauer und Zonen-Richtwert: z. B. AMRAP 5–20 min, kurz hart Z5, lang Z3+4; EMOM 10–30 min, meist Z3+4; Chipper 15–40 min, meist Z3+4; Tabata 4 min/Block, Z5). **Die Zone hängt von Tempo und Pausen ab, nicht vom Format allein.** „RFT 20 min“ mit fester Zeit ist eigentlich ein AMRAP.

| Format | Beschreibung | Ergebnis | Timer-Typ |
|---|---|---|---|
| **For Time** | Festgelegte Arbeit so schnell wie möglich, meist mit Time Cap | Zeit (oder Reps beim Cap) | Hochzählend + Cap |
| **RFT** (Rounds for Time) | x Runden einer Sequenz auf Zeit | Zeit | Hochzählend + Rundenzähler |
| **AMRAP** | So viele Runden/Reps wie möglich in fester Zeit | Runden + Reps | Countdown + Rundenzähler |
| **EMOM / E2MOM / EXMOM** | Jede (x.) Minute eine Aufgabe bzw. eine ganze Runde mehrerer Übungen [E-039], Rest des Fensters Pause | Erfüllt ja/nein, ggf. Last | Intervall je Minute |
| **Tabata** | 8 × (20 s Arbeit / 10 s Pause) | Niedrigste Rundenzahl oder Summe | Intervall |
| **Intervalle** | Arbeit/Pause frei definiert, z. B. 5 × (3 min Arbeit / 1 min Pause) | Je Intervall | Intervall-Sequenz |
| **Death By** | Minute 1: 1 Rep, Minute 2: 2 Reps … bis man es nicht mehr schafft | Letzte vollständige Minute | Minuten-Intervall, steigend |
| **Ladder** | Steigende oder fallende Reps/Lasten (z. B. 21-15-9, 1-2-3-…) | Zeit oder erreichte Stufe | Hochzählend/AMRAP |
| **Chipper** | Viele Übungen, meist einmal von oben nach unten | Zeit | Hochzählend + Cap |
| **Every X for Y (EXOY)** | Alle X Minuten eine Runde, Y Durchgänge | Zeiten je Runde | Intervall |
| **Intervall (Stationen)** | Feste Arbeits-/Pausenzeit an Stationen, z. B. 3 Runden × 5 Stationen, 40/20 s | Wdh je Station | Intervall-Sequenz |
| **Max Effort / Kraft** | z. B. 5×5 Back Squat, 1RM finden | Last | Pausen-Timer zwischen Sätzen |
| **Partner/Team** | „You go, I go“, geteilte Reps, Synchron | Zeit/Runden | wie oben |
| **Einschub („alle X min“)** | Feste Übung mit festen Wdh alle X Minuten, während der Hauptteil weiterläuft (z. B. AMRAP 20, alle 4 min 10 Burpees) [E-042] | Hauptteil wie gewohnt; Zahl der Einschübe | Zusatz-Takt über einem Segment |
| **Buy-in / Cash-out** | Feste Arbeit vor bzw. nach dem Hauptteil; bei AMRAP außerhalb der AMRAP-Zeit, wird vollständig durchlaufen [E-040] | – | eigenes Segment davor/danach |

Typischer Aufbau einer Einheit: **Warm-up → Skill/Technik → Kraft → Metcon → Cool-down/Mobility**. [F-09: Welche Teile soll die App generieren?]

## Variablen einer Übung im WOD

- **Menge:** Wiederholungen, Distanz (m), Kalorien, Zeit (s), Höhe (z. B. Box 24″/20″, Wall-Ball-Ziel 10′/9′).
- **Last:** absolut (kg), relativ (% 1RM, % Körpergewicht), RPE/RIR-gesteuert, geschlechts-/stufenspezifische Standards (z. B. 43/30 kg).
- **Standard:** Bewegungsstandard (z. B. „Brust zur Stange“, „Hüfte unter Kniefalte“).
- **Tempo** (z. B. 30X1) bei Kraftteilen.
- **Scaling-Stufen:** Rx, Scaled, Foundations (Einsteiger) – Scaling über Last, Wiederholungen, Bewegungsvariante (Ring Row statt Pull-up) oder Zeit.
- **Equipment:** benötigte Geräte inkl. Anzahl (z. B. 2 Dumbbells).

## Intensität messen und steuern

- **% 1RM** für Kraftteile.
- **RPE** (Rate of Perceived Exertion, 1–10) und **RIR** (Reps in Reserve) für Selbststeuerung.
- **Pace** (z. B. Rudern 2:00/500 m) und **Herzfrequenzzonen** für Ausdauer.
- **Stimulus-Beschreibung** („schnell und ohne Pausen“, „gleichmäßig, Unterhaltung möglich“) – in CrossFit-Programmierung gängig und für die App ein wichtiges Ausgabefeld.

## Benchmarks

- **Benchmark-WODs** („The Girls“, „Hero WODs“, Open-Workouts) dienen als Leistungstests. Sie sind öffentlich bekannt und eignen sich als Vorlagen und Referenz für die Dosierung.
- **Kraftwerte:** 1RM/3RM/5RM der Grundübungen.
- **Gymnastik-Maxima:** z. B. max. Pull-ups unbroken.
- Benchmarks und Hero-WODs sind Maßstab für den Generator [E-036, [Beispiel-Workouts](../referenzen/beispiel-workouts.md)]. Ob sie auch als wählbare Vorlagen in die App kommen, ist noch offen [F-14].

## Glossar (Auszug, wird erweitert)

| Begriff | Bedeutung |
|---|---|
| WOD | Workout of the Day |
| Metcon | Metabolic Conditioning – der intensive Konditionsteil |
| Rx | „As prescribed“ – wie vorgeschrieben ausgeführt |
| Scaled | Angepasste Version (Last, Reps, Bewegung) |
| Time Cap | Zeitlimit eines For-Time-Workouts |
| Unbroken | Ohne Absetzen/Pause |
| 1RM | Maximallast für eine Wiederholung |
| RPE / RIR | Belastungsempfinden / Wiederholungen in Reserve |
| GPP | General Physical Preparedness – allgemeine Fitness |
| Stimulus | Beabsichtigte Wirkung/Gefühl eines Workouts |
| Deload | Entlastungswoche mit reduziertem Volumen/Intensität |
| **Workout** (App) | Gespeichertes, selbst gebautes MetCon in der Workout-Bibliothek; intern auch „Vorlage“ genannt (E-053, E-064) |
| **Modul** (App) | Baustein eines Workouts mit Titel, Rolle, eigenem Timer, Runden, Wertung und Übungen; Tobi sagt auch „Block“ (E-053, E-062) |
| **Segment** (App, intern) | Einzelner Timer-Schritt innerhalb eines Moduls (z. B. ein Tabata-Intervall); erscheint nicht in der Oberfläche |
| **Durchführung** (App) | Ein absolviertes Workout an einem Tag, als Kopie des gespeicherten Workouts, mit Ergebnis und Bewertung (E-061) |
| **Meine Übungen** (App) | Tobis Auswahl aus der großen Bibliothek, passend zu seinem Equipment (E-058) |
| **Filterprofil** (App) | Gespeicherte Kombination von Filtern, z. B. „30 min, Hinge + Push, zu Hause“ (E-064) |
