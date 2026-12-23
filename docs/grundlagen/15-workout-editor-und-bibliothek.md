# 15 – Workout-Editor, Module und Workout-Bibliothek

_Status: Entwurf v0.4 – auf Wunsch von Tobi [E-053]; Aufbau des Editors [E-056]; Handy und PC, Bewertung, Kopie [E-057, E-059 bis E-061]; „Meine Übungen“ entfällt [E-171]; eine Ebene [E-062]; „Was passt heute?“ und Filterprofile [E-063, E-064]; Wiederholungsschema, Übungen mehrfach, Restzeit-AMRAP [E-102]. Was nicht ausdrücklich entschieden ist, ist [Annahme]._

## Kurzfassung

Tobi baut seine MetCon-Workouts **selbst**: Er wählt Übungen aus seiner Auswahl und richtet sich dabei nach den Bewegungsmustern ([13](13-bewegungsmuster.md)). Ein Workout besteht aus **Modulen**, und jedes Modul hat seinen eigenen Timer. Fertige Workouts landen in der **Workout-Bibliothek**. Von dort plant oder startet er sie, wann er will, und bewertet sie nach jeder Durchführung. **Zufallsworkouts oder automatisch erzeugte Workouts gibt es vorerst nicht** [E-053]. Der Generator aus [05](05-wod-generierung.md) ist zurückgestellt.

```
Bibliothek ──► Workout-Editor ──► Workout-Bibliothek ──► Planen (Tag) / Sofort starten ──► Timer ──► Ergebnis + Bewertung
 (nach Muster)    (Module bauen,      (Vorlagen mit            (App-Kalender,                                   │
                   Live-Bilanz)        Beschreibung,            Intervals.icu)                                  │
                                       Bewertung, Verlauf) ◄────────────────────────────────────────────────────┘
```

**Leitbild [E-065]:** Ein intuitiver, benutzerfreundlicher, übersichtlicher und klarer Editor, in dem man alle Trainingsvariablen sieht und anpasst und die Gesamtbilanz sieht; dann starten und schnell und gut durchs Workout geführt werden; vorher oder nachher speichern, bewerten, anpassen und kopieren, um ähnliche Workouts zu entwerfen. Vergleich mit anderen Apps: [Referenz](../referenzen/vergleich-workout-editoren.md).

## Was „klug“ jetzt heißt

Ohne Generator liegt die Klugheit in der **Unterstützung beim Bauen**, nicht im Würfeln. Tobi entscheidet, die App rechnet, prüft und erinnert [Annahme]:

