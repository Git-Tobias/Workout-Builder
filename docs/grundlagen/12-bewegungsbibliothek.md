# 12 – Bewegungsbibliothek, Referenzwerte und Ziel-RPE

_Status: Entwurf v0.2 – auf Wunsch von Tobi [E-017, E-018, E-022, E-023]._

## Ziel

1. Eine **umfassende Bibliothek** aller Übungen, die in MetCons vorkommen können – sauber attribuiert, damit Generator, Timer und Belastungsprotokoll damit rechnen können.
2. Zu jeder Übung **persönliche Referenzwerte** (1RM oder vergleichbare Werte), damit Lasten und Wiederholungen individuell dosiert werden.
3. Je Übung im Workout eine **Ziel-RPE** (Abstand zum Muskelversagen), die aus 1RM, Last und Wiederholungen abgeleitet oder vorgegeben wird – und nach dem Workout mit der tatsächlichen RPE verglichen wird.

## Attribute je Übung

| Attribut | Beispiel (KB Swing) | Wofür |
|---|---|---|
| Name (englisch, CrossFit-üblich), Varianten | KB Swing (Russian / American) | Anzeige, Suche |
| MC-Muster mit Gewicht (Haupt 1 / Neben 0,5), bei Push/Pull mit H/V | Hinge 1 · Core 0,5 | Protokoll, Steuerung ([13](13-bewegungsmuster.md), E-021) |
| Muskelgruppen direkt / indirekt | GL, HS / CORE, UBK | Protokoll (indirekt × 0,5) |
| CT-Regionen | LBK, ELB (Griff) | Gewebebelastung |
| Sprungkontakte je Wdh | 0 | Achillessehne (Box Jump = 1, DU = 1, Burpee mit Sprung = 1) |
| Messart | Wdh mit Last | Dosierung, Ergebnis |
| Referenzwert-Typ | xRM bzw. Max-Wdh bei Last | Ziel-RPE-Berechnung |
| Equipment | Kettlebell (1) | Gerät je Trainingsort, Lasten aus dessen Setup [E-035, [14](14-ausstattung.md)] |
| Standard (Rx), Scaling-Varianten | Hüftstreckung vollständig, KB über Augenhöhe / Russian Swing, leichtere KB | Anzeige, Scaling |
| Zeit je Wdh (Start: Standardwert, später persönlich) | ca. 2 s | Dauer-Schätzung |
| **Unilateral / bilateral** (Regler; einarmig/einbeinig vs. beidarmig/beidbeinig) | bilateral | Seitenlogik im Timer, Satz-/Wdh-Zählung (beide Seiten = 1 Satz, wie im ATP) [E-028] |
| Evidenz/Quelle der Zuordnung | Praxis-Evidenz | E-006 |

## Referenzwerte („1RM oder vergleichbare Werte“)

**Festgelegt [E-022]:** Je Übung können **alle passenden Referenzwerte** eingetragen werden – 1RM, Rep-Maxes (3RM, 5RM, …), Max-Wdh, Haltezeiten und weitere. Beim Einstellen der Ziel-RPE zeigt die App **alle vorhandenen Werte** dieser Übung als Orientierung an; hat eine Übung nur einen Maximalwert, wird nur dieser als Beispielwert angezeigt. **Alle Werte sind Richtwerte** für einen groben Überblick – im Workout muss man sie nicht exakt treffen. Die App **lernt** aus den Ergebnissen und Ist-RPEs.

Typische Referenzwerte je Messart:

| Messart | Referenzwert | Beispiele | Abstand zum Versagen (RIR) berechnet aus |
|---|---|---|---|
| Langhantel / schwere Last | **1RM** (getestet) oder **xRM** (z. B. 5RM → 1RM geschätzt) | Deadlift, Front Squat, Push Press, Clean | %1RM + Wdh → Max-Wdh aus Nuzzo-Tabelle (ATP `tbl_Intensitaet`) |
| Kurzhantel/KB/Medizinball mit fester Last | **Max-Wdh mit dieser Last** (z. B. 40 Swings @ 24 kg unbroken) oder 1RM, falls sinnvoll | KB Swing, DB Snatch, Wall Ball | Max-Wdh − geplante Wdh |
| Körpergewicht | **Max-Wdh unbroken** | Pull-up, Push-up, T2B, HSPU, Burpee | Max-Wdh − geplante Wdh |
| Körpergewicht + Zusatzlast | **1RM gesamt** = Körpergewicht + Zusatzlast (wie im ATP) | Weighted Pull-up, Dip | wie Langhantel |
| Halten | **Max-Haltezeit** | L-Sit, Handstand Hold, Dead Hang | Max-Zeit − geplante Zeit |
| Monostrukturell | **Pace/Leistung** für Referenzstrecke (z. B. Row 500 m, Bike Cal/min, Run 400 m) | Row, AirBike, SkiErg, Run | Ziel-Pace in % der Referenz |
| Skill/Technik | **Skill-Stufe** (kann ich / mit Hilfe / noch nicht) | Muscle-up, Double Unders | – (bestimmt nur, ob/welche Variante) |

