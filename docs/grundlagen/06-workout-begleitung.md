# 06 – Workout-Begleitung (Timer und Anzeige)

_Status: Entwurf v0.4 – Timer-Katalog (E-012), Timer-Standard (E-014), Geräte (E-016), keine HF-Aufzeichnung (E-026), Seitenlogik (E-028)._

## Grundidee: Ein Workout ist eine Abfolge von Abschnitten

Statt für jedes Format einen eigenen Timer zu bauen, beschreiben wir jedes Workout als **Sequenz von Segmenten**. Jedes Segment hat:

- eine **Art** (Arbeit, Pause, Vorbereitung/Countdown, Übergang),
- eine **Endbedingung** (feste Dauer, „bis erledigt“ mit optionalem Cap, „bis Tippen“),
- einen **Inhalt** (Übung(en) mit Variablen, Anzeige-Text),
- optional **Wiederholung** (Runden, steigende Reps wie bei Death By/Ladder).

**Module [E-053]:** In Editor und Oberfläche heißen diese Bausteine **Module**; jedes Modul hat einen eigenen Timer aus dem Katalog unten, jedes Modul hat eine Rundenzahl, mehrere Module laufen von oben nach unten (eine Ebene, E-062). Konzept: [15](15-workout-editor-und-bibliothek.md#module).

Damit lassen sich alle Formate aus [03](03-domaene-crossfit.md) abbilden, auch Kombinationen (z. B. Kraftteil mit Pausen-Timer → 3 min Pause → AMRAP 12 → Cash-out).

**Buy-in und Buy-out [E-040]:** Buy-in und Buy-out sind **eigene Segmente vor und nach** dem Hauptteil und werden vollständig durchlaufen. Beispiel aus Tobis Workouts: Buy-in (Tabata Airbike, eigener 20/10-Timer) → AMRAP 20 min (nur die Runden) → Buy-out (20 cal Airbike, For Time). Die AMRAP-Uhr startet erst nach dem Buy-in und gilt nur für die Runden.
- **Anzeige:** groß die Uhr des laufenden Segments (Tabata-Takt, AMRAP-Restzeit, Buy-out-Zeit), klein oben rechts die **Gesamtzeit** des Workouts („Gesamt noch 3:50“, bei For Time hochlaufend „Gesamt 12:05“). Sie steht immer dann da, wenn die große Uhr nur einen Abschnitt zeigt: bei mehreren Modulen und bei Intervallen oder EMOM auch mit nur einem Modul. Bei einem einzelnen AMRAP oder For Time ist die große Uhr schon die Gesamtzeit [E-124, E-129].
- **Übergänge:** Zwischen Buy-in und AMRAP sowie zwischen AMRAP und Buy-out geht es direkt weiter; optional ein kurzer Übergangs-Countdown (z. B. 10 s) [Annahme].
- **Einschub „alle X Minuten“ [E-042]:** Zusätzlich zum Hauptteil kann ein Einschub laufen: alle X Minuten (einstellbar, Vorschläge 2 · 3 · 4 · 5 min) eine feste Übung mit festen Wdh, z. B. „AMRAP 20, alle 4 min 10 Burpees“. Einstellungen und Standards [Annahme]:
  - **Start:** bei 0:00 oder erst nach dem ersten Intervall (Standard: nach dem ersten Intervall, also bei 4:00).
  - **Uhr:** Die Uhr des Hauptteils läuft weiter. Der Einschub unterbricht die laufende Übung; danach geht es dort weiter, wo man aufgehört hat.
  - **Anzeige:** Signal und Ansage 5 s vorher, dann groß die Einschub-Übung mit Wdh; „Fertig“ per Tippen, danach wieder der Hauptteil mit der Stelle, an der man war.
  - **Passt zu:** AMRAP, For Time/Chipper (mit Cap), Intervallen; nicht sinnvoll bei EMOM/EXMOM (dort ist die Zeit schon getaktet).
  - **Zählung:** Die Wdh aller Einschübe gehen in Muster-Zahlen, Sätze (ein Einschub = ein Satz) und Protokoll ein. Die AMRAP-Wertung (Runden + Wdh) zählt nur den Hauptteil; die Zahl der Einschübe wird mit vermerkt.
  - **Generator:** kann einen Einschub vorschlagen, z. B. um ein Muster der Woche aufzufüllen (Pull-ups alle 3 min) [Annahme].
- **EXMOM mit mehreren Übungen [E-039]:** In jedem Fenster eine ganze Runde aller Übungen, der Rest ist Pause. Wird die Runde nicht im Fenster fertig, zeigt die App das an (zählt als „nicht geschafft“) [Annahme]. Die Anzahl der Runden ergibt sich aus der Formatzeit (z. B. 24 min E3MOM = 8 Runden).

## Timer-Katalog [E-012]

Tobi braucht **alle gängigen CrossFit-Timer-Formate**, jeweils mit **Time Cap** und **gebräuchlichen Vorschlägen** (Presets). Tabata und Intervalle sind in den Einstellungen fast gleich, haben aber unterschiedliche Vorschläge (Tabata = kurze Intervalle).

**Zählrichtung:** In jedem Timer frei umschaltbar (hochzählen ab 0 oder runterzählen von der festgelegten Zeit). Der Standard folgt der CrossFit-Konvention [E-014]:
- **For Time / RFT / Chipper:** zählt **hoch** ab 0:00, endet bei Fertig oder beim Time Cap. (Runterzählen vom Cap optional.)
- **AMRAP:** zählt **runter** von der AMRAP-Zeit (sie ist zugleich das Cap). (Hochzählen optional.)

| Timer | Einstellungen | Time Cap | Vorschläge (Presets) [Annahme] |
|---|---|---|---|
| **For Time** (inkl. RFT, Chipper) | Runden (optional), Cap | ja, Pflichtfeld mit Vorschlag | Cap 5 · 8 · 10 · 12 · 15 · 20 · 25 · 30 min |
| **AMRAP** | Dauer | = Dauer | 5 · 7 · 10 · 12 · 15 · 20 min |
| **EMOM / E2MOM / E3MOM / EXMOM** | Intervall (1/2/3/x min), Runden, optional A/B-Wechsel oder mehrere Übungen als ganze Runde je Fenster [E-039] | = Intervall × Runden | EMOM 10 · 12 · 16 · 20 · 30 · E2MOM 10 Runden (20 min) · E3MOM 5–8 Runden · EMOM A/B 16 |
| **Every X for Y** (EXOY) | Intervall, Runden, Cap je Runde | ja, je Runde | alle 3:00 × 5 · alle 4:00 × 5 · alle 5:00 × 4 |
| **Tabata** | Arbeit, Pause, Runden, Blöcke, Pause zwischen Blöcken | = Summe | 20/10 × 8 (klassisch, 4 min) · 2–4 Blöcke mit 1:00 Pause · 20/10 × 10 · 15/15 × 8 |
| **Intervalle** | wie Tabata, plus Stationen | = Summe | 30/30 · 40/20 · 45/15 · 60/60 · 2:00/1:00 · 3:00/1:00 × 5 · 5 Stationen × 3 Runden 40/20 |
| **Death By** (Vorlage) | EMOM mit Schema „Start 1, +1 je Minute“ [E-102] | bis nicht mehr geschafft oder Cap | Start 1, +1 je Minute · Start 2, +2 · Cap 15/20 min |
| **Ladder** (Vorlage) | For Time oder AMRAP mit Schema [E-102] | ja | 21-15-9 · 10-9-…-1 · 1-2-3-… (AMRAP) · 50-40-30-20-10 |
| **Pause / Rest** | Dauer | – | 1:00 · 1:30 · 2:00 · 3:00 · 5:00 |
| **Eigene Sequenz** | beliebige Segmente aneinanderreihen (z. B. „AMRAP 12 + Tabata“; Buy-in → AMRAP → Buy-out [E-040]); optional Einschub „alle X min“ über einen Teil [E-042] | je Segment | gespeicherte eigene Vorlagen |

Für alle Timer:
- **Vorlauf-Countdown** (Standard 10 s, einstellbar), Signale in den letzten 3 s.
- **Warm-up und Cool-down als eigene Segmente**, damit die **Brutto-Zeit** direkt aus dem Workout entsteht (Netto- und Bruttozeiten legt man im Workout fest) [E-011].
- Pausieren/Fortsetzen, Übersicht, Finish (auch vorzeitig), Runden per Tippen/Klick, Zeitkorrektur [E-043].
- Kombinierte Abschnitte und Partner-Modus bleiben „Soll“ bzw. „Kann“.

## Einseitige Übungen: Seitenlogik im Timer [E-028, E-127]

Ob eine Übung **unilateral** (einarmig/einbeinig) oder **bilateral** (beidarmig/beidbeinig) ist, steht als Regler in der Bibliothek ([12](12-bewegungsbibliothek.md)). Für unilaterale Übungen berücksichtigt der Timer die Seiten.

Beim Erstellen des Workouts gibt es dafür Vorschläge und Einstellungen für alle Varianten:

| Einstellung | Möglichkeiten | Beispiel |
|---|---|---|
| **Seitenablauf** | nacheinander (erst eine Seite komplett, dann die andere) · abwechselnd (L/R im Wechsel je Wdh) · nur eine Seite · Seitenwechsel je Runde | 10/10 DB Snatch nacheinander; Alternating DB Snatch; Runde 1 links, Runde 2 rechts |
| **Dosierung** | Wdh je Seite · Zeit je Seite · Wdh/Zeit gesamt | „10/10“ · „30 s je Seite“ · „7x alternating“ = 7 je Seite, abwechselnd [E-037] |
| **Startseite** | links (Standard) · rechts · je Runde wechselnd [Annahme] | – |
| **Seitenwechsel** | bei Zeit: automatisch mit Signal; bei Wdh: per Tippen oder automatisch nach geschätzter Zeit [Annahme] | „Wechsel – rechts“ |

- **Zeitbasierte Workouts:** z. B. Intervall 40/20 mit „30 s je Seite“ → die App plant zwei Arbeitssegmente (links, rechts) und kündigt den Wechsel an. Die Gesamtdauer passt sich an.
- **Umgesetzt im Timer [E-127, E-128]:** nacheinander · abwechselnd · Seite je Runde. Die Dosis gilt immer **je Seite**. **„Nacheinander“ steht als zwei Zeilen** untereinander, „Links“ und „Rechts“, damit sofort auffällt, dass beide Seiten drankommen (Tobi 17.12.). Fokus, Antippen und das Weiter nach einer Zeit-Übung gelten je Zeile; bei Zeit-Übungen ist die Vorbereitung vor „Rechts“ der Seitenwechsel mit eigenem Signal. „Abwechselnd“ als Zeit-Übung dauert doppelt so lang (je Seite). Startseite ist links. „Nur eine Seite“ kommt mit dem Editor.
- **Anzeige [E-127 Tobi per Karte, E-128]:** unter dem Namen neben dem Gerät die Seite: fett „Links“ bzw. „Rechts“ (zwei Zeilen bei „nacheinander“, die Seite der Runde bei „Seite je Runde“), in der Zeile im Fokus in Akzentfarbe; bei „abwechselnd“ „je Seite, abwechselnd“.
- **Gesamtzeiten:** Zeit-Übungen zählen mit beiden Seiten (zweimal Zeit + Seitenwechsel); die Wdh-Zählung bleibt bei E-031/E-037 (je Seite).
- **Seite je Runde mit ungerader Rundenzahl** (EMOM × 5) trainiert eine Seite öfter. Der Editor weist darauf hin und schlägt eine gerade Rundenzahl vor [E-127, von Claude festgelegt].
- **Zählung:** beide Seiten zusammen = **1 Satz** (wie im ATP). Für „Wdh je Muster“ zählt **10/10 als 10 Wdh** (je Seite) [E-031]. „7x alternating“ bedeutet 7 je Seite und zählt als 7 [E-037]. Abgeleitet [Annahme]: „nur eine Seite“ bzw. „Seitenwechsel je Runde“ zählt die Wdh der jeweiligen Runde (Runde 1 links 10 = 10). Die doppelte Arbeitszeit einseitiger Übungen steckt in Netto-/Brutto-Zeit und Session-Load.


## Geräte im Training [E-016]

Die App läuft beim Training auf **einem Smartphone** oder auf **einem Desktop-PC/Laptop mit großem Bildschirm**. Daraus folgen zwei Layouts:

- **Smartphone:** Hochformat, ein Blick = eine Information; Bedienung per großem Tipp-Bereich.
- **Großer Bildschirm:** Querformat, aus 3–5 m lesbar; Zeit, aktuelle Übung, nächste Übung und Runde gleichzeitig sichtbar. Bedienung per Leertaste/Tastatur oder Maus (Hände voller Magnesia: eine große Taste reicht für „Runde fertig“).

## Herzfrequenz [E-026]

Die App zeichnet **keine Herzfrequenz** auf und verbindet **keinen Pulsgurt**. Tobi zeichnet die Aktivität mit Pulsgurt über die Uhr oder eine andere App auf; sie wird mit Intervals.icu synchronisiert. Die App hängt danach ihre Infos an diese Aktivität an (siehe „Nach dem Workout“).

## Anzeige während des Workouts

Priorität von oben nach unten (Lesbarkeit aus 2–3 m, auf großem Bildschirm 3–5 m):

1. **Zeit** (verbleibend oder gelaufen) – sehr groß.
2. **Aktuelle Übung** mit Wiederholungen, Last und **Ziel-RPE**, z. B. „15 Wall Balls · 9 kg · 3 m · @7“ [E-017].
3. **Runde x / y** bzw. Intervall x / y.
4. **Nächste Übung** (kleiner).
5. **Hinweise klein unter der Übung [E-049]:** der dauerhafte Hinweis aus dem Steckbrief und die **Notiz nur für dieses Workout** (z. B. „heute Fokus auf Lockout“), deutlich unterscheidbar; Standard/Scaling-Hinweis auf Wunsch einblendbar.
6. Fortschrittsbalken für Segment und gesamtes Workout.
7. Bei einseitigen Übungen: **Seite** („LINKS“ / „RECHTS“) [E-028].

**Arbeit und Pause von Weitem erkennbar [E-122]:** Die ganze Timer-Fläche wechselt die Farbe. Arbeit = Akzent-Fläche, Pause, Vorlauf und Übergang = dunkle Fläche; der Wechsel blendet weich über (0,5 s). Die Statuszeile sagt es zusätzlich in Worten („Pause · Gleich: Runde 2 von 4“), Farbe ist nie allein. Die Zeit bleibt dabei immer gleich groß. Im EMOM/EXMOM macht „Runde fertig“ den Rest des Fensters zur Pause (E-039).

### Übung im Fokus bei zeitgesteuerten Modulen [E-054]

Läuft ein Modul **nur auf Zeit**, weiß die App genau, welche Übung gerade dran ist. Dann rückt sie die Übungen **nacheinander automatisch in den Vordergrund**, damit Tobi auf einen Blick sieht, was zu tun ist. Beispiel: Buy-in Tabata (Airbike) → Intervall-Block mit vier Übungen; mit jedem Intervall wechselt die große Übungskarte.

**Gilt für:** Tabata, Intervalle (auch mit Stationen), EMOM mit einer Übung je Fenster oder A/B-Wechsel, Death By, Pausen (als Vorschau). Buy-in und Buy-out mit Zeit-Timer genauso.

**Die Fokus-Karte zeigt alles, was zur Übung vorhanden ist** (leere Felder entfallen):

| Feld | Beispiel |
|---|---|
| Übung | KB Swing (Russian) |
| Dosierung und Ziel | 15 Wdh · 8–12 Wdh (Bereich) · 40 s · 15 cal · Max Reps mit Soll-Schätzung „Ziel ≥ 14“ |
| Last und Gerät | 32 kg · 2× 16 kg · Box 60 cm (aus der Ausstattung des Ortes, E-035) |
| Ziel-RPE | ohne; wählbar 6 bis 10 je Übung (E-211) |
| Seite | LINKS / RECHTS bzw. „je Seite“ (E-028, E-037) |
| Hinweise | dauerhafter Hinweis aus dem Steckbrief und Notiz nur für dieses Workout (E-049) |
| Stand | Intervall 3/8 · Station 2/4 · Durchgang 1/3 |

**Ablauf [Annahme]:**
- **In der Pause** steht schon die **nächste** Übung im Fokus („Gleich: …“, mit Last), damit man Gerät und Gewicht greifen kann. Mit der 3-2-1-Vorwarnung (E-050) schaltet die Karte in den Arbeitsmodus.
- Die **übrigen Übungen** des Moduls bleiben klein als Liste sichtbar: erledigt abgeblendet, aktuell markiert, nächste angedeutet. Am großen Bildschirm steht die Liste dauerhaft daneben.
- **Zuordnung Intervall → Übung** legt man beim Bauen fest: *reihum* (Intervall 1 = Übung A, 2 = B, …; Standard), *blockweise* (alle Runden A, dann alle Runden B) oder *eigene Reihenfolge*. Bei unilateralen Übungen wechselt die Seite nach der Seitenlogik (E-028).
- Der Wechsel bekommt den Klang „neue Übung/Runde“ aus dem Klangschema (E-051) und optional eine Ansage des Übungsnamens (FA-82).

**Selbstgesteuerte Module (AMRAP, For Time, Chipper, Runde im EXMOM-Fenster) [E-055]:** Hier weiß die App nicht, wann eine Übung fertig ist. Deshalb: Die ganze Runde bleibt sichtbar, die erste Übung ist markiert; per Tippen bzw. Taste springt der Fokus **freiwillig** zur nächsten Übung (wie das Rundenzählen, E-043). Ein automatischer Wechsel nach geschätzter Zeit je Übung wäre ungenau und würde eher stören; er ist deshalb nicht vorgesehen.

### Haltezeiten und Zeit-Übungen [E-122]

Übungen mit einer festen Zeit (Plank 30 s, Wall Sit, Stationen in Intervallen) zeigen im Fokus einen **Ladebalken**, der sich von links nach rechts füllt; statt der Dosis stehen die **Restsekunden**. Ein **Signalton** markiert Beginn und Ende der Haltezeit.

- **Modul mit Wdh-Übungen:** Man wählt die Zeit-Übung selbst aus (Antippen bzw. Pfeil runter); mit dem Auswählen startet ihre Zeit. **Ist sie um, geht es von selbst weiter [E-127]:** zur nächsten Übung; nach der letzten Übung schließt die Runde ab wie mit „Runde fertig“ (For Time: nächste Runde mit Split, AMRAP: Runde +1, EMOM: Rest des Fensters ist Pause). Der Signalton zum Ende markiert den Wechsel.
- **Modul nur mit Zeit-Übungen oder Intervalle:** Der Timer wählt die Übungen selbst nacheinander aus. For Time schließt die Runde ab, wenn die letzte Übung durch ist; im EMOM ist der Rest des Fensters Pause; ein AMRAP beginnt von vorn und zählt die Runden selbst.

**Vorbereitung vor Zeit-Übungen [E-123]:** Vor jeder Haltezeit läuft eine kurze Vorbereitung (Standard **3 s** in den Einstellungen, im Editor je Übung auf 0 oder höher änderbar). Das Feld zeigt „in 3, 2, 1“, der Balken bleibt leer, ein leiser, tieferer Pieper zählt die Sekunden; danach der Startton. Beginnt die Runde selbst schon mit 3-2-1 (EMOM-Fenster, Intervall, nach dem Vorlauf), entfällt die Vorbereitung für die erste Übung, damit nicht doppelt gezählt wird.

Das ersetzt für diese Fälle die Regel aus E-055: Ein automatischer Wechsel ist hier genau, weil die Zeiten feststehen.

### Übungen und Schritte antippen [E-127]

- **Die Liste scrollt**, wenn sie nicht ganz passt; Uhr und Tasten bleiben stehen. Die Zeile im Fokus rückt nach oben, damit sichtbar bleibt, was als Nächstes kommt.
- **Antippen wählt die Übung** (nicht nur „die nächste“). In Modulen nur mit Zeit-Übungen springt die Abfolge zur angetippten Übung, die Uhr des Fensters läuft weiter. Die laufende Zeile ist gesperrt, damit ein versehentliches Streifen die Haltezeit nicht neu startet.
- **Runde von selbst abgeschlossen:** Ein Tipp auf „Runde fertig“ in den 3 Sekunden danach zählt nicht, sonst würde ein Tipp aus Gewohnheit eine ganze Runde überspringen (von Claude festgelegt).
- **Timer ohne Übungen** zeigen alle Schritte des Moduls (Work, Rest, Runden). Antippen springt zu diesem Schritt, auch zurück zum ersten (eine eigene Taste „Zum Anfang“ gibt es nicht, E-130). Springen geht nur innerhalb des laufenden Moduls; zu anderen Modulen führt weiter „Modul beenden“.

## Interaktion

**Bedienung im Timer [E-043]:**

| Aktion | Handy | PC | Hinweis |
|---|---|---|---|
| **Pause / Fortsetzen** | Pause-Taste (gegen Versehen: halten) | Leertaste oder Klick | Uhr steht; die Pausenzeit wird vermerkt und nicht als Arbeitszeit gezählt [E-043, bestätigt] |
| **Übersicht ansehen** [E-210] | Modulname mit Pfeil antippen | Klick auf den Modulnamen | Blatt „Ablauf“: ganzes Workout mit allen Modulen, Übungen, Wdh, Lasten und Reihenfolge; aktuelles Modul markiert; Uhr läuft weiter. Nur ab zwei Modulen, dazu oben ein Balken je Modul, der sich füllt |
| **Runde zählen** | großer Tipp-Bereich | Klick oder Taste (z. B. „R“ oder Eingabe) | **freiwillig**; zählt bei AMRAP die Runden hoch und liefert Splits; Rückgängig möglich |
| **Finish** | Taste „Finish“ (mit kurzer Bestätigung) | Taste oder Klick | beendet regulär oder **vorzeitig**; bei vorzeitigem Ende wird das vermerkt |
| **Weiter** (in Pause, Vorlauf, Übergang) | große Taste unten | Leertaste | überspringt **nur diesen Abschnitt**, nie das Modul oder das Workout [E-131]; nach der letzten Pause heißt die Taste „Fertig“ und führt regulär zum Ergebnis. Pausiert heißt sie „Fortsetzen“ [E-132] |
| **Modul beenden** | Menü „…“ | Menü „…“ | nur mitten in einem Modul, nach dem noch eines kommt, und nicht in einem Pausen-Modul; sonst wäre es dasselbe wie „Weiter“ oder „Workout beenden“ [E-131, E-132] |

- **Ergebnis-Seite [E-132]:** Brutto-Zeit ab Beginn des ersten Moduls (der Vorlauf zählt nicht, Pausen per Taste auch nicht). Vorzeitig beendete Module tragen „vorzeitig beendet“; Pausen-Module haben keine Karte.
- **Nach dem Finish:** Runden + Wdh (bzw. Zeit) sind aus den Tipps vorausgefüllt und lassen sich **immer nachtragen oder korrigieren**, auch wenn im Workout gar nicht gezählt wurde [E-043, E-040].
- **Großer Tipp-Bereich** (halber Bildschirm) für „Runde/Übung erledigt“ – liefert Splits.
- Schutz gegen versehentliches Tippen (z. B. kurze Sperre nach Tippen, Pause nur per Halten).
- **Runde zurücknehmen [E-123]:** Nach „Runde fertig“, „Runde +1“ oder „Runde fertig“ im EMOM-Fenster erscheint oben neben „…“ eine kleine, unauffällige Zurück-Taste (am PC Rücktaste). Sie nimmt die letzte Runde eine Minute lang zurück, als wäre sie nie getippt worden: Schema-Stufe, Split und Zähler stimmen danach wieder, die Uhr läuft durch. Hat der Fehltipp das Workout beendet, steht der Link auf der Ergebnis-Seite. Nicht in Modulen, die nur über Zeit laufen (dort tippt man keine Runden).
- Bildschirm bleibt an (Wake Lock) [E-033]: Am Handy und am PC ist die App im Training immer offen und sichtbar. Geht der Wake Lock verloren (z. B. Anruf, App-Wechsel), fordert die App ihn bei Rückkehr neu an und zeigt die Zeit sofort korrekt an.
- Optional Bedienung über Kopfhörer-Tasten oder Smartwatch [F-17].

## Schema im Timer [E-102]

Hat ein Modul ein Schema ([15](15-workout-editor-und-bibliothek.md#wiederholungsschema-je-modul-e-102)), zeigt der Timer oben die **ganze Folge mit der aktuellen Stufe hervorgehoben** (21 · **15** · 9) und auf der Fokus-Karte die Zahl dieser Runde vor dem Übungsnamen, bei Faktor schon umgerechnet („30 Double Under“). Bei selbstgesteuerten Formaten geht es per „Runde +1“ zur nächsten Stufe, bei EMOM und Intervallen automatisch. Die nächste Stufe steht in der Vorschau („Gleich: 15“).

## Dosierung je Übung im Workout [E-049]

| Dosierungsart | Anzeige im Timer | Ergebnis |
|---|---|---|
| **Wdh** (fester Wert) | „15 KB Swing“ | Soll = Ist, außer man trägt Abweichung ein |
| **Sekunden** (Zeit je Übung, auch je Seite, E-028) | „40 s Plank“ mit eigenem Countdown | Zeit |
| Kalorien / Meter (Ergometer, Gait) | „20 cal Airbike“ | Wert |
| **Max Reps** (je Übung, z. B. im AMRAP oder in Intervallen wie „Max Burpees in 40 s“) | „MAX Burpees“ | Wdh werden **eingetragen** (Tippen/Zählen oder nach dem Workout) |

- **Max Reps und Planung [Annahme]:** Für Soll-Muster-Zahlen, Dauer-Schätzung und Session-Load schätzt die App die Wdh aus Referenzwert und Verlauf (z. B. „ca. 18“). Ohne Ziel-RPE heißt Max: so viele wie möglich. Mit Ziel-RPE sagt sie, wann Schluss ist („bis RPE 8“) [E-211].
- **Eingabe der Ist-Wdh:** Nach dem Workout fragt die App bei jeder Max-Übung nach den geschafften Wdh (je Runde oder gesamt), vorausgefüllt mit der Schätzung.

## Erweiterungen aus der Timer-Recherche [E-044, E-045]

**Alle eingeplant [E-045].** Alle Timer-Variablen sind einstellbar: Standards in den Einstellungen, Anpassung je Workout beim Erstellen. Die Trainingsansicht bleibt dabei schlicht; wie sich das ins Design einfügt, klären wir mit den Design-Grundlagen [F-69].

Details und Vorbilder: [Referenz CrossFit-Timer](../referenzen/crossfit-timer.md).

- **Briefing vor dem Start:** ganzes Workout wie am Whiteboard, Stimulus, Pacing-Tipp, geschätzte Dauer, Equipment zum Bereitlegen (FA-79). Entwurf [E-103]: Ablauf mit Zahl vor der Übung, „So läuft es gut“ mit geschätzten Zeiten je Teil aus dem Tempo, „Bereitlegen“ als Liste zum Abhaken mit „erst im Finisher“; am PC Start per „Briefing und Start“ aus dem Editor.
- **Pacer:** Soll-Rundenzeit aus dem Generator, Anzeige „vor/hinter Plan“, bei AMRAP hochgerechnete Runden (FA-80).
- **Splits-Auswertung** nach dem Workout: Zeit je Runde, schnellste/langsamste Runde, Abfall, Vergleich mit Soll (FA-81).
- **Ansagen:** nächste Übung mit Wdh und Last; „Halbzeit“, „noch 5 min“, „letzte Minute“, „letzte Runde“ (FA-82).
- **Übergänge:** Tabata-Pause nach der letzten Runde wahlweise streichen; kurzer Übergangs-Countdown zwischen Teilen, einstellbar (FA-83).
- **Automatisch speichern**, auch Zwischenstände während des Workouts (FA-84).
- Später: Takt-Signal alle X s, Handy als Fernbedienung für den PC, Notiz mitten im Workout (FA-85).

## Audio und Haptik [F-18, E-050, E-051]

- Signaltöne: Start, letzte 3 Sekunden, Intervallwechsel, Halbzeit, letzte Minute, Ende.
- **Vorwarnung vor jeder Runde [E-050]:** In den letzten 3 Sekunden vor **jedem zeitgesteuerten Runden- oder Intervallstart** ein kurzer, leiser Piep je Sekunde (3-2-1), dann ein deutlicherer Startton. Gilt für den Vorlauf, jedes EMOM-/EXMOM-Fenster, Tabata- und Intervall-Runden, das Ende jeder Pause, Übergänge zwischen Teilen (E-040) und Einschübe (E-042). Bei AMRAP und For Time beginnt die nächste Runde, wenn man fertig ist; dort gibt es keine Rundenvorwarnung, aber dieselbe 3-2-1-Vorwarnung vor Start und Ende der Uhr [Annahme]. Dauer (Standard 3 s), Lautstärke und Ton sind einstellbar (FA-86).
- Optional Sprachansagen („Noch 10 Sekunden“, „Runde 4“, „Nächste Übung: Burpees“) – Sprache Deutsch/Englisch.
- Musik anderer Apps leiser stellen statt stoppen.
- **Vibration** als zweites Signal [Entschieden E-224]: beim Tippen kurz, bei Start, Wechsel und Ende deutlicher, im Profil abschaltbar. Was wann vibriert: [Spezifikation Timer](../spezifikation/timer.md#ablauf).

### Klangschema: jedes Ereignis klingt anders [E-051]

**Festgelegt [E-051]:** Jedes Timer-Ereignis hat einen **eigenen, unterscheidbaren Klang** (Workout-Start, Workout-Ende, Runden-Start, Runden-Ende usw.). Am **Anfang jeder Runde** ertönt **einmal** ein Startsignal. Vorbilder: Boxing-Timer (eigene Klänge für Vorbereitung, Runde, Warnung, Pause; eigener Klang für die letzte Runde; „Klopfen“ 10 s vor dem Gong), SmartWOD (Ton- und Sprachsignale, Musik wird leiser), Seconds Pro (Glocken, Pieptöne, Ansage des Intervall-Namens), RoundCue (eigene Klänge je Runde) – Details: [Referenz CrossFit-Timer](../referenzen/crossfit-timer.md#sounds-in-anderen-timer-apps).

**Vorschlag Klangschema [Annahme]:**

| Ereignis | Klang (Vorschlag) | Idee dahinter |
|---|---|---|
| Vorwarnung 3-2-1 (vor jedem zeitgesteuerten Start, E-050) | 3 kurze, leise, hohe Pieps | „gleich geht's los“ |
| **Workout-Start** | langer, hoher Ton (wie Gym-Buzzer) | wichtigstes Startsignal, am längsten |
| **Runden- / Intervall-Start** (Arbeit beginnt) | **ein** klarer, mittelhoher Ton | einmal je Runde (Tobis Wunsch) |
| **Letzte Runde beginnt** | Startton doppelt bzw. Glocke | Unterschied hören, ohne hinzusehen |
| **Endspurt** [Entschieden E-201]: 10 s vor Ende einer Arbeitsphase ab 30 s und vor dem Cap | drei kurze, tiefe Klopfer | aus Boxing-Timern bekannt |
| **Runden- / Arbeitsende** (Pause beginnt) | zwei fallende Töne (hoch → tief) | fallend = Ende |
| Halbzeit, letzte Minute | sanfter Glockenton (+ optional Ansage) | Orientierung, nicht alarmierend |
| Seitenwechsel (E-028) | kurzes Doppel-Klicken | klein, häufig |
| Einschub „alle X min“ (E-042) | Pfiff, 5 s vorher | fällt aus dem Muster, soll auffallen |
| Übergang zwischen Teilen (Buy-in → AMRAP → Buy-out, E-040) | Akkord aus drei steigenden Tönen | „neuer Abschnitt“ |
| Time Cap erreicht | tiefer Buzzer | Abbruch, klar anders als „fertig“ |
| **Workout-Ende** (fertig) | langer Buzzer + kurze Fanfare | Abschluss |
| Haltezeit beginnt / ist um [E-122] | ein heller Ton / zwei fallende kurze Töne | gleiche Logik wie Runde, aber kürzer |
| Tippen (Runde gezählt), Pause/Fortsetzen | nur Vibration [Entschieden E-224] | Rückmeldung, stört nicht |

**Gestaltungsregeln [Annahme]:**
- **Unterscheidbar über Tonhöhe und Muster**, nicht nur über Klangfarbe – Handy-Lautsprecher geben Klangfarbe schlecht wieder. Steigend = Start, fallend = Ende, lang = wichtig.
- **Nie zwei Klänge gleichzeitig:** Fallen Ereignisse zusammen, spielt nur der wichtigere (Reihenfolge: Ende > Start > Warnung > Hinweis).
- **Sprachansagen als zweite Schicht** über den Tönen (FA-82), einzeln abschaltbar; Ton kommt zuerst, Ansage danach.
- **Klangpakete** zur Auswahl (z. B. „Gym-Buzzer“, „Boxglocke“, „Dezent“), dazu **je Ereignis** Klang, Lautstärke und an/aus einstellbar, mit Vorhören-Taste (FA-86).
- Musik anderer Apps wird für den Klang kurz leiser (nicht gestoppt).
- **Technik:** Im Browser dürfen Klänge erst nach einem Tippen abgespielt werden – die Start-Taste schaltet den Ton frei; die App macht vorher einen kurzen Tontest. Klänge werden über die Web-Audio-Uhr **im Voraus eingeplant**, damit sie auf die Zehntelsekunde pünktlich kommen. Klänge selbst erzeugen (Synthese) oder freie Klänge (CC0) nutzen, damit es keine Lizenzfragen gibt.

## Brutto-Zeit und Ablauf der Einheit

Wie im ATP: geplant wird die **Formatzeit (netto inkl. Format-Pausen)**, die Einheit dauert **brutto** länger (Ein-/Auslaufen, Standard 15 min). Der Begleiter sollte daher die ganze Einheit abbilden: Warm-up → (Kraft/Ergänzung) → MetCon → Cool-down, mit Gesamtzeit-Anzeige.

## Übersicht im Intervals.icu-Kalender [E-009]

Jedes MC-Workout erscheint als geplanter Eintrag im Intervals.icu-Kalender. Beispiel von Tobi:

```
MC - E2MOM - 10 Runden
* 10 Push Ups
* 10 KB Swing
* 10 KB Snatch
```

Schema – von Tobi für die Anzeige bestätigt, Zone wird mit aufgeführt [E-011]:

```
Titel:        MC · E2MOM 20 · Z3+4
Beschreibung: 10 Runden, alle 2 min:
              • 10 Push-ups
              • 10 KB Swings (24 kg)
              • 10 KB Snatches (16 kg, 5/5)
              Gruppen: Push · Hinge
              Stimulus: gleichmäßig, ca. 60–75 s Arbeit je Runde
Dauer:        35 min brutto (20 min Format + 15 min Ein-/Auslaufen)
```

- Die Zone ist im Eintrag **nur Anzeige**. Eine zonenbasierte Planung der MCs in der App ist schwieriger und hat vorerst **keinen Vorrang** [E-011].
- Mit **Dauer** und Zone zählt der Eintrag in Intervals.icu in die Wochenplanung, passend zu den ATP-Wochenzielen (MetCon dort nur einmal anlegen, siehe ATP 3.6).
- Technisch können geplante Workouts über die Intervals.icu-API (Events) angelegt werden; Details mit der Anbindung in Stufe 2 [Annahme].
- Der Builder bleibt die Quelle: Änderungen am Workout macht man in der App, der Kalendereintrag wird aktualisiert. Änderungen direkt in Intervals.icu fließen **nicht** zurück [Annahme, F-37].

## Nach dem Workout

- **Ergebnis eintragen [E-040]:** Nach dem Workout trägt man das Ergebnis ein: bei AMRAP die **geschafften Runden + Wdh**, bei For Time die Zeit, dazu **Notizen**. Die App belegt die Werte aus den Tipps vor.
- **Rückschreiben an Intervals.icu [E-011]:** Nach dem Workout schreibt die App die notwendigen Variablen zurück: die **gesamte Workout-Dauer** inkl. Buy-in und Buy-out [E-040], Brutto-Dauer (ergibt sich aus dem Workout), Session-RPE, Session-Load (RPE × Minuten), Ergebnis (Zeit bzw. Runden + Wdh), Rx/Scaled, Notiz. Welche Intervals-Felder genau genutzt werden, klärt sich mit der Anbindung in Stufe 2.
- **Anhängen statt eigener Aktivität [E-026]:** Im Normalfall lädt die App keine eigene Aktivität hoch. Sie **hängt ihre Infos an die Aktivität an**, die Uhr oder andere App aufgezeichnet und mit Intervals.icu synchronisiert haben: Übungen, Wdh, Lasten, Ergebnis, Session-RPE, Session-Load, Ist-RPE je Übung, Muster-Zahlen, Notiz. Ob das automatisch oder erst auf Knopfdruck passiert, legt man in den Einstellungen fest und kann es nach jedem Workout ändern [Annahme].
- **Zuordnung:** Die App sucht die passende Aktivität in Intervals.icu (gleicher Tag, Zeitraum überlappt mit dem Workout) und schlägt sie vor; man bestätigt oder wählt eine andere [Annahme]. 
- **Keine Aufzeichnung vorhanden [E-032]:** Findet die App keine passende Aktivität, legt sie das Workout in Intervals.icu als **eigene Aktivität** an: Typ und Name wie im Kalendereintrag, Start und Brutto-Dauer aus dem Workout, ohne Puls, mit allen Infos wie beim Anhängen. Laut [Intervals-Forum](https://forum.intervals.icu/t/manual-entry-via-api/24003) sind manuelle Einträge per API möglich; Details mit der Anbindung in Stufe 2 [Annahme].
  - Ablauf [Annahme]: Die App fragt nach dem Workout „Keine Uhr-Aktivität gefunden – eigene Aktivität anlegen?“. Da die Uhr oft erst Minuten später synchronisiert, wartet sie vorher kurz oder bietet „später erneut suchen“ an.
  - Taucht danach doch eine Uhr-Aktivität auf, droht eine Doppel-Aktivität (doppelte Belastung in Intervals). Dann hängt die App ihre Infos an die Uhr-Aktivität an und löscht nach Rückfrage ihre eigene [E-034].
- Das Ergebnis füllt das Belastungsprotokoll (Soll/Ist) und den MC-Kalender [E-010, siehe [11](11-belastung-und-kalender.md)].
- Ergebnis automatisch vorbelegt (Zeit, Runden + Reps aus den Tipps), korrigierbar.
- Rx / Scaled / eigene Anpassung festhalten.
- **Ein Regler je Übung** für die Ist-RPE, beschriftet mit „zu leicht / passt / zu schwer“ im Vergleich zur Ziel-RPE [E-017, E-072, E-085], und die Session-RPE nach der ATP-Skala (@5–@10 in 0,5er-Schritten, RIR = 10 − RPE); optional „unbroken / mit Pausen“ und Notiz. Daraus folgen Steigerungsangebot und e1RM-Prüfung.

## Kritik und offene Punkte

- **Zeitgenauigkeit:** Timer dürfen nicht driften. Weil die App im Training immer sichtbar bleibt [E-033], muss sie bei kurzem Sperren oder App-Wechsel nur korrekt weiterzeigen (Zeit aus Zeitstempeln). Tonsignale bei gesperrtem Bildschirm sind kein Ziel mehr [09].
- **Tippen pro Runde** liefert wertvolle Daten, ist aber eine Zusatzaufgabe mitten im Workout. Muss optional bleiben.
- **Großer Bildschirm** ist jetzt Pflicht (E-016). Steuerung des PC-Timers vom Handy aus wäre eine spätere Erweiterung.
