# Beispiel-Workouts (Goldstandard für den Generator)

_Status: v0.1, 15.12.2026. Grundlage: E-036 (Tobi). Diese Workouts sind der **Maßstab**: Ein guter Generator erzeugt Workouts, die sich so anfühlen und so aufgebaut sind. Sie dienen auch als **Testfälle** (NFA-07)._

**Festgelegt [E-036]:** Als Beispiele gelten (1) Tobis eigene Workouts unten, (2) etablierte **Kettlebell-Komplexe**, (3) **CrossFit-Benchmarks** („The Girls“) und (4) **Hero-WODs**.

> Tobis echte Arbeitsgewichte stehen nur in den Projektdateien (`referenzen/beispiel-workouts-tobi.md`), nicht hier (E-007). Hier stehen Laststufen: **L** = leicht, **M** = mittel, **S** = schwer, **SS** = sehr schwer (bezogen auf Tobis KB-Satz).

## 1. Tobis Workouts

### T1 – E3MOM

In jedem 3-min-Fenster eine ganze Runde aller sechs Übungen, Rest Pause [E-039]. Rundenzahl aus der Formatzeit.

| Übung | Dosis | Last | Hauptmuster [E-021] | Nebenmuster (Faktor 0,5) [Annahme] |
|---|---|---|---|---|
| KB Swing | 15 | S | Hinge | – |
| Push Up | 15 | BW | Push H | Core |
| Pull Up | 6 | BW | Pull V | – |
| Goblet Squat | 10 | M | Squat | Core |
| KB Snatch (Single Arm), alternating | 7 je Seite [E-037] | L | Hinge | Push V |
| KB Side-Swing Halo | 7 | L | Core (Rotation) | – |

### T2 – AMRAP mit Buy-in/Buy-out

| Teil | Übung | Dosis | Last | Hauptmuster |
|---|---|---|---|---|
| Buy-in | Tabata Airbike (8 × 20 s / 10 s) | 4 min | – | – (Ergometer, E-027) |
| X Runden | KB Swing | 15 | SS | Hinge |
| | Push Up | 15 | BW | Push H |
| | Pull Up | 6 | BW | Pull V |
| | KB Snatch, Double | 10 | 2 × L | Hinge (Neben: Push V) |
| | KB Thruster, Double | 10 | 2 × L | Squat (Neben: Push V) |
| Buy-out | Airbike | 20 cal | – | – |

Korrektur von Tobi: Das Airbike steht **nur im Buy-in und Buy-out**, nicht in den Runden (in der ersten Nachricht war die Formatierung verrutscht).

### T3 – AMRAP mit Buy-in/Buy-out

Wie T2, aber **10 Burpees** statt KB Swing (Burpee: Hauptmuster Push H, Nebenmuster Jump [Annahme]).

### Was der Generator daraus lernt [Annahme]

| Beobachtung | Regel für den Generator |
|---|---|
| 5–6 Übungen je Runde, gemischt aus KB und Gymnastics | Strukturvorlage „Runde“ mit 5–6 Stationen |
| Wiederkehrende Standarddosen: Push Up 15, Pull Up 6, Swing 15, Snatch/Thruster/Goblet 10, Burpee 10; Airbike-Buy-out 20 cal | Startwerte für „Wdh je Übung“, bis die App aus Ergebnissen lernt |
| Jede Runde deckt Hinge, Push, Pull und Squat ab, dazu oft Core | Muster-Abdeckung je Runde als weiche Regel |
| Ergometer nur als Buy-in (Tabata) und Buy-out (20 cal) | Ergometer bevorzugt als Rahmen um die Runden, nicht in der Runde |
| Double-KB-Übungen mit derselben Last hintereinander (Snatch → Thruster) | Wenig Umbau: gleiche Geräte bündeln ([14](../grundlagen/14-ausstattung.md)) |
| Swing deutlich schwerer als Snatch/Thruster | Last je Übung aus Referenzwert, nicht eine Last fürs ganze Workout |
| Tabata als Buy-in in einem AMRAP | Buy-in und Buy-out laufen **innerhalb** der AMRAP-Zeit, Tabata als Teil-Timer [E-038] |
| Tobis Schreibweise „15x KB Swing w/ 32kg“ | Als Schreibweise im Intervals-Kalender und in der App übernehmen |

## 2. Kettlebell-Komplexe

