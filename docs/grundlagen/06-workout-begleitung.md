# 06 – Workout-Begleitung (Timer und Anzeige)

_Status: gültig. Hier steht das **Warum**: Aufbau, Regeln und Gründe. Was der Timer genau zeigt und jede Taste tut, steht in der [Spezifikation Timer](../spezifikation/timer.md), alles nach dem Workout in [Danach](../spezifikation/danach.md). **[später]** = beschlossen, noch nicht gebaut ([Liste](17-mvp.md#beschlossen-aber-noch-nicht-gebaut-stufe-2))._

## Grundidee: Ein Workout ist eine Abfolge von Abschnitten

Statt für jedes Format einen eigenen Timer zu bauen, beschreibt die App jedes Workout als **Module untereinander** (E-053, E-062). Aus jedem Modul rechnet der Timer seine **Abschnitte** aus. Jeder Abschnitt hat:

- eine **Art** (Arbeit, Pause, Vorlauf, Übergang),
- eine **Endbedingung** (feste Dauer, „bis erledigt“ mit optionalem Cap),
- einen **Inhalt** (Übungen mit Menge, Last, Ziel).

Damit lassen sich alle Formate aus [03](03-domaene-crossfit.md) abbilden, auch Kombinationen. Aufbau der Module: [15](15-workout-editor-und-bibliothek.md#module).

**Buy-in und Buy-out [E-040]** sind eigene Module vor und nach dem Hauptteil. Beispiel aus Tobis Workouts: Buy-in (Tabata Airbike) → AMRAP 20 min → Buy-out (20 cal Airbike, For Time). Die AMRAP-Uhr startet erst nach dem Buy-in und gilt nur für die Runden.

- **Gesamtzeit:** klein oben, immer dann, wenn die große Uhr nur einen Abschnitt zeigt [E-124, E-129].
- **Übergänge:** direkt, Pause oder Countdown, je Modul einstellbar [E-102]. Mit „AMRAP in der Restzeit“ teilt sich ein AMRAP die Uhr mit dem For Time davor.
- **EMOM und „Alle X Minuten“ mit mehreren Übungen [E-039]:** In jedem Fenster eine ganze Runde, der Rest ist Pause. Mit „Im Wechsel“ je Fenster eine Übung, reihum [E-255].
- **Einschub „alle X Minuten“ [E-042, E-264]:** Zusätzlich zum Hauptteil läuft ein Takt, z. B. „AMRAP 20, alle 4 min 10 Burpees“. Die Uhr des Hauptteils läuft weiter, der Einschub unterbricht die laufende Übung, danach geht es an derselben Stelle weiter. Er zählt in die Mengen je Muster (ein Einschub = ein Satz), nicht in die AMRAP-Wertung. Der erste kommt nach dem ersten Abstand, angekündigt 5 s vorher; nicht bei EMOM und Intervallen. Im Timer ist er immer die letzte Zeile der Liste und zählt herunter ([timer.md](../spezifikation/timer.md)).

## Timer-Katalog [E-012]

Alle gängigen CrossFit-Formate aus fünf Timern:

| Format | So gebaut |
|---|---|
| **For Time**, RFT, Chipper | For Time mit Runden oder Schema, Cap auf Wunsch, Pause zwischen den Runden auf Wunsch (E-186) |
| **AMRAP** | AMRAP mit Dauer, oder in der Restzeit des Moduls davor (E-102) |
| **EMOM**, E2MOM, „Alle 3:00“, Every X for Y | EMOM mit Intervall und Runden, in jedem Fenster alle Übungen (E-039) |
| **EMOM im Wechsel** (ungerade Minuten A, gerade B) | EMOM mit „Im Wechsel“: in jedem Fenster eine Übung, reihum (E-255) |
| **Tabata**, Intervalle, Stationen | Intervalle mit Arbeit, Pause und Runden; die letzte Pause lässt sich weglassen, die Arbeit kann je Stufe länger oder kürzer werden (60-45-30, E-265) |
| **Pause** | eigenes Modul |
| **Ladder** | Schema „1 bis 10“ oder 21-15-9 bei For Time, AMRAP oder EMOM (E-102) |
| **Death By** | EMOM mit steigendem Schema (E-102), als Vorlage „Death By“ mit 20 Runden (E-255) |

**Zählrichtung [E-014]:** Der Standard folgt der CrossFit-Konvention: For Time zählt hoch, AMRAP, Intervalle und Pausen zählen herunter. Umschalten lässt sie sich nicht [E-259].

Für alle Timer gilt: Vorlauf (Standard 10 s, einstellbar), 3-2-1 vor jedem Start, Pause und Fortsetzen, vorzeitig beenden, Runden zählen per Tippen, automatisch gespeichert nach jedem Tipp (FA-84).

## Einseitige Übungen: Seitenlogik im Timer [E-028, E-127]

Ob eine Übung **einseitig** ist, steht im Steckbrief ([12](12-bewegungsbibliothek.md)). Die Menge gilt immer **je Seite** [E-031, E-037].

| Seitenablauf | Was der Timer macht |
|---|---|
| **nacheinander** | zwei Zeilen, „Links“ und „Rechts“, damit auffällt, dass beide Seiten drankommen (Tobi, 17.12.) |
| **abwechselnd** | eine Zeile „je Seite, abwechselnd“ |
| **Seite je Runde** | Runde 1 links, Runde 2 rechts …; bei ungerader Rundenzahl weist der Editor darauf hin |

- Startseite ist links. Zeit-Übungen zählen mit beiden Seiten. Wer nur eine Seite trainieren will, schreibt es als Notiz an die Übung [E-259].
- **Zählung:** 10/10 sind **10 Wdh** und **ein Satz** (wie im ATP) [E-031], „7 alternating“ sind 7 [E-037]. Bei „Seite je Runde“ ergeben zwei Runden einmal beide Seiten. Nur die Wertung am Whiteboard („+ 12 Wdh“) zählt jede Wdh einzeln. Die doppelte Arbeitszeit steckt in der Dauer und damit im Session-Load.

## Geräte im Training [E-016]

- **Smartphone:** Hochformat, ein Blick = eine Information.
- **PC oder Laptop mit großem Bildschirm:** aus 3–5 m lesbar, Bedienung mit Leertaste, Tastatur oder Maus. Im Querformat stehen Uhr und Tasten links und die Runde rechts, das ganze Fenster zeigt die Farbe von Arbeit oder Pause [E-103, E-261].

Die App zeichnet **keine Herzfrequenz** auf und verbindet **keinen Pulsgurt** [E-026]; das macht die Uhr.

## Anzeige während des Workouts

Priorität von oben nach unten: **Zeit** sehr groß · **Runde x von y** · **Übung im Fokus** mit Menge, Last, Ziel und Seite · die übrigen Übungen kleiner · darunter klein der dauerhafte **Hinweis** aus dem Steckbrief und die **Notiz** nur für dieses Workout [E-049].

**Arbeit und Pause von Weitem erkennbar [E-122]:** Die ganze Fläche wechselt die Farbe, weich über 0,5 s. Die Statuszeile sagt es zusätzlich in Worten; Farbe steht nie allein.

### Übung im Fokus bei zeitgesteuerten Modulen [E-054]

Läuft ein Modul **nur auf Zeit** (Tabata, Intervalle, EMOM nur mit Zeit-Übungen), weiß die App, welche Übung dran ist, und rückt sie von selbst in den Vordergrund. In der Pause steht schon die **nächste** im Fokus, damit man Gerät und Gewicht greifen kann. Die Übungen laufen **reihum**; blockweise geht mit zwei Modulen [E-259].

**Selbstgesteuerte Module (AMRAP, For Time, Runde im EMOM-Fenster) [E-055]:** Hier weiß die App nicht, wann eine Übung fertig ist. Die ganze Runde bleibt sichtbar, der Fokus springt **freiwillig** per Tippen weiter. Ein automatischer Wechsel nach geschätzter Zeit wäre ungenau und würde stören.

### Haltezeiten und Zeit-Übungen [E-122, E-123, E-127]

- Übungen mit fester Zeit (Plank 30 s) zeigen im Fokus einen Ladebalken und die Restsekunden, mit Ton zu Beginn und Ende. Ist die Zeit um, geht es **von selbst** weiter; nach der letzten Übung schließt die Runde ab.
- **Vorbereitung** vor jeder Haltezeit (Standard 3 s, im Profil für alle einstellbar), damit man in Position kommt. Sie entfällt, wenn die Runde selbst schon mit 3-2-1 beginnt. Je Übung einstellbar ist sie nicht [E-281].

### Schema im Timer [E-102]

Hat ein Modul ein Schema ([15](15-workout-editor-und-bibliothek.md#wiederholungsschema-je-modul-e-102)), steht oben die ganze Folge mit der aktuellen Stufe (✓21 · **15** · 9); jede Übung zeigt die Zahl dieser Runde, bei Faktor schon umgerechnet („30 Double Under“).

## Bedienung [E-043, E-127, E-130 bis E-132, E-210]

Wenige große Tasten, alles auch mit der Tastatur. Grundsätze:

- **„Weiter“ überspringt nur den laufenden Abschnitt**, nie das Modul oder das Workout.
- **Runden zählen ist freiwillig**; Runden und Wdh lassen sich danach immer nachtragen.
- **Fehltipps sind harmlos:** Die letzte Runde und ein versehentliches Ende lassen sich eine Minute lang zurücknehmen [E-345], ein Tipp kurz nach einem automatischen Wechsel zählt nicht, und Beenden steckt unter „Mehr“.
- **„Ablauf“** zeigt ab zwei Modulen das ganze Workout, ohne die Uhr anzuhalten.
- **Bildschirm bleibt an** (Wake Lock). Die App ist im Training immer sichtbar; Ton bei gesperrtem Bildschirm ist kein Ziel [E-033].

Alle Tasten und Zustände: [Spezifikation Timer](../spezifikation/timer.md#tasten--zustand-p-01).

## Mengen [E-049]

Wdh · Zeit · Kalorien · Meter · **Max**. Ohne Ziel-RPE heißt Max: so viele wie möglich; mit Ziel-RPE sagt sie, wann Schluss ist („bis RPE 8“, E-211). Für Muster-Zahlen, Dauer und Belastung schätzt die App Max aus dem Tempo der Übung; nach dem Workout trägt man die echten Wdh ein.

## Aus der Timer-Recherche [E-044, E-045]

Vorbilder: [Referenz CrossFit-Timer](../referenzen/crossfit-timer.md). Tobi hatte alles eingeplant und am 28.12.2026 gestrichen, was davon noch offen war [E-281]:

| Was | Stand |
|---|---|
| Briefing wie am Whiteboard mit geschätzter Dauer und „Bereitlegen“ (FA-79), auf Wunsch nur für heute leichter oder schwerer (E-298) | ✓ |
| Zeiten je Runde nach dem Workout (FA-81) | ✓, mit schnellster, langsamster und Vergleich zum Ende [E-289]; ohne Soll |
| Letzte Pause weglassen, Übergang mit Countdown (FA-83) | ✓ |
| Automatisch speichern, auch mitten im Workout (FA-84) | ✓ |
| Pacer: vor oder hinter Plan (FA-80) | gestrichen [E-281] |
| Ansagen: nächste Übung, Halbzeit, letzte Runde (FA-82, E-113) | gestrichen [E-281] |
| Takt-Signal, Handy als Fernbedienung (FA-85) | gestrichen [E-281] |
| Notiz mitten im Workout (FA-85) | später oder nie |

## Klänge und Vibration [E-050, E-051, E-201, E-224, E-342]

- **3-2-1 vor jedem zeitgesteuerten Start** [E-050], dann der Startton. Bei AMRAP und For Time beginnt die nächste Runde, wenn man fertig ist; dort gibt es 3-2-1 nur vor Start und Ende der Uhr.
- **Vibration** als zweites Signal: kurz beim Tippen, deutlicher bei Start, Wechsel und Ende.
- Lautstärke in vier Stufen, Endspurt und Vibration abschaltbar. Eigene Klangdateien gibt es nicht [E-259].

### Klangschema: jedes Ereignis klingt anders [E-051]

| Ereignis | Klang | Stand |
|---|---|---|
| Vorwarnung 3-2-1 | drei kurze, hohe Pieps | ✓ |
| Arbeit beginnt | **ein** klarer Ton, einmal je Runde; im AMRAP mit jedem „Runde +1“ [E-342] | ✓ |
| Pause oder Übergang beginnt | zwei gleiche, tiefere Töne; im EMOM auch nach „Runde fertig“ [E-342] | ✓ |
| Endspurt: 10 s vor Ende der Arbeit [E-201] | drei kurze, tiefe Klopfer | ✓ |
| Vorbereitung, Beginn und Ende einer Haltezeit [E-122] | leiser Pieper, heller Ton, fallender Ton | ✓ |
| Workout-Ende | Schlusston | ✓ |
| Letzte Runde beginnt [E-260] | statt des Starttons **zwei** Töne nach oben, der zweite lang | ✓ |
| Einschub: 5 s vorher [E-264] | zwei lange, tiefe Töne nach oben; Halbzeit und Seitenwechsel bekommen keinen [E-259] | ✓ |
| Pause-Taste, Fortsetzen, Runde zurück | nur Vibration [E-224] | ✓ |

**Regeln:** Unterscheidbar über Tonhöhe und Muster, nicht über Klangfarbe, denn die geben Handy-Lautsprecher schlecht wieder. Steigend = Start, fallend = Ende, lang = wichtig. Nie zwei Klänge gleichzeitig; der wichtigere gewinnt. Alle Klänge entstehen im Browser (Web Audio) und werden im Voraus eingeplant, damit sie pünktlich kommen; so gibt es auch keine Lizenzfragen.

## Brutto-Zeit [E-011]

Geplant wird die Formatzeit mit Pausen. Dauert die Einheit länger, sind Warm-up und Cool-down eigene Module; dann stimmt die Brutto-Zeit von selbst.

## Nach dem Workout [E-040, E-085, E-177, E-213]

Ergebnis je Modul ist aus den Tipps vorausgefüllt (Runden und Wdh änderbar; die Zeit bei For Time **[später]**). Je Übung mit Gewicht: echtes Gewicht, echte Wdh und RPE; daraus folgen die Vorschläge zu Wdh, Gewicht, Tempo, Runden und Schema für das nächste Mal [E-288, E-296] und der 1RM-Hinweis ([12](12-bewegungsbibliothek.md)). Dazu Sterne, Gesamt-RPE und Notiz. Das Ergebnis füllt Kalender, Wochenbilanz und Fortschritt ([11](11-belastung-und-kalender.md)).

## Übersicht im Intervals.icu-Kalender [E-009]

**[später]**, hängt am Browser-Test F-62. So soll es werden:

- **Vor dem Workout** ein geplanter Eintrag, z. B.:

  ```
  Titel:        MC · E2MOM 20 · Z3+4
  Beschreibung: 10 Runden, alle 2 min:
                • 10 Push-ups
                • 10 KB Swings (24 kg)
                • 10 KB Snatches (16 kg, 5/5)
                Muster: Push · Hinge
  Dauer:        35 min brutto
  ```

  Die Zone ist nur Anzeige, keine Planungsgröße [E-011]. Die App bleibt die Quelle; Änderungen in Intervals.icu fließen nicht zurück.
- **Nach dem Workout** hängt die App ihre Infos an die Aktivität der Uhr an, statt eine eigene hochzuladen [E-026]: Übungen, Wdh, Lasten, Ergebnis, RPE, Session-Load, Notiz.
- **Ohne Aufzeichnung** legt sie eine eigene Aktivität an [E-032]; taucht später doch eine von der Uhr auf, wandern die Infos dorthin, und die eigene wird nach Rückfrage gelöscht [E-034].

## Kritik und offene Punkte

- **Tippen je Runde** liefert wertvolle Daten, ist aber eine Zusatzaufgabe mitten im Workout. Es bleibt freiwillig.
- **Death By** geht nur von Hand: Die App weiß nicht, wann man es nicht mehr schafft, und wertet dann „vorzeitig beendet“.
