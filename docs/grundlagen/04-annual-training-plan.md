# 04 – Annual Training Plan (ATP)

_Status: Entwurf v0.2 – jetzt auf Basis von Tobis echtem ATP. Vollständige Referenz: [ATP-Kontext](../referenzen/atp-kontext.md) (Snapshot ohne persönliche Daten)._

## Was der ATP ist [beantwortet F-05, F-06, F-07]

- Eine Excel-Datei (`ATP_2027.xlsx`) für **Hybridtraining**: Ausdauer (Run, Ruck, Ride, Swim, Row, AirBike), MetCon und Krafttraining.
- **Spalten = ISO-Kalenderwochen, Zeilen = Planungsgrößen**, vom Groben (Gesamtumfang) zum Feinen (Sportart, Zone, Kraftmuster).
- Der ATP liefert **Wochenziele**, keine konkreten Einheiten. Übungen, Gewichte, Satzschemata und Intervallstrukturen entstehen heute in **Intervals.icu** (Ausdauer) und **Liftosaur** (Kraft).
- **Konsequenz für die App:** Der Workout Builder ist der **„Programmierer“**, der aus Wochenzielen konkrete Einheiten macht – nicht nur ein Ausführer [E-005].

## Planungshierarchie

```
Makrozyklus (Saison/Jahr)
 └─ Mesozyklus (z. B. „Base 2“, mehrere Wochen, Hauptfokus, Erfolgskriterium)
     └─ Mikrozyklus = Woche (Typ: Intro, Base, Build, Overload, Peak, Race, Taper, Deload, Recovery, Test, Transition)
         ├─ Ausdauer: Umfang je Sportart × Zone, Anzahl Einheiten, Pace-Vorgaben
         ├─ Kraft: Einheiten und Sätze je Kategorie (S, H, P, R, CT, MC) und Muster/Muskelgruppe/Region,
         │         Intensität (%1RM), Ziel-RPE, Wdh-Bereiche, Progressionshinweis (Push/Hold/Extend/Reset/Gefühl)
         ├─ MetCon: Minuten in Z3+4/Z5, Format, Belastungsgruppen (Knee, Hinge, Push, Pull, Core, Jump)
         └─ Events (Priorität A/B/C), Notizen
              └─ Einheit (← das erzeugt der Workout Builder)
```

Wochen-Planname: `2026-KW50 · Base 2 · W3 · Build` (ISO-Jahr, KW, Mesozyklus, Woche im Meso, Mikrozyklus-Typ).

## Welche ATP-Größen der Generator nutzt

| ATP-Größe | Beispiel | Nutzung im Workout Builder |
|---|---|---|
| Mikrozyklus-Typ | Build, Deload | Grundcharakter der Woche (z. B. Deload: Volumen −30–50 %, Intensität halten) |
| MetCon-Minuten je Zone | Z3+4: 40 min, Z5: 12 min | Formatzeit inkl. Pausen; Zone vorerst nur Anzeige, keine vorrangige Planungsgröße (E-011) |
| MetCon-Format | AMRAP, EMOM, „AMRAP 12 + Tabata“ | Format vorgegeben oder frei |
| MC-Belastungsgruppen | Knee 1 · Hinge 1 · Push 2 · Pull 1 · Core 0 · Jump 1 | Welche Gruppen als Hauptübung vorkommen sollen (je Einheit zählt eine Gruppe einmal) |
| Kraft S/H | SQ 4 Sätze @ 80 % @8 → 5–6 Wdh | Nicht generiert (Liftosaur, E-009); nur als Kontext für Ermüdung (z. B. schweres DL am Folgetag) |
| P, R, CT | PH 6 Sätze; R 100 Kontakte (Stufe mittel); ACH 4 Sätze | Nicht generiert; Kontext für Belastung (R-Kontakte + MC-Jump → Achillessehne) |
| Ausdauer je Sportart × Zone | Run Z6: 2 E · je 4x90 s · 3:20 /km | Nicht generiert (Intervals.icu); Kontext für Belastung (Laufumfang, harte Tage) |
| Progression | Push, Hold, Extend, Reset, Gefühl | Lastwahl gegenüber Vorwoche |
| Events | A-Wettkampf in KW 20 | Taper, Wettkampfnähe |

