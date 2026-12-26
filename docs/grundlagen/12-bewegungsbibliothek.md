# 12 – Bewegungsbibliothek, Referenzwerte und Ziel-RPE

_Status: Entwurf v0.3 – auf Wunsch von Tobi [E-017, E-018, E-022, E-023, E-047]._

## Ziel

1. Eine **umfassende Bibliothek** aller Übungen, die in MetCons vorkommen können – sauber attribuiert, damit Generator, Timer und Belastungsprotokoll damit rechnen können.
2. Zu jeder Übung **persönliche Referenzwerte** (1RM oder vergleichbare Werte), damit Lasten und Wiederholungen individuell dosiert werden.
3. Je Übung im Workout eine **Ziel-RPE** (Abstand zum Muskelversagen), die aus 1RM, Last und Wiederholungen abgeleitet oder vorgegeben wird – und nach dem Workout mit der tatsächlichen RPE verglichen wird.

## Übungs-Steckbrief [E-047]

**Festgelegt [E-047]:** Jede Übung hat einen vollständigen **Steckbrief** mit allen Standards, damit die App sie perfekt einplanen und die Belastungsvariablen erfüllen kann. In der Bibliothek wird je Übung angezeigt, **welche Muster sie bedient**, die **Standard-Rundung** (wie in Liftosaur), das **wählbare Equipment** und alle **Referenzwerte**. **Alle Werte sind anpassbar.**

**Nur Musterkategorien [E-048]:** Die Übung wird nur über ihre **Bewegungsmuster** (E-021, E-204) beschrieben. Zielmuskeln, Synergisten und Muskelgruppen gibt es nicht. **Claude befüllt alle Steckbriefe, Tobi prüft** [E-048].

Beispiel durchgehend: **KB Swing**.

### A. Identität

