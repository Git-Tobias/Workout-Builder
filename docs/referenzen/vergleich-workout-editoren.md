# Vergleich: Workouts erstellen in anderen Apps – und Review unseres Konzepts

_Stand: 15.12.2026 · Anlass: Tobis Frage, ob Inhalt und Aufbau Sinn ergeben, verglichen mit anderen Apps, dem etablierten Weg und Liftosaur. Vorschläge sind [Annahme], bis Tobi sie bestätigt._

## Maßstab: Tobis Leitbild [E-065]

> Ein **intuitiver, benutzerfreundlicher, übersichtlicher und klarer Editor**, in dem ich **alle Trainingsvariablen sehe und anpassen** kann und die **Gesamtbilanz** des Workouts sehe. Dann starte ich das Workout und werde **schnell und gut hindurchgeführt**. Vorher oder nachher speichere ich es, **bewerte** es, passe es an und mache **Kopien**, um ähnliche Workouts zu entwerfen.

Daraus ergibt sich der **Kernkreislauf** der App, an dem sich alles messen lassen muss:

```
Bauen (alle Variablen + Gesamtbilanz) → Starten → geführt durchs Workout → Ergebnis + Bewertung
      ▲                                                                              │
      └────────── speichern · anpassen · kopieren für ähnliche Workouts ◄────────────┘
```

## Wie andere Apps Workouts aufbauen

