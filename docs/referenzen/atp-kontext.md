# ATP-Kontext für den Workout Builder

*Snapshot im Repo ohne Abschnitt 1 (persönliche Daten). Stand: 15.12.2026. Abgeleitet aus `ATP_Konzept.md` (Stand 11.12.2026) und `Athletenprofil.md` (Stand 19.11.2026) im Projekt „ATP Excel“. Diese Datei ist eine Momentaufnahme zum Nachlesen. Verbindlich bleibt das ATP-Konzept; ändert sich dort etwas, wird diese Datei neu erzeugt.*

---

## 0. Worum es geht

- **ATP** = Annual Training Plan, eine Excel-Datei (`ATP_2027.xlsx`), mit der Tobi sein Hybridtraining für ein ganzes Jahr plant: Wochen als Spalten (ISO-Kalenderwochen, Montag bis Sonntag), Planungsgrößen als Zeilen, vom Groben (Gesamtumfang) zum Feinen (Sportart, Zone, Kraftmuster).
- **Was der ATP liefert:** je Woche die **Ziele** – Umfang je Intensitätszone, Aufteilung auf Sportarten, Anzahl Einheiten, Pace-Vorgaben, Kraft-Leitwerte (Intensität, RPE, Wdh, Sätze je Bewegungsmuster bzw. Muskelgruppe).
- **Was der ATP bewusst nicht plant:** konkrete Übungen, Gewichte, Satzschemata und Intervallstrukturen im Detail. Das passiert heute in **Intervals.icu** (Ausdauer) und **Liftosaur** (Kraft). Genau hier setzt ein Workout Builder an: Er macht aus den Wochenzielen konkrete Einheiten.
- **Begriffe und Kürzel** (Abschnitt 9) sind im ATP fest vergeben. Die App sollte sie gleich verwenden, damit Plan und Workouts zusammenpassen.
- **Evidenzstufen** in dieser Datei: **Stark / Moderat / Schwach / Praxis-Evidenz / Expertenmeinung**, übernommen aus dem Konzept.

---

## 1. Athlet

_Persönliche Daten (Körperwerte, Leistungswerte) sind bewusst **nicht** im Repo, solange es öffentlich ist. Sie liegen in den Projektdateien (`ATP_Kontext_WorkoutBuilder.md`)._

---

## 2. Planungshierarchie

**Makrozyklus → Mesozyklus → Mikrozyklus (Woche) → Einheit.**

- Je Woche im ATP: Makrozyklus, „Periodisierung und Ziel“, Mesozyklus, Hauptfokus, Erfolgskriterium (Freitext), Mikrozyklus-Typ (Dropdown), Notiz, Event mit Priorität.
- **Planname einer Woche** (für Intervals.icu, sortierbar): `2026-KW50 · Base 2 · W3 · Build` = ISO-Jahr (Jahr des Donnerstags der Woche), „KW“ und ISO-KW zweistellig, dann Mesozyklus · Woche im Mesozyklus · Mikrozyklus. Ohne Mesozyklus entfällt dieser Teil.

### 2.1 Mikrozyklus-Typen (`tbl_Mikrozyklus`)

Bezeichnungen werden nie umbenannt, nur ergänzt.

| Typ | Gruppe | Farbe | Bezugslogik | Bedeutung |
|---|---|---|---|---|
| Intro | Aufbau | #E6F2DD | Neustart | Wiedereinstieg nach Pause/Krankheit/Verletzung; ca. 50–70 % des normalen Volumens, überwiegend Z1+2, Kraft mit RIR 3–4 |
| Base | Aufbau | #C6E5C2 | Progressiv | Grundlagenaufbau, viel Volumen niedriger Intensität, steigt schrittweise; Kraft allgemein oder Hypertrophie |
| Build | Aufbau | #B5D8F0 | Progressiv | mehr intensive Einheiten (Schwelle, VO2max), zunehmend spezifisch; Kraft Richtung Maximalkraft |
| Overload | Hohe Belastung | #F5C2C2 | Abweichung | kurzzeitig deutlich über gewohnt (z. B. Trainingslager, +20–30 % Volumen); danach immer Deload oder Recovery |
| Peak | Hohe Belastung | #FFD3A8 | Progressiv | letzte harte, wettkampfspezifische Woche vor dem Taper |
| Race | Hohe Belastung | #FFE38A | Abweichung | Wettkampfwoche; wenig Volumen, kurze Aktivierungen im Renntempo |
| Taper | Entlastung | #C4EBE4 | Abweichung | 1–2 Wochen vor dem Hauptwettkampf; Volumen exponentiell um 41–60 % senken, Intensität und Frequenz halten (**Stark**, Bosquet et al. 2007, MSSE) |
| Deload | Entlastung | #DCD3F2 | Abweichung | ca. 30–50 % weniger Volumen, Intensität weitgehend halten, Kraft weniger Sätze und höhere RIR; alle 3–6 Wochen (**Praxis-Evidenz/Expertenmeinung**, Delphi-Konsens Bell et al. 2023) |
| Recovery | Entlastung | #F4D4E6 | Abweichung | stärker entlastet als Deload: nur locker oder Ruhetage; nach Rennen, Overload, Krankheit |
| Test | Sonderwoche | #E2E6EB | Abweichung | Leistungsdiagnostik (FTP, CSS, Laufschwelle, Ruder-Erg, 1RM), übriges Training reduziert |
| Transition | Sonderwoche | #EEE4D3 | Abweichung | aktive Pause nach der Saison, 1–4 Wochen, unstrukturiert |

Typische Abfolge: Base → Build → Deload → Build → Peak → Taper → Race → Recovery.

### 2.2 Steigerungslogik (Wochenvergleich)

- **Progressiv** (Base, Build, Peak): Vergleich mit der letzten Basiswoche, die Woche wird danach selbst Basis.
- **Abweichung** (Overload, Deload, Recovery, Taper, Race, Test, Transition): Vergleich mit der Vorwoche, wenn sie denselben Typ hat, sonst mit der letzten Basiswoche; wird nicht Basis. Die Steigerung zeigt so, wie stark entlastet wurde.
- **Neustart** (Intro): kein Vergleich („Basis“), wird neue Basis.
- **Ohne Typ:** Vergleich mit der letzten Basis; wird Basis, wenn die Steigerung > −10 % ist.
- Umfang 0 oder leer → keine Steigerung, keine Basis. Basis 0 → Anzeige „neu“.
- **Warnschwellen:** Steigerung > +15 % (in Overload-Wochen > +35 %) wird rot markiert.
- Beispiel (Z1+2 in h): Base 8,0 (Basis) → Base 8,5 (+6 %) → Build 9,0 (+6 %) → Deload 5,5 (−39 %) → Build 9,5 (+6 % gegen W3) → Recovery 4,0 (−58 %) → Recovery 3,0 (−25 % gegen Vorwoche) → Base 10,0 (+5 % gegen W5).