Für jeden Referenzwert speichern: **Typ (1RM, xRM, Max-Wdh, Haltezeit, Pace …), Wert, Datum, Quelle** (getestet / aus xRM geschätzt / aus Workout gelernt / aus Liftosaur importiert) und optional Notiz. Ältere Werte werden als „veraltet“ markiert (z. B. > 12 Wochen) [Annahme, F-50].

## Ziel-RPE je Übung [E-017]

**Planung:** Jede Übung im Workout bekommt eine **Ziel-RPE** bzw. **Ziel-RIR** (RIR = 10 − RPE, Skala wie im ATP @5–@10).

Zwei Richtungen, wie im ATP:
- **Wdh + Last gegeben → RPE berechnet:** z. B. Thruster 43 kg bei 1RM Thruster 80 kg (≈ 54 %) → Max-Wdh ca. 20–25 (Nuzzo, konservativ) → Satz mit 10 Wdh ≈ RIR 10+, also deutlich unter @7. Die App zeigt: „Ziel ca. @6, frisch“.
- **Ziel-RPE + Wdh gegeben → Last berechnet:** z. B. Deadlift 8 Wdh @7 → konservative Max-Wdh ≥ 11 → ca. 75 % 1RM.

**Wichtige Einschränkung (ehrlich):** Die Nuzzo-Tabelle gilt für **einzelne, ausgeruhte Sätze**. Im MetCon mit kurzen Pausen und Vorermüdung liegt die tatsächliche RIR meist **niedriger** als berechnet, vor allem in späten Runden. Vorschlag [Annahme]:
- Die App zeigt die berechnete RPE für Runde 1 und eine **geschätzte RPE für die letzte Runde** (Ermüdungsaufschlag, anfangs grob, später aus Tobis Ist-RPE gelernt).
- Bei Körpergewicht/fester Last ist „Max-Wdh unbroken“ ohnehin der bessere Bezug als %1RM.

**Durchführung:** Während des Workouts wird die Ziel-RPE neben Wdh und Last angezeigt („10 Thruster · 43 kg · @7“).

**Nach dem Workout – Ist-RPE:** Damit sichtbar wird, „wie die Sätze ausgeführt wurden“, erfasst Tobi die **tatsächliche RPE je Übung** (ein Wert je Übung, z. B. per Schieberegler) zusätzlich zur Session-RPE. **Ein Wert je Übung reicht** (E-022, beantwortet F-48). Dazu optional: „unbroken / mit Pausen“ je Übung.

## Nutzung in der Belastungssteuerung

- Protokoll je Übung: **Soll-RPE vs. Ist-RPE**, Wdh und Sätze je Muster (E-013).
- Liegt die Ist-RPE wiederholt über dem Soll → Last/Wdh dieser Übung beim nächsten Mal senken bzw. Referenzwert prüfen; liegt sie darunter → steigern (ähnlich ATP-Progression Push/Hold/Extend/Reset/Gefühl).
- Referenzwerte können aus Workouts **automatisch nachgeschärft** werden (z. B. 25 unbroken Pull-ups im Workout > gespeicherte Max-Wdh 20 → Vorschlag zur Aktualisierung).

## Startumfang und Pflege [F-11, F-49]

- **Vorschlag:** Start mit ca. 80–120 Übungen, die in MetCons wirklich vorkommen (Langhantel, KB, DB, Medizinball/Wall Ball, Körpergewicht, Gymnastik, Monostrukturell, Sandbag/Carry), vollständig attribuiert. Danach eigene Übungen ergänzbar.
- Bibliothek als **versionierte Daten** (nicht im Code), damit sie ohne Programmierung erweitert werden kann.
- **Import aus Liftosaur [E-023]:** Die App übernimmt die 1RM-Werte der Übungen aus Liftosaur (REST-API).
- **Namen wie in Liftosaur [E-023]:** Die Bibliothek orientiert sich an den Übungsnamen in Liftosaur – etablierte englische Bezeichnungen, einschließlich Tobis eigener Liftosaur-Übungen (vor allem die vielen Kettlebell-Varianten). So lassen sich Werte eindeutig zuordnen.
- Vorschlag: je Übung zusätzlich **Aliase** (z. B. „KB Swing“ = „Kettlebell Swing“ = „Russian KB Swing“?), damit Import und Suche robust sind [Annahme].

## Kritik und offene Punkte

- **Varianten sauber trennen [E-028]:** Festgelegt – jede Variante ist eine eigene Übung (z. B. „Single Arm KB Swing“ und „KB Swing“).
- _Ursprünglicher Hinweis:_ Bei KB-Übungen (einarmig/beidarmig, Single/Double KB, American/Russian Swing) braucht jede Variante einen eigenen Eintrag, sonst passen Referenzwerte nicht. Liftosaur-Namen helfen dabei, wenn sie dort schon getrennt sind.
- **Referenzwerte sind der Engpass.** Ohne gepflegte Werte rechnet die Ziel-RPE ins Leere. Deshalb: Tests als eigene Einheiten planbar machen (ATP-Mikrozyklus „Test“) und Werte aus Workouts ableiten.
- **Personenbezogen:** Referenzwerte sind persönliche Leistungsdaten → nur lokal/in der App, nicht ins öffentliche Repo (E-007).
