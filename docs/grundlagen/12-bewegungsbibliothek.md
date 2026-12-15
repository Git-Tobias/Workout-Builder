# 12 – Bewegungsbibliothek, Referenzwerte und Ziel-RPE

_Status: Entwurf v0.3 – auf Wunsch von Tobi [E-017, E-018, E-022, E-023, E-047]._

## Ziel

1. Eine **umfassende Bibliothek** aller Übungen, die in MetCons vorkommen können – sauber attribuiert, damit Generator, Timer und Belastungsprotokoll damit rechnen können.
2. Zu jeder Übung **persönliche Referenzwerte** (1RM oder vergleichbare Werte), damit Lasten und Wiederholungen individuell dosiert werden.
3. Je Übung im Workout eine **Ziel-RPE** (Abstand zum Muskelversagen), die aus 1RM, Last und Wiederholungen abgeleitet oder vorgegeben wird – und nach dem Workout mit der tatsächlichen RPE verglichen wird.

## Übungs-Steckbrief [E-047]

**Festgelegt [E-047]:** Jede Übung hat einen vollständigen **Steckbrief** mit allen Standards, damit die App sie perfekt einplanen und die Belastungsvariablen erfüllen kann. In der Bibliothek wird je Übung angezeigt, **welches Muster sie bedient**, dazu **Zielmuskeln und Synergisten**, die **Standard-Rundung** (wie in Liftosaur), das **wählbare Equipment** und alle **Referenzwerte**. **Alle Werte sind anpassbar.**

Benennung [Annahme]: **Hauptmuster / Nebenmuster** für die MC-Muster (E-021), **Zielmuskeln / Synergisten** für die Muskeln (wie „Target“ und „Synergist“ in Liftosaur).

Beispiel durchgehend: **KB Swing**.

### A. Identität

| Feld | Beispiel | Wofür | Pflicht |
|---|---|---|---|
| Name (wie in Liftosaur, E-023) und Aliase | KB Swing · „Kettlebell Swing“, „Russian KB Swing“ | Anzeige, Suche, Import | ja |
| Modalität | W (Gewicht) | Mix M/G/W im Generator | ja |
| Abgeleitet von (Basisübung) | – (bei „Single Arm KB Swing“: KB Swing) | Vererbung der Felder, siehe Kritik | – |
| Unilateral / bilateral, Standard-Seitenablauf | bilateral | Seitenlogik, Zählung (E-028, E-031, E-037) | ja |
| Bewegungsstandard (Rx) | Hüfte und Knie voll gestreckt, KB auf Augenhöhe | Anzeige im Timer, Briefing | – |
| Leichter / schwerer (verknüpfte Übungen) | leichter: KB Deadlift · schwerer: American KB Swing | Scaling und Ersetzen | – |
| Beschreibung, Videolink | kurzer Text, Link | Bibliothek, Briefing (FA-35) | – |

### B. Muster und Muskeln

| Feld | Beispiel | Wofür | Pflicht |
|---|---|---|---|
| **Hauptmuster** (genau eins, bei Push/Pull mit H/V) | Hinge | Wdh/Sätze je Muster (E-013, E-021) | ja (außer Ergometer, E-027) |
| **Nebenmuster** mit Faktor (Standard 0,5) | Core 0,5 | Muster-Zahlen (E-025) | – |
| **Zielmuskeln** | GL, HS | Muskel-Belastung im Protokoll | – |
| **Synergisten** mit Faktor (Standard 0,5, wie in Liftosaur) | CORE 0,5 · UBK 0,5 | Muskel-Belastung | – |
| CT-Regionen | LBK, ELB (Griff) | Gewebebelastung | – |
| Ermüdungsachsen | Griff, unterer Rücken | keine Doppelbelastung im Generator (05) | – |
| Bodenkontakte je Wdh | 0 | Jump/Gait-Kennzahl (13) | – |

Muskel-Ebene: ATP-H-Muskelgruppen (CH, LAT, UBK, DEL, TRI, BI, QD, HS, GL, CAL, CORE, HIP) oder Liftosaur-Muskeln? [F-70]

### C. Equipment und Last