| Feld | Beispiel | Wofür | Pflicht |
|---|---|---|---|
| Name (wie in Liftosaur, E-023) und Aliase | KB Swing · „Kettlebell Swing“, „Russian KB Swing“ | Anzeige, Suche, Import | ja |
| Modalität | W (Gewicht) | Mix M/G/W im Generator | ja |
| Abgeleitet von (Basisübung) | – (bei „Single Arm KB Swing“: KB Swing) | Vererbung der Felder, siehe Kritik | – |
| Unilateral / bilateral | bilateral | Seitenlogik, Zählung (E-028, E-031, E-037) | ja |
| Bewegungsstandard (Rx) | Hüfte und Knie voll gestreckt, KB auf Augenhöhe | Anzeige im Timer, Briefing | – |
| Leichter / schwerer (verknüpfte Übungen) | leichter: KB Deadlift · schwerer: American KB Swing | Scaling und Ersetzen | – |
| Beschreibung, Videolink | kurzer Text, Link | Bibliothek, Briefing (FA-35) | – |
| Bild: Quelle | keins (Standard), Figur oder eigenes Bild | ob und welches Bild die App zeigt [E-091, E-092] | – |
| Bild: Posen der Figur | Start- und Endpose als Gelenkwinkel, bei komplexen Übungen 3–5 Posen, eine Schlüsselpose fürs Standbild | Standbild und Bewegung in Bibliothek, Editor und Fokus-Karte ([19](19-uebungsbilder.md)) | – |
| Bild: eigenes Bild | PNG/WebP, transparent, 1 : 1, im privaten Daten-Repo | ersetzt die Figur, wenn gewählt ([19](19-uebungsbilder.md#vorgaben-für-eigene-bilder)) | – |
| **Dauerhafter Hinweis** (kurz, optional) | „Hüfte explosiv strecken, Rücken neutral“ | wird im Workout immer klein bei der Übung angezeigt [E-049] | – |

### B. Muster

| Feld | Beispiel | Wofür | Pflicht |
|---|---|---|---|
| **Bewegungsmuster** (eins oder mehrere, alle gleichwertig, bei Push/Pull mit H/V, E-204) | Hinge | Wdh/Sätze je Muster (E-013, E-021) | ja (außer Ergometer, E-027) |
| CT-Regionen | LBK, ELB (Griff) | Gewebebelastung | – |
| Ermüdungsachsen | Griff, unterer Rücken | keine Doppelbelastung im Generator (05) | – |
| Bodenkontakte je Wdh | 0 | Jump/Gait-Kennzahl (13) | – |

### C. Equipment und Last

| Feld | Beispiel | Wofür | Pflicht |
|---|---|---|---|
| **Standard-Equipment** (je Ort wählt die Automatik, E-168) | Kettlebell; zu Hause auch Dumbbell | Filter, Lasten aus dem Setup ([14](14-ausstattung.md), E-035) | ja |
| Benötigte Anzahl | 1 (Double KB: 2) | Gleichzeitiger Bedarf im MC; Anzeige „2 × 16 kg“ (E-127) | ja |
| Lastart | externe Last (sonst: Körpergewicht · KG + Zusatz · unterstützt) | Ziel-RPE, Tonnage | ja |
| Anteil Körpergewicht [E-157] | **Körperanteil** in % je Übung im Steckbrief (Standard 100 %, Push-up 65 %), nur zum Rechnen | Gesamtlast, e1RM und Ziel-RPE bei Übungen mit Körpergewicht, Tonnage | – |
| **Standard-Rundung** (wie Liftosaur: Standard 2,5 kg bzw. 5 lb, je Übung änderbar) und Richtung (abrunden / nächstes) | bei KB unwichtig, da feste Gewichte | Last runden | – |
| Rx-Last (Männer/Frauen) | 24 / 16 kg | Vorschlag ohne Referenzwert, Benchmarks | – |

**Gerät im Timer und Editor [E-127]:** Hat eine Übung ein Gerät im Steckbrief, steht es **immer** klein unter dem Namen (Kettlebell, Klimmzugstange, Springseil …). Nichts steht nur bei Übungen ohne Gerät und wenn der Name selbst das Gerät ist (Airbike, von Claude festgelegt).

**Double und einarmig [E-127]:** Jede Variante bleibt eine eigene Übung (E-028), z. B. „Single Arm KB Swing“ und „Double KB Swing“, mit eigenen Arbeitsgewichten. Das Gerät ist bei beiden **„Kettlebell“**, bei Double mit **Anzahl 2**; ein eigenes Gerät „Double Kettlebell“ gibt es nicht. So bleibt die Ausstattung eine Liste echter Geräte, „Was passt heute?“ prüft, ob zwei gleiche Kettlebells da sind, und das Arbeitsgewicht gilt je Gerät. Anzeige: **„2 × 16 kg“** (Tobi per Karte); Tonnage rechnet 2 × 16 kg. Unterschiedliche Gewichte (Offset, 16 + 20 kg) später als „16 + 20 kg“.

**Einseitig [E-127]:** Der Regler „unilateral“ im Steckbrief schaltet im Editor je Eintrag den **Seitenablauf** frei (nacheinander · abwechselnd · Seite je Runde · später nur eine Seite). Im Steckbrief steht nur der Regler [E-169]; vorbelegt ist im Editor das Übliche der Startübung, sonst „nacheinander“.

**Arbeitsgewichte ja/nein [E-125, E-159]:** Das **Gerät** entscheidet, einen Schalter gibt es nicht. Gerät mit Gewicht (Kettlebell, Dumbbell, Barbell, Wall Ball, Med Ball, Sandbag) = vier Arbeitsgewichte (E-071). Ergometer (Rower, Airbike, SkiErg, BikeErg) = nur Tempo je Messart. Alles andere ist Körpergewicht (auch ohne Gerät, Double Under, Burpee, Run), **ohne Ausnahme für einzelne Übungen oder Equipment** [E-174]: Standard ist das Körpergewicht, jede Startübung bringt passenden Zusatz mit, und die Bereiche sind Abstufungen mit schwererem Zusatz. In der Bilanz ergibt sich der Bereich sonst aus den Wdh (siehe [11](11-belastung-und-kalender.md#wdh-je-muster-und-bereich-e-125)). Bei Körpergewichtsübungen legt der Steckbrief fest, welcher **Zusatz** passt (Dip Belt, Weste, Rucksack = „KG + Zusatz“, Band = „unterstützt“), und hat dann vier **BW-Arbeitsgewichte** als Gesamtlast (Körpergewicht × Anteil ± Zusatz), angezeigt mit dem Zusatz von heute („BW + 20 kg“ … „BW − 25 kg“); ändert sich das Körpergewicht, passt die App den Zusatz an [E-157, E-158]; „nur BW“ bleibt nur BW [E-174]. So gilt für jede Übung dieselbe Bereichslogik in Steckbrief, Editor, Timer und Auswertung, und beide Arten zeigen im Steckbrief dieselbe Tabelle „Last und Tempo“.

**Last im Timer [E-124]:** Bereich (Heavy · Moderate · Light · Volume) und kg, einheitlich für alle Übungen: externe Last „24 kg“, Zusatzlast „BW + 10 kg“, Unterstützung „BW − 10 kg“, Körpergewicht mit Bereich „BW“ [E-157]; ohne Bereich zeigt reines Körpergewicht nichts. Das **Gerät** steht klein unter dem Namen, außer es steckt schon im Namen (KB Swing, DB Snatch); das erkennt die App am Kürzel, im Steckbrief ist es je Übung umschaltbar („Gerät im Timer zeigen: automatisch · immer · nie“).

**Reihenfolge beim Runden [Annahme]:** Hat das gewählte Gerät feste Gewichte (KB, DB, Wall Ball), gewinnt das Geräte-Setup (nächstes vorhandenes Gewicht). Nur bei frei ladbaren Geräten (Langhantel mit Scheiben) gilt die Standard-Rundung der Übung, begrenzt durch die vorhandenen Scheiben.

### D. Messart und Dosierung

| Feld | Beispiel | Wofür | Pflicht |
|---|---|---|---|
| **Einheiten und Tempo** [E-125, E-160, E-169] | Wdh: Wdh/10 s · Kalorien: cal/min oder cal/h · Meter: m/10 s, min/500 m, min/1000 m oder min/km; je Einheit höchstens ein Tempo, eine Einheit ist im Editor vorgewählt (Row: cal/min und min/500 m; Run: min/km; Plank: keine = nur Zeit) | legt fest, welche Einheiten der Editor anbietet, und schätzt aus der Menge die Zeit; Zeit geht immer; im Editor optional ein Ziel-Tempo | ja |
| **Body Focus** [E-169, E-193] | Upper · Lower · Full · Core, ein Hauptfokus und weitere, Vorschlag aus den Mustern | Tag zum Filtern von Übungen und Workouts | nein |
| Vorbereitung bei Zeit-Übungen [E-123] | leer = Standard aus den Einstellungen (3 s) | kurze Vorbereitung vor der Haltezeit | – |
| **Tempo** in **Wdh je 10 s** (bzw. Cal oder m je 10 s), Schritt 0,5, **je Messart** und, wo es eine Tabelle gibt, **je Arbeitsgewicht-Bereich**; ohne Tabelle ein Wert je Messart; Test-Taste daneben [E-099, E-100, E-159] | KB Swing Heavy 5, Light 6 je 10 s | Wdh in zeitgesteuerten Modulen schätzen, Dauer und Runden, EMOM-Prüfung, Pacer ([Tempo](#tempo-je-übung-und-arbeitsgewicht-e-099)) | ja (Standardwert) |
| Übergangszeit (Gerät holen, einstellen) | 5 s | Dauer-Schätzung | – |
| Standard-Dosis im MC | 15 (aus Tobis Beispielen) | Startwert für den Generator | – |
| Sinnvoller Wdh-Bereich im MC (min–max) | 10–30 | Plausibilität | – |
| Standard-Ziel-RPE | @7 | nur Vergleichswert in „Danach“, wenn keine gewählt ist und kein 1RM vorliegt | – |

### E. Referenzwerte und Arbeitsgewichte

- **Vier Arbeitsgewichte** Heavy 1–6, Moderate 7–12, Light 13–19, Volume 20+ Wdh (E-074, E-126) für jede Übung mit Gewicht, mit Verlauf; siehe [Arbeitsgewichte](#arbeitsgewichte-je-übung-e-070-e-071) [E-070, E-071].
- **Varianten Scaled / Rx / Rx+** je Übung, siehe [15](15-workout-editor-und-bibliothek.md#varianten-scaled--rx--rx-e-066) [E-066].

Alle Werte nach dem Abschnitt unten (E-022): Typ, Wert, Datum, Quelle; mehrere je Übung. Beispiel: Max-Wdh unbroken @ 24 kg, 32 kg.

### F. Herkunft und Pflege

| Feld | Beispiel | Wofür |
|---|---|---|
| Quelle | Liftosaur-Import (mit Liftosaur-ID) / Standardbibliothek / eigene | Abgleich, Import (E-023) |
| Evidenz der Zuordnung | Praxis-Evidenz | E-006 |
| Vollständigkeit | 85 % | zeigt, wie gut der Generator mit der Übung rechnen kann |

### Anpassen

- **Jedes Feld ist anpassbar.** Eine geänderte Standardübung lässt sich beim Bearbeiten als Ganzes auf den Standard zurücksetzen; eine Markierung „geändert“ gibt es nicht [E-172].
- **Verlauf bleibt stabil:** Jedes Workout speichert die Werte, mit denen es geplant wurde (Muster). Spätere Änderungen am Steckbrief ändern alte Protokolle nicht still; die App bietet an, den Verlauf neu zu berechnen [Annahme].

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

### 1RM eingeben und Estimated 1RM nach jedem Workout prüfen [E-075]

**Festgelegt:**
- Das **1RM** lässt sich für jede Übung mit Wdh **selbst eingeben**, wann immer man möchte; wo man keins will, bleibt es leer. Bei Körpergewicht ist es die Gesamtlast aus Körpergewicht × Körperanteil ± Zusatz (E-175).
- Nach **jedem Workout**, in dem eine Übung mit 1RM vorkam, prüft die App **einmal**, ob sich aus den Sätzen im Bereich **Heavy (1–6) oder Moderate (7–12)** ein **höheres Estimated 1RM** (e1RM) ergibt. Grundlage ist die Nuzzo-Tabelle mit Wdh und RIR (E-076); bei Sätzen mit 1–2 Wdh zählt die Ist-RPE, denn ein Single mit Reserve ist kein 1RM (E-126, von Claude festgelegt).
- Ist das e1RM höher als der gespeicherte Wert, erscheint ein **Hinweis**, über den man den neuen Wert **annehmen** kann (oder ablehnen). Nichts ändert sich automatisch.

**Ausgestaltung [E-145]:**
- **Welcher Satz zählt:** je Übung die **kleinste** Wdh-Zahl der Sätze mit 1–12 Wdh, weil ein RPE-Wert für die ganze Übung gilt (konservativ). Nur Übungen, die schon ein 1RM haben (ballistische Übungen wie KB Swing bekommen so keins), Ergebnis auf 2,5 kg abgerundet. Bei Körpergewicht zählt die Gesamtlast, abgerundet wird der Zusatz (E-177). Ein Hinweis kommt damit nur, wenn es leichter als die Ziel-RPE war, also zusammen mit einem Steigern-Angebot.
- **Rechner [E-076]:** dieselbe Rechenregel wie im ATP, die **Nuzzo-Tabelle** mit **Wdh + RIR** (RIR = 10 − RPE). Wer im MetCon 8 Wdh mit noch 3 in Reserve macht, hätte etwa 11 geschafft. Ohne RPE zur Übung gilt RIR 0, also konservativ.
- **Nur nach oben:** Die Prüfung schlägt nur **höhere** Werte vor. Ein niedrigeres e1RM nach einem schlechten Tag ändert nichts; senken kann man jederzeit von Hand.
- **Herkunft:** Ein angenommener Wert wird als Referenzwert „aus Workout gelernt“ mit Datum gespeichert (E-022), getrennt von einem getesteten 1RM.
- **Arbeitsgewichte bleiben unberührt [E-077]:** Ein neues (e)1RM ändert die Arbeitsgewichte nicht und schlägt auch keine neuen vor. Arbeitsgewichte ändern sich nur direkt in der Bibliothek oder über das Steigerungsangebot nach dem Workout (E-072). Einzige Ausnahme sind die einmaligen Startwerte beim Anlegen (E-073).
- **Einseitig und doppelt:** Das e1RM gilt je Hand bzw. Gerät, wie die Arbeitsgewichte.

**Kritik (ehrlich):**
- **MetCon unterschätzt die Kraft.** Unter Vorermüdung sind Sätze schwerer als frisch; das e1RM aus einem MetCon fällt eher zu niedrig aus. Deshalb kommt der Hinweis selten, und wenn, ist er recht sicher.
- **Nicht jede Übung hat ein sinnvolles 1RM.** Bei Ballistik mit fester Last (KB Swing, KB Snatch, Wall Ball) ist ein 1RM kaum aussagekräftig. Vorschlag: im Steckbrief je Übung „1RM sinnvoll ja/nein“; bei „nein“ keine e1RM-Prüfung, Fortschritt nur über Arbeitsgewichte und Max-Wdh.

## Arbeitsgewichte je Übung [E-070, E-071]

**Festgelegt:** Jede Übung mit Gewicht hat **vier Arbeitsgewichte**, eines je Wiederholungsbereich (E-071 ersetzt die drei Bereiche aus E-070). Sie werden mit dem Fortschritt hochgesetzt. So lässt sich jede Übung je nach Plan in jedem Bereich trainieren und das passende Gewicht auswählen; nach dem Workout bietet die App je nach Bewertung der Übung eine Steigerung an.

| Bereich [E-074] | Wdh je Satz bzw. Runde | Beispiel KB Swing (Russian) | Startwert aus 1RM [Annahme] |
|---|---|---|---|
| **Heavy** | 1–6 [E-126] | Laststufe hoch | ≈ 5RM mit etwas Reserve |
| **Moderate** | 7–12 | Laststufe mittel | ≈ 10RM mit Reserve |
| **Light** | 13–19 | Laststufe leicht | ≈ 15RM mit Reserve |
| **Volume** | 20+ | Laststufe sehr leicht | ≈ 20–25RM, grob geschätzt |

_Echte Lasten stehen nur in den Projektdateien (E-007)._

**In der Bibliothek [E-075]:** Jedes der vier Arbeitsgewichte lässt sich je Übung **direkt einstellen**, unabhängig von Startwerten und Steigerungsangeboten.

**Im Editor [Annahme]:** Trägt man für eine Übung Wdh ein, wählt die App automatisch das passende Arbeitsgewicht (8 Wdh → Moderate, 15 Wdh → Light). Man kann jedes der vier Gewichte auch direkt auswählen oder je Workout überschreiben. Aus dem Bereich gewählt, folgt das Gewicht späteren Änderungen im Steckbrief; überschrieben bleibt es fest [E-189]. Bei einem Wiederholungsbereich (z. B. 8–12, E-054) zählt der untere Wert. Die Ziel-RPE (E-017) wird weiter daraus berechnet und angezeigt. Bei Max Reps wählt man den Bereich selbst.

**Steigern nach dem Workout:**
- Nach dem Workout gibt Tobi **je Übung per Regler oder Auswahl** an, ob sie **zu leicht, passend oder zu schwer** war [E-072]. „Zu leicht“ → die App bietet an, das Arbeitsgewicht dieses Bereichs zu steigern; „zu schwer“ → Senken anbieten. Tobi bestätigt oder lehnt ab, nichts passiert automatisch. Ein Wert für beides: die Ist-RPE mit 6 Tasten (≤5, 6–10), „zu leicht / zu schwer“ ab einer ganzen Stufe Abstand zur Ziel-RPE; Übungen mit Gewicht oder Zusatz, nur BW bei vorhandenem 1RM (E-177), nicht angetippt = „noch offen“ [E-085, E-145].
- **Schrittweite:** das **nächste vorhandene Gewicht** am Ort des Workouts laut Equipment (Scheiben: nächster ladbarer Wert, feste Gewichte: z. B. KB 24 → 28 → 32 kg, E-035); ohne Ausstattung **±2,5 kg nur bei der Langhantel**, feste Gewichte dann ohne Angebot (B-027). Bei Körpergewicht geht es von viel Hilfe über nur BW bis zu viel Zusatzgewicht, immer mit dem passenden Zusatz am Ort (E-177). Am Ende der Ausstattung kein Angebot [E-145].
- **Doppelprogression als Alternative [Annahme]:** Wie in Liftosaur (`dp`) kann man erst die Wdh im Bereich steigern (z. B. 6 → 9) und erst am oberen Ende das Gewicht. Wahl je Übung.
- Verlauf: Jede Änderung eines Arbeitsgewichts wird mit Datum gespeichert, alte Durchführungen behalten ihre damaligen Lasten.

**Startwerte [E-073]:** Die App schlägt die vier Arbeitsgewichte aus dem **1RM** der Übung vor (über die Nuzzo-Tabelle, siehe Tabelle oben) und rundet auf die Ausstattung. Tobi bestätigt oder ändert. Das 1RM aus Liftosaur wird **höchstens einmal** zum Start übernommen; danach pflegt die App ihre Werte selbst, denn die **eigene Bibliothek ist ein Herzstück der App**. Ohne 1RM trägt Tobi die Gewichte selbst ein.
- **Ehrlich:** Für hohe Wdh-Zahlen ist die Umrechnung aus dem 1RM unsicher (Nuzzo-Daten werden über ca. 15 Wdh dünn). Die Startwerte für „Light“ und vor allem „Volume“ sind deshalb nur grobe Schätzungen, die nach den ersten Workouts über die Bewertung angepasst werden.

**Kritik und Grenzen (ehrlich):**
- **Ort mit anderen Gewichten:** Ist das Arbeitsgewicht am gewählten Ort nicht vorhanden (zu Hause nur 16, 24, 32 kg), rundet die App auf das nächste vorhandene Gewicht und zeigt die Abweichung. Arbeitsgewichte gelten je Übung, nicht je Ort.
- **Unilaterale und doppelte Geräte:** Das Arbeitsgewicht gilt je Gerät bzw. Hand (Double KB Front Squat 2 × 24 kg), wie bei der Dosierung (E-028).
- **Übungen ohne Gewicht** (Push-up, Pull-up, Burpee) haben keine Arbeitsgewichte. Ihr Fortschritt läuft über Wdh, Varianten (Scaled/Rx/Rx+, E-066) oder Zusatzlast.
- **MetCon ist nicht Krafttraining:** Im Workout ist man vorermüdet. Das Arbeitsgewicht „Moderate“ für 8 Wdh ist im MetCon in späten Runden härter als im frischen Satz. Deshalb steigern wir nur auf Bestätigung und nicht automatisch.

## Tempo je Übung und Arbeitsgewicht [E-099]

**Festgelegt [E-100]:** Jede Übung hat ein **Tempo**: wie viele Wdh man in **10 Sekunden** schafft (Schritt 0,5). Jede Messart außer Sekunden hat ihr eigenes Tempo (Row: Cal und Meter, E-159). Übungen mit Tabelle (Gewicht oder Körpergewicht mit Zusatz) haben es zusätzlich **je Arbeitsgewicht-Bereich** (Heavy ist langsamer als Light, Vorschlag aus dem Grundtempo), Übungen ohne Tabelle einen Wert je Messart. Bei Ergometern gilt Cal bzw. m je 10 s. Gemeint ist **zügiges Arbeiten ohne Pause**, wie in einem kurzen Intervall von 20 bis 40 Sekunden. Pausen in längeren Modulen rechnet die App getrennt dazu (siehe Pausenanteil).

| Wofür | Beispiel |
|---|---|
| Wdh in zeitgesteuerten Modulen schätzen | Tabata 8 × 20 s KB Swing Light (6 je 10 s) ≈ 12 Wdh je Intervall |
| Dauer und Runden schätzen (Gesamtbilanz, For Time, AMRAP) | AMRAP 20 mit 15 KB Swings, 10 Push-ups, 10 Goblet Squats: Arbeit ≈ 67 s je Runde, mit Pausenanteil ≈ 11 Runden |
| EMOM/EXMOM prüfen | Arbeit dauert ≈ 45 s, bleiben ≈ 15 s Pause im Fenster |
| Max Reps vorbelegen (E-049) und Pacer (Stufe 2) | Soll „ca. 18“ |

- **Eingabe:** im Steckbrief bei jedem Arbeitsgewicht als „Wdh je 10 s“, von Hand oder per **Test-Taste direkt daneben** [E-100]. Alles ist anpassbar.
- **Tempo-Test [E-100]:** Die Taste startet einen 10-Sekunden-Timer im Timer-Design: **Vorbereitung 5 s** mit Piep bei 3, 2, 1 (Länge wie die Timer-Standards), dann 10 s mit langem Endton, danach „Wie viele Wdh?“ mit Zähler (Schritt 0,5), Vergleich bisher/neu, „Nochmal“ oder „Übernehmen“. Bei zwei Tests nimmt die App den Schnitt.
- **Startwerte [E-251]:** Claude füllt je Übung einen Standardwert für „Light“; Heavy ≈ 80 %, Moderate ≈ 90 %, Volume ≈ 105 % davon [Annahme, grob]. Die Standardwerte sind an echten Ergebnissen geeicht ([Tabelle](#eichung-der-start-tempi-e-251)). Wer langsamer oder schneller ist, stellt sein Tempo im Steckbrief ein.
- **Lernen:** Wo Zeit und Wdh einer Übung eindeutig sind (Tabata, Intervalle, Max Reps in fester Zeit, Einzelübung im EMOM), rechnet die App das tatsächliche Tempo aus. Weicht es um mehr als 15 % ab, bietet sie nach dem Workout an, es zu übernehmen (wie beim e1RM, nichts ändert sich still).
- **Pausenanteil:** In Modulen über etwa 2 Minuten (AMRAP, For Time, lange EMOMs) braucht man Atempausen und wird müde. Die App rechnet dort mit einem **persönlichen Pausenanteil**, anfangs 40 % der Zeit [Annahme]. Ihn lernt sie aus jedem AMRAP- und For-Time-Ergebnis, denn dafür reicht die Gesamtzeit. Er gilt nur für Übungen mit Wdh, Tragen und Schieben. Laufen, Rudern, Rad und SkiErg haben keinen: Ihr Tempo ist schon das einer ganzen Strecke, und ein Ziel-Tempo wäre sonst nie erfüllt [E-243].
- **Ehrlich zur Messung:** 10 Sekunden sind kurz. Bei langsamen Übungen macht eine Wdh mehr oder weniger schon 25 bis 30 % aus; deshalb halbe Wdh und Schnitt aus zwei Tests. Außerdem ist man in 10 s frisch und schneller als im Workout; das fängt der Pausenanteil auf.
- **Ehrlich:** Ein Tempo-Wert für alle Lagen ist eine Vereinfachung. Aus AMRAP und For Time lernt die App deshalb nur den Pausenanteil, nicht das Tempo je Übung; das ginge erst mit Splits (Stufe 2).

### Eichung der Start-Tempi [E-251]

**Je Übung:** Vorlage sind gemessene Zeiten je Wdh ([Cycle Speed von Zoar Fitness](https://zoarfitness.com/post/cycle-speed/)), gewählt zwischen „hybrid“ (mehrere Runden zügig) und „sustainable“ (langsam, aber ohne Pause): Thruster 1,8 bis 2,4 s, Wall Ball 1,8 bis 2,8 s, Deadlift 1,8 bis 2,8 s, Box Jump 2,5 bis 3,1 s, Bar Facing Burpee 3,4 bis 4,0 s, Double Under 0,56 bis 0,62 s. Übungen ohne Messwert richten sich nach der ähnlichsten [Annahme].

**Gegenprobe:** Mit diesen Tempi und 40 % Pausenanteil schätzt die App die Klassiker auf etwa 10 % so, wie geübte Athleten sie schaffen ([WODprep, „intermediate“](https://wodprep.com/blog/crossfit-benchmark-workouts-girls-best-times/)):

| Workout | bis E-251 | jetzt | üblich |
|---|---|---|---|
| Fran | 8:20 | 5:33 | 6–7 min |
| Helen | 14:03 | 11:07 | 11–14 min |
| Karen | 13:53 | 9:16 | 8–11 min |
| Annie | 12:30 | 10:47 | 8–10 min |
| Jackie | 12:10 | 9:06 | 7–10 min |
| Nancy | 17:51 | 14:44 | 13–16 min |
| Angie | 28:42 | 20:38 | 21–25 min |
| Barbara | 59:27 | 46:55 | 40–49 min |
| Cindy | 10,0 | 14,2 | 13–17 Runden |
| Mary | 5,8 | 9,4 | 9–12 Runden |

Eine Studie mit Selbstangaben kommt auf ähnliche Werte (Fran Ø 4:10 bei Männern, 5:31 bei Frauen; [Mangine u. a. 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC6102159/)).

**Ergometer:** Kalorien und Strecke gehören zusammen, denn das Gerät rechnet beides aus derselben Leistung: Watt = 2,8 ÷ (s je m)³ ([Concept2](https://www.concept2.com/training/watts-calculator)), cal/h = Watt × 4 × 0,8604 + 300 ([row-360](https://row-360.com/tools/erg-watts)); am BikeErg entspricht dieselbe Zahl 1000 statt 500 m ([Concept2](https://www.concept2.com/blog/benefits-of-cycling-the-bikeerg-for-rowers)). Row 15 cal/min = 2:05 min/500 m, SkiErg 12 cal/min = 2:20 min/500 m, BikeErg 15 cal/min = 2:05 min/1000 m. Das Airbike hat keine veröffentlichte Formel; dort bleiben 18 cal/min und 3:02 min/1000 m [Annahme].

## Ziel-RPE je Übung [E-017]

**Planung [E-211]:** Jede Übung im Workout kann eine **Ziel-RPE** von 6 bis 10 bekommen. Sie gibt nur die ungefähre Richtung der Anstrengung an, denn zum Ende eines intensiven Workouts achtet man kaum noch auf genaue RIR. Auf Zeit bestimmt sie das Tempo, bei Max das Ende. Einzelheiten: [bibliothek.md](../spezifikation/bibliothek.md).

Zwei Richtungen, wie im ATP:
- **Wdh + Last gegeben, keine Ziel-RPE gewählt → „Danach“ berechnet sie als Vergleichswert:** z. B. Thruster 43 kg bei 1RM Thruster 80 kg (≈ 54 %) → Max-Wdh ca. 20–25 (Nuzzo, konservativ) → Satz mit 10 Wdh ≈ RIR 10+, also deutlich unter @7.
- **Ziel-RPE + Wdh gegeben → Last berechnet:** z. B. Deadlift 8 Wdh @7 → konservative Max-Wdh ≥ 11 → ca. 75 % 1RM. _Im Editor als „Nach RPE“ [E-084, E-211]: nur wenn ein 1RM vorhanden ist; Standard ist das Arbeitsgewicht, und die gespeicherten Arbeitsgewichte ändern sich dadurch nicht (E-077)._

**Wichtige Einschränkung (ehrlich):** Die Nuzzo-Tabelle gilt für **einzelne, ausgeruhte Sätze**. Im MetCon mit kurzen Pausen und Vorermüdung liegt die tatsächliche RIR meist **niedriger** als berechnet, vor allem in späten Runden.
- Die App rechnet „Nach RPE“ für einen ausgeruhten Satz und sagt das dazu; einen Abzug für mehrere Runden gibt es nicht, weil er nur geschätzt wäre [E-211, Tobi per Karte].
- Bei Körpergewicht/fester Last ist „Max-Wdh unbroken“ ohnehin der bessere Bezug als %1RM.

**Durchführung:** Während des Workouts steht die Ziel-RPE klein unter dem Namen („Barbell · Ziel-RPE 7“) [E-211].

**Nach dem Workout – Ist-RPE:** Damit sichtbar wird, „wie die Sätze ausgeführt wurden“, erfasst Tobi die **tatsächliche RPE je Übung** (ein Wert je Übung, z. B. per Schieberegler) zusätzlich zur Session-RPE. **Ein Wert je Übung reicht** (E-022, beantwortet F-48). Dazu optional: „unbroken / mit Pausen“ je Übung.

## Nutzung in der Belastungssteuerung

_Nach dem Workout gibt es je Übung **einen Regler** [E-085]: Er erfasst die Ist-RPE und zeigt im Vergleich zur Ziel-RPE „zu leicht / passt / zu schwer“ ab einer ganzen RPE-Stufe Abstand [E-145], bei selbst gewählter Ziel-RPE ab zwei Stufen [E-212]. Die Ziel-RPE kommt aus 1RM, bewegter Last (bei Körpergewicht der Gesamtlast) und typischen Wdh (Nuzzo, zwischen den Stufen gemittelt, @5–@10), sonst @7. Daraus folgen das Steigerungsangebot (E-072) und die e1RM-Prüfung (E-075)._

- Protokoll je Übung: **Soll-RPE vs. Ist-RPE**, Wdh und Sätze je Muster (E-013).
- Liegt die Ist-RPE wiederholt über dem Soll → Last/Wdh dieser Übung beim nächsten Mal senken bzw. Referenzwert prüfen; liegt sie darunter → steigern (ähnlich ATP-Progression Push/Hold/Extend/Reset/Gefühl).
- Referenzwerte können aus Workouts **automatisch nachgeschärft** werden (z. B. 25 unbroken Pull-ups im Workout > gespeicherte Max-Wdh 20 → Vorschlag zur Aktualisierung).

## Startumfang und Pflege [F-11, F-49]

- **Vorschlag:** Start mit ca. 80–120 Übungen, die in MetCons wirklich vorkommen (Langhantel, KB, DB, Medizinball/Wall Ball, Körpergewicht, Gymnastik, Monostrukturell, Sandbag/Carry), vollständig attribuiert. Danach eigene Übungen ergänzbar.
- Bibliothek als **versionierte Daten** (nicht im Code), damit sie ohne Programmierung erweitert werden kann.
- **Stand der App [E-133]:** Die Startübungen stehen als eigene Datendatei in `src/core/library/start-exercises.ts` und in der App in der lokalen Datenbank. Neue Standardübungen kommen bei einem Update dazu, eigene Änderungen bleiben. Welche Felder der Steckbrief heute hat, steht in der [Spezifikation](../spezifikation/bibliothek.md).
- **Import aus Liftosaur [E-023, E-073]:** Die App übernimmt die 1RM-Werte der Übungen aus Liftosaur **höchstens einmal** zum Start (REST-API); danach pflegt sie ihre Werte selbst.
- **Namen wie in Liftosaur [E-023]:** Die Bibliothek orientiert sich an den Übungsnamen in Liftosaur – etablierte englische Bezeichnungen, einschließlich Tobis eigener Liftosaur-Übungen (vor allem die vielen Kettlebell-Varianten). So lassen sich Werte eindeutig zuordnen.
- Vorschlag: je Übung zusätzlich **Aliase** (z. B. „KB Swing“ = „Kettlebell Swing“ = „Russian KB Swing“?), damit Import und Suche robust sind [Annahme].

## Kritik und offene Punkte

- **Varianten sauber trennen [E-028]:** Festgelegt – jede Variante ist eine eigene Übung (z. B. „Single Arm KB Swing“ und „KB Swing“).
- **Steckbrief-Aufwand (ehrlich):** 80–120 Übungen mit über 25 Feldern sind viel Pflege. Gegenmittel [Annahme]: (1) wenige Pflichtfelder (Name, Modalität, Muster, Messart, Equipment, Zeit je Wdh), alles andere mit Standardwerten; (2) **Vererbung**: Varianten erben von der Basisübung und überschreiben nur, was abweicht (Single Arm KB Swing erbt von KB Swing, ändert unilateral und Referenzwerte); (3) Claude befüllt alle Steckbriefe, Tobi prüft nur [E-048].
- **Nur Muster, keine Muskeln [E-048]:** Das hält Steckbrief und Protokoll schlank. Preis: Eine Aussage wie „Schultern diese Woche stark belastet“ gibt es nur indirekt über Push-V-Wdh und die CT-Region SHO.
- **Referenzwerte sind der Engpass.** Ohne gepflegte Werte rechnet die Ziel-RPE ins Leere. Deshalb: Tests als eigene Einheiten planbar machen (ATP-Mikrozyklus „Test“) und Werte aus Workouts ableiten.
- **Personenbezogen:** Referenzwerte sind persönliche Leistungsdaten → nur lokal/in der App, nicht ins öffentliche Repo (E-007).
