# 03 – Domäne CrossFit

_Status: gültig als fachlicher Hintergrund: Begriffe, Formate und Trainingslogik, nach denen Inhalte der App geprüft werden. Wie die App sie umsetzt, steht in der [Spezifikation](../spezifikation/README.md). **Wo der ATP eigene Begriffe festlegt, gelten diese** [E-004]; siehe [ATP-Kontext](../referenzen/atp-kontext.md) Abschnitte 4.8 und 9. **[später]** = beschlossen, noch nicht gebaut ([Liste](17-mvp.md#beschlossen-aber-noch-nicht-gebaut-stufe-2))._

## Methodischer Kern

CrossFit beschreibt sich in den offiziellen Lehrmaterialien als **„ständig variierte, funktionelle Bewegungen, ausgeführt mit hoher Intensität“**. Für die App heißt das:

- **Variation** ist ein Ziel, aber kein Zufall: Tobi steuert sie über Bewegungsmuster, Dauer, Gewicht und Format. Die Wochenziele je Muster und die Vorschläge [E-218] zeigen, was fehlt.
- **Funktionelle Bewegungen:** mehrgelenkig, natürliche Bewegungsmuster.
- **Intensität** ist relativ zur Person. Deshalb rechnet die App mit eigenen Arbeitsgewichten und Ziel-RPE statt mit Rx-Gewichten für alle.
- Reihenfolge beim Coaching: **Mechanik → Konsistenz → Intensität**. Die App stellt Intensität nie über saubere Technik; der dauerhafte Hinweis je Übung steht deshalb im Timer.

## Die drei Modalitäten

| Kürzel | Modalität | Beispiele |
|---|---|---|
| **M** | Monostructural (Ausdauer, zyklisch) | Run, Row, Airbike, BikeErg, SkiErg, Double und Single Unders, Schwimmen |
| **G** | Gymnastics (Körpergewicht) | Air Squat, Push-up, Pull-up, Toes-to-Bar, Handstand Push-up, Muscle-up, Rope Climb, Pistol, Box Jump, Burpee, Sit-up, Handstand Walk |
| **W** | Weightlifting (Gewicht von außen) | Deadlift, Squat-Varianten, Press, Push Press, Jerk, Clean, Snatch, Thruster, KB Swing, Wall Ball, Sandbag, Farmer Carry |

Klassische Strukturen: **Single** (eine Übung), **Couplet** (2), **Triplet** (3), **Chipper** (viele, meist einmal durch). In der App ordnet man nicht nach Modalität, sondern nach [Bewegungsmuster](13-bewegungsmuster.md), Equipment-Tag und Kategorie (Hybrid, Ausdauer, Power, Strength, Bodyweight) [E-244, E-318].

## Zeitdomänen und Energiesysteme

Hintergrund, um ein Workout einzuordnen. Der ATP plant MetCon in **Zonen** (Z3+4 oder Z5, Minuten mit Pausen); die App nutzt die Minuten, nicht die Zone [E-011]. In der Bibliothek lässt sich nach Dauer filtern [E-244].

| Zeitdomäne [Annahme zur Abgrenzung] | Typisch | Vor allem beteiligt | Übliche Gewichte |
|---|---|---|---|
| Sehr kurz (< 2 min) | Sprints, Max-Effort | Phosphagen, glykolytisch | schwer, wenige Wdh |
| Kurz (2–7 min) | Couplets, schnelle Triplets (Fran) | glykolytisch | moderat bis schwer |
| Mittel (8–15 min) | AMRAPs, Runden auf Zeit | gemischt | moderat |
| Lang (16–30 min) | Chipper, lange AMRAPs (Cindy) | oxidativ | leicht bis moderat |
| Sehr lang (> 30 min) | Heroes (Murph), Ausdauer | oxidativ | leicht, viel Volumen |

## Bewegungsmuster und ATP-Kürzel

- **Bewegungsmuster der App:** Squat, Lunge, Hinge, Push, Pull, Core, Carry, Gait, Jump [E-021]; Bedeutung, Beispiele und Zählregeln in [13](13-bewegungsmuster.md).
- **Der ATP** gruppiert MetCon in Knee, Hinge, Push, Pull, Core und Jump. Tobi trägt die Wochenziele von Hand in den Mustern der App ein [E-088, E-119].
- **Kraftmuster im ATP** (S/H: SQ, DL, BP, OHP, UBP, VPU, HPU, SL, CAR · P: PH, PP, PJ, ROT, WL) gehören zum Krafttraining in Liftosaur und kommen in der App nicht vor [E-009].
- **CT-Regionen** (Sehnen und Bänder: ACH, TIB, PAT, PHT, ADD, LBK, SHO, ELB) helfen beim Denken über einseitige Belastung: Griff (ELB), Schulter und Überkopf (SHO), unterer Rücken (LBK), Sprünge und Laufen (ACH, TIB, PAT). Eine Auswertung danach gibt es noch nicht **[später]**.

## Workout-Formate

Die Formate entsprechen `tbl_MCFormat` im ATP. **Die Zone hängt von Tempo und Pausen ab, nicht vom Format allein.** Ein Workout besteht in der App aus **Modulen mit je einem Timer** ([15](15-workout-editor-und-bibliothek.md#module), [06](06-workout-begleitung.md)); so entstehen alle Formate aus wenigen Bausteinen.

| Format | Beschreibung | Ergebnis | In der App |
|---|---|---|---|
| **For Time** | feste Arbeit so schnell wie möglich, meist mit Time Cap | Zeit, oder was beim Cap geschafft ist | For Time, Cap einstellbar |
| **RFT** (Rounds for Time) | mehrere Runden auf Zeit | Zeit | For Time mit Runden |
| **AMRAP** | so viele Runden wie möglich in fester Zeit | Runden + Wdh | AMRAP, auch in der Restzeit eines Caps |
| **EMOM / E2MOM / EXMOM** | alle X Minuten eine ganze Runde [E-039] oder reihum eine Übung [E-255], der Rest ist Pause | geschaffte Runden | EMOM / EXMOM |
| **Every X for Y** | dasselbe, nach Anzahl der Durchgänge | Zeiten je Runde | EMOM / EXMOM |
| **Tabata** | 8 × 20 s Arbeit, 10 s Pause | Wdh | Intervalle 20/10 |
| **Intervalle, Stationen** | Arbeit und Pause frei, z. B. 5 × (3 min / 1 min) oder 3 Runden × 5 Stationen, 40/20 s | je Intervall | Intervalle |
| **Schema, Ladder** | Mengen je Runde: 21-15-9, 1-2-3-… | Zeit oder erreichte Stufe | Schema je Modul [E-102] |
| **Chipper** | viele Übungen, einmal von oben nach unten | Zeit | For Time, eine Runde |
| **Death By** | Minute 1: 1 Wdh, Minute 2: 2 Wdh … bis es nicht mehr geht | letzte volle Minute | EMOM mit Schema, Vorlage „Death By“ [E-255]; von Hand beenden |
| **Einschub „alle X min“** | feste Übung, während der Hauptteil weiterläuft (AMRAP 20, alle 4 min 10 Burpees) [E-042, E-264] | Hauptteil wie gewohnt | ✓ |
| **Buy-in, Buy-out** | feste Arbeit davor und danach; bei AMRAP außerhalb der AMRAP-Zeit, wird ganz gemacht [E-040] | Zeit | eigenes Modul mit der Rolle Buy-in oder Buy-out |
| **Max Effort, Kraft** | z. B. 5×5 Back Squat, 1RM finden | Gewicht | nicht in der App, sondern in Liftosaur [E-009] |
| **Partner, Team** | „you go, I go“, geteilte Wdh | Zeit, Runden | nicht vorgesehen |

„RFT 20 min“ meint meist ein Zeitlimit, also For Time mit Cap 20:00. Ist die Zeit fest und die Zahl der Runden offen, ist es ein AMRAP.

## Variablen einer Übung

| Variable | In der App |
|---|---|
| **Menge** | Wdh, Sekunden, Kalorien, Meter, Max; Höhen (Box 24″, Wall-Ball-Ziel 10′) stehen in der Notiz |
| **Gewicht** | Arbeitsgewicht Heavy, Moderate, Light, Volume oder nach Ziel-RPE aus dem 1RM [E-084, E-211]; immer auf vorhandenes Equipment gerundet [E-168] |
| **Seiten** | nacheinander, abwechselnd, Seite je Runde |
| **Tempo** | Zeit je Wdh, nur um die Dauer zu schätzen; Vorgaben wie „30X1“ gehören ins Krafttraining |
| **Scaling** | echtes Gewicht und echte Wdh nach dem Workout [E-205, E-213]; feste Varianten Scaled / Rx / Rx+ **[später]** |
| **Standard** | Bewegungsstandard („Brust zur Stange“) als dauerhafter Hinweis im Steckbrief [E-049] |

## Anstrengung messen

- **RPE** (1–10) und **RIR** (Wdh in Reserve, RIR = 10 − RPE): Ziel-RPE je Übung vor dem Workout, RPE je Übung und gesamt danach. Rechenregeln in [11](11-belastung-und-kalender.md).
- **Belastung** eines Workouts = Gesamt-RPE × Brutto-Minuten (Session-RPE nach Foster) [E-208]; Warm-up und Cool-down gehen mit ihrer eigenen RPE ein [E-280].
- **Pace** (Rudern 2:00/500 m) steht als Tempo im Steckbrief. Puls kommt über die Uhr in Intervals.icu [E-026] **[später]**.

## Benchmarks

„The Girls“ und Hero-WODs sind öffentlich bekannte Tests. Sie liegen im Startbestand der Bibliothek, mit Verlauf und bestem Ergebnis; Open-Workouts bewusst nicht [E-118]. Außerdem sind sie Testfälle für Schätzung, Text-Import und Timer [E-036, [Beispiel-Workouts](../referenzen/beispiel-workouts.md)].

## Glossar

Die Wörter der Oberfläche stehen mit ihrer Bedeutung in den [Begriffen](../spezifikation/begriffe.md). Hier die Fachbegriffe drumherum:

| Begriff | Bedeutung |
|---|---|
| WOD | Workout of the Day |
| MetCon (MC) | Metabolic Conditioning, der intensive Konditionsteil |
| Rx | „As prescribed“, genau wie vorgeschrieben |
| Scaled | angepasste Fassung (Gewicht, Wdh, Bewegung) |
| Time Cap | Zeitlimit eines For-Time-Workouts |
| Unbroken | ohne Absetzen |
| 1RM, e1RM | Maximalgewicht für eine Wiederholung; e1RM ist daraus geschätzt |
| RPE, RIR | Belastungsempfinden, Wiederholungen in Reserve |
| Stimulus | beabsichtigte Wirkung eines Workouts |
| Deload | Entlastungswoche mit weniger Volumen |
| **Workout** (App) | gespeichertes, selbst gebautes MetCon in der Bibliothek [E-053, E-064] |
| **Modul** (App) | Baustein eines Workouts mit Titel, Rolle, eigenem Timer, Runden und Übungen; Tobi sagt auch „Block“ [E-053, E-062] |
| **Segment** (nur im Code) | einzelner Schritt des Timers, z. B. ein Tabata-Intervall |
| **Durchführung** (App: Verlauf, gemachtes Workout) | ein Workout an einem Tag, als Kopie mit Ergebnis und Bewertung [E-061] |
