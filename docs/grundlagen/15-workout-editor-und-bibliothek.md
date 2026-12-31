# 15 – Workout-Editor, Module und Workout-Bibliothek

_Status: gültig. Hier steht das **Warum**; was jede Seite zeigt und jede Taste tut, steht in der [Spezifikation Bibliothek](../spezifikation/bibliothek.md) und [Start](../spezifikation/start.md). **[später]** = beschlossen, noch nicht gebaut ([Liste](17-mvp.md#beschlossen-aber-noch-nicht-gebaut-stufe-2))._

## Kurzfassung

Tobi baut seine MetCon-Workouts **selbst**: Er wählt Übungen und richtet sich dabei nach den Bewegungsmustern ([13](13-bewegungsmuster.md)). Ein Workout besteht aus **Modulen**, jedes mit eigenem Timer. Fertige Workouts landen in der **Bibliothek**; von dort plant oder startet er sie und bewertet sie nach jedem Mal. Zufällig oder automatisch erzeugte Workouts gibt es nicht [E-053].

```
Übungen ──► Editor ──► Workouts ──► einplanen oder sofort starten ──► Timer ──► Ergebnis und Bewertung
(nach Muster)  (Module,     (Beschreibung,                                              │
                Bilanz)      Verlauf, Kopie) ◄──────────────────────────────────────────┘
```

**Leitbild [E-065]:** Ein intuitiver, übersichtlicher Editor, in dem man alle Trainingsvariablen und die Gesamtbilanz sieht; dann starten und gut geführt werden; speichern, bewerten, anpassen und kopieren, um ähnliche Workouts zu entwerfen. Vergleich mit anderen Apps: [Referenz](../referenzen/vergleich-workout-editoren.md).

## Was „klug“ jetzt heißt

Die Klugheit liegt in der **Unterstützung beim Bauen**, nicht im Würfeln. Tobi entscheidet, die App rechnet und erinnert:

- **Bilanz** während des Bauens: Menge je Muster (jedes Muster einer Übung voll, E-204), geschätzte Dauer, Belastung.
- **Abgleich mit der Woche:** was gemacht und was noch offen ist, gegen die Wochenziele [E-083].
- **Gewichte am Ort:** Lasten runden auf Vorhandenes [E-162]; was fehlt, steht im Briefing.
- **Hinweise statt Verbote:** Die App sperrt nichts, was ein Workout sein kann.
- **Ersetzen nach Muster:** „Ähnliche Übungen“ mit gleichem Muster, die am Ort gehen [E-041, E-171].

## Module

Ein **Modul** hat einen eigenen Timer aus dem [Timer-Katalog](06-workout-begleitung.md#timer-katalog-e-012) und eigene Übungen. „Segment“ heißt nur im Code ein Abschnitt im Ablauf des Timers.

| Feld | Inhalt |
|---|---|
| Rolle | Warm-up · Buy-in · Hauptteil · Buy-out · Finisher · Cool-down · Pause |
| Titel | frei, z. B. „KB-Zirkel“ |
| Timer | For Time · AMRAP · EMOM/Alle … · Intervalle · Pause, je mit ihren Feldern |
| **Schema** | optional eine Zahlenfolge für alle Übungen, z. B. 21-15-9 ([unten](#wiederholungsschema-je-modul-e-102)) |
| Übungen | aus der Bibliothek, **dieselbe auch mehrfach** [E-102]; je Eintrag Menge, Last, Ziel-RPE oder Ziel-Tempo, Seite, Notiz nur für dieses Workout (E-049) |
| Übergang | direkt weiter, Pause oder Countdown |

**Warm-up und Cool-down** [E-277] zählen zur Dauer und mit ihrer eigenen RPE zur Belastung [E-280], aber zu keinem Muster ([Regeln](../spezifikation/kalender.md#regeln)). Ein Workout nur aus ihnen geht auch, etwa vor dem Laufen, und zählt in keiner Statistik [E-338].

**Was als Ergebnis zählt**, folgt dem Timer: AMRAP Runden und Wdh, For Time die Zeit (beim Cap die geschafften Runden), EMOM die geschafften Runden, Intervalle die Wdh bei Max.

**Einschub** [E-042, E-264]: Eine Übung kommt alle X Minuten statt in jeder Runde, während das Modul weiterläuft; je Modul höchstens eine.

**Gespeicherte Module** [E-285]: Ein Modul mit Namen steht bei „+ Modul“ nach Rolle zur Wahl und kommt immer als Kopie ins Workout ([Spezifikation](../spezifikation/bibliothek.md#module-speichern-e-285)).

### Eine Ebene: Module mit Runden untereinander [E-062]

**Eine Verschachtelungsebene reicht:** Modul → Übungen. Wiederholt wird über die **Rundenzahl im Modul**. Wer zwei unterschiedliche Teile will, legt zwei Module untereinander.

```
Workout
├─ Teil A · For Time, 3 Runden    (KB Swing, Push-up, Air Squat)
├─ Teil B · E2MOM, 4 Runden       (KB Clean, Lunge)
└─ Buy-out · For Time             (20 cal Airbike)
```

- „3 × (AMRAP 5 + 2:00 Pause)“ sind drei Module mit Übergang „Pause“; Duplizieren macht das schnell.
- **Keine Gruppe um mehrere Module.** Abwechselnd wiederholte Module (A, B, A, B) gehen über Duplizieren oder als Intervalle mit mehreren Übungen.

### Wiederholungsschema je Modul [E-102]

Beispiel: „For Time 21-15-9“ heißt Runde 1 je Übung 21, Runde 2 je 15, Runde 3 je 9. **Die Rundenzahl ergibt sich aus dem Schema.**

| Einstellung je Übung | Bedeutung | Beispiel bei 21-15-9 |
|---|---|---|
| **Schema** (Standard) | folgt der Zahlenfolge | Goblet Squat 21-15-9 |
| **× Faktor** | Zahlenfolge mal 0,5 bis 10 | Double Under × 2 → 42-30-18 |
| **Eigene** | fester Wert in jeder Runde | Run 200 m je Runde |

- **Einheit:** Jede Übung liest das Schema in ihrer Einheit („21-15-9 Cal Row und Burpees“). Vorbelegt folgen nur Wdh und Kalorien; „21-15-9 m“ ist fast nie gemeint [E-184].
- **Vorlagen:** absteigend (21-15-9, 15-12-9, 10-9-…-1), aufsteigend (1-2-3-…), Pyramide; eigene Folgen per Eingabe. Intervalle haben kein Schema, dort gibt der Timer die Zeit vor; sie kann je Stufe länger oder kürzer werden (60-45-30) [E-265].
- **Damit entfallen zwei Timer:** „Ladder“ ist For Time oder AMRAP mit Schema, „Death By“ ein EMOM mit steigendem Schema (Vorlage „Death By“, E-255).
- **Last bei Schemas:** Das Arbeitsgewicht richtet sich nach den **durchschnittlichen Wdh** (21-15-9 → Ø 15 → Light); jeden Bereich kann man direkt wählen.

**Steigerung je Übung** [E-125, E-262]: je Runde schwerer oder leichter (16 → 20 → 24 kg), immer auf vorhandene Gewichte, der Bereich wandert mit. Mengen steigen über das Schema.

### Seitenablauf einseitiger Übungen [E-127]

Ist eine Übung im Steckbrief **einseitig**, zeigt ihr Eintrag die Wahl **Nacheinander · Abwechselnd · Seite je Runde**. Die Menge gilt immer je Seite (E-031). Warum „nacheinander“ im Timer zwei Zeilen hat: [06](06-workout-begleitung.md#einseitige-übungen-seitenlogik-im-timer-e-028-e-127). Double-Varianten sind eigene Übungen mit zwei Stück Equipment („2 × 16 kg“).

### Nur Timer, ohne Übungen [E-124]

Ein Workout darf Module ohne Übungen haben, z. B. „Tabata 8 × 20/10“. Der Timer zeigt dann alle Schritte mit Dauer.

### Dieselbe Übung mehrfach [E-102]

Jeder **Eintrag** hat eigene Menge, eigenes Gewicht und eigenen Zusatz (KB Swing 24 kg und KB Swing 16 kg). Die Muster zählen alle zusammen; Tempo, Ziel-RPE, Rundung und die RPE danach gelten je Eintrag, damit das Steigerungsangebot das richtige Arbeitsgewicht trifft. Passen Wdh und Bereich nicht zusammen (15 Wdh mit Heavy), gibt es einen Hinweis, nie eine Sperre [E-103].

### Module nacheinander [E-102]

**„AMRAP in der Restzeit“** ist ein etabliertes Format („21-15-9, dann AMRAP bis Minute 15“): Zwei Module teilen sich eine Uhr mit Cap. Ist der erste Teil beim Cap noch nicht fertig, endet das Workout dort, und das AMRAP entfällt.

## Aufbau des Editors [E-056]

Man baut **von oben nach unten**: Module untereinander, die Übungen darin.

- **Bibliothek daneben:** die Übungsliste mit Suche und Filtern; antippen oder ziehen fügt ein.
- **Die Felder richten sich nach dem Timer:** Ein AMRAP fragt nur nach der Zeit, For Time nach Runden und Cap. Was der Timer nicht braucht, erscheint nicht.
- **Handy und PC gleichwertig** [E-057]:

| | PC | Handy |
|---|---|---|
| Anordnung | links Übungen, Mitte Workout, rechts Bilanz | Workout bildschirmfüllend, Übungen als Blatt von unten |
| Hinzufügen | ziehen oder antippen | antippen, das Blatt bleibt für weitere offen [E-186] |
| Umsortieren | ziehen, auch zwischen Modulen | „Verschieben“ im Blatt der Übung, ↑ ↓ im Blatt des Moduls |

- **Klare Drop-Ziele:** Beim Ziehen zeigt eine Linie, wo die Übung landet; Pausen nehmen keine an.
- **Bilanz im Editor [E-125]:** immer sichtbar: Menge je Muster gegen die Woche, geschätzte Dauer, was bereitliegen muss.
- **Briefing statt Skizze [E-125, E-138]:** „Starten“ zeigt das Workout wie am Whiteboard; erst dort beginnt der Timer.

### Damit es schnell geht

- **Vorbelegung:** Eine neue Übung startet mit einer üblichen Menge ihrer Einheit bzw. mit dem Schema, ihrem Equipment, ihrem Seitenablauf und dem Arbeitsgewicht, das zu den Wdh passt, gerundet am Ort.
- **Nichts geht verloren:** Jede Änderung wird als Entwurf gesichert, jeder Schritt lässt sich zurücknehmen.
- **Vollständigkeits-Check:** Speichern geht auch mit Lücken; erst zum Starten zeigt die App, was fehlt, und springt dorthin.
- **Tastatur am PC:** suchen, einfügen, verschieben, löschen, zurücknehmen ohne Maus.

### Schnelleingabe als Text [E-067, E-140, E-246, E-254]

Ein Workout lässt sich **als Text eintippen oder einfügen**, in Tobis Schreibweise oder so, wie Workouts im Netz stehen. Umgekehrt lässt sich jedes als Text kopieren.

```
Buy-in: Tabata Airbike
AMRAP 20:
15x KB Swing w/ 32kg
10x Push-up
7x KB Snatch (Single Arm) alternating w/ 24kg
Buy-out: 20 cal Airbike
```

Freitext ist mehrdeutig. Deshalb zeigt die App immer, was sie verstanden hat und was nicht, und startet nie direkt.

### Varianten Scaled / Rx / Rx+ [E-066]

**[später]** [E-259]: je Übung eine leichtere und eine schwerere Fassung. Seit E-213 trägt man nach dem Workout das echte Gewicht und die echten Wdh ein; „Bestes“ vergleicht nur Male, die gleich schwer waren. Für eine dauerhaft leichtere Fassung gibt es „Workout kopieren“ [E-252].

## Filter [E-058, E-244]

Tobi baut aus der ganzen Übungsbibliothek. Er filtert z. B. nach Hinge und Push, weil die diese Woche dran sind. Filter lassen sich frei kombinieren; was gewählt ist, steht mit × über der Liste. Was zu seinem Equipment passt, zeigt der Ort; was er oft nimmt, bekommt ein Lesezeichen: „Favoriten“ stehen in jeder Liste oben [E-279, E-308].

Kombinationen mit Namen zu speichern (Filterprofile) ist gestrichen [E-284]: Die Filter bleiben an, solange man in der Bibliothek ist [E-276], und eigene Sammlungen fassen Workouts unter einem Namen zusammen.

## Workout-Bibliothek [E-141]

- **Jedes Workout** hat Name, Beschreibung („So läuft es gut“) und einen Verlauf: wie oft, zuletzt, bestes Ergebnis, Sterne. Dauer, Muster, Belastung und Equipment rechnet die App.
- **Startbestand [E-118]:** KB-Komplexe, The Girls und Heroes mit den öffentlichen Rx-Lasten ([Beispiel-Workouts](../referenzen/beispiel-workouts.md)). Tobis eigene kommen nicht ins öffentliche Repo (E-007).
- **Kopieren [E-065, E-252]:** Jedes eigene Workout lässt sich kopieren und weiterentwickeln; „Anpassen“ bei einem Beispiel macht dasselbe.
- **Sammlungen [E-273, E-274]:** Jedes Workout hat eine feste (Eigene, Beispiele, KB-Komplexe, The Girls, Heroes) und beliebig viele eigene. Mitgelieferte lassen sich ausblenden, nicht löschen. Was hineinkommt, stellen Tobi und Claude später gemeinsam neu auf [E-275].
- Sortieren nach „lange nicht gemacht“ und Sternen im Blatt „Filter“ [E-258].

## Planen und Starten

- **Kopie je Tag [E-061]:** Beim Einplanen entsteht eine Kopie. Änderungen für den Tag ändern nur sie; „Ins Original übernehmen“ geht auf Wunsch [E-183]. So bleiben Verlauf und Ergebnisse vergleichbar, und alte Durchführungen ändern sich nie nachträglich.
- **„Was passt heute?“ und „Passt in die Woche“ [E-063, E-143, E-217, E-218]:** Die App ordnet vorhandene Workouts danach, wie gut sie in die Woche passen. Kein Zufall, nichts Neues. Regeln und Gründe: [11](11-belastung-und-kalender.md#vorschläge-für-heute-und-die-woche-e-218).

## Bewertung und Beschreibungen [E-059, E-085]

Bewertet wird **je Mal**, am Workout steht die Zusammenfassung. **Nur die Sterne sind Pflicht**, die ganze Erfassung dauert unter einer Minute. Aufklappbar: Spaß, Stimulus getroffen (zu leicht · passend · zu hart), Ablauf, „Wieder machen?“.

**Drei Ebenen von Text:** Beschreibung des Workouts (gilt immer) · Notiz des Tages („Griff war schon vom Kreuzheben müde“) · je Übung der dauerhafte Hinweis im Steckbrief und die Notiz nur für dieses Workout (E-049).

## Kritik und Risiken (ehrlich)

- **Hauptrisiko ist der Editor am Handy.** Ein Workout mit drei Modulen und zwölf Übungen zu bauen, darf nicht mühsam sein. Maßstab: unter fünf Minuten (E-104).
- **Ziehen am Handy ist fummelig**; deshalb gibt es dort nur Tasten.
- **Bewertungen hängen von der Tagesform ab.** Deshalb je Mal bewerten und den Verlauf zeigen, nicht eine einzige Note.
- **Die Bibliothek kann unübersichtlich werden.** Filter und Kategorien helfen; dazu das Sortieren (E-258).
