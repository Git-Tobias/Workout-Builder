# 11 – MC-Kalender, Belastungsprotokoll und Belastungssteuerung

_Status: Entwurf v0.2 – auf Wunsch von Tobi [E-010], Kernkennzahlen festgelegt [E-013]._

## Ziel

Jedes MC-Workout wird in der App in einem **eigenen Kalender** festgehalten. Zu jedem Workout wird die **Belastung ausführlich nach Mustern protokolliert**, damit
1. die Belastung jederzeit im Überblick sichtbar ist (Woche, Mesozyklus, frei wählbarer Zeitraum) und
2. der Generator die **nächsten MC-Workouts gezielt steuern** kann (Lücken füllen, Überlastung vermeiden, progressiv steigern).

> **Seit E-053:** Der Generator ist zurückgestellt. Das Protokoll steuert nicht automatisch, sondern zeigt Tobi beim Bauen und Auswählen, was diese Woche schon gemacht und was noch offen ist ([15](15-workout-editor-und-bibliothek.md#was-klug-jetzt-heißt)). Geplante Workouts kommen als Kopie einer Vorlage aus der Workout-Bibliothek in den Kalender.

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

## Belastungssteuerung für die nächsten MC-Workouts

Der Generator nutzt das Protokoll für Regeln wie [Annahme, Evidenz jeweils anzugeben (E-006)]:

| Regel | Beispiel | Evidenz (vorläufig) |
|---|---|---|
| Offene ATP-Gruppen zuerst | Woche verlangt Pull 2, bisher 0 → nächstes MC mit Pull-Hauptübung | Planlogik (ATP) |
| Gleiche Muster nicht an aufeinanderfolgenden Tagen hoch belasten | 150 Hinge-Reps gestern → heute Hinge nur gering | Praxis-Evidenz |
| Gewebebelastung über Sportarten hinweg | Viele Sprungkontakte + hoher Laufumfang → Jump begrenzen | Praxis-Evidenz (ATP 5) |
| Progression in kleinen Schritten | Session-Load oder Tonnage je Muster wöchentlich moderat steigern; Warnschwelle wie im ATP (> +15 %) | Praxis-Evidenz / Expertenmeinung |
| Deload/Recovery erkennen | Mikrozyklus Deload → Load −30–50 % gegenüber Basiswoche | Expertenmeinung (Bell et al. 2023) |
| Ist weicht stark vom Soll ab | AMRAP deutlich mehr Runden als geschätzt → Dosierung/Pace-Schätzung anpassen | Praxis |

Hinweis zur Vorsicht: Verhältniskennzahlen wie die **Acute:Chronic Workload Ratio** werden in der Praxis viel genutzt, sind wissenschaftlich aber umstritten. Impellizzeri u. a. (2020, [Training Load and Its Role in Injury Prevention, Part 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC7534938)) raten davon ab, damit das Verletzungsrisiko zu steuern. Die App zeigt deshalb nur den eigenen Schnitt daneben, ohne Verhältniswert, Grenze oder Ampel [E-214].

**Wie gut ist Gesamt-RPE × Minuten?** Etabliert (Session-RPE nach Foster) und für CrossFit-artiges Training geprüft: starker Zusammenhang mit einer Belastung aus der Herzfrequenz bei „Fran“ und „Fight Gone Bad“ (r = 0,83 bis 0,87, 13 Männer; [Tibana u. a. 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC6162408/)); in einer zweiten Studie trennte sie harte von lockeren Einheiten besser als die Herzfrequenz (8 Männer; [Falk Neto u. a. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7435063)). Grenzen: kleine Gruppen; sie misst das ganze Training, nicht einen Muskel oder ein Muster. Die RPE sank bis 30 Minuten nach dem Ende, deshalb immer etwa zum gleichen Zeitpunkt eintragen.

## Kritik und offene Punkte

- **„Ausführlich“ geht nur automatisch.** Wenn Tobi Belastung selbst eintragen muss, wird das Protokoll lückenhaft. Deshalb muss jede Übung in der Bibliothek sauber attribuiert sein (Gruppen, Muster, Muskeln, CT-Regionen, Kontakte je Rep). Die Bibliothek wird damit noch wichtiger.
- **Soll ≠ Ist.** Bei AMRAP, Death By und Ladders steht die tatsächliche Arbeit erst nach dem Workout fest. Ohne erfasstes Ergebnis ist das Protokoll nur eine Schätzung – das muss sichtbar sein.
- **Tonnage ist bei MetCon nur begrenzt aussagekräftig** (100 × 24 kg Swings ≠ 10 × 240 kg Deadlift). Entschieden: Tonnage nur zur Anzeige, gesteuert wird über Wdh/Sätze je Muster und Session-Load [E-013].
