# 04 – Annual Training Plan (ATP)

_Status: gültig. Beschreibt Tobis Jahresplan und was die App davon nutzt. Vollständige Referenz: [ATP-Kontext](../referenzen/atp-kontext.md) (Schnappschuss ohne persönliche Daten)._

## Was der ATP ist [F-05, F-06, F-07]

- Eine Excel-Datei für **Hybridtraining**: Ausdauer (Run, Ruck, Ride, Swim, Row, AirBike), MetCon und Krafttraining.
- **Spalten = ISO-Kalenderwochen, Zeilen = Planungsgrößen**, vom Groben (Gesamtumfang) zum Feinen (Sportart, Zone, Kraftmuster).
- Der ATP liefert **Wochenziele**, keine fertigen Einheiten. Übungen, Gewichte und Intervalle entstehen in **Intervals.icu** (Ausdauer), **Liftosaur** (Kraft) und für MetCon in **MetCon Buddy**.

## Vom Jahr zur Einheit

```
Makrozyklus (Saison, Jahr)
 └─ Mesozyklus (z. B. „Base 2“, mehrere Wochen, Hauptfokus, Erfolgskriterium)
     └─ Mikrozyklus = Woche (Typ: Intro, Base, Build, Overload, Peak, Race, Taper, Deload, Recovery, Test, Transition)
         ├─ Ausdauer: Umfang je Sportart und Zone, Anzahl Einheiten, Pace           → Intervals.icu
         ├─ Kraft: Einheiten und Sätze je Kategorie und Muster, %1RM, Ziel-RPE       → Liftosaur
         └─ MetCon: Einheiten und Minuten, Gruppen (Knee, Hinge, Push, Pull, Core, Jump)
              └─ Einheit: baut Tobi in MetCon Buddy selbst [E-053]
```

Wochenname: `2026-KW50 · Base 2 · W3 · Build` (ISO-Jahr, KW, Mesozyklus, Woche im Mesozyklus, Typ).

## Was die App davon nutzt

Tobi trägt die Wochenziele **von Hand** ein; eine Tabelle über mehrere Wochen hält den Aufwand klein [E-083, E-119, E-325]. Die Wochennamen eines Mesozyklus erzeugt ein Blatt auf einmal [E-310]. Felder und Grenzen stehen in der [Spezifikation](../spezifikation/kalender.md).

| ATP-Größe | In der App |
|---|---|
| MetCon-Einheiten der Woche | Ziel „Einheiten“; die Vorschläge verplanen es ganz [E-220] |
| MetCon-Minuten | Ziel „Minuten“: ganze Formatzeit mit Pausen, wie im ATP; nicht nach Zonen getrennt [E-011] |
| Einheiten je MC-Gruppe | Ziel je Bewegungsmuster in Einheiten, auf Wunsch zusätzlich Wdh [E-088]. Knee wird zu Squat oder Lunge ([13](13-bewegungsmuster.md)) |
| Wochenname | steht über der Woche. **Nur ein Name:** Deload, Taper oder Peak ändern keinen Vorschlag, das ist zu individuell [E-220] |
| Format, Zone, Progression, Events, Ausdauer, Kraft | nicht in der App; Intervals.icu und Liftosaur bleiben die Quelle [E-009] |

Den Rest der Woche (harte Läufe, schweres Kreuzheben) kennt die App nicht. Erst mit Intervals.icu könnte sie andere Einheiten grau daneben zeigen [E-108] **[später]**.

## Rechenregeln, die die App vom ATP übernimmt

- **Wdh und %1RM:** Tabelle `tbl_Intensitaet` nach Nuzzo et al. 2024; daraus Start-Arbeitsgewichte, Last nach Ziel-RPE und e1RM ([11](11-belastung-und-kalender.md)).
- **RIR = 10 − RPE** (Zourdos et al. 2016).
- **1RM bei Klimmzug und Dip** = Körpergewicht + Zusatz.
- **MetCon zählt brutto:** die ganze Formatzeit einschließlich Pausen. Ein- und Auslaufen zählt nur, wenn es als Modul im Workout steht.
- **Dauer und Pace** sind eigene Eingabeformate (`h:mm`, `m:ss`), nie eine Kommazahl.

## Sportübergreifende Regeln (ATP Abschnitt 5)

Hintergrund für Tobis eigene Planung. Die App warnt nicht davor, sie zeigt beim Planen aber, was am Tag davor und danach liegt [E-214].

- **Achillessehne:** Laufen, Ruck, Reactives, CT und Sprünge im MetCon belasten sie gemeinsam.
- **Hinge-lastige MetCons** (viele Swings) nicht direkt vor schwerem Kreuzheben oder einem langen Ruck.
- **Schweres Waden-Krafttraining** nicht am Tag vor einem harten Lauf.
- **Rudern** belastet unteren Rücken, Schulter und Griff.

## Wie die Ziele sonst in die App kommen könnten [F-30]

Verworfen, solange die Eingabe von Hand reicht: Ein **Excel-Import** bräche bei jeder Änderung am Layout, über **Intervals.icu** fehlen die MC-Gruppen. Falls doch einmal, dann als **Austauschdatei (JSON)** aus dem ATP: stabil, prüfbar, mit Version.

## Kritik

- **Doppelte Pflege:** Ziele stehen im ATP und in der App. Tobi will das so; bei drei bis vier Zahlen je Woche ist es vertretbar.
- **Zwei Quellen:** Der ATP-Kontext ist ein Schnappschuss. Ändert Tobi den ATP, veraltet er still.
- **Kein Blick auf die ganze Belastung:** Solange Läufe und Kraft fehlen, sagt „Belastung“ in der App nur etwas über MetCons.