### 2.3 Events (`tbl_Prioritaet`)

| Priorität | Bedeutung | Farbe |
|---|---|---|
| A | Saisonhöhepunkt, voller Taper | #F5A3A3 |
| B | wichtig, kurze Entlastung (2–4 Tage) | #FFC98A |
| C | Trainingswettkampf, kein Taper | #D9D9D9 |

---

## 3. Ausdauer

### 3.1 Zonen

7-Zonen-Modell nach Allen und Coggan; benachbarte Zonen, die gemeinsam geplant werden, sind zusammengefasst. Prozent am Rad bezogen auf die FTP, bei Run, Ruck, Swim, Row sinngemäß auf Schwellentempo (Laufschwelle, CSS) bzw. Schwellen-HF. Richtwerte zur Einordnung.

| Zone | Name | Inhalt | Belastung | Planung im ATP |
|---|---|---|---|---|
| **Z1+2** | Active Recovery + Endurance | Z1 sehr locker zur Erholung, Z2 Grundlage; Unterhalten ohne Mühe | bis ca. 75 % Schwellenleistung (Z1 < 55 %), HF bis ca. 83 % Schwellen-HF | Umfang `h:mm` |
| **Z3+4** | Tempo + Threshold | Z3 zügig gleichmäßig, Z4 an der Laktatschwelle; Sprechen nur in kurzen Sätzen | ca. 76–105 % Schwellenleistung, HF ca. 84–105 % Schwellen-HF | Umfang `h:mm` |
| **Z5** | VO2max | harte Intervalle ca. 3–8 min | ca. 106–120 %, HF über Schwellen-HF | Umfang in Minuten |
| **Z6** | Anaerobic Capacity | sehr harte Intervalle ca. 30 s–3 min, viel Laktat | ca. 121–150 %; HF zu träge zur Steuerung | Intervalldauer [s] × Anzahl |
| **Z7** | Neuromuscular Power | maximale Sprints bis ca. 15 s, lange Pausen | > 150 % bis maximal; HF ohne Aussagekraft | Intervalldauer [s] × Anzahl |
| **Z5+** | VO2max and above | Z5 + Z6 + Z7 zusammen, nur für Verteilungen und Diagramm | – | – |

**Untertypen in Z1+2:** **LIT** (Low Intensity Training, normale lockere Einheiten) und **LSD** (Long Steady Distance: Long Run bzw. lange Ausfahrt) bei Run und Ride.

**Intensitätsverteilung** wird je Woche als „Z1+2 | Z3+4 | Z5+“ in Netto-Zeit und Prozent gezeigt, z. B. „10:30 | 1:15 | 0:45“ und „80 | 10 | 10“ (Summe immer 100, „-“ = 0 min, „<1“ = sehr kleiner Anteil). Zusätzlich die Zahl der Einheiten je Bereich, z. B. „4 | 2 | 1 E“.

### 3.2 Sportarten

| Sportart | Zonen | Planungsgröße | Pace-Einheit | Pace-Grenzen (Eingabe) | Besonderheiten |
|---|---|---|---|---|---|
| **Run** | Z1+2 (LIT, LSD), Z3+4, Z5, Z6, Z7 | Z1+2: km + Pace; Z3+4/Z5: km **oder** h:mm (Standard Z3+4 km, Z5 h); Z6/Z7: n x s + Pace | min/km | 2:00–15:00 | Steigerung im Gesamtblock auf Netto-km (Stoßbelastung); Long Run ohne eigene Steigerung |
| **Ruck** | Z1+2, Z3+4 (kein Z5+) | km + Pace; Z3+4 km oder h:mm (Standard km) | min/km | Z1+2 4:00–20:00, Z3+4 3:00–20:00 | Gewicht aus fester Liste (7.1); keine Gewichtssteigerung; Steigerung auf Netto-km |
| **Ride** | Z1+2 (LIT, LSD), Z3+4, Z5, Z6, Z7 | zeitbasiert (h:mm; Z6/Z7 n x s) | – | – | keine km, weil Tempo von Gelände, Wind, Smarttrainer abhängt |
| **Swim** | Z1+2, Z3+4, Z5, Z6, Z7 | m **oder** h:mm (Standard m) | min/100 m | 0:50–4:00 | Pausen am Beckenrand (zählen nicht als Distanz); Steigerung immer auf Netto-Zeit |
| **Row** | Z1+2, Z3+4, Z5, Z6, Z7 | m **oder** h:mm (Standard h) | min/500 m | 1:00–3:00 | wie Swim; Steigerung auf Netto-Zeit |
| **AirBike** | Z3+4, Z5, Z6, Z7 | zeitbasiert | – | – | kein Z1+2 |
| **MetCon** | Z3+4, Z5 | zeitbasiert (ganze Formatzeit inkl. Pausen) | – | – | kein Z1+2, Z6, Z7; Format und Belastungsgruppen im Kraftteil (4.8) |

Je Sportart und Zone gibt es außerdem: **Anzahl Einheiten**, **Ø je Einheit** und eine **Steigerung**.

### 3.3 Eingabeformate (bewährt, auch für die App sinnvoll)

| Format | Bedeutung | Regel | Beispiel |
|---|---|---|---|
| `h:mm` | Dauer | 0–99 h, genau zwei Ziffern Minuten 00–59 | „8:30“ = 8,5 h |
| `m:ss` | Pace oder kurze Dauer | genau zwei Ziffern Sekunden 00–59, Wert in den Pace-Grenzen | „5:30“ = 5,5 min/km |
| `n x s` | Intervalle | n und s ganze Zahlen > 0, Leerzeichen egal, „×“ gilt wie „x“ | „5x90“ = 5 × 90 s |
| km | Distanz | Dezimal mit Komma, höchstens 2 Nachkommastellen, ≤ 300 | „8,5“ |
| m | Distanz Swim/Row | ganze Zahl > 0 | „2500“ |
| Wdh-Bereich | Kraft | „8-10“ oder feste Zahl „8“ (von = bis), 1–50 | „6-10“ |
| %1RM (S) | Kraft | 1 bis 4 Werte aus der Liste, getrennt mit „/“ | „90/80/70“ |

Hintergrund: Excel deutet „5:30“ sonst als Uhrzeit. In einer App gilt dasselbe Problem für Pace vs. Dauer: Typ immer explizit halten (Pace in Dezimalminuten, Dauer in Minuten/Sekunden).

### 3.4 Netto, Brutto und Einheiten