| App | Aufbau eines Workouts | Was auffällt | Quelle |
|---|---|---|---|
| **Wodify** (Box-Software) | Workout = mehrere **Komponenten**, jede mit eigener **Wertungsart** (For Time, AMRAP Runden+Wdh, Last, Wdh je Runde, Kalorien, „keine Wertung“), dazu Rx/Rx+ | Etablierter CrossFit-Standard: jeder Teil wird für sich gewertet | [Wodify: Measures](https://help.wodify.com/hc/en-us/articles/208736778-Understand-Measures-for-Scoring-Workouts) |
| **TrainHeroic** (Coaching) | Sessions aus **Blöcken**, Circuits für ungewertete Teile, Supersets per Verknüpfung; Programme, Sessions, Circuits und Übungen in einer **Bibliothek** wiederverwendbar; Kalender mit Kopieren/Verschieben; automatisches Speichern | Bibliothek auf allen Ebenen, nicht nur für Übungen | [TrainHeroic Create](https://www.trainheroic.com/create) |
| **Hevy** (Krafttracker) | **Routinen** (ein Workout) in **Ordnern**, Programme = mehrere Routinen; Supersets per Menü; eigene Übungen mit Equipment | Sehr einfache Bedienung am Handy, Ordner statt Tags | [Hevy Hilfe](https://help.hevyapp.com/hc/en-us/articles/34953606698903-Build-a-Workout-Program-Create-Organize-Routines) |
| **Liftosaur** | **Text zuerst**: eine Übung je Zeile („Bench Press / 3x8-12 @8“), Wochen `#`, Tage `##`; UI zum Umsortieren darüber; **Progressionsregeln** je Übung; Editor zeigt **Volumen je Muskelgruppe** pro Tag/Woche live | Schnellste Eingabe für Kenner; Live-Volumen = unsere Live-Bilanz je Muster | [Liftosaur Editor](https://www.liftosaur.com/blog/posts/new-experimental-program-editor), [Liftoscript](https://www.liftosaur.com/doc/liftoscript) |
| **The WOD Generator** | Zufall aus kuratierter Bibliothek, Ersetzen nach Muster | Für uns vorerst nicht maßgeblich (E-053) | [Referenz](thewodgenerator.md) |
| **Tabata Timer** (Tobis Timer) | Timer mit Intervallen und Übungsnamen, kein Workout-Modell | Mindeststandard für den Timer (E-052) | [Referenz](crossfit-timer.md#tobis-timer-tabata-timer) |

## Urteil: Ergibt unser Aufbau Sinn?

**Ja, er entspricht dem etablierten Weg und geht an zwei Stellen darüber hinaus.**

| Unser Konzept | Etabliert? | Bewertung |
|---|---|---|
| Workout = Module untereinander, Übungen darin (E-053, E-062) | ja: Wodify-Komponenten, TrainHeroic-Blöcke, Hevy-Supersets | richtig; eine Ebene ist auch dort üblich |
| Bibliothek für Übungen und Workouts, Module speicherbar | ja: TrainHeroic auf allen Ebenen | richtig |
| Geplantes Workout als Kopie (E-061) | ja: Hevy fragt „Routine aktualisieren oder Original behalten?“ | richtig |
| Live-Bilanz je Muster beim Bauen | Liftosaur macht das je Muskelgruppe | richtig; bei uns je Muster (E-048) |
| **Timer direkt aus dem Modul** (Fokus-Karte, E-054) | nein: Logbücher und Timer sind sonst getrennte Apps | **unser größter Vorteil** |
| **Muster- und ausstattungsbewusste Filter, Filterprofile** (E-058, E-064) | kaum | **zweiter Vorteil** |

## Lücken im Vergleich (Vorschläge)

1. **Wertungsart je Modul** (wie Wodify). Jedes Modul bekommt eine Wertung mit sinnvollem Standard nach Timer: AMRAP → Runden + Wdh, For Time → Zeit (beim Cap: geschaffte Wdh), EMOM/EXMOM → geschafft je Runde, Tabata/Intervalle → Wdh je Intervall (Summe und niedrigster Wert), Last → schwerste Last, Buy-in/Warm-up → keine Wertung. Damit sind Bestergebnis, Verlauf und Vergleich je Modul eindeutig. **Als klare Lücke direkt eingetragen** ([15](../grundlagen/15-workout-editor-und-bibliothek.md#module), FA-120).
2. **Rx / Scaled je Übung im Editor.** Stand bisher nur beim zurückgestellten Generator (FA-06). Vorschlag: je Übung optional eine leichtere Variante hinterlegen (Last, Wdh oder Ersatzübung), im Timer umschaltbar; Ergebnis merkt sich Rx/Scaled [F-79].
3. **Schnelleingabe als Text** (wie Liftosaur und das Whiteboard): „AMRAP 20: 15x KB Swing w/ 32kg, 10x Push-up …“ tippen oder einfügen, die App baut daraus Module und Übungen. Ergänzt Drag & Drop und ist am Handy oft schneller. Bisher Kann (FA-106); Vorschlag: auf Soll heben [F-80].
4. **„Nächstes Mal“-Vorschlag** (abgeleitet von Liftosaurs Progression, ohne etwas zu erzeugen): Nach „zu leicht“ oder einem Bestergebnis schlägt die App für die nächste Durchführung eine Anpassung vor (z. B. +4 kg, +1 Runde, kürzeres Cap); Tobi nimmt an oder nicht [F-81].
5. **Programme/Wochenvorlagen** (wie Hevy-Programme, Liftosaur-Wochen): mehrere gespeicherte Workouts als Woche zusammenfassen und mit einem Klick in den Kalender legen. Eher später [F-82].
6. **Ordner zusätzlich zu Tags?** Hevy zeigt, dass Ordner am Handy einfacher sind als Tags. Vorschlag: bei Tags bleiben und die Filterprofile (E-064) als „intelligente Ordner“ nutzen; keine eigene Ordnerebene [Annahme].

## Kritik am bisherigen Aufbau (ehrlich)

- **Vision und Szenarien waren veraltet.** 01 und 02 beschrieben noch den Generator. **Direkt korrigiert** (siehe [01](../grundlagen/01-vision-und-ziele.md), [02](../grundlagen/02-nutzer-und-szenarien.md)).
- **Zu viele Muss-Anforderungen.** 07 enthält rund 80 Anforderungen mit „M“. Eine erste Version mit allem wäre ein Jahr Arbeit. Es fehlt ein klarer **MVP-Schnitt**. Vorschlag: Das MVP ist genau der **Kernkreislauf aus dem Leitbild** (Editor mit Variablen und Gesamtbilanz, Timer mit Fokus, Speichern, Bewerten, Kopieren); alles andere (Intervals.icu, Liftosaur-Import, „Was passt heute?“, Klangschema im Detail …) kommt in Ausbaustufen. Als nächstes Dokument [F-83].
- **Leitbild-Check des Editors:** „Alle Variablen sehen“ und „übersichtlich“ ziehen gegeneinander. Lösung im Konzept: in der Übungszeile nur das Wichtigste (Dosierung, Last, Ziel-RPE), alles Weitere aufklappbar; die Gesamtbilanz immer sichtbar (PC rechts, Handy als einklappbare Leiste oben). Das muss im Prototyp früh mit echten Workouts getestet werden.
- **Begriffe** schwankten (Vorlage, Workout, Modul, Block, Segment, Teil). **Direkt vereinheitlicht** im Glossar ([03](../grundlagen/03-domaene-crossfit.md#glossar-auszug-wird-erweitert)).
- **Die Doku wächst schneller, als man sie lesen kann.** 15 Grundlagen-Dokumente und 64 Entscheidungen. Vorschlag: vor der Freigabe von Phase 1 eine zweiseitige **Zusammenfassung** „So funktioniert die App“, die du in zehn Minuten prüfen kannst.
- **Datenmodell noch nicht geprüft.** Module, Übungen, Wertungen, Kopien, Bewertungen und Filterprofile hängen eng zusammen. Das gehört an den Anfang von Phase 2, bevor Oberflächen entstehen.
