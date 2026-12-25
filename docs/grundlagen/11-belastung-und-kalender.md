# 11 – MC-Kalender, Belastungsprotokoll und Belastungssteuerung

_Status: Entwurf v0.3 – auf Wunsch von Tobi [E-010], Kernkennzahlen festgelegt [E-013], Regel der Vorschläge [E-218]._

## Ziel

Jedes MC-Workout wird in der App in einem **eigenen Kalender** festgehalten. Zu jedem Workout wird die **Belastung ausführlich nach Mustern protokolliert**, damit
1. die Belastung jederzeit im Überblick sichtbar ist (Woche, Mesozyklus, frei wählbarer Zeitraum) und
2. die App die **nächsten MC-Workouts gezielt vorschlagen** kann (Lücken füllen, Überlastung vermeiden, progressiv steigern).

> **Seit E-053:** Der Generator ist zurückgestellt. Das Protokoll zeigt Tobi beim Bauen, was diese Woche schon gemacht und was noch offen ist, und ordnet die [Vorschläge](#vorschläge-für-heute-und-die-woche-e-218) aus vorhandenen Workouts ([15](15-workout-editor-und-bibliothek.md#was-klug-jetzt-heißt)). Geplante Workouts kommen als Kopie einer Vorlage aus der Workout-Bibliothek in den Kalender.

## Der Regelkreis

_Zielbild mit Generator; seit E-053 ersetzt Tobi den Generator: Er baut selbst im Editor und sieht dabei das Protokoll._

```
ATP-Wochenvariablen ──► Generator ──► geplantes MC (Soll) ──► Durchführung mit Timer ──► Ergebnis (Ist)
        ▲                   ▲                                                               │
        │                   └──────────── Belastungsprotokoll (Soll/Ist je Muster) ◄─────────┘
        └── Abgleich „verplant | offen“ wie im ATP
```

## MC-Kalender

- Drei Ansichten [E-095]: **Woche** mit kurzer Übersicht der Muster (Standard; der Tag erscheint als gewählter Tag darin), **Monat** und **Planen**; jede kann als Startansicht gesetzt werden. Wochen mit ATP-Planname (z. B. `2026-KW50 · Base 2 · W3 · Build`) und Mikrozyklus-Farbe, sofern in den Wochenzielen eingetragen (E-083).
- **Stand [E-142]:** Woche planen (Kopie je Tag), Kalender-Woche mit Tagesleiste, gewähltem Tag und kurzer Übersicht der Muster („fehlt 1“), Heute mit den Workouts des Tages und dem Wochenblock. Monat mit Wochenzeilen; Reiter Fortschritt mit Einheiten und Mengen je Muster über 1, 4 oder 12 Wochen [E-203], „Passt in die Woche“ beim Planen und Verschieben per Blatt [E-143]. Wochenziele von Hand mit Soll je Muster (Einheiten, Wdh-Ziel optional) [E-144]. Ziehen am PC folgt.
- Je Eintrag: Status (geplant / durchgeführt / ausgelassen / verschoben), Format, Formatzeit (z. B. AMRAP 20), **gesamte Workout-Dauer** inkl. Buy-in/Buy-out [E-040], Zone, MC-Muster, Ergebnis (Runden + Wdh bzw. Zeit), Notiz.
- Geplante Einträge werden mit dem Intervals.icu-Kalender abgeglichen (E-009); der App-Kalender ist die vollständige Quelle.
- Neben den MC-Einträgen optional **Kontext-Einträge** aus Intervals.icu/Liftosaur (z. B. „Run Z6“, „Kraft: schwerer DL“) nur zur Anzeige, damit Belastungen anderer Sportarten sichtbar sind [F-40].

## Kernkennzahlen für die Belastungssteuerung [E-013]

Von Tobi festgelegt:

1. **Wiederholungen je Muster** (die neun MC-Muster aus [13](13-bewegungsmuster.md), Push/Pull wahlweise vereinheitlicht oder H/V getrennt)
2. **Sätze je Muster** – Definition siehe unten [F-44]
3. **Session-Load = Session-RPE × Minuten**, in der App „Belastung“ (je Woche in Woche, Planen und Fortschritt, je Workout auf der Ergebnis-Seite [E-208]; für Geplantes geschätzt, gegen den eigenen Schnitt und je Muster [E-214]; Training ohne Timer wird nachgetragen [E-215])
4. **Brutto-Zeit** – ergibt sich aus dem Workout selbst (Netto- und Bruttozeiten werden im Workout festgelegt) und wird an Intervals.icu geschrieben (E-011)

**Tonnage** wird berechnet und angezeigt („interessant zum Sehen“), aber **nicht zur Steuerung** genutzt.

**Was ist ein „Satz“ im MetCon?** [E-014] Festgelegt: ein zusammenhängender Arbeitsblock einer Übung innerhalb einer Runde bzw. eines Intervalls. Beispiel E2MOM 10 Runden mit 10 KB Swings → 10 Sätze PH (Hinge) à 10 Wdh. Bei For Time „21-15-9 Thruster“ → 3 Sätze (geplant), auch wenn man zwischendurch absetzt. So sind MC-Sätze mit der Satzlogik des ATP vergleichbar, ohne sie zu vermischen.

## Wdh je Muster und Bereich [E-125]

Neben den Wdh je Muster zählt die App sie zusätzlich **je Arbeitsgewicht-Bereich** (Heavy · Moderate · Light · Volume): im Editor als Bilanz, in der Planung gegen die Wochenziele und nach dem Workout im Protokoll. Beispiel: Hinge 45 Wdh = 0 Heavy · 30 Moderate · 15 Light · 0 Volume.

- **Übungen mit Arbeitsgewichten:** Der Bereich ist der gewählte Arbeitsgewicht-Bereich. Passen Wdh und Bereich nicht zusammen (15 Wdh „Heavy“), gilt trotzdem der gewählte Bereich, und der Editor zeigt den Hinweis aus E-103.
- **Übungen ohne Arbeitsgewichte:** Der Bereich folgt aus den **Wdh je Satz** (Satz = Block je Runde, E-014) mit **denselben Grenzen** 1–6 / 7–12 / 13–19 / 20+, je Übung im Steckbrief verschiebbar [E-126]. 25 Push-ups am Stück zählen als Volume.
- **Steigerung je Runde:** Jede Runde zählt mit ihren eigenen Wdh in ihren Bereich (eine Leiter 5 → 15 läuft durch mehrere Bereiche).
- **Zeit, Distanz, Kalorien** (Plank, Run, Row) haben keine Wdh und deshalb keinen Bereich; sie stehen als eigene Spalte „Zeit/Strecke“ je Muster (von Claude festgelegt). Max Reps zählen geschätzt, nach dem Workout mit dem eingetragenen Ist-Wert.

## Was je Workout protokolliert wird

Alles wird **automatisch** aus der Workout-Definition (Soll) und dem Ergebnis (Ist) berechnet. Manuell erfasst werden nur Ergebnis, RPE und Notiz. [Annahme]

| Ebene | Größe | Quelle / Berechnung |
|---|---|---|
| Einheit | Formatzeit (netto), Brutto-Dauer, Zone (Z3+4/Z5), Format | Workout-Definition |
| Einheit | Session-RPE und **Session-Load = RPE × Minuten** (sRPE nach Foster et al. 2001) | Ergebnis |
| Einheit | HF-Verlauf, Ø/Max-HF, Zeit in HF-Zonen (je Segment/Runde) | Aus der Intervals.icu-Aktivität (Uhr/andere App), nicht aus der App (E-026) |
| Übung | Wiederholungen, Sekunden, Distanz, Kalorien – **Soll und Ist** (z. B. AMRAP: tatsächliche Runden + Reps; bei **Max Reps** Soll geschätzt, Ist eingetragen [E-049]) | Definition + Ergebnis |
| Übung | Last (kg), **Volumen-Last = Reps × kg** (Tonnage, nur Anzeige), relative Last in % 1RM bzw. % des Referenzwerts | Definition + Referenzwerte ([12](12-bewegungsbibliothek.md)) |
| Übung | **Ziel-RPE (Soll) und Ist-RPE** je Übung, ggf. je Runde; unbroken ja/nein | Workout-Definition + Erfassung nach dem Workout (E-017) |
| Muster | **MC-Muster** Carry, Core, Gait, Hinge, Pull (H/V), Push (H/V), Lunge, Squat, Jump: Wdh, Sätze, Einheiten (jedes Muster einer Übung voll, E-204), Tonnage nur Anzeige | Bewegungsbibliothek, [13](13-bewegungsmuster.md) (E-021) |
| Gewebe | **Bodenkontakte** (Jump + Gait) als gemeinsame Kennzahl für ACH/TIB | Bewegungsbibliothek (E-021) |
| Gewebe / CT-Regionen | ACH, TIB, PAT, PHT, ADD, LBK, SHO, ELB – z. B. **Sprung-/Bodenkontakte** (Box Jumps, DU, Burpees), Griffzeit (ELB), Overhead-Reps (SHO), Hinge-Reps (LBK) | Bewegungsbibliothek |

**Wichtig – keine Doppelzählung mit dem ATP:** Im ATP zählen MC-Workouts weder zu S noch zu H (ATP 4.2). Das MC-Protokoll nach Mustern ist deshalb eine **eigene, zusätzliche Sicht** auf die MC-Belastung. Es darf die S/H-Sätze aus Liftosaur nicht verfälschen. Ob und wie man beide Sichten gemeinsam anzeigt, ist offen [F-39].

## Überblick (Auswertungen)

- **Wochenbilanz** je MC-Muster: Soll (ATP-Wochenziele, von Hand eingegeben, E-083: Einheiten je Muster, optional Wdh, E-088) | verplant | durchgeführt | offen – im ATP-Stil („3 | ✓“, „1 | +1“).
- **Verläufe** über Wochen/Mesozyklen: Session-Load, Tonnage je Muster, Kontakte (Jump), Minuten je Zone.
- **Heatmap** Muster/CT-Regionen der letzten 7/14/28 Tage (keine Muskelgruppen, E-048).
- **Leistung:** Ergebnisse wiederholter oder ähnlicher Workouts, geschätzte Pace je Übung (Grundlage für die Dauer-Schätzung).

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
- Die App kennt Krafttraining (Liftosaur) und Ausdauer (Intervals.icu) nicht. Ein schwerer Deadlift-Tag gestern fehlt in der Rechnung, bis Intervals angebunden ist (F-62).
- Gesteigert wird nicht von selbst: Der Umfang bleibt stetig. Mehr entsteht über Runden, Gewicht oder ein höheres Minuten-Ziel, also in Tobis Hand.
- **Bewusst nicht dabei:** Tonnage (E-013), Acute:Chronic Workload Ratio und Fitness-Ermüdungs-Modelle nach Banister (zu unsicher für einzelne Personen), Muskelgruppen (E-048), Sonderregeln je Übung (E-174), Zufall (E-063), Deload oder Taper aus dem Namen der ATP-Woche (E-220: zu individuell).
- **Damit das so bleibt** [E-220]: zwölf feste Regeln in der [Spezifikation](../spezifikation/heute.md#feste-regeln-e-220), jede an zufälligen Kalendern geprüft, dazu ein Güte-Test über ein halbes Jahr nach den Vorschlägen.

## Belastungssteuerung: was noch fehlt und wie genau sie ist

Noch nicht gebaut: Gewebebelastung über Sportarten hinweg (viele Sprungkontakte und viel Laufen → Jump begrenzen; Praxis-Evidenz, ATP 5) und eine bessere Schätzung, wenn das Ergebnis stark vom Plan abweicht (Praxis).

Hinweis zur Vorsicht: Verhältniskennzahlen wie die **Acute:Chronic Workload Ratio** werden in der Praxis viel genutzt, sind wissenschaftlich aber umstritten. Impellizzeri u. a. (2020, [Training Load and Its Role in Injury Prevention, Part 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC7534938)) raten davon ab, damit das Verletzungsrisiko zu steuern. Die App zeigt deshalb nur den eigenen Schnitt daneben, ohne Verhältniswert, Grenze oder Ampel [E-214].

**Wie gut ist Gesamt-RPE × Minuten?** Etabliert (Session-RPE nach Foster) und für CrossFit-artiges Training geprüft: starker Zusammenhang mit einer Belastung aus der Herzfrequenz bei „Fran“ und „Fight Gone Bad“ (r = 0,83 bis 0,87, 13 Männer; [Tibana u. a. 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC6162408/)); in einer zweiten Studie trennte sie harte von lockeren Einheiten besser als die Herzfrequenz (8 Männer; [Falk Neto u. a. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7435063)). Grenzen: kleine Gruppen; sie misst das ganze Training, nicht einen Muskel oder ein Muster. Die RPE sank bis 30 Minuten nach dem Ende, deshalb immer etwa zum gleichen Zeitpunkt eintragen.

## Kritik und offene Punkte

- **„Ausführlich“ geht nur automatisch.** Wenn Tobi Belastung selbst eintragen muss, wird das Protokoll lückenhaft. Deshalb muss jede Übung in der Bibliothek sauber attribuiert sein (Gruppen, Muster, Muskeln, CT-Regionen, Kontakte je Rep). Die Bibliothek wird damit noch wichtiger.
- **Soll ≠ Ist.** Bei AMRAP, Death By und Ladders steht die tatsächliche Arbeit erst nach dem Workout fest. Ohne erfasstes Ergebnis ist das Protokoll nur eine Schätzung – das muss sichtbar sein.
- **Tonnage ist bei MetCon nur begrenzt aussagekräftig** (100 × 24 kg Swings ≠ 10 × 240 kg Deadlift). Entschieden: Tonnage nur zur Anzeige, gesteuert wird über Wdh/Sätze je Muster und Session-Load [E-013].