- **Netto** = reine Belastungszeit bzw. -distanz (was geplant wird). **Brutto** = inklusive Pausen sowie Ein- und Auslaufen (was die Uhr aufzeichnet).
- **Einheiten zählen:** Umfang vorhanden und Einheiten leer → 1 Einheit; Einheiten = **0** → „Teil“ einer kombinierten Einheit (zählt nicht, kein Ein-/Auslaufen, keine Pausen); Umfang leer → nichts.

**Brutto-Regeln je Zone (Standardwerte aus „Einstellungen“):**

| Zone | Formel | Standard |
|---|---|---|
| Z1+2 | Netto + statische Zeit × Einheiten | statisch 0 min |
| Z3+4 | Netto + Netto × Pausenfaktor + statische Zeit × Einheiten | Faktor 0,375 (Belastung : Pause = 8 : 3), statisch 15 min |
| Z5 | wie Z3+4 | Faktor 0,25 (4 : 1), statisch 20 min |
| Z6 | Netto + (Intervalle − Einheiten) × Pause + statische Zeit × Einheiten | Pause 4 min je Intervall, statisch 15 min |
| Z7 | wie Z6 | Pause 5 min je Intervall, statisch 15 min |

- Weitere Pausenfaktoren: 2/1 = 0,5 · 3/1 = 0,333 · 3/2 = 0,667 · 4/1 = 0,25.
- Die Pause nach dem letzten Intervall einer Einheit entfällt (dann beginnt das Auslaufen): 2 Einheiten à 5 Intervalle = 8 Pausen.
- **MetCon** bekommt keinen Pausenfaktor, nur Ein-/Auslaufen (Pausen stecken im Format). Beispiel AMRAP 20 = 20 + 15 = 35 min brutto.

**~Brutto-Distanz** (Run, Ruck, Swim, Row außerhalb Z1+2) = Netto-Distanz + (Pausenzeit × Pause aktiv + statische Zeit × Einheiten) ÷ Restpace × Bezugsstrecke (1 km bzw. 100 m bzw. 500 m).

| Zone/Sportart | Restpace | Pause aktiv |
|---|---|---|
| Run Z3+4, Z5, Z6 | 6:30 min/km | Ja |
| Run Z7 | 6:30 min/km | **Nein** (Sprintpausen gehend/stehend) |
| Ruck Z3+4 | 12:00 min/km | Ja |
| Swim alle Zonen | 2:30 min/100 m | **Nein** (Pause am Beckenrand) |
| Row alle Zonen | 2:30 min/500 m | Ja |

Beispiel Z6 Run: 5x90 bei 3:30 min/km = 2,1 km netto; 4 Pausen à 4 min + 15 min = 31 min ÷ 6,5 = 4,8 km → ~6,9 km brutto.

### 3.5 Kombinierte Einheiten („Hero-Einheiten“)

Eine Einheit durch mehrere Zonen (z. B. Ride: Z1+2 1:00, Z3+4 0:20, Z5 5 min, Z6 1x120) wird je Zone bei der Sportart eingetragen, **gezählt aber nur in einer Zone** (empfohlen Z1+2, weil Ein-/Auslaufen dort schon in der Zeit steckt; wer harte Einheiten zählen will, nimmt die Zone des Hauptziels). In allen anderen Zonen steht 0 = „Teil“. Der Netto-Umfang zählt trotzdem voll in jeder Zone.
→ Für einen Workout Builder ist das der Normalfall: **ein Workout = mehrere Segmente in verschiedenen Zonen.** Im ATP ist ein eigener Block „Kombi-Einheiten“ bewusst nicht umgesetzt (zu viele Zeilen), für eine App aber als Idee notiert.

### 3.6 Wie der ATP Workouts für Intervals.icu beschreibt (Blatt „Vier Wochen“)

Vier Wochen nebeneinander, Reihenfolge wie Tobis Planung: Kalender (KW, Mo–So, Mikrozyklus, Event, Notiz, Planname, Zonen verplant) → **Wochenziele brutto** je Sportart → Kraft-Einheiten → **Workouts von Z7 bis Z1+2**.

| Zeile | Beispieltext |
|---|---|
| Wochenziele (Kopf) | „9:45 h · 7 E“ (Brutto-Zeit aller Sportarten · Ausdauer-Einheiten) |
| Wochenziel Run | „3:10 h · 32,5 km“ (Brutto-Zeit · ~Brutto-Distanz) |
| Z7 Run | „1 E · 6x30 s · 3:00 min · 3:00 /km“ |
| Z6 Run | „2 E · je 4x90 s · 6:00 min · 3:20 /km“ (geht nicht glatt auf: „7x90 s gesamt“) |
| Z5 Run | „1 E · Ø 0:20 h · 4,5 km · 4:00 /km“ |
| Z3+4 Run | „2 E · Ø 0:40 h · 8,5 km · 4:45 /km“ |
| Z1+2 Run LIT | „2 E · Ø 1:00 h · 11,0 km · 5:30 /km“ |
| Ruck | zusätzlich Gewicht vor der Pace |
| „Teil“ | Summe ohne Ø, damit das Workout in der kombinierten Einheit landet |
| Zonen verplant | „✓ \| 0:30 \| ✓“ (✓ = Ziel erreicht, Zeit = noch offen, „-“ = zu viel) |

- In Intervals.icu sind die Wochenziele je Sportart Zeit und Distanz **brutto**, weil Intervals die aufgezeichnete Zeit inkl. Pausen misst.
- MetCon steht als Workout in Z3+4/Z5 und als Kraft-Einheit; in Intervals nur einmal anlegen.

---

## 4. Kraft

### 4.1 Kategorien

| Kürzel | Name | Ziel | Belastung | Gesteuert über |
|---|---|---|---|---|
| **S** | Strength | Maximalkraft | ca. 1–6 Wdh, hohe Last (≥ ca. 80 % 1RM) | Ziel %1RM, Ziel RPE → Ziel-Wdh berechnet; Sätze je Muster |
| **H** | Hypertrophy | Muskelaufbau | ca. 6–10+ Wdh nah am Versagen (RIR 0–3) | Wdh-Bereich, Ziel RPE → %1RM berechnet; Sätze je Muster und je Muskelgruppe |
| **P** | Power | Explosivkraft | leichte bis mittlere Last, maximale Geschwindigkeit | Lastbereich, Wdh je Satz, Sätze je Muster; WL eigen |
| **R** | Reactives | Sprungkraft (Plyometrie) | Sprünge, Hops, Bounds, kurzer Bodenkontakt | Intensitätsstufe, Bodenkontakte beidbeinig/einbeinig |
| **CT** | Connective Tissues | Sehnen und Bänder | schwere Isometrie, HSR, langsame Exzentrik | Haltezeit, HSR-Wdh, Ziel RPE, Sätze je Region |
| **MC** | MetCon | Kraft + Ausdauer im Zirkel | mittlere Lasten, hohe Dichte | Format, Belastungsgruppen; Minuten im Ausdauerteil |