- **Live-Bilanz** während des Bauens: Wdh und Sätze je Muster (Hauptmuster und Nebenmuster mit Faktor 1, E-202), geschätzte Dauer und Brutto-Zeit, geschätzter Session-Load aus Ziel-RPE, Gesamtdauer mit Buy-in/Buy-out (E-040).
- **Abgleich mit der Woche:** Was ist laut Belastungsprotokoll ([11](11-belastung-und-kalender.md)) diese Woche schon gemacht, was ist noch offen? Das Soll kommt aus den **von Hand eingegebenen ATP-Wochenzielen** [E-083]; dazu je Muster „zuletzt vor X Tagen“ und die Wdh dieser Woche.
- **Ausstattungs-Check** für den gewählten Ort: Gibt es die nötigen Geräte in der nötigen Anzahl (E-035)? Lasten auf vorhandene Gewichte runden, Ziel-RPE neu anzeigen (E-017).
- **Hinweise statt Verbote:** Trainingsregeln aus [05](05-wod-generierung.md#beispiel-regeln-zur-diskussion-annahme) erscheinen als Hinweis („viel Hinge vor dem Ruck morgen“), blockieren aber nie.
- **Ersetzen nach Muster:** Eine Übung tauschen und nur Übungen mit gleichem Hauptmuster angeboten bekommen, die am Ort möglich sind (E-041).

## Module

Ein **Modul** ist ein Baustein eines Workouts mit **eigenem Timer** aus dem Timer-Katalog ([06](06-workout-begleitung.md#timer-katalog-e-012)) und eigenem Inhalt. Im Timer heißt das bisher „Segment“; in der Oberfläche heißt es künftig **Modul** [Annahme].

| Feld | Inhalt |
|---|---|
| Name | frei, z. B. „Buy-in“, „Teil A“, „KB-Zirkel“ |
| Rolle | Warm-up · Buy-in · Hauptteil · Buy-out · Cool-down · Pause (bestimmt Anzeige und Zählung; Warm-up/Cool-down zählen nur zur Brutto-Zeit) |
| Timer | For Time, AMRAP, EMOM/EXMOM, EXOY, Tabata, Intervalle, Death By, Ladder, Pause … mit allen Einstellungen, Time Cap und Presets (E-012, E-045) |
| Wertung | was als Ergebnis zählt, mit Standard nach Timer: AMRAP → Runden + Wdh · For Time → Zeit (beim Cap: geschaffte Wdh) · EMOM/EXMOM → geschafft je Runde · Tabata/Intervalle → Wdh je Intervall (Summe, niedrigster Wert) · Last → schwerste Last · Warm-up/Buy-in → keine Wertung; änderbar (etabliert z. B. bei Wodify) [Annahme] |
| **Schema** | optional eine Zahlenfolge für alle Übungen, z. B. 21-15-9; Runden folgen daraus, siehe [Wiederholungsschema](#wiederholungsschema-je-modul-e-102) [E-102] |
| Übungen | aus der Bibliothek, **dieselbe Übung auch mehrfach** [E-102], je Eintrag Dosierung (Schema, Schema × Faktor oder eigene) (Wdh, Sekunden, Cal/m, Max Reps), Last (Arbeitsgewicht passend zur Wdh, E-070), Stufe Scaled/Rx/Rx+ (E-066), Ziel-RPE, Seite, Notiz nur für dieses Workout (E-049) |
| Einschub | optional „alle X min Übung mit festen Wdh“ (E-042) |
| Beschreibung | optional, z. B. Pacing-Tipp für dieses Modul |
| Übergang | direkt weiter oder Übergangs-Countdown, Pause davor/danach (FA-83) |
| Fokus-Reihenfolge | bei zeitgesteuerten Modulen: welche Übung in welchem Intervall im Fokus steht (reihum, blockweise, eigene Reihenfolge), siehe [06](06-workout-begleitung.md#übung-im-fokus-bei-zeitgesteuerten-modulen-e-054) [E-054] |

**Tobis Beispiel als Module:** Buy-in (Tabata, Airbike) → Hauptteil (AMRAP 20, fünf KB- und Gymnastics-Übungen) → Buy-out (For Time, 20 cal Airbike). Genau das ist heute schon die „eigene Sequenz“ aus 06; die Module machen sie zum Normalfall.

### Eine Ebene: Module mit Runden untereinander [E-062]

**Eine Verschachtelungsebene reicht:** Modul → Übungen. Wiederholt wird über die **Rundenzahl im Modul** (Tobi sagt dazu auch „Block“). Wer zwei unterschiedliche Teile will, legt zwei sich wiederholende Module untereinander, jedes mit eigenem Titel, eigener Rundenzahl und eigenen Übungen. Abgespielt wird alles **von oben nach unten**.

```
Workout
├─ Teil A · 3 Runden · For Time   (KB Swing, Push-up, Air Squat)
├─ Teil B · 4 Runden · E2MOM      (KB Clean, Lunge)
└─ Buy-out · 1× · For Time        (20 cal Airbike)
```

- Im Modulkopf: Titel, Timer, **Runden** und bei For Time optional eine **Pause zwischen den Runden** [E-186]. „3 × (AMRAP 5 + 2:00 Pause)“ sind drei Module mit Übergang „Pause“ (Duplizieren); als ein Modul ist es noch offen.
- Ergebnis je Modul und je Runde (z. B. Runden + Wdh je AMRAP-Durchgang) sowie die Gesamtdauer.
- **Keine Gruppe um mehrere Module** (kein Zirkel als eigene Ebene). Einzige Lücke: abwechselnd wiederholte Module (A, B, A, B, A, B). Das geht über Duplizieren, oder als ein Intervall-Modul mit Stationen. Fällt das im Alltag auf, kann die Gruppe später dazukommen [Annahme].

### Wiederholungsschema je Modul [E-102]

Ein Modul kann ein **Schema** haben, das alle zugeordneten Übungen Runde für Runde durchlaufen. Beispiel: „For Time 21-15-9“ heißt Runde 1 je Übung 21, Runde 2 je 15, Runde 3 je 9. **Die Rundenzahl ergibt sich aus dem Schema.** Ohne Schema gilt wie bisher die Dosierung je Übung und die Rundenzahl im Modulkopf.

**Einheit:** Das Schema ist eine Zahlenfolge. Jede Übung liest sie in **ihrer Messart**: Wdh, Sekunden (eigener Countdown je Übung), Cal oder m. So geht „21-15-9 Cal Row und Burpees“ ebenso wie „60-45-30 s Plank“. Vorbelegt folgen nur Wdh und Kalorien dem Schema; Meter und Zeit starten mit eigener Menge je Runde, weil „21-15-9 m“ fast nie gemeint ist [E-184].

**Je Übung im Modul (Eintrag):**

| Einstellung | Bedeutung | Beispiel bei 21-15-9 |
|---|---|---|
| **Schema** (Standard) | folgt der Zahlenfolge | Goblet Squat 21-15-9 |
| **Schema × Faktor** | Zahlenfolge mal Faktor (0,5 bis 10, Schritt 0,5; gerundet auf ganze Wdh bzw. 5 s) | Double Under × 2 → 42-30-18 |
| **Eigene Dosis** | fester Wert in jeder Runde, folgt dem Schema nicht | Run 200 m je Runde |

**Etablierte Schemas zur Auswahl** (alle anpassbar, eigene Folgen per Eingabe „21-15-9“):

| Gruppe | Vorlagen | Typisch für |
|---|---|---|
| Absteigend | 21-15-9 · 15-12-9 · 12-9-6 · 9-6-3 · 27-21-15-9 · 30-20-10 · 50-40-30-20-10 · 10-9-8-…-1 · 5-4-3-2-1 | For Time (z. B. Fran, Diane) |
| Aufsteigend | 1-2-3-…-10 · 2-4-6-… · 3-6-9-… (offen bis Zeitende) | For Time, AMRAP-Leiter |
| Pyramide | 1-2-3-4-5-4-3-2-1 · 10-20-30-20-10 | For Time |
| Je Fenster steigend/fallend | Start 1, +1 je Minute (Death By) · Start 2, +2 · 10-9-8-… je Minute | EMOM, EXMOM |
| Sekunden | 60-45-30 · 40-30-20 · 20-30-40-50-60 · 45-30-15 | Intervalle (Arbeitszeit je Runde), For Time mit Halten |

**Welches Schema zu welchem Format passt** (die Auswahl zeigt nur passende):

| Format | Schema möglich | Wirkung |
|---|---|---|
| For Time / RFT | alle außer „je Fenster“ | Runden = Länge des Schemas; Wertung Zeit |
| AMRAP | aufsteigend offen, oder eine feste Folge, die sich wiederholt | Wertung: erreichte Stufe + Wdh |
| EMOM / EXMOM / EXOY | je Fenster steigend/fallend, feste Folge | je Fenster die nächste Zahl; Death By endet, wenn ein Fenster nicht geschafft wird |
| Intervalle / Tabata | keins; der Timer gibt die Zeit vor [E-184] (Arbeitszeit je Runde als Schema: Stufe 2) | Wdh sind Max Reps je Intervall, Zeit-Übungen dauern so lange wie die Arbeit |
| Chipper | kein Schema | jede Übung hat ihre eigene große Zahl |

**Damit entfallen zwei Timer-Arten:** „Ladder“ ist For Time oder AMRAP mit Schema, „Death By“ ist EMOM mit Schema „+1 je Minute“. Beide bleiben als **Vorlagen** mit ihrem Namen erhalten, sind aber keine eigenen Timer mehr (eine Sache, ein Weg).

**Last bei Schemas:** Das Arbeitsgewicht richtet sich nach den **durchschnittlichen Wdh je Runde** (21-15-9 → Ø 15 → Light); man kann jeden Bereich direkt wählen. Die Last folgt dem Steckbrief, bis man sie von Hand ändert [E-189]. Eine eigene Last je Runde (schwerer werdend) folgt in Stufe 2.

### Vorbereitung bei Zeit-Übungen [E-123]

Jede Zeit-Übung (Plank 30 s, Wall Sit …) hat ein Feld **Vorbereitung** in Sekunden. Leer heißt: Standard aus den Einstellungen (3 s); 0 schaltet sie ab, höhere Werte geben mehr Zeit zum Einnehmen der Position.

### Seitenablauf einseitiger Übungen [E-127]

Ist eine Übung im Steckbrief **unilateral**, zeigt ihr Eintrag die Wahl **„Seiten: nacheinander · abwechselnd · je Runde wechseln“** (je Eintrag frei, vorbelegt mit dem Üblichen der Übung, E-169). Im Editor bleibt „nacheinander“ ein Eintrag; Timer, Briefing und Skizze zeigen ihn als zwei Zeilen „Links“ und „Rechts“ (E-128). Die Dosis gilt immer je Seite (E-031, E-037). Die Bilanz rechnet die Zeit beider Seiten (Zeit-Übung „nacheinander“ = zweimal Zeit plus Seitenwechsel), die Wdh je Muster zählen je Seite. Bei „je Runde wechseln“ mit ungerader Rundenzahl zeigt der Editor den Hinweis (Bernstein, E-103), dass eine Seite öfter dran ist. Double-Varianten sind eigene Übungen mit Gerät-Anzahl 2 (siehe [12](12-bewegungsbibliothek.md)); im Eintrag steht dann „2 × 16 kg“.

### Steigerung oder Senkung je Runde [E-125]

Bei Modulen mit mehreren Runden (For Time mit Runden, EMOM/EXMOM, Intervalle, AMRAP) kann jede Übung je Runde **um X steigen oder sinken**: Wdh, Sekunden, Meter oder Kalorien (je nach erlaubter Messart der Übung) und bei Übungen mit Arbeitsgewicht auch **kg**. Beispiel: KB Swing 10 Wdh, je Runde +2 → 10, 12, 14 …; Goblet Squat 16 kg, je Runde +4 kg.

- **Verhältnis zum Schema (E-102):** Ein Schema (21-15-9) gilt fürs ganze Modul, die Steigerung je Übung. Beides zusammen geht nicht in einem Eintrag; der Editor bietet je Eintrag „Schema · fest · steigend“ an. Ladder bleibt eine Vorlage, die ein steigendes Schema erzeugt.
- **kg und echte Geräte:** Die Steigerung landet immer auf einem vorhandenen Gewicht der Ausstattung am Ort (E-035, E-101): KB 16 → 20 → 24, nicht 16 → 18. Gibt es das nächste Gewicht nicht, bleibt es stehen und der Editor zeigt den Hinweis (Bernstein, E-103).
- **Bereich wandert mit:** Steigen die Wdh über eine Bereichsgrenze, wechselt der Bereich in der Bilanz (siehe [11](11-belastung-und-kalender.md#wdh-je-muster-und-bereich-e-125)); bei Arbeitsgewichten zeigt der Editor den Hinweis aus E-103, wenn Wdh und Bereich auseinanderlaufen.
- **AMRAP:** Die Rundenzahl ist vorher unbekannt; die Bilanz schätzt sie aus dem Tempo (E-099) und zeigt die Spanne.
- **Untergrenze:** Senken endet bei 1 Wdh bzw. 5 s; nie 0 oder negativ.

### Skizze wie am Whiteboard [E-125]

Die **Skizze** zeigt das Workout so, wie es in der Box am Whiteboard steht, mit allen Variablen, Geräten, Lasten und Zeiten, auf einen Blick. Sie ist das Briefing vor dem Start (E-103): „Starten“ im Editor öffnet genau diese Ansicht, erst dort startet der Timer; „Anpassen“ führt zurück. Eine eigene Taste „Skizze“ gibt es deshalb nicht [E-138].

### Bilanz im Editor [E-125]

Der Editor zeigt immer: **erfüllte Muster** (gegen die Wochenziele, E-083), **Wdh je Muster und Bereich**, **geschätzte Dauer** (aus Formaten, Pausen und Tempo; bei For Time als Spanne) und Geräte-Bedarf. So lässt sich damit planen, bevor das Workout gespeichert ist.

### Nur Timer, ohne Übungen [E-124]

Ein Workout darf Module ohne Übungen haben, z. B. „Tabata 8 × 20/10“ oder „EMOM 10“. Der Timer zeigt dann statt der Übungen alle Schritte des Moduls mit Dauer (Vorbereitung 0:10 · Work 1 0:20 · Rest 0:10 …); antippen springt zu einem Schritt, auch zurück zum ersten (E-127, E-130). In der Bibliothek lassen sich solche Timer genauso speichern, filtern („Nur Timer“) und starten.

### Dieselbe Übung mehrfach [E-102]

Eine Übung darf **mehrfach im selben Modul und im selben Workout** stehen, jeder **Eintrag** mit eigener Dosis, eigenem Arbeitsgewicht, eigenem Gerät, eigener Variante und eigenem tragbarem Zusatz (z. B. KB Swing 24 kg Heavy und KB Swing 16 kg Light; Push-up mit und ohne Weste, [14](14-ausstattung.md#gewichtsarten-e-101)).

- **Unterscheidbar:** Im Editor und auf der Fokus-Karte steht das, worin sich die Einträge unterscheiden, als Chip direkt am Namen (Gewicht, „+ Weste 10 kg“, Gerät).
- **Zählung:** Gesamtbilanz und Muster-Zahlen zählen alle Einträge einer Übung zusammen; Tempo, Ziel-RPE und Lastrundung rechnen je Eintrag.
- **Danach:** Die Wahl der Ist-RPE mit „zu leicht / passt / zu schwer“ gilt **je Eintrag**, damit das Steigerungsangebot das richtige Arbeitsgewicht trifft.
- **Wdh passen nicht zum Bereich:** Liegen die Wdh eines Eintrags außerhalb des gewählten Arbeitsgewicht-Bereichs (z. B. 15 Wdh mit Heavy 1–6), zeigt der Editor einen Hinweis mit Vorschlag („Light nehmen · 16 kg“ oder „lassen“). Nie eine Sperre: bewusst schwerer zu arbeiten bleibt erlaubt [E-103].
- **Ergebnis bei Schemas:** For Time wertet die Zeit und zeigt die Zeit je Stufe (21 · 15 · 9); eine offene Leiter im AMRAP wertet erreichte Stufe + Wdh, die App rechnet die Gesamt-Wdh [E-103].

### Module nacheinander [E-102]

Module laufen von oben nach unten (E-062). Zwischen zwei Modulen wählt man den **Übergang**: direkt weiter, Pause (Dauer) oder Übergangs-Countdown. Neu: **„AMRAP in der Restzeit“**, ein etabliertes Format („21-15-9, dann AMRAP bis Minute 15“). Dafür bekommen zwei Module eine **gemeinsame Uhr** mit Cap; das AMRAP läuft dann so lange, wie vom Cap übrig ist, und wertet Runden + Wdh. Ist der erste Teil beim Cap noch nicht fertig, endet das Workout dort; gewertet wird „Cap + fehlende Wdh“, das AMRAP entfällt [Annahme, von Claude im Auftrag festgelegt].

**Im Editor** steht das Schema im Titel des Moduls („For Time 21-15-9“) und wird im Blatt Modul gewählt [E-185], jede Übung zeigt ihre echte Dosis („21-15-9 Wdh“, „× 2 → 42-30-18“, „200 m je Runde“), der Übergang steht als Auswahl zwischen den Modulen. Hervorgehobene Chips (Akzent hell) gibt es nur für das, was zwei Einträge derselben Übung unterscheidet. Entwürfe: Canvas-Reihe S-* [E-102].

### Modul-Bibliothek [Annahme]

Einzelne Module lassen sich speichern und in andere Workouts einfügen, z. B. „Tabata Airbike“ als Buy-in oder „20 cal Airbike“ als Buy-out. Beim Einfügen wird das Modul kopiert; spätere Änderungen an der gespeicherten Fassung ändern bestehende Workouts nicht.

## Aufbau des Editors [E-056]

Tobi will den Editor **so übersichtlich und benutzerorientiert wie möglich**: Man baut das Workout **von oben nach unten**, öffnet daneben die Bibliothek, filtert und **zieht Übungen per Drag & Drop** (oder per Auswahl) in das passende Modul. Module werden mit ihrer Logik (Timer, Runden) angelegt und die Übungen **darunter verschachtelt**. Am Ende speichert man, ruft das Workout bei Bedarf ab und führt es aus.

### Grundform: ein Baum von oben nach unten

```
Workout: „KB AMRAP mit Airbike“          Ort: Home Gym      ≈ 34 min (brutto 49)
├─ ▾ BUY-IN · Tabata 20/10 × 8 · 1×                                 4:00
│     └─ ⠿ Airbike · Max cal · @8
├─ ▾ HAUPTTEIL · AMRAP 20:00                                       20:00
│     ├─ ⠿ KB Swing (Russian) · 15 Wdh · 32 kg · @7
│     ├─ ⠿ Push-up · 10 Wdh
│     ├─ ⠿ KB Goblet Squat · 12 Wdh · 20 kg
│     └─ ＋ Übung hinzufügen  (oder hierher ziehen)
├─ ▸ BUY-OUT · For Time · 20 cal Airbike                            ~1:30
└─ ＋ Modul hinzufügen  (Buy-in, Hauptteil, Pause, Warm-up …)
```

- **Ebene 1 = Module** (E-062: keine weitere Ebene darüber). Der **Modulkopf** zeigt Rolle, Timer-Art und die Logik in einer Zeile: Runden, Zeit, Time Cap, Arbeit/Pause. Antippen öffnet die Einstellungen des Moduls.
- **Ebene 2 = Übungen** im Modul, mit Dosierung, Last und Ziel-RPE in einer Zeile. Antippen öffnet Notiz, Seite, Fokus-Reihenfolge (E-054) und alle weiteren Felder.
- **Zusammenklappen:** Jedes Modul lässt sich auf eine Zeile einklappen (▸/▾). So bleibt auch ein langes Workout am Handy überschaubar.
- **Die Felder richten sich nach dem Timer [Annahme]:** Ein AMRAP fragt nur nach der Zeit, Tabata nach Arbeit, Pause und Runden, For Time nach Runden und Cap. Was der Timer nicht braucht, erscheint nicht.
- **Gesamtdauer und Live-Bilanz** stehen oben bzw. daneben und aktualisieren sich bei jeder Änderung (FA-96).

**Umgesetzt in M2.4a [E-137]:** Baum von oben nach unten mit Modul- und Übungs-Blatt, Bibliothek als Blatt (Antippen fügt ein), Rückgängig/Wiederholen, Autosave als Entwurf, Vollständigkeits-Check beim Starten, Dauer und Wdh je Muster oben. **Umgesetzt in M2.4b1 [E-138]:** Briefing vor jedem Start, das zugleich die Skizze ist (keine eigene Taste), Bilanz-Blatt mit Wdh je Muster und Bereich und „Bereitlegen“, Notiz „So läuft es gut“. **Umgesetzt in M2.4b2 [E-139]:** PC ab 1100 px dreispaltig, Ziehen aus der Bibliothek und zwischen Modulen, aktives Modul, Tastatur. **Umgesetzt in M2.4b3 [E-140]:** „Als Text“ im Editor (lesen, Vorschau mit Vorschlägen für Unbekanntes, übernehmen, kopieren). Noch offen: Ziehen von Modulen, Bilanz gegen Wochenziele (M2.5); Einklappen von Modulen und die Modul-Bibliothek kommen, wenn lange Workouts es brauchen.

### Bibliothek daneben, Übungen hineinziehen

Der Editor ist auf **Handy und PC gleichwertig** [E-057]: Auf beiden lassen sich Workouts vollständig erstellen. Nur die Anordnung und die Bedienung passen sich der Bildschirmgröße an.


| | PC / großer Bildschirm | Handy |
|---|---|---|
| Anordnung | links Bibliothek, Mitte Workout-Baum, rechts Live-Bilanz | Workout-Baum bildschirmfüllend; Bibliothek als Blatt von unten |
| Hinzufügen | Übung per **Drag & Drop** an die gewünschte Stelle; Doppelklick fügt ins aktive Modul ein | **Antippen** fügt ins aktive Modul ein; „＋ Übung“ im Modul öffnet die Bibliothek gleich für dieses Modul; Ziehen am Griff ⠿ nach langem Drücken |
| Umsortieren | Übungen und Module am Griff ⠿ ziehen, auch zwischen Modulen | dasselbe am Griff, plus „Verschieben nach …“ im Menü |
| Filter | Muster, Favoriten, Equipment am Ort, Unilateral, Suche (fehlertolerant) | dieselben Filter als Chips über der Liste |

- **Klare Drop-Ziele:** Beim Ziehen leuchtet die Stelle auf, an der die Übung landet. Unpassende Ziele (z. B. Übung in ein Pause-Modul) nehmen nichts an.
- **Auch ganze Module** lassen sich aus der Modul-Bibliothek (z. B. „Tabata Airbike“) hineinziehen, und eine Vorlage aus der Workout-Bibliothek kann der Startpunkt sein.

### Damit es schnell geht [Annahme]

- **Vorbelegung:** Eine neu eingefügte Übung bekommt die Standard-Dosierung aus ihrem Steckbrief (E-047) bzw. die Werte vom letzten Mal; die Last wird auf die Ausstattung am Ort gerundet.
- **Rückgängig/Wiederholen** für jeden Schritt, auch für versehentliches Ziehen.
- **Automatisch speichern als Entwurf**, damit nichts verloren geht. „Speichern“ macht daraus eine Vorlage in der Workout-Bibliothek.
- **Vollständigkeits-Check:** Speichern geht immer, auch mit Lücken (Status „Entwurf“). Zum **Starten** markiert die App fehlende Werte (z. B. AMRAP ohne Zeit) und springt dorthin.
- **Tastatur am PC:** z. B. Suche mit „/“, Einfügen mit Enter, Verschieben mit Alt+↑/↓.

### Kritik

- **Drag & Drop am Handy ist fummelig:** kleiner Bildschirm, Scrollen und Ziehen stören sich gegenseitig. Deshalb am Handy zuerst **Antippen zum Einfügen** und Ziehen nur am Griff; am PC ist Drag & Drop der Hauptweg. Beide Geräte können alles, nur die Bedienung passt sich an [E-057].
- **Verschachtelung begrenzt:** Modul → Übungen reicht für alle Beispiel-Workouts (E-062). Jede weitere Ebene machte Baum, Timer und Auswertung schwerer lesbar.
- **Das Design folgt in [18](18-design-grundlagen.md) [F-69].** Die Skizze zeigt nur Aufbau und Logik, nicht das Aussehen.

### Varianten Scaled / Rx / Rx+ [E-066]

Jede Übung kann neben der normalen Fassung (**Rx**) eine **leichtere** (**Scaled**) und eine **schwerere** Variante (**Rx+**) haben. **Alles ist individuell einstellbar.**

- **Was sich ändern kann:** Last (z. B. anderes Arbeitsgewicht, E-070), Wdh oder Zeit, Höhe/Distanz (Box 50/60/75 cm), Ersatzübung (Ring Row statt Pull-up, Strict statt Kipping) oder ein freier Hinweis.
- **Wo:** Standards je Übung im Steckbrief ([12](12-bewegungsbibliothek.md)); im Workout je Übung übernehmen oder für dieses Workout ändern.
- **Im Timer:** Stufe vor dem Start fürs ganze Workout oder je Übung wählbar, im Training mit einem Tipp umschaltbar; die Fokus-Karte zeigt die gewählte Stufe (E-054).
- **Ergebnis:** Für jede Übung wird gespeichert, in welcher Stufe sie gemacht wurde. Bestergebnisse werden je Stufe getrennt geführt, damit Scaled und Rx nicht vermischt werden [Annahme].

### Schnelleingabe als Text [E-067]

Ein Workout lässt sich auch **als Text eintippen oder einfügen**, in Tobis Schreibweise. Die App baut daraus Module und Übungen und zeigt das Ergebnis im Editor zur Kontrolle. Umgesetzt im Editor über „Als Text“; was die App liest, steht in [E-140].

```
Buy-in: Tabata Airbike
AMRAP 20:
15x KB Swing w/ 32kg
10x Push-up
7x KB Snatch (Single Arm) alternating w/ 24kg
Buy-out: 20 cal Airbike
```

- Unbekannte Übungen markiert die App und schlägt ähnliche aus der Bibliothek vor (fehlertolerante Suche).
- Fehlt die Last, nimmt sie das passende Arbeitsgewicht (E-070).
- Umgekehrt lässt sich jedes Workout als Text kopieren, z. B. für Notizen oder Nachrichten.
- Kritik: Freitext ist mehrdeutig („3 Runden“ vor oder nach der Übungsliste). Deshalb immer mit Vorschau und Korrektur im Editor, nie direkt starten.

## Übungen filtern [E-058, E-171]

Tobi baut seine Workouts aus der ganzen Bibliothek ([12](12-bewegungsbibliothek.md)) über **Filter**. Was zu seinem Equipment passt, zeigt der Ort-Chip; eine von Hand gepflegte Auswahl gibt es nicht. Beispiel: Diese Woche sollen Hinge und Push dran sein, also filtert er nach diesen Mustern und befüllt die Module mit den passenden Übungen.

- **Mehrfachfilter:** Muster lassen sich kombinieren (Hinge **und** Push zeigt beide Gruppen, nach Muster gegliedert). Dazu Equipment am Ort, Favoriten, unilateral, Suche.
- **Filter merken [Annahme]:** Der zuletzt genutzte Filter bleibt stehen, bis man ihn ändert, damit man für eine ganze Woche „Hinge + Push“ nicht jedes Mal neu wählen muss.

## Filter und Filterprofile [E-064]

Tobi will Filter **frei kombinieren** und sich daraus **eigene Profile** speichern, die er sich zurechtpickt, wie er möchte. Beispiel: „30 Minuten, Hinge + Push, zu Hause, KB“.

**Ein Filterprofil** ist eine gespeicherte Kombination aus Filtern mit eigenem Namen. Es wirkt überall, wo gefiltert wird, und jedes Feld greift dort, wo es Sinn ergibt:

| Variable | Wirkt auf Übungen (Editor, Bibliothek) | Wirkt auf gespeicherte Workouts (Bibliothek, „Was passt heute?“) |
|---|---|---|
| Muster (mehrere, Haupt-/Nebenmuster) | ja | ja (Muster-Profil des Workouts) |
| Ort / Equipment | ja (am Ort machbar) | ja (machbar, sonst ausgegraut) |
| unilateral / bilateral, Favoriten, Suche | ja | – |
| Dauer bzw. Zeitfenster (z. B. 30 min, 20–35 min) | – | ja |
| Timer-Art (AMRAP, EMOM …), Rolle (Buy-in …) | – | ja |
| Bewertung, zuletzt gemacht, Tags, Status | – | ja |

- **Kombinieren:** Filter lassen sich frei zusammenstellen und jederzeit ändern; ein Profil ist nur der Startpunkt.
- **Profile verwalten [Annahme]:** speichern, umbenennen, duplizieren, löschen; eines als Standard für den Editor und eines für „Was passt heute?“ wählbar.
- **Neues Workout aus einem Profil [Annahme]:** Startet man ein neues Workout aus einem Profil, öffnet der Editor die Bibliothek schon gefiltert, und die Profilwerte erscheinen als **Zielwerte** in der Live-Bilanz (z. B. Ziel 30 min, Hinge + Push), damit man sieht, wie nah das Workout dran ist.
- **Begriffe [Annahme]:** „Vorlage“ war missverständlich. In der Oberfläche heißen gespeicherte Workouts einfach **Workouts** (in der Workout-Bibliothek), gespeicherte Filter **Filterprofile**. „Vorlage“ bleibt nur ein interner Begriff in dieser Doku.

## Workout-Bibliothek

Jedes gespeicherte Workout ist eine **Vorlage**.

| Bereich | Inhalt |
|---|---|
| Kopf | Name, Status (Entwurf · bereit · Archiv), Favorit, Tags (frei, z. B. „KB“, „Reise“, „kurz“) |
| Beschreibung | Ziel/Stimulus, Pacing-Tipp, Scaling-Hinweise, freier Text |
| Automatisch berechnet | Module und Timer, Gesamtdauer und Brutto-Zeit, Muster-Profil (Wdh/Sätze je Muster), Equipment-Liste mit Anzahl, an welchen Orten machbar, geschätzter Session-Load |
| Verlauf | wie oft gemacht, zuletzt am, Ergebnisse, Bestergebnis, Bewertungen und Notizen jeder Durchführung |

**Finden:** Suche und Filter nach Muster, Dauer, Timer-Art, Ort/Equipment, Tags, Bewertung, „lange nicht gemacht“. Sortieren nach Bewertung, zuletzt gemacht, Dauer.

**Duplizieren und Varianten:** Eine Vorlage kopieren und ändern (z. B. „mit 24 kg statt 32 kg“, „E2MOM statt E3MOM“). Die Kopie merkt sich, woher sie stammt [Annahme].

**Startbestand [E-118, E-141]:** KB-Komplexe (Humane Burpee), The Girls (Cindy, Chelsea, Helen, Eva, Fran, Karen, Angie, Barbara, Annie, Mary, Jackie, Nancy) und Heroes (Murph, Nate, DT, JT) kommen mit der App, mit den öffentlichen Rx-Lasten ([Beispiel-Workouts](../referenzen/beispiel-workouts.md), E-036). Sie sind in der Text-Schreibweise geschrieben (E-140) und werden beim Start gelesen. Tobis eigene Workouts kommen nicht ins öffentliche Repo (E-007); er tippt sie als Text ein.

**So sieht die Liste aus [E-141]:** Suche über Name, Modultitel und Übungen; Chips für die Herkunft (Eigene, Beispiele, KB-Komplexe, The Girls, Heroes) und für Muster (alle gewählten müssen vorkommen). Ohne Filter steht die Liste in Abschnitten. Jede Zeile: Name, „3× · vor 2 Tagen“, darunter Muster, Timer und geschätzte Dauer. Antippen öffnet das Briefing; dort geht es zu Starten oder Anpassen. Entwürfe öffnen den Editor.

**Verlauf [E-141]:** „Speichern“ nach dem Workout legt die Durchführung mit Datum, Brutto-Zeit, Ergebnissen je Modul und einem Schnappschuss des Workouts ab; „Verwerfen“ nicht. Liste und Briefing zeigen, wie oft und wann zuletzt. Ergebnis und Bewertung kommen aus „Danach“ (E-145); ansehen, vergleichen und nachträglich bearbeiten: [Spezifikation Verlauf](../spezifikation/verlauf.md) [E-180].

## Planen und Starten

- **Planen:** Vorlage auf einen Tag legen. Dann erscheint sie im App-Kalender und als Übersicht in Intervals.icu (E-009, E-011).
- **Sofort starten:** ohne Kalender direkt aus der Bibliothek.
- **„Passt in die Woche“ [E-143]:** Beim Planen zeigt die App zuerst Workouts, die die meisten noch offenen Muster der Woche abdecken; das ist die erste Stufe von „Was passt heute?“.
- **„Was passt heute?“ [E-063]:** Auf Wunsch sortiert die App **deine eigenen Vorlagen** nach Ort, verfügbarer Zeit und den Mustern, die diese Woche noch offen sind. Das ist kein Zufall und erzeugt nichts Neues, es hilft nur beim Auswählen. Beispiel: Donnerstag, zu Hause, 30 min, viel Hinge in der Woche → oben Workouts mit Push und Squat, die zu Hause machbar und gut bewertet sind; Workouts mit viel Hinge rutschen nach unten, solche mit fehlendem Equipment sind ausgegraut. Grundlage kann ein Filterprofil sein (E-064).
- **Vorlage und Durchführung trennen [E-061]:** Beim Planen entsteht eine **Kopie**. Anpassungen für den Tag (anderer Ort, andere Last, eine Runde weniger) ändern nur diese Kopie. Mit „Ins Original übernehmen“ kommt die Änderung auf Wunsch auch in die Vorlage [E-183]. So bleiben Verlauf, Ergebnisse und Bewertungen einer Vorlage vergleichbar, und alte Durchführungen ändern sich nicht nachträglich (wie in [12](12-bewegungsbibliothek.md) für Steckbriefe).

## Bewertung und Beschreibungen [E-059]

Bewertet wird **je Durchführung**, an der Vorlage steht die Zusammenfassung. Der Vorschlag gilt vorerst so und kann später angepasst werden; die Kriterien sollen deshalb in den Einstellungen änderbar sein [Annahme].

**Nach dem Workout** (auf demselben Bildschirm wie Ergebnis, sRPE, dem Regler je Übung und Notizen, E-040): **nur die Sterne sind Pflicht**, die übrigen Kriterien sind aufklappbar [E-085]. Die ganze Erfassung dauert unter einer Minute.

| Kriterium | Skala | Wozu |
|---|---|---|
| Gesamt | 1–5 Sterne | Sortieren und Filtern in der Bibliothek |
| Spaß | 1–5 | Wird das Workout gern wiederholt? |
| Stimulus getroffen | zu leicht · passend · zu hart | Dosierung beim nächsten Mal anpassen |
| Ablauf | 1–5 | Übergänge, Gerätewechsel, Platz |
| Wieder machen? | ja · vielleicht · nein | „nein“ schlägt Archivieren vor |

**An der Vorlage:** Durchschnitt und Verlauf der Sterne, Anzahl Durchführungen, eigene Gesamtnote, die die berechnete überschreibt [Annahme].

**Drei Ebenen von Text:**
1. **Beschreibung der Vorlage** gilt immer (Ziel, Pacing, Scaling).
2. **Notiz der Durchführung** gilt nur für diesen Tag („Griff war schon vom Kreuzheben müde“).
3. **Hinweise je Übung**: dauerhaft im Steckbrief und nur für das Workout (E-049).

## Kritik und Risiken (ehrlich)

- **Richtige Entscheidung für den Start.** Der Generator war das größte Risiko des Projekts ([01](01-vision-und-ziele.md#kritik-und-risiken-ehrlich)). Selbst bauen plus guter Timer ist sofort nützlich, und die Bibliothek sammelt nebenbei genau die Goldstandard-Workouts, die ein späterer Generator bräuchte.
- **Neues Hauptrisiko ist der Editor.** Ein Workout mit drei Modulen und zwölf Übungen am Handy zu bauen, darf nicht mühsam sein. Tobi will **am Handy und am PC vollwertig bauen** [E-057]; das Design muss beides gleich gut können. Module, Duplikate, Vorbelegung und Filter sparen Tipparbeit.
- **Bewertungen sind tagesformabhängig.** Ein gutes Workout an einem schlechten Tag bekommt schlechte Noten. Deshalb je Durchführung bewerten und Schnitt plus Verlauf zeigen, nicht eine einzige Note.
- **Bibliothek kann verwildern.** Ohne Tags, Status und Archiv wird sie nach 100 Workouts unübersichtlich. Archiv statt Löschen hält den Verlauf.
- **Begriffe vereinheitlichen.** Bisher stehen „Segment“, „Teil“ und „Abschnitt“ nebeneinander. Vorschlag: **Modul** in Oberfläche und Doku, „Segment“ nur noch intern für einzelne Timer-Schritte.
- **Auswirkung auf frühere Entscheidungen:** E-005 („App als Programmierer“) und der Erzeugungsteil von E-009 und E-010 ruhen. Kalender, Belastungsprotokoll, Intervals.icu und Timer bleiben unverändert gültig.

## Offene Fragen

F-72 bis F-77 (alle beantwortet) in [offene-fragen.md](../offene-fragen.md#g--eigene-workouts-module-und-bibliothek-e-053).