| Feld | Beispiel | Wofür | Pflicht |
|---|---|---|---|
| **Standard-Equipment** und **wählbares Equipment je Ort** | Kettlebell; zu Hause auch Dumbbell | Filter, Lasten aus dem Setup ([14](14-ausstattung.md), E-035) | ja |
| Benötigte Anzahl | 1 (Double KB: 2) | Gleichzeitiger Bedarf im MC | ja |
| Lastart | externe Last (sonst: Körpergewicht · KG + Zusatz · unterstützt) | Ziel-RPE, Tonnage | ja |
| Anteil Körpergewicht | – (Push-up ca. 0,64 [Annahme, Quelle prüfen]) | Tonnage bei Körpergewicht-Übungen | – |
| **Standard-Rundung** (wie Liftosaur: Standard 2,5 kg bzw. 5 lb, je Übung änderbar) und Richtung (abrunden / nächstes) | bei KB unwichtig, da feste Gewichte | Last runden | – |
| Rx-Last (Männer/Frauen) | 24 / 16 kg | Vorschlag ohne Referenzwert, Benchmarks | – |

**Reihenfolge beim Runden [Annahme]:** Hat das gewählte Gerät feste Gewichte (KB, DB, Wall Ball), gewinnt das Geräte-Setup (nächstes vorhandenes Gewicht). Nur bei frei ladbaren Geräten (Langhantel mit Scheiben) gilt die Standard-Rundung der Übung, begrenzt durch die vorhandenen Scheiben.

### D. Messart und Dosierung

| Feld | Beispiel | Wofür | Pflicht |
|---|---|---|---|
| Messart | Wdh (sonst: Zeit · Distanz · Kalorien) | Dosierung, Ergebnis | ja |
| Zeit je Wdh (Standard, dann persönlich gelernt) | ca. 2 s | Dauer-Schätzung, Pacer (FA-80) | ja |
| Übergangszeit (Gerät holen, einstellen) | 5 s | Dauer-Schätzung | – |
| Standard-Dosis im MC | 15 (aus Tobis Beispielen) | Startwert für den Generator | – |
| Sinnvoller Wdh-Bereich im MC (min–max) | 10–30 | Plausibilität | – |
| Standard-Ziel-RPE | @7 | Dosierung ohne Vorgabe | – |

### E. Referenzwerte

Alle Werte nach dem Abschnitt unten (E-022): Typ, Wert, Datum, Quelle; mehrere je Übung. Beispiel: Max-Wdh unbroken @ 24 kg, 32 kg.

### F. Herkunft und Pflege

| Feld | Beispiel | Wofür |
|---|---|---|
| Quelle | Liftosaur-Import (mit Liftosaur-ID) / Standardbibliothek / eigene | Abgleich, Import (E-023) |
| Geändert-Markierung je Feld | „Synergisten angepasst“ | Zurück auf Standard möglich |
| Evidenz der Zuordnung | Praxis-Evidenz | E-006 |
| Vollständigkeit | 85 % | zeigt, wie gut der Generator mit der Übung rechnen kann |

### Anpassen

- **Jedes Feld ist anpassbar.** Geänderte Felder sind markiert und lassen sich auf den Standard zurücksetzen [Annahme].
- **Verlauf bleibt stabil:** Jedes Workout speichert die Werte, mit denen es geplant wurde (Muster, Faktoren, Muskeln). Spätere Änderungen am Steckbrief ändern alte Protokolle nicht still; die App bietet an, den Verlauf neu zu berechnen [Annahme].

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
- **Steckbrief-Aufwand (ehrlich):** 80–120 Übungen mit über 25 Feldern sind viel Pflege. Gegenmittel [Annahme]: (1) wenige Pflichtfelder (Name, Modalität, Hauptmuster, Messart, Equipment, Zeit je Wdh), alles andere mit Standardwerten; (2) **Vererbung**: Varianten erben von der Basisübung und überschreiben nur, was abweicht (Single Arm KB Swing erbt von KB Swing, ändert unilateral und Referenzwerte); (3) Startbibliothek wird von Claude vorbefüllt, Tobi prüft nur.
- **Zwei Muskel-Welten:** Der ATP plant H-Muskelgruppen je Muster (12 Gruppen), Liftosaur Zielmuskeln/Synergisten je Übung (feiner). Beides parallel zu pflegen wäre doppelt. Empfehlung: im Steckbrief die **ATP-Gruppen** (E-004, passt zum Protokoll), Liftosaur-Muskeln beim Import über eine einmalige Zuordnungstabelle umrechnen [F-70].
- **Muster und Muskeln widersprechen sich nicht:** Das Hauptmuster schlägt Zielmuskeln vor (ATP-Tabelle Muster → Muskelgruppen); man passt nur Abweichungen an.
- **Referenzwerte sind der Engpass.** Ohne gepflegte Werte rechnet die Ziel-RPE ins Leere. Deshalb: Tests als eigene Einheiten planbar machen (ATP-Mikrozyklus „Test“) und Werte aus Workouts ableiten.
- **Personenbezogen:** Referenzwerte sind persönliche Leistungsdaten → nur lokal/in der App, nicht ins öffentliche Repo (E-007).