- **Einheiten pro Woche** werden gemeinsam gezählt: **S/H**, **P/R**, **CT**, **MC** (eine Einheit enthält oft S und H bzw. P und R). Die Sätze werden getrennt gezählt.
- **Zuordnung nur nach Planungsort:** Was unter S geplant ist, zählt zu S, egal welche %1RM oder Wdh.
- Wochenhinweis **Kraft Progression** (`tbl_Progression`): Push (#F8CBAD, Last steigern), Hold (#E2E6EB, halten, Technik festigen), Extend (#BDD7EE, gleiche Last, mehr Wdh/Sätze), Reset (#DCD3F2, Last zurück, neu aufbauen), Gefühl (#CFE8E6, Last nach Tagesform über die Ziel-RPE). Dazu Freitext „Kraft Notiz“.
- **Leer oder 0 = Muster diese Woche nicht geplant**, Zahl = Sätze. Kein Standard-Volumen.
- **Evidenz:** S **Stark** (hohe Lasten → mehr 1RM-Zuwachs; Schoenfeld et al. 2017, JSCR, doi:10.1519/JSC.0000000000002200; Lopez et al. 2021, MSSE, doi:10.1249/MSS.0000000000002585). H **Stark** (breites Lastspektrum wirkt ähnlich, solange nah am Versagen; Schoenfeld et al. 2017). CT **Moderat** (Last bzw. Sehnendehnung zählt, Kontraktionsform weniger; Bohm et al. 2015, Sports Med Open, doi:10.1186/s40798-015-0009-9; Lazarczuk et al. 2022, Sports Med, doi:10.1007/s40279-022-01695-y; überwiegend Reha-Daten).

### 4.2 Bewegungsmuster, Muskelgruppen, Regionen

**S- und H-Muster** (Varianten zählen zum Muster; nur Arbeitssätze):

| Kürzel | Muster | Inhalt |
|---|---|---|
| SQ | Squat | Kniebeuge und Varianten (Front, Pause, Box); Beinpresse in H |
| DL | Deadlift | Kreuzheben und Varianten (Sumo, Trap Bar, RDL, schwere Clean-/Snatch-Pulls) |
| BP | Bench Press | Bankdrücken Langhantel (eng, schräg, Pause) |
| OHP | Overhead Press | Überkopfdrücken Langhantel |
| UBP | Upper Body Push | alle übrigen Drückübungen (KH-Bank, KH-Schulter, Dips, Liegestütze, Maschinen) |
| VPU | Vertical Pull | Klimmzüge, Chin-ups, Latziehen |
| HPU | Horizontal Pull | Rudern (LH, KH, Kabel, brustgestützt, Ring Rows) – bewusst nicht „ROW“ (Sportart Row) |
| SL | Single Leg | Bulgarian Split Squat, Ausfallschritte, Step-ups, einbeiniges RDL |
| CAR | Carry (nur S) | Farmer, Suitcase, Sandbag Bear Hug, Overhead Carry; 1 Satz = 1 Strecke; nur über RPE gesteuert (kein 1RM) |

**P-Muster** (nach Bewegung, nicht nach Gerät): **PH** Power Hinge (KB Swing, KB Clean, KB Snatch, MB-Rückwurf über Kopf), **PP** Power Press (Push Press, MB-Brustpass, Plyo-Liegestütze), **PJ** Power Jump (Jump Squat, Trap-Bar-Sprung, Sprünge mit KB/KH; reaktive Sprünge → R), **ROT** Rotation (MB-Rotationswürfe, Slams, Landmine-Rotation; beide Seiten = 1 Satz), **WL** Weightlifting (Reißen, Umsetzen, Stoßen, Hang/Power; nie bis Versagen; eigene Zeilen für Übung, %1RM, Sätze).

**H-Muskelgruppen:** CH Brust · LAT breiter Rückenmuskel · UBK oberer Rücken (Rhomboiden, Trapez, hintere Schulter) · DEL Schulter (v. a. seitlich) · TRI Trizeps · BI Bizeps (+ Brachialis) · QD vorderer Oberschenkel · HS hinterer Oberschenkel · GL großer Gesäßmuskel · CAL Waden und Tibialis · CORE Bauch, Obliques, unterer Rücken · HIP Adduktoren, Abduktoren (mittlerer/kleiner Gesäßmuskel), Hüftbeuger. Unterarme und Nacken werden nicht eigens geplant.

**CT-Regionen:** ACH Achillessehne/Wade/Fußsohle (Soleus Hold, HSR Wadenheben) · TIB Schienbein (Tibialis Raise Hold/HSR) · PAT Patellarsehne (Decline Squat Hold, Spanish Squat, HSR Beinstrecker) · PHT Hamstring-Ansatz (einbeiniger Bridge Hold, isometrischer Hamstring Hold) · ADD Leiste (Copenhagen Plank, Ball-Squeeze) · LBK unterer Rücken (Back Extension Hold, Side Plank, Suitcase Hold) · SHO Schulter/Rotatorenmanschette (Handstand Hold, Überkopf-Hold mit Last, isometrische Außenrotation) · ELB Ellbogen/Unterarm/Griff (Pin Hold, Arm Wrestling Drill).

**Zählweise:**
- Einseitige Übungen zählen als **1 Satz**, wenn beide Seiten gemacht sind (gilt für S, H, P, CT).
- R: einbeinige Kontakte zählen **je Bein** (4 × 10 Bounds je Seite = 40 Kontakte einbeinig).
- S zählt nicht in die H-Muskelgruppen; P, R, CT, MC zählen weder zu S noch zu H.
- Abgrenzung H ↔ CT: Waden-, Tibialis-, Rückenarbeit isometrisch oder schwer-langsam → CT, sonst H (CAL bzw. CORE).

### 4.3 Muster → Muskelgruppen (`tbl_MusterMuskel` / `tbl_MGFaktor`)

1 = direkt (Target, zählt voll), i = indirekt (Synergist, zählt × `Faktor_indirekt`, Standard **0,5**).

| Muster | CH | LAT | UBK | DEL | TRI | BI | QD | HS | GL | CAL | CORE | HIP |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SQ |  |  |  |  |  |  | 1 |  | 1 |  | i | 1 |
| DL |  |  | i |  |  |  | i | 1 | 1 |  | i |  |
| BP | 1 |  |  | i | i |  |  |  |  |  |  |  |
| OHP |  |  | i | 1 | i |  |  |  |  |  | i |  |
| UBP | 1 |  |  | i | i |  |  |  |  |  |  |  |
| VPU |  | 1 | i |  |  | i |  |  |  |  |  |  |
| HPU |  | i | 1 |  |  | i |  |  |  |  |  |  |
| SL |  |  |  |  |  |  | 1 | i | 1 |  |  | i |

Nur zur Info (nicht in H gezählt): CAR direkt CORE, indirekt UBK, CAL · WL direkt QD, GL, HS, indirekt UBK, CORE, DEL, CAL · PH direkt GL, HS · PP direkt DEL, CH · PJ direkt QD, GL · ROT direkt CORE.

- **H-Planung in zwei Schritten:** zuerst Sätze je Muster, dann je Muskelgruppe ein Ziel (leer = Standard-Ziel der Woche, 0 = kein Ziel). Anzeige „verplant | offen“: verplant = direkte Sätze + 0,5 × indirekte Sätze; offen = Ziel − verplant, gefüllt mit Isolationsübungen. Beispiele: „9,5 | 2,5“, „12 | ✓“ (Ziel erreicht), „14 | +2“ (über Ziel), „4 | –“ (ohne Ziel). Beispiel: 3 Sätze SQ = je 3 für QD, GL, HIP und 1,5 für CORE.
- **Faktor 0,5:** **Moderat** – Meta-Regression Pelland et al. 2026, Sports Med 56(2):481–505: Zählung indirekter Sätze mit 0,5 sagte Wachstum und Kraftzuwachs am besten vorher. Für Hybridtraining nicht eigens untersucht.
- **Studienlage SQ:** **Moderat** – tiefe Kniebeugen: Gesäß +6,7 %, Adduktoren +6,2 %, Quads +4,9 %, Hamstrings kein Wachstum (Kubo et al. 2019, Eur J Appl Physiol, doi:10.1007/s00421-019-04181-y); Plotkin et al. 2023, Front Physiol, doi:10.3389/fphys.2023.1279170. Mehrgelenkige Druck-/Zugübungen trainieren Trizeps/Bizeps mit (**Moderat**, Gentil et al. 2017, Sports Med, doi:10.1007/s40279-016-0627-5). OHP, SL, CAR, WL, P-Muster: **Praxis-Evidenz/Expertenmeinung**.
- Kraft-Übersicht je Bereich: **Legs** = SQ, DL, SL (+ offen QD, HS, GL, HIP) · **Push** = BP, OHP, UBP (+ CH, DEL, TRI) · **Pull** = VPU, HPU (+ LAT, UBK, BI). CAR, CORE, CAL zählen zu keinem Bereich.

### 4.4 Intensität, RPE und Wiederholungen

**`tbl_RPE`** (RIR-basierte RPE nach Zourdos et al. 2016, JSCR): RPE @5 bis @10 in 0,5er-Schritten, **RIR = 10 − RPE**. @10 = nichts mehr möglich; @9,5 = keine Wdh mehr, aber etwas mehr Gewicht wäre gegangen. Unter @7 wird die Schätzung unsicher; auch Erfahrene verschätzen sich im Mittel um ca. 1–2 Wdh (Steele et al. 2017, PeerJ 5:e4105).

**`tbl_Intensitaet`** – Max-Wdh bei RPE 10 je %1RM (Mittelwert und SD aus Nuzzo et al. 2024, Sports Med 54:303–321, Fig. 2; 7289 Personen, 269 Studien; gilt für alle Übungen außer Bankdrücken und Beinpresse; Zwischenstufen interpoliert):

| %1RM | Konservativ (M − 1 SD bis M − 0,5 SD) | Ideal (M ± 0,5 SD) | Mittelwert | SD |
|---|---|---|---|---|
| 100 | 1 | 1 | 1,00 | 0,00 |
| 97,5 | 1–2 | 2–3 | 2,14 | 0,83 |
| 95 | 2 | 2–4 | 3,28 | 1,66 |
| 92,5 | 2–3 | 3–5 | 4,11 | 1,78 |
| 90 | 3–4 | 4–6 | 4,94 | 1,90 |
| 87,5 | 4–5 | 5–7 | 6,045 | 2,045 |
| 85 | 5–6 | 6–8 | 7,15 | 2,19 |
| 82,5 | 6–7 | 7–10 | 8,45 | 2,35 |
| 80 | 7–8 | 8–11 | 9,75 | 2,51 |
| 77,5 | 8–10 | 10–12 | 11,06 | 2,695 |
| 75 | 9–11 | 11–14 | 12,37 | 2,88 |
| 72,5 | 10–12 | 12–15 | 13,585 | 3,095 |
| 70 | 11–13 | 13–16 | 14,80 | 3,31 |
| 67,5 | 12–14 | 14–18 | 15,955 | 3,555 |
| 65 | 13–15 | 15–19 | 17,11 | 3,80 |
| 62,5 | 14–16 | 16–20 | 18,32 | 4,085 |
| 60 | 15–17 | 17–22 | 19,53 | 4,37 |
| 57,5 | 16–19 | 19–23 | 20,98 | 4,695 |
| 55 | 17–20 | 20–25 | 22,43 | 5,02 |
| 52,5 | 19–22 | 22–27 | 24,21 | 5,39 |
| 50 | 20–23 | 23–29 | 25,99 | 5,76 |
| 47,5 | 22–25 | 25–31 | 28,18 | 6,185 |
| 45 | 24–27 | 27–34 | 30,37 | 6,61 |
| 42,5 | 26–30 | 30–37 | 33,06 | 7,105 |
| 40 | 28–32 | 32–40 | 35,75 | 7,60 |

Gerundet kaufmännisch. Bankdrücken: weniger Wdh (ca. 4/9/14 bei 90/80/70 %), Beinpresse mehr (ca. 9/13/19).

**S: Ziel-Wdh berechnet** = konservative Max-Wdh − RIR, abgerundet, mindestens 1 („nicht machbar“, wenn das obere Ende < 1).
Beispiele: 80 % @8 → 5–6 · 82,5 % @8,5 → 4–5 · 70 % @7 → 8–10 · 60 % @8 → 13–15 · 97,5 % @9 → 1 · 100 % @8 → nicht machbar.
- Mehrere Intensitäten je Woche (wellenförmig, DUP): „90/80/70“ @8 → „1–2/5–6/9–11“. Die RPE gilt für alle.
- Liegen alle Werte unter **70 %** → Hinweis, weil der Maximalkraftreiz dort deutlich nachlässt (Knick um 70 % in einer Metaanalyse über 295 Studien, Sports Med 2024, doi:10.1007/s40279-024-02006-3).
- Intensität und Ziel-Wdh gelten für alle Muster außer CAR. Supramaximale Exzentrik (> 100 %) ist keine Wochen-Leitintensität, gehört in die Notiz.

**H: Intensität berechnet** (nur Orientierung) = höchste %1RM-Stufe, deren Mittelwert ≥ Wdh + RIR.
Beispiele: „8–10“ @8 → 75–77,5 % · „10–12“ @9 → 72,5–77,5 % · „15–20“ @8 → 55–65 % · „20–30“ @10 → 45–57,5 % · „4–6“ @10 → 87,5–92,5 % · „6–10“ @8 → 75–82,5 % · „8“ @8 → 77,5 %. Über dem größten Mittelwert: „unter 40 %“.

**Vorschläge Wdh-Bereiche (H, CT-HSR):** 4–6, 6–8, 8–10, 10–12, 12–15, 15–20, 20–30 (oberhalb 12 breiter, weil die Streuung mit sinkender Last wächst).

**`tbl_Prilepin`** (nur Gegenprobe, **Praxis-Evidenz** aus dem sowjetischen Gewichtheben; je Übung und Einheit in **einem** Bereich, nicht addieren):

| Bereich | Wdh je Satz | Gesamt-Wdh optimal | Bereich |
|---|---|---|---|
| 55–65 % (teils < 70 %) | 3–6 | 24 | 18–30 |
| 70–80 % | 3–6 | 18 | 12–24 |
| 80–90 % | 2–4 | 15 | 10–20 |
| > 90 % | 1–2 | 7 (teils 4) | 4–10 |

Passt direkt für WL, für SQ/DL/BP/OHP als Volumen-Gegenprobe.

### 4.5 Power

- **Regel:** Ein Satz endet, sobald die Bewegung sichtbar langsamer wird. Grundlage: Satzende bei 20 % Geschwindigkeitsverlust brachte mehr Sprungkraft als 40 % (CMJ +9,5 % vs. +3,5 %) bei ähnlichem Kraftzuwachs (Pareja-Blanco et al. 2017, Scand J Med Sci Sports 27:724–735). RPE und Wdh-Tabelle passen hier nicht.

| Lastbereich | Name | Last (Übung mit 1RM) | Sprünge mit Last (PJ) | KB / Medizinball | Wdh-Vorschlag |
|---|---|---|---|---|---|
| schwer | Strength-Speed | ca. 60–80 % 1RM | > ca. 30 % des 1RM der Grundübung | schwer, Tempo gerade noch hoch | 1–5 |
| leicht | Speed-Strength | ca. 30–60 % 1RM | ca. 0–30 % | leicht, maximal schnell | 3–8, Swings bis 12 |

- Ziel-Wdh je Satz: 1–3, 3–5, 5–8, 8–12 (8–12 für Swings und ähnliche ballistische KB-Übungen). Hinweis, wenn das obere Ende über dem Vorschlag des Lastbereichs liegt.
- **PJ vs. R:** einzelne Sprünge mit Last und Pause → Sätze in PJ; schnelle reaktive Sprünge mit kurzem Bodenkontakt → Kontakte in R (auch mit Weste).
- Beispiel: KB Swing 3 + KB Snatch 3 + KB Push Press 3 Sätze = PH 6, PP 3.
- Herkunft der Lastbereiche: **Praxis-Evidenz** (Kraft-Geschwindigkeits-Kurve), keine festen Grenzen.

### 4.6 Reactives

| Stufe | Beispiele | Merkmale |
|---|---|---|
| niedrig | Pogo Jumps, Seilspringen, Skips, kleine Sprünge am Ort | beidbeinig, kurze Kontakte, wenig Höhe/Weite |
| mittel | Hürdensprünge, Box Jumps (Landung auf der Box), Standweitsprung, Hops über Linien, einbeinige Pogos | mehr Höhe/Weite oder einbeinig am Ort |
| hoch | Drop/Depth Jumps, einbeinige Bounds und Hops über Distanz, reaktive Sprünge mit Weste | Fallhöhe, einbeinig mit Vortrieb oder Zusatzlast |

- Je Woche gilt die **höchste** Stufe. Einbeinig, Fallhöhe, Vortrieb, Zusatzlast heben die Stufe.
- **Richtwerte Fußkontakte je Einheit:** Einsteiger 80–100, etwas Erfahrung 100–120, erfahren 120–140 (NSCA-Lehrbuch, Potach und Chu 2008, zitiert nach Ebben et al. 2014; **Expertenmeinung**; ein geringeres Volumen brachte in einer kleinen Studie ähnliche Gewinne, **Schwach**).
- Steigerung der Kontakte wie beim Ausdauerumfang (2.2).
- Keine Richtungsangabe (vertikal/horizontal/lateral) im Plan; fürs Laufen sind horizontale und einbeinige Sprünge am nächsten dran.

### 4.7 Connective Tissues

| Haltezeit je Hold | Last | Zweck | Quelle |
|---|---|---|---|
| 3–5 s | sehr schwer, um 90 % MVC; mehrere Holds je Satz, z. B. 4 × 3 s mit 3 s Pause | Sehnensteifigkeit | Arampatzis et al. 2007, J Exp Biol 210:2743–2753 (bei 55 % keine Änderung) |
| 10–15 s | sehr schwer, um 90 % MVC; ein Hold je Satz | Sehnensteifigkeit | Bohm et al. 2014, J Exp Biol 217:4010–4017 (12 s) |
| 20–30 s | schwer, gegen Ende deutlich anstrengend | Belastbarkeit in der Position | Praxis |
| 30–45 s | mittel | Schmerzlinderung bei Sehnenbeschwerden | Rio et al. 2015, Br J Sports Med 49:1277–1283 (kleine Studie) |

- MVC = isometrische Maximalkraft. „Sehr schwer“ ohne Messgerät: Last gerade noch sicher und sauber haltbar.
- **HSR** (Heavy Slow Resistance): 3 s nachgeben, 3 s heben; Wdh-Bereich frei; üblich über die Wochen von ca. 15 auf 6 Wdh (Praxiswert; Grundlage Kongsgaard et al. 2009, Scand J Med Sci Sports 19:790–802). 8 Wdh × 6 s = 48 s unter Spannung.
- Ziel RPE für Holds und HSR: @7–@8 (hart, nicht bis Versagen). Volumen in Sätzen, nicht in Sekunden.
- Sehnen passen sich eher über Monate als über Wochen an. Keine Steigerungszeile; gesteigert wird über Haltezeit, Wdh, Last.
- **Widersprechende Evidenz (offen):** Ein systematischer Review mit 10 RCTs fand Isometrie zur kurzfristigen Schmerzlinderung bei Tendinopathie nicht besser als isotonisches Training (Clifford et al. 2020, BMJ Open Sport Exerc Med 6:e000760).
- Beispiel: Pin Hold einarmig 3 × 30 s + Arm Wrestling Drill 3 × 30 s = ELB 6 Sätze.

### 4.8 MetCon

**Belastungsgruppen** (je Gruppe zählt die Anzahl MetCon-Einheiten der Woche, in denen sie eine Hauptübung ist; eine Übung kann zwei Gruppen treffen):

| Gruppe | Beispiele |
|---|---|
| Knee | Thruster, Wall Ball, Lunges, Air Squats, Front Squat |
| Hinge | KB Swing, Deadlift, Clean, Snatch |
| Push | Burpee, Push-up, Push Press, Handstand Push-up, Thruster, Wall Ball |
| Pull | Pull-up, Rudern mit Hantel oder Ring, Rope Climb, High Pull |
| Core | Sit-up, Toes-to-Bar, KB Helicopter, Russian Twist |
| Jump | Burpee, Box Jump, Seilspringen, Double Unders |

Airbike, Rudern, Laufen haben keine Gruppe (stecken in den MetCon-Minuten). Beispiel RFT mit KB Swings, Burpees, KB Thrusters, KB Helicopter, Airbike = Knee 1 | Hinge 1 | Push 1 | Pull 0 | Core 1 | Jump 1.

**Formate (`tbl_MCFormat`):**

| Format | Ablauf | Fest / gemessen | Dauer | Zone (Richtwert) | Beispiel |
|---|---|---|---|---|---|
| AMRAP | in fester Zeit so viele Runden/Wdh wie möglich | Zeit fest; Runden + Wdh | 5–20 min | kurz hart Z5, lang Z3+4 | AMRAP 12: 10 KB Swings, 10 Burpees, 250 m Row |
| EMOM | jede Minute feste Aufgabe, Rest Pause; E2MOM/E3MOM; im Wechsel A/B | Arbeit und Takt fest | 10–30 min | meist Z3+4 | EMOM 16: ungerade 12 Wall Balls, gerade 8 Pull-ups |
| RFT | feste Rundenzahl so schnell wie möglich, oft mit Time Cap | Arbeit fest; Zeit | 8–25 min | Z3+4 oder Z5 | 5 RFT: 20 KB Swings, 15 Burpees, 10 KB Thrusters |
| For Time | feste Arbeit einmal so schnell wie möglich (Oberbegriff) | Arbeit fest; Zeit | 3–30 min | kurz Z5, lang Z3+4 | 21-15-9 KB Thrusters und Pull-ups |
| Chipper | lange Übungsliste einmal abarbeiten | Arbeit fest; Zeit | 15–40 min | meist Z3+4 | 50 DU, 40 KB Swings, 30 Box Jumps, 20 Deadlifts |
| Ladder | Wdh steigen/fallen je Runde | aufsteigend meist Zeit fest, absteigend For Time | 10–20 min | Z3+4 oder Z5 | 10 bis 1: KB Swings und Burpees |
| Death By | Minute n = n Wdh, bis es nicht mehr passt | Takt fest, Wdh steigen | 8–20 min | steigt bis Z5 | Death By Burpees |
| Tabata | 8 × (20 s Arbeit / 10 s Pause) = 4 min je Block | Zeit fest; Wdh je Runde | 4 min/Block | Z5 | Tabata Air Squats |
| Intervall | feste Arbeits-/Pausenzeit, oft Stationen | Zeit und Pause fest | 10–30 min | Z3+4 oder Z5 | 3 Runden, 5 Stationen, 40/20 s |

- Geplant wird die **ganze Formatzeit inkl. Pausen**; Zone hängt von Tempo und Pausen ab, nicht vom Format allein.
- „RFT 20 min“ meint meist ein Zeitlimit; Zeit fest + Runden offen ist eigentlich ein AMRAP.
- „Tabata“ im MetCon = nur das Zeitschema 20/10; die Original-Intensität (ca. 170 % VO2max-Leistung am Radergometer, Tabata et al. 1996, MSSE 28:1327–1330) wird mit Körpergewichtsübungen meist nicht erreicht.
- Kombinierbar im Formatfeld, z. B. „AMRAP 12 + Tabata“.

---

## 5. Sportartspezifische Fallstricke (aktiv beachten)

- **Achillessehne:** Run (mehrere tausend Kontakte je Einheit), Ruck, R, CT (ACH, TIB, PAT, PHT) und MetCon-Jump belasten sie gleichzeitig. R nicht in Wochen steigern, in denen der Laufumfang deutlich steigt; PJ-Landungen zählen nicht als R-Kontakte, belasten aber mit.
- **Swim:** Pausen am Beckenrand ohne Meter (Pause aktiv = Nein). Planung oft in Metern, Steigerung immer auf Netto-Zeit.
- **Z7 Run:** Sprintpausen im Gehen/Stehen zählen nicht als Distanz.
- **Ruck:** Last direkt auf der Wirbelsäule; LBK (CT) ist dafür wichtig. Hinge-lastige MetCons (viele Swings) nicht direkt vor schwerem Kreuzheben oder einem langen Ruck.
- **Row:** LBK, SHO und ELB (Griff) sind relevant.
- **CT-Timing:** kurze, schwere Holds ermüden kaum und passen auch vor einen Lauf; schweres Waden-HSR nicht am Tag vor einem harten Lauf.
- **Interferenz Kraft/Ausdauer:** Kraft- und Ausdauerplanung sind getrennt, aber in denselben Wochen; S und H werden je nach Phase verteilt.

---

## 6. Integrationen (Stand des ATP-Projekts)

**Intervals.icu (Ausdauer)**
- Geplant: Claude liest und schreibt direkt über den offiziellen MCP-Connector (`https://mcp.intervals.icu/mcp`, Beta). Schreiben: Wochenziele, Trainingsphasen, Wettkämpfe, Workouts und Notizen aus dem Blatt „Vier Wochen“, immer mit Vorschau und Bestätigung. Lesen: Aktivitäten, Intervalle, CTL/ATL/TSB, Wellness, Bestleistungen, Zonen und Schwellen. Die Excel-Datei selbst bleibt ohne Import.
- Grenzen: Strava-Aktivitäten zeigen dort nur Datum und ID; Zonenänderungen gelten nur für neue Aktivitäten.
- Offen: wie Workouts benannt und beschrieben werden (Planname, Texte aus 3.6).

**Liftosaur (Kraft)**
- Übungen, Gewichte und Satzschemata legt Tobi in Liftosaur fest. REST-API `https://www.liftosaur.com/api/v1` mit Bearer-Schlüssel (Premium vorhanden); Programme in **Liftoscript** lesen, erstellen, ändern, simulieren; Program stats (Dauer, Volumen je Muskelgruppe). Verlauf als Liftoscript-Text, Gewichte als Text („82kg“).
- Liftosaur nennt direkt trainierte Muskeln „Target“, mitarbeitende „Synergist“ (Faktor je Übung, Standard 0,5); es legt sie **je Übung** fest, der ATP **je Muster**. Liftosaur zählt < 8 Wdh als Strength, ab 8 als Hypertrophy. Eine Umrechnung auf Liftosaur-Muskelgruppen gibt es im ATP bewusst nicht.
- Kraftworkouts werden **nicht** mit Intervals.icu synchronisiert; dort hakt Tobi nur ein Kraftworkout ab, meist benannt nach dem Liftosaur-Programmtag.
- Kraft-Vorlage im ATP (Blatt „Vier Wochen Kraft“) je Woche: Kalender, Progression, Kraft Notiz; dann je Kategorie Einheiten, Sätze gesamt und je Einheit, Ziele, Volumen je Muster/Muskelgruppe/Region; MetCon mit Format und Gruppen.

---

## 7. Ausrüstung und feste Listen

### 7.1 Ruck-Gewichte (`tbl_Ruckgewicht`)

Ruck Plates 9 kg und 15,9 kg, Kettlebells 8, 12, 16 kg. Im Rucksack immer eine Plate allein, eine KB allein oder genau eine Plate + eine KB. KB 16 kg allein ist bewusst nicht dabei (dafür Plate 15,9 kg, liegt stabiler). Immer exakte Werte.

| kg | Kombination |
|---|---|
| 8,0 | KB 8 |
| 9,0 | Plate 9 |
| 12,0 | KB 12 |
| 15,9 | Plate 15,9 |
| 17,0 | Plate 9 + KB 8 |
| 21,0 | Plate 9 + KB 12 |
| 23,9 | Plate 15,9 + KB 8 |
| 25,0 | Plate 9 + KB 16 |
| 27,9 | Plate 15,9 + KB 12 |
| 31,9 | Plate 15,9 + KB 16 |

### 7.2 Monitoring (vorbereitet, noch nicht im Plan)

Schlaf 1–5 (5 = sehr gut) · Stress 1–3 (😊 😐 ☹️, höher = mehr Stress) · Energiebilanz −2 bis +2 (↓ ↘ → ↗ ↑, grau, weil ein Defizit nicht automatisch schlecht ist). Eingabe immer als Zahl, Anzeige als Symbol.

---

## 8. Design (falls die App den Look übernehmen soll)

- Helle, ruhige Fläche; jede Farbe hat genau eine Aufgabe. Bedeutung nie nur über Farbe (immer auch Text: „Pace fehlt“, „-0:30“, „Teil“).
- Schrift für die App: **Inter**.
- Zustände sind Daten, nicht Farben: Warnung, Hinweis, OK, grau, Teil, aktuelle Woche, Monat gerade/ungerade.

| Bereich | Kopf kräftig | Kopf hell | Text | Diagramm |
|---|---|---|---|---|
| Planung | #DCE3EA | #EEF2F6 | #1F2933 | – |
| Z1+2 | #DCEFD9 | #EEF7EC | #24572A | #56A05A |
| Z3+4 | #F6EACB | #FBF4E3 | #6B4E0A | #DDAA2F |
| Z5+ | #F9DDD6 | #FCEEEA | #8A2C17 | #E85D3F |
| Kraft | #D9E3EE | #ECF1F7 | #24476B | S/H #24476B · P/R #4F82B8 · CT #A7B2BD · MC #C9782F |

- Warnung: Hintergrund #FFC7CE, Schrift #9C0006. Hinweis: #FFEB9C / #9C5700.
- Mikrozyklus-, Prioritäts- und Progressionsfarben siehe 2.1, 2.3, 4.1.
- Alle Tokens maschinenlesbar in `design/atp_tokens.json` im Projekt „ATP Excel“ (Farben, Zonen, Formatvorlagen, Zahlenformate, Zustandsregeln).
- Dunkle Variante (Empfehlung aus dem Konzept): gleiche Token-Namen, eigene Werte; Zonentöne dann als Text- oder Linienfarbe auf dunkler Fläche.

---

## 9. Kürzel auf einen Blick

| Bereich | Kürzel |
|---|---|
| Zonen | Z1+2, Z3+4, Z5, Z6, Z7, Z5+ |
| Ausdauer-Untertypen | LIT, LSD |
| Sportarten (Präfix) | Run, Ruck, Ride, Swim, Row, AirBike, MetCon |
| Kraft-Kategorien | S, H, P, R, CT, MC |
| S/H-Muster | SQ, DL, BP, OHP, UBP, VPU, HPU, SL, CAR (nur S) |
| P-Muster | PH, PP, PJ, ROT, WL |
| H-Muskelgruppen | CH, LAT, UBK, DEL, TRI, BI, QD, HS, GL, CAL, CORE, HIP |
| CT-Regionen | ACH, TIB, PAT, PHT, ADD, LBK, SHO, ELB |
| MC-Gruppen | Knee, Hinge, Push, Pull, Core, Jump (bewusst keine Kürzel, damit „Core“ nicht mit CORE kollidiert) |
| Begriffe | 1RM, RPE, RIR (= 10 − RPE), Wdh, SD, HSR, MVC, KB, FTP, CSS (= 200 m ÷ (Zeit 400 m − Zeit 200 m), in min/100 m) |
| Einheiten in Texten | „E“ = Einheiten, „×“ = Sätze, „@8“ = RPE, „Wdh.“ |

Regel: Kürzel dürfen sich auch in Groß-/Kleinschreibung nicht mit anderen Kürzeln oder Sportarten überschneiden (deshalb HPU und UBK statt ROW).

---

## 10. Offene Punkte aus dem ATP, die für eine App interessant sind

- **Kombi-Einheiten als eigener Baustein** (je Einheit Umfang je Zone, einmal gezählt, eigene Ø-Pace) – in Excel zu aufwendig, in einer App naheliegend.
- **Distanz-Steigerung je Sportart und Zone** zusätzlich zur Zeit-Steigerung.
- **Wochenzeit inklusive Kraft:** Krafteinheiten haben im ATP keine Dauer; Idee: Dauer je Einheit je Krafttyp und Warnung über dem Wochenbudget (10–14 h).
- **Schwellenwerte je Sportart** (FTP, Laufschwelle, CSS, Ruder-2000 m) fehlen noch; damit ließen sich Zonen in Watt/Pace/HF umrechnen.
- **Monitoring und Ist-Werte** (Schlaf, Stress, Energiebilanz, Soll-Ist-Vergleich).
- Langfristig ist ein eigenes Programm statt Excel im ATP-Konzept ausdrücklich als Option notiert.