## Rechenregeln, die die App vom ATP übernimmt

- **Ziel-Wdh aus %1RM und RPE** (S): konservative Max-Wdh aus `tbl_Intensitaet` (Nuzzo et al. 2024) − RIR, abgerundet, mindestens 1.
- **Intensität aus Wdh und RPE** (H): höchste %1RM-Stufe, deren Mittelwert ≥ Wdh + RIR.
- **RIR = 10 − RPE** (Zourdos et al. 2016).
- **Klimmzug/Dip-1RM** = Körpergewicht + Zusatzlast.
- **Netto vs. Brutto:** geplant wird netto; MetCon zählt die ganze Formatzeit inkl. Pausen, plus statische Zeit (Ein-/Auslaufen, Standard 15 min).
- **Kombinierte Einheiten** (mehrere Zonen in einer Einheit) zählen nur in einer Zone, der Umfang aber in jeder → in der App ist das der Normalfall: eine Einheit = mehrere Segmente.
- **Eingabeformate** `h:mm`, `m:ss`, `n x s`, km mit Komma, Wdh-Bereich „8-10“, „90/80/70“ – Pace und Dauer immer als eigene Typen.

## Sportartübergreifende Regeln (aus ATP Abschnitt 5)

- **Achillessehne:** Run, Ruck, Reactives, CT und MetCon-Jump belasten sie gleichzeitig → Jump-lastige MetCons zählen in die Wochenbelastung mit.
- Hinge-lastige MetCons (viele Swings) nicht direkt vor schwerem Kreuzheben oder einem langen Ruck.
- Schweres Waden-HSR nicht am Tag vor einem harten Lauf.
- Row belastet LBK, SHO, ELB (Griff).

## Wie die ATP-Daten in die App kommen [F-30]

| Weg | Vorteile | Nachteile |
|---|---|---|
| Excel-Import (Blatt „Vier Wochen“ bzw. Tabellen `tbl_*`) | Direkt aus der Quelle | Abhängig vom Excel-Layout; jede Layoutänderung bricht den Import |
| **Definierte Austauschdatei (JSON) aus dem ATP-Projekt** | Stabile Schnittstelle, versionierbar, testbar | Zusätzlicher Export-Schritt im ATP-Projekt |
| Über Intervals.icu (Wochenziele, Phasen) | Bereits geplant im ATP-Projekt | Kraft und MetCon-Gruppen fehlen dort |
| Manuelle Eingabe der Wochenziele in der App | Unabhängig | Doppelte Pflege |

**Entschieden [E-083]:** Tobi gibt die Wochenziele **von Hand** in der App ein (mit „Vorwoche kopieren“). Welche Felder genau, klärt [F-96]. Eine versionierte Austauschdatei (JSON) aus dem ATP-Projekt bleibt eine spätere Möglichkeit, um die doppelte Pflege zu sparen.

## Kritik und offene Punkte

- **Der ATP ist weit mehr als CrossFit.** MetCon ist eine von acht Sportarten. Entschieden: Die App konzentriert sich auf MC und nutzt den Rest nur als Kontext [E-009].
- **Überschneidung mit Intervals.icu und Liftosaur:** Beide können Teile dessen, was ein Generator liefern würde (strukturierte Ausdauer-Workouts mit Uhr-Sync bzw. Kraftprogramme mit Liftoscript). Wir sollten sie nicht nachbauen, sondern gezielt ergänzen [F-31].
- **1RM-Werte sind per Epley aus 6 Wdh geschätzt.** Für MetCon-Lasten reicht das; für S-Arbeit mit ≥ 85 % ist die Schätzung unsicher. Die App sollte Lasten aus Ergebnissen nachschärfen.
- **Zwei Quellen der Wahrheit:** Die ATP-Kontextdatei ist ein Snapshot. Ohne feste Schnittstelle laufen ATP und App auseinander.
