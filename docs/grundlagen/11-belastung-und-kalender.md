# 11 – MC-Kalender, Belastungsprotokoll und Belastungssteuerung

_Status: gültig [E-010, E-013, E-218]. Was die Seiten genau zeigen: [Kalender](../spezifikation/kalender.md), [Verlauf](../spezifikation/verlauf.md), [Heute](../spezifikation/heute.md). **[später]** = beschlossen, noch nicht gebaut ([Liste](17-mvp.md#beschlossen-aber-noch-nicht-gebaut-stufe-2))._

## Ziel

Jedes MC-Workout steht in einem **eigenen Kalender**, und seine Belastung wird **nach Mustern** protokolliert. Damit

1. ist die Belastung jederzeit sichtbar (Woche, Monat, bis zu 12 Wochen), und
2. kann die App **vorhandene Workouts passend vorschlagen**: Lücken füllen, Überlastung vermeiden.

## Der Regelkreis

```
Wochenziele ──► Editor und Planen ──► geplantes MC (Soll) ──► Timer ──► Ergebnis (Ist)
 (von Hand)          ▲                                                      │
                     └──── Protokoll je Muster, Vorschläge ◄────────────────┘
```

Tobi baut und plant selbst; die App zeigt dabei, was diese Woche schon gemacht und was noch offen ist. Geplante Workouts sind Kopien aus der Bibliothek (E-061).

## MC-Kalender

- Vier Tabs [E-095, E-203]: **Woche** (mit dem gewählten Tag), **Monat**, **Fortschritt** und **Verlauf**; **Planen** öffnet sich aus der Woche. Welche Ansicht zuerst kommt, steht im Profil.
- Ein Workout ist **geplant**, **gemacht** oder **verpasst** (geplant, Tag vorbei). Verschieben geht über „Umplanen“ (E-237); „Ausgelassen“ als eigener Status fehlt bewusst: Wer nichts ändert, sieht „verpasst“.
- Je Eintrag: Name, Muster, Timer, gesamte Dauer inkl. Buy-in und Buy-out [E-040], Ergebnis, Notiz. Wochen tragen den ATP-Namen, wenn er in den Wochenzielen steht (E-083), auch im Monat, dort mit Einheiten und Minuten gegen das Ziel (E-309). „Mesozyklus anlegen“ benennt mehrere Wochen auf einmal (E-310).
- **[später]** Abgleich mit dem Intervals.icu-Kalender (E-009) und Einheiten anderer Sportarten grau daneben (E-108).

## Kernkennzahlen für die Belastungssteuerung [E-013]

Von Tobi festgelegt:

1. **Wiederholungen je Muster** (die neun MC-Muster aus [13](13-bewegungsmuster.md)); Meter und Zeit stehen daneben [E-250]
2. **Sätze je Muster** – Definition siehe unten [E-014]
3. **Session-Load = Session-RPE × Minuten**, in der App „Belastung“ (je Woche und je Workout [E-208]; für Geplantes geschätzt, gegen den eigenen Schnitt und je Muster [E-214]; Training ohne Timer wird nachgetragen [E-215])
4. **Brutto-Zeit** – ergibt sich aus dem Workout selbst (E-011)

**Tonnage** soll nur zu sehen sein („interessant“), nie zur Steuerung dienen; angezeigt wird sie noch nirgends.

**Was ist ein „Satz“ im MetCon?** [E-014] Festgelegt: ein zusammenhängender Arbeitsblock einer Übung innerhalb einer Runde bzw. eines Intervalls. Beispiel E2MOM 10 Runden mit 10 KB Swings → 10 Sätze PH (Hinge) à 10 Wdh. Bei For Time „21-15-9 Thruster“ → 3 Sätze (geplant), auch wenn man zwischendurch absetzt. So sind MC-Sätze mit der Satzlogik des ATP vergleichbar, ohne sie zu vermischen.

## Wdh je Muster und Bereich [E-125]

Neben den Wdh je Muster zählt die App sie zusätzlich **je Arbeitsgewicht-Bereich** (Heavy · Moderate · Light · Volume): im Editor als Bilanz, in der Planung gegen die Wochenziele und nach dem Workout im Protokoll. Beispiel: Hinge 45 Wdh = 0 Heavy · 30 Moderate · 15 Light · 0 Volume.

- **Übungen mit Arbeitsgewichten:** Der Bereich ist der gewählte Arbeitsgewicht-Bereich. Passen Wdh und Bereich nicht zusammen (15 Wdh „Heavy“), gilt trotzdem der gewählte Bereich, und der Editor zeigt den Hinweis aus E-103.
- **Übungen ohne Arbeitsgewichte:** Der Bereich folgt aus den **Wdh je Satz** (Satz = Block je Runde, E-014) mit **denselben Grenzen** 1–6 / 7–12 / 13–19 / 20+, für alle Übungen gleich [E-259]. 25 Push-ups am Stück zählen als Volume.
- **Steigerung je Runde:** Jede Runde zählt mit ihren eigenen Wdh in ihren Bereich (eine Leiter 5 → 15 läuft durch mehrere Bereiche). Steigt das Gewicht je Runde, zählt der Bereich, dessen Arbeitsgewicht ihm am nächsten liegt [E-262].
- **Zeit und Strecke** (Plank, Run) haben keine Wdh und deshalb keinen Bereich; sie stehen als Meter und Zeit beim Muster [E-250]. Max zählt geschätzt, nach dem Workout mit dem eingetragenen Wert.

### Sätze mit Gewicht im Fortschritt [E-321]

Der Fortschritt zählt je Bereich **Sätze** statt Wdh und nur, was wirklich wiegt. Die genauen Regeln stehen in der [Spezifikation](../spezifikation/kalender.md#sätze-mit-gewicht-e-321), hier das Warum:

- **Sätze statt Wdh:** Bei Wdh sähe Volume immer nach dem größten Teil aus. In den Testdaten sind 75 Wall Balls 6 % der Squat-Sätze, aber 31 % der Wdh.
- **Nur mit Gewicht:** So bleibt es vergleichbar. Fünf Toes-to-Bar sind nicht „Heavy“, nur weil es fünf sind.
- **Gewählter Bereich vor Wdh:** Wer 15 schwere Deadlifts als Heavy markiert, meint das so. Der Editor wählt den Bereich nach den Wdh vor, darum stimmt beides fast immer überein.
- **Grenzen:** Ein Satz ist ein Satz, egal wie lang: Karen mit 150 Wall Balls ist einer, zehn Runden mit fünf sind zehn. Wie nah er an der eigenen Grenze war, sagt er auch nicht; dafür gibt es die RPE.
- **Kein Ziel je Bereich:** Welche Verteilung richtig ist, hängt vom Trainingsplan ab, und Kraft aus Liftosaur fehlt hier.

## Was je Workout protokolliert wird

Alles entsteht **automatisch** aus dem Workout (Soll) und dem Ergebnis (Ist). Von Hand kommen nur Ergebnis, RPE und Notiz.

| Ebene | Größe | Stand |
|---|---|---|
| Einheit | Dauer, Timer, **Session-RPE** und **Session-Load = RPE × Minuten** (nach Foster u. a. 2001) | ✓ |
| Übung | Wdh, Sekunden, Meter, Kalorien als Soll und Ist (AMRAP: echte Runden und Wdh; Max: eingetragen, E-049) | ✓ |
| Übung | echtes Gewicht (E-213), **Ziel-RPE und echte RPE** (E-017) | ✓ |
| Muster | Einheiten, Wdh, Meter, Sekunden; jedes Muster einer Übung zählt voll (E-204) | ✓ |
| Puls | Verlauf, Durchschnitt, Zonen aus der Aktivität der Uhr (E-026) | **[später]** mit Intervals |
| Bereich | Sätze mit Gewicht je Heavy, Moderate, Light und Volume, auch je Muster und Region [E-321] | ✓ |
| Region | Arbeitszeit je Körperregion, aus den Mustern [E-291] | ✓ |
| Gewebe | **Bodenkontakte** (Jump und Gait), CT-Regionen wie ACH, SHO, LBK, ELB | **[später]** |

**Keine Doppelzählung mit dem ATP:** Dort zählen MC-Workouts weder zu S noch zu H (ATP 4.2). Das Protokoll nach Mustern ist eine eigene, zusätzliche Sicht auf die MC-Belastung.

## Überblick

- **Wochenbilanz** je Muster gegen das Soll: gemacht, geplant, „fehlt 1“ [E-083, E-088, E-144].
- **Fortschritt** je Muster über 1, 4 oder 12 Wochen [E-203], Einheiten, Minuten und Belastung je Woche gegen den eigenen Schnitt [E-208, E-214].
- **Leistung:** bestes Ergebnis und alle Male je Workout, Verlauf je Übung [E-181].
- **Figur** mit der Belastung je Körperregion [E-291], siehe unten.

### Figur: Belastung je Körperregion [E-291]

Was genau zu sehen ist, mit der Tabelle der acht Regionen, steht in der [Spezifikation](../spezifikation/kalender.md#figur-e-291). Hier das Warum:

- **Alles läuft über die Muster** (Tobi, E-048, E-291), auch was später aus Liftosaur und Intervals kommt: Ein Lauf ist Gait und färbt die Waden. Deshalb gibt es nur acht Regionen, und was dasselbe Muster belastet, hat dieselbe Farbe. Was in kein Muster passt, fehlt: reine Wadenübungen, Row, Bike und Ski (E-025).
- **Arbeitszeit statt Wdh:** Laufen und Tragen haben keine Wdh, Waden und Unterarme blieben sonst grau. Umgekehrt würden 200 Single Unders jede andere Region blass machen.
- **Feste Grenzen statt „im Vergleich zur stärksten Region“:** Sonst sähe eine Woche mit einem kurzen Workout genauso kräftig aus wie eine mit fünf. 3 Minuten gelten auch bei den Vorschlägen als genug für ein Muster (E-218), 6 sind das Doppelte [Annahme]. In den Testdaten verteilen sich die Stufen damit etwa gleich.
- **Unterarme auch bei Pull und Hinge:** Dort hält man das Gewicht genauso. Nur mit Carry wären sie in 7 von 11 Trainingswochen der Testdaten grau geblieben, trotz Pull-ups und Swings.
- **Grenze:** Zeit sieht kein Gewicht. Fünf schwere Deadlifts zählen weniger als fünfzig leichte Swings. Darum lässt sich über der Figur ein Bereich wählen, dann zeigt sie dessen Sätze je Woche [E-321]. „Mittel“ ab 3 und „viel“ ab 6 Sätzen [Annahme].
- **Zeichnung:** aus dem Paket `react-native-body-highlighter` 3.2.0 von Hicham Elabbassi, MIT, beide Figuren. Umrisse nie vereinfachen oder verschmelzen, das sah schlechter aus; nur die Koordinaten sind auf eine Nachkommastelle gerundet (höchstens ein Viertel Bildpunkt am Handy, spart 11 kB). Urheber und Lizenztext liegen mit der App in `public/figur-lizenz.txt`. Jede Figur ist gepackt etwa 14 kB groß und lädt erst, wenn man sie öffnet (E-222).

## Vorschläge für heute und die Woche [E-218]

„Was passt heute?“, die Vorschläge in Planen und „Passt in die Woche“ folgen einer Regel: Die App wählt aus den vorhandenen Workouts **die beste Woche**, nicht das beste Workout je Tag. Die genauen Punkte stehen in der [Spezifikation](../spezifikation/heute.md#welches-workout-passt-e-063-e-217-e-218), hier das Warum.

| Teil | Warum | Evidenz |
|---|---|---|
| **Fehlende Muster zuerst, mit genug Arbeit** | Wichtig ist, dass jedes Muster jede Woche genug zu tun bekommt. Mehr Sätze bringen mehr, aber jeder weitere immer weniger ([Pelland](https://sportrxiv.org/index.php/server/preprint/view/460), [Remmert](https://sportrxiv.org/index.php/server/preprint/view/537)); deshalb zählt ein Muster nur bis zum Soll. Zum Erhalten der Kraft genügt bei Jüngeren eine Einheit in der Woche ([Spiering u. a. 2021](https://pubmed.ncbi.nlm.nih.gov/33629972)): daher ohne eigene Ziele jedes Muster einmal | Moderat (aus dem Krafttraining übertragen); 3 min als „genug“ [Annahme] |
| **Dasselbe Muster nicht an zwei Tagen hintereinander** | Nach „Karen“ war die Leistung nach 24 h schlechter, nach 48 h normal ([Sousa Neto u. a. 2022](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2022.899652/xml), 8 Männer). Nach Krafttraining der Beine 48 bis 72 h, der Arme bis 24 h ([Übersicht](https://pmc.ncbi.nlm.nih.gov/articles/PMC11057610/)). Dagegen: Drei Krafteinheiten die Woche brachten 30 jungen Männern in 12 Wochen hintereinander so viel wie mit Pausentagen ([Yang u. a. 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC6015912)). Darum ein Abzug, kein Verbot | Moderat |
| **Nach harten Tagen leichter, Trainingstage verteilt** | Nach fünf CrossFit-Tagen in Folge brauchten 14 Männer mindestens 48 h, bis Sprungkraft und Erholungsgefühl wieder normal waren ([Pinto u. a. 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC13419358/)). Viel Belastung ohne Wechsel hing mit mehr Krankheit zusammen ([Foster 1998](https://lida.sport-iat.de/ta/Record/4001707?lng=en)) | Schwach bis moderat |
| **Umfang nach Ziel, sonst wie gewohnt** | Stetige Belastung, Woche für Woche: höchstens 15 % über dem eigenen Schnitt, wie die Warnschwelle im ATP ([Kontext](../referenzen/atp-kontext.md)). Wie leicht eine Deload- oder Taper-Woche ist, entscheidet Tobi über die Wochenziele [E-220] | Expertenmeinung |
| **Keine großen Sprünge** | 5 205 Läufer: Wer an einem Tag deutlich weiter lief als je in den 30 Tagen davor, hatte häufiger Überlastungsverletzungen (10 bis 30 % weiter: 1,6-mal so oft, mehr als doppelt so weit: 2,3-mal); das Verhältnis der Wochen sagte kein höheres Risiko voraus ([Frandsen u. a. 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110)). Plötzlich viel Ungewohntes kann auch Muskeln zerstören (Rhabdomyolyse nach CrossFit, [Fallbericht 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC7872485)) | Moderat für Laufen; Übertragung auf Muster [Annahme] |
| **Kurz, mittel und lang gemischt** | So programmiert CrossFit ([Programming Basics](https://crossfit.com/pro-coach/programming-basics-part-2)); kurze und lange Intervalle verbessern die Ausdauer beide ([Wen u. a. 2019](https://pubmed.ncbi.nlm.nih.gov/30733142/)) | Praxis-Evidenz |
| **Andere Übungen, dasselbe Workout nicht zu früh wieder** | Planvoller Wechsel der Übungen hilft, zu häufiger kann bremsen ([Kassiano u. a. 2022](https://pubmed.ncbi.nlm.nih.gov/35438660/)). Deshalb zählt Abwechslung wenig, und nach drei Wochen gilt sie nicht mehr [E-219]: Ein bekanntes Workout zeigt dann den Fortschritt | Schwach |
| **Sterne, eigene Workouts, „Wieder machen?“** | Wirksam ist nur, was man über Monate macht. Wer ein HIFT-Programm abbrach, hatte weniger Freude daran ([Heinrich u. a. 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4129110), 23 Personen) | Schwach |

**Reihenfolge der Gewichte [Annahme]:** Erst was fehlt, dann Sprünge und Umfang, dann Erholung und Zeitbereiche, zuletzt Abwechslung und Vorlieben. Die genauen Zahlen hat Claude festgelegt; keine Studie nennt sie.

**Geprüft mit simulierten Wochen** (gebaute Regel gegen die alte aus E-217: erfundene Athleten mit verschiedenen Zielen, je 12 Wochen, jeder zehnte Tag fällt aus):

| Woche mit allen Zielen (32 Läufe) | alt | neu |
|---|---|---|
| Dasselbe Muster an zwei Tagen hintereinander, je Woche | 0,82 | 0,16 |
| Minuten neben dem Wochenziel | 41 % | 18 % |
| Einheiten mit mehr als dem Anderthalbfachen des Gewohnten, je Woche | 0,28 | fast 0 |
| Kurz, mittel und lang abgedeckt | 69 % | 89 % |
| Verschiedene Workouts in 12 Wochen | 8,5 | 13 |
| Ziele der Muster erreicht | 94 % | 92 % |
| Sterne im Schnitt | 4,0 | 3,6 |

- Ohne Ziele oder nur mit einer Zahl an Einheiten bleiben die Muster gleich gut abgedeckt (86 bis 90 %), Wochen mit über 30 % mehr Belastung halbieren sich etwa.
- Halbe oder doppelte Gewichte ändern die Ergebnisse kaum, und ohne einen der Teile wird jeweils etwas schlechter: Die Regel hängt nicht an einer einzelnen Zahl.
- **Der Preis:** etwas seltener die Lieblings-Workouts und etwa 2 Prozentpunkte weniger bei den Mustern, weil ein passendes Workout nicht mehr um jeden Preis gewinnt.

**Grenzen, ehrlich:**
- Einen bewiesenen „besten“ Algorithmus gibt es nicht. Die Simulation zeigt, dass die Wochen den Regeln besser folgen, nicht, dass jemand fitter wird.
- Die App kennt Krafttraining (Liftosaur) und Ausdauer (Intervals.icu) nicht. Ein schwerer Deadlift-Tag gestern fehlt in der Rechnung, bis Intervals angebunden ist (F-62) und die Muster der Krafteinheiten aus Liftosaur kommen [E-259] **[später]**.
- Gesteigert wird nicht von selbst: Der Umfang bleibt stetig. Mehr entsteht über Runden, Gewicht oder ein höheres Minuten-Ziel, also in Tobis Hand.
- **Bewusst nicht dabei:** Tonnage (E-013), Acute:Chronic Workload Ratio und Fitness-Ermüdungs-Modelle nach Banister (zu unsicher für einzelne Personen), Muskelgruppen (E-048), Sonderregeln je Übung (E-174), Zufall (E-063), Deload oder Taper aus dem Namen der ATP-Woche (E-220: zu individuell).
- **Damit das so bleibt** [E-220]: zwölf feste Regeln in der [Spezifikation](../spezifikation/heute.md#feste-regeln-e-220), jede an zufälligen Kalendern geprüft, dazu ein Güte-Test über ein halbes Jahr nach den Vorschlägen.

## Belastungssteuerung: was noch fehlt und wie genau sie ist

**[später]** Gewebebelastung über Sportarten hinweg (viele Sprungkontakte und viel Laufen → Jump begrenzen; Praxis-Evidenz, ATP 5) und ein Pausenanteil, der aus eigenen Ergebnissen lernt [E-263].

Hinweis zur Vorsicht: Verhältniskennzahlen wie die **Acute:Chronic Workload Ratio** werden in der Praxis viel genutzt, sind wissenschaftlich aber umstritten. Impellizzeri u. a. (2020, [Training Load and Its Role in Injury Prevention, Part 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC7534938)) raten davon ab, damit das Verletzungsrisiko zu steuern. Die App zeigt deshalb nur den eigenen Schnitt daneben, ohne Verhältniswert, Grenze oder Ampel [E-214].

**Wie gut ist Gesamt-RPE × Minuten?** Etabliert (Session-RPE nach Foster) und für CrossFit-artiges Training geprüft: starker Zusammenhang mit einer Belastung aus der Herzfrequenz bei „Fran“ und „Fight Gone Bad“ (r = 0,83 bis 0,87, 13 Männer; [Tibana u. a. 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC6162408/)); in einer zweiten Studie trennte sie harte von lockeren Einheiten besser als die Herzfrequenz (8 Männer; [Falk Neto u. a. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7435063)). Grenzen: kleine Gruppen; sie misst das ganze Training, nicht einen Muskel oder ein Muster. Die RPE sank bis 30 Minuten nach dem Ende, deshalb immer etwa zum gleichen Zeitpunkt eintragen.

**Warm-up und Cool-down für sich** [E-280]: Eine einzige RPE über alles verzerrt, wenn das Warm-up lang und der Hauptteil kurz ist: 15 Minuten locker (5) und 10 Minuten hart (9) wären mit Gesamt-RPE 9 zusammen 225, je Teil gerechnet 165. In einer Studie mit 15 Männern lagen die Teile einer CrossFit-Einheit weit auseinander (Warm-up 5,6, WOD 9,8, Cool-down 2,7), und die Summe der Teile (444) lag nahe an der Bewertung des Ganzen (399; [SciELO](https://www.scielo.br/j/rbme/a/HfVJk9RRXmSrBm96dS5KFMM/?lang=en)). Eine CrossFit-Regel, was zur Zeit zählt, gibt es nicht; die Brutto-Zeit bleibt ganz, so rechnet auch der ATP.

## Kritik und offene Punkte

- **„Ausführlich“ geht nur automatisch.** Wenn Tobi Belastung selbst eintragen muss, wird das Protokoll lückenhaft. Deshalb müssen Muster, Einheiten und Tempo jeder Übung in der Bibliothek stimmen.
- **Soll ≠ Ist.** Bei AMRAP und Max steht die tatsächliche Arbeit erst nach dem Workout fest. Geplantes ist immer eine Schätzung, gekennzeichnet mit „≈“.
- **Tonnage ist bei MetCon nur begrenzt aussagekräftig** (100 × 24 kg Swings ≠ 10 × 240 kg Deadlift). Entschieden: Tonnage nur zur Anzeige, gesteuert wird über Wdh/Sätze je Muster und Session-Load [E-013].