| Name | Inhalt | Format | Quelle |
|---|---|---|---|
| **Armor Building Complex** (Dan John) | 2 Double KB Clean, 1 Double KB Press, 3 Double KB Front Squat | Runden als Ladder oder EMOM, z. B. 20–30 min | [StrongFirst-Forum](https://www.strongfirst.com/community/threads/dan-john-kettlebell-armour-building-complex-humane-burpee.27428/post-568572) |
| **Humane Burpee** (Dan John) | 15 KB Swing, 5 Goblet Squat, 5 Push Up; dann 15-4-4, 15-3-3, 15-2-2, 15-1-1 | Leiter, For Time | [StrongFirst-Forum](https://www.strongfirst.com/community/threads/dan-john-kettlebell-armour-building-complex-humane-burpee.27428/post-568572) |
| **Simple & Sinister** (Pavel Tsatsouline) | 100 One-Arm Swings (10 × 10), 10 Turkish Get-ups (5 je Seite) | Ziel: Swings in 5 min, Get-ups in 10 min | [StrongFirst](https://www.strongfirst.com/achieve/sinister/) |
| **ABC** (Armor Building Complex als Intervall) | wie oben | Intervall-Timer | [intervaltimer.com](https://www.intervaltimer.com/kettlebell-workouts/abc-complex) |

## 3. CrossFit-Benchmarks („The Girls“, Auswahl)

Lasten in der Originalangabe (Männer); kg gerundet. Für Tobi zählen vor allem Workouts mit KB, Gymnastics und kurzen Zeitdomänen.

| Name | Inhalt | Format |
|---|---|---|
| **Cindy** | 5 Pull-ups, 10 Push-ups, 15 Air Squats | AMRAP 20 min |
| **Chelsea** | 5 Pull-ups, 10 Push-ups, 15 Air Squats | EMOM 30 min |
| **Helen** | 400 m Run, 21 KB Swings 24 kg (1,5 Pood), 12 Pull-ups | 3 Runden For Time |
| **Eva** | 800 m Run, 30 KB Swings 32 kg (2 Pood), 30 Pull-ups | 5 Runden For Time |
| **Fran** | Thruster 43 kg (95 lb), Pull-ups | 21-15-9 For Time |
| **Karen** | 150 Wall Balls 9 kg (20 lb) | For Time |
| **Angie** | 100 Pull-ups, 100 Push-ups, 100 Sit-ups, 100 Air Squats | For Time |
| **Barbara** | 20 Pull-ups, 30 Push-ups, 40 Sit-ups, 50 Air Squats, 3 min Pause | 5 Runden, Zeit je Runde |
| **Annie** | Double Unders, Sit-ups | 50-40-30-20-10 For Time |
| **Mary** | 5 HSPU, 10 Pistols (abwechselnd), 15 Pull-ups | AMRAP 20 min |
| **Jackie** | 1000 m Row, 50 Thrusters 20 kg (45 lb), 30 Pull-ups | For Time |
| **Nancy** | 400 m Run, 15 Overhead Squats 43 kg (95 lb) | 5 Runden For Time |

## 4. Hero-WODs (Auswahl)

| Name | Inhalt | Format |
|---|---|---|
| **Murph** | 1 Meile Run, 100 Pull-ups, 200 Push-ups, 300 Air Squats, 1 Meile Run (mit 9 kg Weste) | For Time; Mitte frei aufteilbar |
| **Nate** | 2 Muscle-ups, 4 HSPU, 8 KB Swings 32 kg | AMRAP 20 min |
| **DT** | 12 Deadlifts, 9 Hang Power Cleans, 6 Push Jerks, 70 kg (155 lb) | 5 Runden For Time |
| **JT** | HSPU, Ring Dips, Push-ups | 21-15-9 For Time |
| **Michael** | 800 m Run, 50 Back Extensions, 50 Sit-ups | 3 Runden For Time |

Quelle für Benchmarks und Heroes: [CrossFit.com](https://www.crossfit.com) (Workout of the Day, Benchmark-Archiv). Inhalte sind allgemein bekannt; vor einer Übernahme als App-Vorlage einzeln gegen die Originalquelle prüfen [Annahme].

## Kritik und offene Punkte

- Die Benchmarks enthalten viele **Langhantel- und Lauf-Übungen**, die Tobi in MetCons kaum nutzt. Sie taugen als Maßstab für **Struktur und Zeitdomäne**, weniger für die Übungsauswahl. Tobis eigene Workouts wiegen beim Generator deshalb schwerer [Annahme].
- **Schlechte Beispiele** fehlen noch (Teil von F-28). Ein oder zwei Workouts, die Tobi nicht mag, mit Grund, würden dem Generator Grenzen zeigen.
- Geklärt: alternating = je Seite (E-037), Buy-in/Buy-out innerhalb der AMRAP-Zeit (E-038), E3MOM = ganze Runde je Fenster (E-039). Offen: Wertung, wenn das Buy-out nicht fertig wird [F-68].
- **Hinweis zu T1:** Eine Runde hat 15 + 15 + 6 + 10 + 14 + 7 = 67 Wdh. Das ist im 3-min-Fenster sportlich; der Generator sollte die geschätzte Rundendauer gegen das Fenster prüfen (Ziel: etwa 30–60 s Pause) [Annahme].
