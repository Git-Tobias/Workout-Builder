# 18 – Design-Grundlagen

_Status: gültig, abgeglichen mit der gebauten App (28.12.2026). Entschieden sind Referenzen und hell/dunkel (E-089), Schrift, Akzent und Mittelknopf (E-090), die Stilrichtung (E-093, F-98) und die Bedienmuster (E-094 bis E-103). Was genau auf jeder Seite steht, beschreibt die [Spezifikation](../spezifikation/README.md); hier steht, wie es aussieht und warum. Offene Punkte stehen unter [Offen im Design](#offen-im-design)._

## Wozu dieses Dokument

Es legt fest, **wonach** wir gestalten: Ziele, Nutzungssituationen, Aufbau der App, Bildschirme, Bedienmuster und Regeln für Farben, Schrift und Größen. So hat jede spätere Design-Entscheidung einen Maßstab, und das Design passt zu Handy und PC gleichermaßen (E-057).

## Design-Ziele aus dem Leitbild [E-065]

1. **Klar vor schön.** Jeder Bildschirm hat eine Hauptaufgabe; alles andere tritt zurück.
2. **Im Training: aus 3 m lesbar, mit einem Tipp bedienbar.** Verschwitzt, außer Atem, Handy am Boden.
3. **Beim Bauen: alles sehen, wenig tippen.** Alle Variablen und die Gesamtbilanz im Blick, sinnvolle Vorbelegung, kein Formular-Gefühl.
4. **Ehrlich.** Schätzungen sind als Schätzung erkennbar (≈), Entwürfe als Entwurf, Fehler stehen dort, wo sie entstehen.
5. **Ein Design, zwei Größen.** Handy und PC können alles (E-057); die Anordnung passt sich an, die Bedienlogik bleibt gleich.
6. **Eigenständig.** Eigenes, schlüssiges Design, nicht das des ATP (E-046); ATP-Begriffe bleiben (E-004).

## Nutzungssituationen

| Situation | Gerät | Umstände | Folgen fürs Design |
|---|---|---|---|
| Workout bauen unterwegs | Handy, hoch | eine Hand, kurze Zeitfenster, Unterbrechungen | Daumenzone unten, Autosave, Bottom Sheets statt neuer Seiten |
| Workout bauen am Schreibtisch | PC | Maus und Tastatur, viel Platz | Bibliothek und Workout nebeneinander, Drag & Drop, Tastaturkürzel |
| Training | Handy am Boden oder an der Wand, hoch oder quer | 1–3 m Abstand, Schweiß, Puls hoch | riesige Zeit, große Tipp-Flächen, dunkel, kein Kleingedrucktes nötig |
| Training | PC/Laptop oder Bildschirm | 3–5 m Abstand, Tastatur in Reichweite | Leertaste = Runde; Querformat mit der Übungsliste daneben [E-261] |
| Direkt danach | Handy | erschöpft, will fertig werden | eine Seite, vorausgefüllt, RPE je Übung, Sterne (E-085) |
| Woche planen | Handy oder PC | ruhig, Überblick | Wochenziele, Soll/Ist je Muster, Kalender |

## Zwei Modi

| | Planen | Trainieren |
|---|---|---|
| Ziel | Überblick, Details, Ändern | Nur das Jetzt |
| Dichte | informationsreich, aber gegliedert | sehr reduziert |
| Farben | helles und dunkles Design, wählbar oder nach Systemeinstellung [E-089] | folgt dem gewählten Design [E-093]: **hell** = volle Blau-Violett-Fläche mit weißer Zeit und weißer Fokus-Karte, **dunkel** = Fast-Schwarz mit schmaler riesiger Zeit und dunkler Fokus-Karte. Im Profil wählbar: Grün und Rot statt Blau und Schwarz [E-341] |
| Schrift | normale Größen | Zeit riesig, Übung groß |
| Bedienung | alles erreichbar | nur Pause, Runde, nächste Übung, Finish |

## Aufbau der App (MVP)

```
Handy: Leiste unten                         PC: Leiste links
┌───────────────────────────┐               ┌──────────┬────────────────────────────┐
│                           │               │ Heute    │                            │
│        Inhalt             │               │ Biblioth.│        Inhalt              │
│                           │               │ Kalender │   (zwei Spalten; im Editor │
│                           │               │ Profil   │    drei, E-303)            │
├─────┬─────┬─────┬─────┬─────┤             │          │                            │
│Heute│Bibl-│ (▶) │Kalen│Pro- │             └──────────┴────────────────────────────┘
│     │ioth.│Start│der  │fil  │             (PC: „Start“ als hervorgehobene
└─────┴─────┴─────┴─────┴─────┘              Taste oben in der Leiste)
```

**Mittelknopf „Start“ [E-090, E-096]:** erhöht in der Mitte der Leiste, wie bei Liftosaur. Ein Tipp öffnet den Tab Start mit der Workout-Liste; Antippen führt ins Briefing.

| Bereich | Inhalt | Wichtigste Aktion |
|---|---|---|
| **Heute** | was heute geplant und gemacht ist, Wochenblock mit ATP-Wochenname | **Briefing und Start** |
| **Bibliothek** [E-098] | Umschalter **Workouts \| Übungen**, öffnet mit den Workouts, gleiche Suche und Filter in beiden, Muster gelten für beide [E-276] | **Neu** |
| **Start** | unterbrochenes Workout fortsetzen, alle fertigen Workouts mit Suche und Filtern | Workout antippen |
| **Kalender** | Woche mit kurzer Übersicht der Muster (Standard), Monat, **Fortschritt** je Muster [E-203], **Verlauf** aller gemachten Workouts [E-180], Planen, Wochenziele [E-095] | Planen |
| **Profil** [E-098] | vier Karten nach Wirkung: Training (Körpergewicht, Orte und Equipment), Vorschläge, Timer, App [E-200, E-217] | – |

**Editor, Briefing, Timer und Danach sind eigene Vollbild-Ansichten** ohne Navigationsleiste, damit nichts ablenkt.

Was beschlossen, aber noch nicht gebaut ist (**[später]**), steht in einer [Liste](17-mvp.md#beschlossen-aber-noch-nicht-gebaut-stufe-2).

## Bedienmuster

- **Auswählen, wo es wirkt [E-100]:** Alles lässt sich dort wählen und ändern, wo es angezeigt wird, nicht nur im Profil: Ort im Editor, beim Start und in der Bibliothek; Gerät je Ort, Rundung, Arbeitsgewicht und Tempo im Steckbrief; Last und Gerät einer Übung im Editor; Körpergewicht in der Vorschau am Gerät. Gewählt wird im Blatt von unten, angezeigt mit Pfeil nach unten. Das Profil sammelt dieselben Einstellungen nur an einem Ort.
- **Keine versteckten Gesten.** Alles Wichtige ist eine sichtbare Taste; Wischen ist höchstens eine Abkürzung.
- **Rückgängig statt Nachfrage.** Löschen eines Moduls oder einer Übung im Editor geht sofort und lässt sich rückgängig machen. Nachgefragt wird nur, wo etwas nicht zurückzuholen ist: ein Workout, einen Ort oder ein Ergebnis löschen, ein Ergebnis verwerfen [E-209], ein Formular mit Eingetragenem verlassen [E-249].
- **Zahlen schnell eingeben:** Plus/Minus mit sinnvollen Schritten (Wdh ±1, Last eine Stufe der Ausstattung höher/tiefer) und Antippen für die Zahlentastatur. Lasten kommen vorbelegt (Arbeitsgewicht, E-084).
- **Handy: Bottom Sheets** für Auswahl (Bibliothek, Timer-Art, Last), damit der Kontext sichtbar bleibt.
- **PC: Tastatur** überall (Tab-Reihenfolge, Kürzel: Leertaste = Runde/Weiter, P = Pause, Strg+Z = Rückgängig). Im offenen Blatt bleibt sie darin, und Vorleser hören dasselbe, was man sieht [E-248].
- **Speichern passiert von selbst** (Autosave, FA-114); „Fertig“ heißt nur: Entwurf wird zum Workout. Die wenigen Formulare mit „Speichern“ haben alle denselben Kopf und fragen, bevor Eingetragenes verloren geht [E-249].
- **Was gerade nicht geht, ist überall gleich blass** (40 %) und bleibt an seinem Platz, damit nichts springt.
- **Status des Syncs [später]:** synchron, ausstehend oder offline als kleines Symbol, nie als Störung.

## Gestaltungsregeln (Grundlage für das Design-System)

| Thema | Regel |
|---|---|
| Akzent | **Blau-Violett** (Richtwert #3D3FF5 wie Luna, genauer Ton und Abstufungen für hell/dunkel im Stil-Entwurf) [E-090]; sonst Grautöne. Im Timer [E-122]: **Arbeit = Akzent-Fläche** (hell #3D3FF5, dunkel #2B2DB8), **Pause, Vorlauf, Übergang = dunkle Fläche** (hell #22242A, dunkel #0F1012), weich übergeblendet, immer mit Text in der Statuszeile |
| Status-Farben | Im Kalender **gemacht = Akzent gefüllt**, geplant = Ring bzw. Balken mit Akzent-Rand, heute = Akzent-Rand; auf Heute ist das geplante Workout eine **Akzent-Fläche** [E-093, E-178]. **Grün, Bronze und Rot haben je eine feste Aufgabe**, siehe „Feste Aufgabe je Farbe“ [E-179] |
| Farben | **Semantisch**, nicht dekorativ: Arbeit, Pause, Vorwarnung, Fertig, Akzent, Warnung. Farbe nie allein, immer mit Text oder Form (NFA-10). Muster bekommen **keine** neun eigenen Farben (zu viele sind nicht unterscheidbar), sondern ein Symbol neben dem Wort [E-191]. |
| Kontrast | Mindestens WCAG AA (4,5:1 für Text); im Trainingsmodus AAA (7:1) |
| Schrift | **Archivo** [E-090], eine Schriftfamilie; **breit (125 %) nur für große Seitentitel und den Timer** (Zeit, Übungsname), Karten- und Modul-Titel überall in normaler Breite [E-094]; **Ziffern gleich breit** (tabular), damit die Zeit nicht springt. Die Zeit im Training ist so groß, wie es die Breite erlaubt, höchstens 156 px, am PC im Querformat 300 px [E-094, B-163, E-261] |
| Lesbarkeit aus der Ferne | Faustregel aus der Beschilderung: etwa 2,5 cm Zeichenhöhe je 3 m Abstand für sicheres Lesen (Praxis-Evidenz). Am Handy erreicht das nur die Zeit; deshalb ist die Fokus-Karte so knapp wie möglich |
| Seitenarten | Die fünf **Tab-Seiten** (Heute, Bibliothek, Start, Kalender, Profil) haben den breiten Seitentitel (40 px) und die Leiste unten. **Unterseiten** (Steckbrief, Orte, Equipment) haben eine Kopfzeile mit Zurück und ruhigem Titel (30 px), die Leiste bleibt. **Vollbild-Seiten** (Editor, Briefing, Planen, Wochenziele, Übung bearbeiten) haben keine Leiste; Speichern oder Fertig steht oben rechts, die Hauptaktion bei Editor und Briefing unten in einer festen Leiste |
| Tasten | **Alle Tasten rund** [E-094]: Textknöpfe als Pille, Symbolknöpfe als Kreis, Suchfelder als Pille; Eingabe- und Auswahlfelder mit Radius 16 [E-178]. **Sichtbare Größe und Tippfläche sind getrennt** [E-097]: Zähler +/− sichtbar **32 px**, Symbolknöpfe (Zurück/Weiter, Neu) sichtbar **40 px**, die Tippfläche ist immer mindestens 48 × 48 px (unsichtbarer Rand). Größere Formen nur beim Mittelknopf, den Timer-Tasten (64 px) und in der unteren Aktionsleiste (56 px) |
| Timer hell und dunkel | gleiche Geometrie [E-094]: Zeit 156 px bei 75 % Breite (kleiner nur, wenn der Bildschirm schmaler ist oder ab 100 Minuten), gleiche Abstände und Positionen; nur die Farben wechseln. Die Zeit hat in jeder Phase dieselbe Größe [E-122]. Fokus-Rahmen in Karten konzentrisch: Innenradius = Kartenradius − Abstand (24 − 6 = 18) |
| Größen | Tippflächen ≥ 48 × 48 px, auch wenn die Form kleiner ist [E-097]. Steht eine Taste allein in ihrer Zeile einer Karte, ist die ganze Zeile antippbar [E-233]. Hauptaktionen im Training ≥ ¼ Bildschirmbreite (NFA-04) |
| Schriftgrößen | **Feste Skala** [E-097]: 12 (Beschriftung, Leiste) · 13 (Nebeninfo) · 14 (Werte, kleiner Text) · 16 (Listentitel, Tasten) · 18 (Abschnitt) · 22 (Kennzahl) · 30 (Titel Unterseite) · 40 (Titel Tab-Seite) · Timer 156 (PC quer 300, E-261). Andere Größen gibt es nicht |
| Raster | 4-px-Raster für Abstände: Seitenrand 20, Abstand zwischen Karten 12, Innenabstand der Karten 16. Innerhalb einer Zeile sind auch 2, 6 und 10 px erlaubt (Symbol und Text, Titel und Unterzeile) |
| Radien [E-178] | **Karte 24** (`--r-card`), **Fläche oder Feld darin 16** (`--r-inner`), Blatt 28 oben, alles Runde 999. Konzentrisch im Rand einer Karte 18 (24 − 6: Fokus-Zeile im Timer, Woche im Monat) |
| Überschriften | Karte mit eigenem Inhalt: Titel **in** der Karte (18 px). Liste gleicher Dinge (Orte, Equipment): kleine Überschrift in Großbuchstaben **über** der Karte (13 px) |
| Hauptaktion | Je Bildschirm **eine** gefüllte Hauptaktion; Nebenaktionen als Pille mit Rand, gleich hoch |
| Gedämpfte Elemente | Nicht verfügbare Einträge werden blass, **der Grund dazu nicht** (z. B. „Rower fehlt im Home Gym“ bleibt voll lesbar) |
| Sterne [E-192] | **Auswahl:** fünf Sterne auf einer Schiene in `--chip`, wie der Umschalter, damit sie als ein Bedienelement wirken; bei der Gesamtwertung steht das Wort dazu oben rechts. **Zum Lesen:** dieselbe Form ohne Schiene. Vergeben = gefüllt im Akzent, leer = Umriss in `--ink2`, damit die Bewertung auch ohne Farbe lesbar ist |
| Symbole [E-191] | Eigene Zeichnungen aus **einer** Quelle (`ui/icons.ts`, Bauteil `ui/Icon.svelte`), Regeln unter [Symbole](#symbole-e-191). Je Bedeutung genau eine Form; bei Hauptaktionen immer mit Beschriftung |
| Bilder | keine Übungsbilder [E-259]: Name, Dosierung, Last und Muster tragen die Gestaltung allein |
| Bewegung | sparsam und kurz (0,15–0,2 s): Seite blendet ein, Blatt und Leiste kommen von unten und gehen dorthin zurück, der Hintergrund mit [E-235]; Wischen folgt dem Finger [E-229]; der Titel gleitet beim Scrollen klein in den festen Kopf [E-346]; einzige Ausnahme ist das Logo beim Öffnen der App [E-230]; „Bewegung reduzieren“ des Systems wird beachtet |
| Sprache | deutsche Oberfläche, Übungsnamen englisch (E-086); kurze Verben auf Tasten („Starten“, „Runde +1“) |

**Fester Kopf [E-346]:** Beim Scrollen bleiben auf jeder Seite 56 px stehen, in der Farbe der Seite mit feiner Linie darunter, sobald etwas darunter durchläuft. Darin eine Zeile Titel (18 px in der Schrift der Seite, auf Unterseiten 16 / 750), eine Zeile Angabe (13 bis 14, `--ink2`; nur im Fortschritt zwei, 12 bis 13 [E-349]) und rechts höchstens „Zu heute“ und zwei Tasten. Mehr kommt nicht hinein: Der Kopf sagt, wo man ist, der Platz gehört dem Inhalt. Bewegt wird nur über `transform` und `opacity`, damit darunter nichts springt. Regeln: [Beim Scrollen](../spezifikation/README.md#beim-scrollen-e-346).

### Schriftrollen [E-300]

Was ein Text **ist**, bestimmt, wie er aussieht. Die Rollen stehen einmal in `theme.css`; eine Komponente nutzt das passende Element oder die Klasse und schreibt keine eigene Größe. Ausnahmen (die große Karte auf Heute, Kopfzeile, Timer) stehen in `tests/app/type-scale.test.ts`.

| Rolle | Element | Größe / Stärke |
|---|---|---|
| Titel einer Tab-Seite | `h1.page-title` | 40 / 800, breit |
| Titel einer Unterseite, auch „Woche 53 planen“ | `h1` | 30 / 800 |
| Titel einer Karte oder eines Blatts | `h2` | 18 / 750 |
| Überschrift über einer Liste | `.section` | 13 / 700, Großbuchstaben, `--ink2` |
| Beschriftung über einem Feld, einer Auswahl oder einem Teil der Karte | `h3`, `.label`, `.field` | 14 / 700, `--ink2` |
| Nebeninfo unter einem Namen, Hinweis unter einem Bedienelement | `small`, `.sub`, `.hint` | 13 / 400, `--ink2` |
| Ein Satz für sich („Nichts geplant.“) | `.note`, `.none` | 14 / 400, `--ink2` |
| Name in einer Zeile | je Zeile | 16 / 750 |

## Farben und Bausteine der App [E-178]

**Farben** (`src/app/theme.css`), hell / dunkel. Jede Farbe steht dort einmal als `light-dark(hell, dunkel)`; welche gilt, bestimmt die Darstellung im Profil, sonst das System [E-199]. Jede Farbe hat genau eine Bedeutung:

| Name | hell | dunkel | Bedeutung |
|---|---|---|---|
| `--bg` | #F4F4F0 | #0F1012 | Grund der Seite |
| `--surf` | #FFFFFF | #1C1E22 | Karte, Blatt |
| `--chip` | #EDEDE8 | #2A2D32 | Chip, Zähler, Umschalter |
| `--ink` / `--ink2` | #0F1012 / #5E6070 | #F4F4F0 / #9A9CA6 | Schrift / Nebenschrift |
| `--acc` | #3D3FF5 | #3D3FF5 | Akzent-Fläche: Hauptaktion, gewählt, geplant; im Kalender auch gemacht |
| `--acc-ink` / `--acc-soft` | #3D3FF5 / #E5E5FE | #A3A5FF / #2A2C5E | Akzent als Schrift / als zarte Fläche |
| `--level-1` bis `--level-3` | 42, 70, 100 % `--acc-ink` auf `--surf` | ebenso | Figur: wenig, mittel, viel; nichts = `--line2` [E-291] |
| `--range-heavy` bis `--range-volume` | #1D1F8F, #3D3FF5, #7779F8, #A3A4FB | #E2E3FF, #A3A5FF, #7072F7, #4A4CC4 | Teile des Balkens „Sätze mit Gewicht“: je schwerer, desto kräftiger; Name und Zahl stehen immer dabei [E-321] |
| `--done-ink` / `--done-soft` | #0B6B4C / #D9F3E7 | #6FE0B6 / #12382B | erledigt, nur als Haken |
| `--warn-bg` / `--warn-fg` | #FFF1CC / #6B4800 | #3A2F12 / #FFD580 | Hinweis (Bronze) |
| `--err` / `--err-soft` | #B3261E / #FBE5E2 | #F2B8B5 / #41201D | Fehler, Löschen, Verwerfen |
| `--err-fill` | #B3261E | #B3261E | rote Taste in der Rückfrage |
| `--t-bg` / `--t-rest-bg` | #3D3FF5 / #22242A | #2B2DB8 / #0F1012 | Timer „Blau“: Arbeit / Pause |
| dieselben bei „Grün und Rot“ | #007B56 / #7D031F | #005A40 / #560313 | Arbeit / Pause [E-341] |

**Feste Aufgabe je Farbe [E-179].** Vor jeder neuen Fläche diese Frage stellen; passt keine Zeile, bleibt es Blau oder Grau:

| Farbe | Frage | Form, immer dieselbe | Wo | Nie |
|---|---|---|---|---|
| **Blau** | Was kann ich tun, was ist gewählt, was steht an? | Taste, Auswahl, Akzent-Fläche, Punkte und Balken im Kalender | überall | – |
| **Grün** | Was ist erledigt? | runder **Haken** (`ui/DoneMark`), klein neben einem Namen nur das ✓ | gemachtes Workout (Heute, Tag im Kalender, Planen, Umplanen), Bereitgelegtes, „Geschafft“ | Karten, Tasten, Text, Balken, Punkte, Ziele, Auswahl |
| **Bronze** | Was sollte ich wissen, obwohl ich weitermachen kann? | Kasten mit **Dreieck** (`.callout`), im Steckbrief das ✕ am Ort, in den Wochenzielen die Zahl, zu der der Kasten gehört | „Am Ort fehlt …“, Wdh passen nicht zum Bereich, unbekannte Übung im Text | Entwurf, Erklärungen |
| **Rot** | Wo geht es so nicht weiter, oder was geht verloren? | Kasten mit **Kreis und !** (`.error`), Feld mit rotem Rand, Taste mit roter Schrift, rote Fläche nur in der Rückfrage | „Zum Starten fehlt noch …“, ungültige Zahl, Speichern ging nicht, Löschen, Verwerfen | hohe RPE, „zu schwer“, verpasste Tage |

**Ausnahme Timer [E-341]:** Dort zeigen Grün und Rot auf Wunsch Arbeit und Pause, als ganze Fläche und mit eigenen Tönen (`--t-…`), nie mit denen für Haken und Fehler. Die beiden sind gleich hell und wären aus der Ferne und bei Farbsehschwäche kaum zu trennen; im Timer ist die Pause deshalb immer deutlich dunkler als die Arbeit.

Grün ist damit selten und immer eine kleine Belohnung; Bronze und Rot erscheinen nur, wenn es etwas zu wissen gibt.

**Bausteine:** Was es hier gibt, wird nicht neu gebaut. Sie machen den Wiedererkennungswert aus.

| Baustein | Wofür | Datei |
|---|---|---|
| Karte, Taste (gefüllt, Rand, Löschen), Chip, Aktionsleiste | Grundformen jeder Seite | `theme.css` |
| Fester Kopf der Tab-Seiten und von Danach | großer Titel, der beim Scrollen klein wird, mit Angabe, Tasten und der Lupe, die zum Suchfeld aufklappt [E-346, E-347] | `ui/PageHead`, `ui/stuck.ts` |
| Kopf der Kalender-Seiten | Titel, Zeitraum, „Zu heute“, Pfeile und Umschalter, immer gleich hoch [B-303]; die Zeile mit Zeitraum und Pfeilen gibt es auch allein, in Planen [E-325] | `CalendarHead`, darin `ui/Period`, `WeekLines` |
| Kopfzeile mit Zurück und Text-Taste | alle Unterseiten; bleibt stehen und zeigt den Titel klein, sobald der große aus dem Bild ist [E-346] | `ui/BackBar`, darin `ui/BarTitle` |
| Kopfzeile „Abbrechen · Titel · Speichern“ | jedes Formular; fragt, bevor Eingetragenes verloren geht [E-249]; bleibt beim Scrollen stehen [E-346] | `ui/EditBar` |
| Textfeld | jedes Feld für Text: gleicher Kasten, Radius 16, 16 px Schrift (kleiner zoomt das Handy) [B-222] | `.box` in `theme.css` |
| Blatt von unten | jede Auswahl und Eingabe, auch das Menü im Timer; am Kopf nach unten wischen schließt [E-221] | `ui/Sheet`, `ChoiceSheet`, `InputSheet` |
| Suche und Filter | über jeder Liste von Übungen oder Workouts: Suchfeld, „Filter“ mit den Mustern, darunter jede Wahl mit ×; alles Übrige in einem Blatt mit Gruppen und mitzählender Taste [E-244] | `FilterBar`, `FilterSheet`, `filter-groups.ts` |
| Fuß eines Blatts | bleibt unten stehen, während der Inhalt scrollt: Übungsauswahl, Filter [E-186, E-244] | `.sheetfoot` in `theme.css` |
| Symbol | jedes Zeichen der Oberfläche: Bedienung, Equipment, Muster [E-191] | `ui/Icon`, `ui/icons.ts` |
| Runde Taste „+“ | neben dem Seitentitel, legt etwas Neues an: Bibliothek, Start [E-193] | `ui/PlusButton` |
| Kennzahlen nebeneinander | zwei oder drei große Zahlen mit Wort darunter: Ergebnis-Seite, Umfang der Woche [E-208] | `ui/Facts` |
| Gesamtwerte als Tasten | vier Zahlen nebeneinander, die gewählte auf heller Fläche; sie bestimmt das Diagramm darunter [E-324] | `TotalsCard` |
| Balken je Woche | Verlauf über acht oder zwölf Wochen, einfarbig in `--acc-ink` oder nach Bereichen geteilt; der Zeitraum liegt auf einer Fläche. Rand = geplant, gestrichelte Linie = eigener Schnitt, Punkt = in der Zahl fehlt etwas, mit Legende. Woche antippen: die anderen Balken blass, ihre Zahlen nicht [E-203, E-208, E-214, E-324] | `WeekChart`, `WeekLine` |
| Zeile eines Musters | Symbol, Name, Balken, Zahl, darunter klein, was noch dazugehört; klappt an Ort und Stelle auf [E-203, E-324] | `PatternRow`, `PatternDetail` |
| Balken je Runde | Rundenzeiten eines Moduls: kräftig in `--acc-ink` = schnellste und langsamste, darunter ein Satz [E-289] | `Laps` |
| Werte im Verlauf | 1RM und Max-Wdh: Stufenlinie in `--acc-ink` mit einem Punkt je Wert, darunter alle Werte als Liste; bei beidem ein Umschalter [E-290] | `PastCard` |
| Belastungsbalken | Belastung waagerecht: gefüllt = gemacht, Rand = geplant, Strich = eigener Schnitt; Zahl immer daneben [E-214] | `ui/LoadBar` |
| Figur | Körper von vorn und hinten, Farbe je Region in vier Stufen, gewählt = Umrandung in `--ink`; Stufe steht als Wort daneben, denn Blautöne allein reichen nicht [E-291] | `BodyMap`, `figure/BodyFigure` |
| Geteilter Balken der Bereiche | Sätze mit Gewicht: ein Teil je Bereich, darunter Namen und Zahlen oder je Bereich eine Taste. Gewählt = der Teil steht höher, nie eine andere Farbe [E-321] | `RangeBar`, darüber oder darunter `RangeNames`, `RangeKey`, als Tasten `RangeSets` |
| Lesezeichen | macht eine Übung zum Favoriten: gefüllt in `--acc-ink` = Favorit, nur Rand in `--ink2` = nicht; Tippfläche 48 [E-279, E-308]. Nur im Steckbrief, nicht in Zeilen [E-306] | `MarkButton` |
| Kopf des Übungssteckbriefs | Name (30), Muster mit Figur (16 / 700, `--acc-ink`), darunter eine Zeile Text (14, `--ink2`), „Eigene“ fett; keine Chips, weil nichts antippbar ist [E-307] | `ExerciseDetail` |
| Pausen | Dauer wählen (Liste mit Punkt, eigenes Datum im Raster ab dieser Woche), Übersicht mit „Aktivieren“; pausiert erkennt man überall am Pause-Zeichen und an `--ink2`, nie an einer Signalfarbe [E-286] | `PauseSheet`, `PauseOverview` |
| Grüner Haken | erledigt | `ui/DoneMark` |
| Fragezeichen | Erklärung zu einem Wort, das ein kurzer Satz nicht klärt: Ring in `--ink2` neben der Überschrift, sichtbar 20 px (neben kleinen Überschriften 16), Tippfläche 48; das Blatt hat ein Bild aus Bausteinen der App. Wo es stehen darf, regelt die [Spezifikation](../spezifikation/README.md#fragezeichen-e-269) [E-269] | `ui/Help`, Inhalte in `help/` |
| Hinweis und Fehler | Kasten mit Dreieck bzw. Kreis | `.callout`, `.error` in `theme.css` |
| Rückfrage | vor allem, was sich nicht rückgängig machen lässt | `ui/ConfirmSheet` |
| Leiste „Rückgängig“ | nach kleinen Schritten statt einer Rückfrage; dunkel auf hell und umgekehrt, 8 Sekunden [E-225] | `UndoBar`, `undo.svelte.ts` |
| Wochenliste | ein Workout auf einen Tag legen, beim Umplanen und beim Einplanen nach langem Drücken: je Tag eine Zeile mit Inhalt, Belastung und „Hierhin“ [E-237, E-238] | `DayPicker` |
| Kleine Taste im Umriss | eine Aktion neben einem Text: „Einplanen“, „Hierhin“, „Zu heute“; so liest sie sich nicht als Beschriftung [E-234, B-183] | `.chip.act` in `theme.css` |
| Angaben mit „·“ | Kopfzeilen und Werte in einer Zeile; bricht nur am Punkt um [B-190] | `ui/Parts` |
| Gesten | waagerecht wischen, lange drücken: immer nur Abkürzung zu etwas Sichtbarem [E-226, E-228]; − und + gedrückt halten statt oft tippen [E-340] | `ui/swipe.ts`, `ui/hold.ts`, für jede eigene Ziehfläche `ui/momentum.ts` [B-247] |
| Umschalter | zwei bis fünf Ansichten oder Werte | `ui/Segmented` |
| Einstellung | Wahl: Name, darunter der Umschalter. Sekunden: Zähler mit Erklärung unter dem Namen. An oder aus: Schalter mit Erklärung unter dem Namen [E-199..E-201] | `SettingChoice`, `SettingNumber`, `SettingSwitch` |
| Zähler − / + | jede Zahl mit festen Schritten; die Zahl dazwischen ist immer ein Feld zum Eintippen, auch Uhr und „BW + 10 kg“ (E-184, E-320); gedrückt gehalten zählen − und + weiter (E-340) | `ui/Counter`, als Zeile `ui/Stepper` |
| Tabelle mit fester Eingabe | viele gleiche Werte auf einmal ändern: oben auswählen (Zeile, Spalte, Feld), unten steht fest, was dafür gilt. Gewähltes ist eine zusammenhängende helle Fläche; die Eingabe verdeckt es nie, und der Kopf der Spalten bleibt beim Scrollen stehen. Unter jeder Zahl zeigt ein kleiner Balken, was davon gemacht und geplant ist; er endet beim Ziel [E-325, E-326] | `GoalTable`, `GoalEntry`, `PatternBar` |
| Auswahlfeld mit Pfeil nach unten | ein Wert aus einer Liste | `ui/PickField` |
| Zeile mit Pfeil nach rechts | führt auf eine andere Seite oder öffnet im Editor das Blatt dazu [E-185] | `ui/LinkRow`, Editor |
| Nummer im Kreis | Schritte in fester Reihenfolge, verbunden durch eine Linie [E-185] | Editor |
| Tag links in der Zeile (heute im Kreis), Sterne zum Lesen | Zeilen mit gemachten oder geplanten Workouts | `ui/DayCell`, `ui/StarsView`, `HistoryRow` |
| Workout als Zeile | jede Liste von Workouts: Bibliothek, Start, Planen, Steckbrief [E-141, E-182]; in „Passt in die Woche“ mit allen Mustern als kleinen Feldern [E-236] | `WorkoutRow`, `SuggestRow` |
| Karte mit Liste | erst fünf Zeilen, dann „Alle 12 zeigen“ [E-180, E-182] | `ui/ListCard` |
| Karte „Verlauf“ | Male eines Workouts oder einer Übung, immer ganz unten [E-180, E-181] | `HistoryCard` |
| Liste mit Haken | mehrere aus wenigen: Als Zusatz, Sammlungen; was fest dazugehört, ist blass [E-161, E-273] | `ui/CheckList` |
| Schalter, Liste mit Punkt, Suchfeld, Sterne, RPE-Tasten, Zurück/Weiter | je ein Zweck | `ui/Switch`, `RadioList`, `SearchField`, `Stars`, `RpeCells`, `PrevNext` |

## Symbole [E-191]

**Regeln für jedes Symbol**, auch für neue:

| Regel | Warum |
|---|---|
| Raster 24 × 24, Strich **2**, runde Enden und Ecken | gleiche Stärke nebeneinander, passt zur kräftigen Schrift |
| Vier Größen: **16** im Text, **20** in Zeilen und Tasten, **24** Equipment und Navigation, **28** Titel und große Tasten | gleiche Stelle, gleiche Größe |
| Nur Linien. **Gefüllt** sind allein Play, Pause, vergebene Sterne, Punkte und Köpfe von Figuren | gefüllt heißt sonst „gewählt“ |
| Vorder- oder Seitenansicht. Räumlich nur, wo es sonst nicht erkennbar ist: Plyo Box, Dip Bar, Parallettes | ein Blickwinkel, ein Stil |
| Das Merkmal zeigen, das es von Ähnlichem trennt: Kurzhantel mit Köpfen und kurzem Griff, Langhantel mit langer Stange; Airbike mit Windrad, BikeErg mit kleinem Rad | auch bei 20 px genau |
| Navigation mit Bezug zum Training [E-194]: Heute = Whiteboard mit dem Workout des Tages, Profil = Kettlebell mit Gesicht | eigener Charakter; das Wort darunter sagt, was es ist |
| Equipment zeigt nur das Gerät, keine Person [E-194]; Ausnahme: Körpergewicht | es geht um das Ding; Figuren stehen für Bewegungsmuster |
| Body Focus [E-316]: kleine Figur zwischen vier Sucher-Ecken, für Upper, Core, Lower und Full dieselbe | „Focus“ als Bild; die Ecken trennen sie von den Figuren der Muster und vom Körpergewicht |
| Farbe kommt aus der Schrift, nie aus dem Symbol | hell und dunkel ohne zweite Fassung |
| Kein Schriftzeichen als Symbol (✓ × ↑ ▾ ★). Ausnahme: Pfeile in Werten wie „24 kg ↓25“ | Schriftzeichen sehen auf jedem Gerät anders aus |

**Muster** haben ein Symbol: eine Figur in der Haltung, die das Muster ausmacht. Push H und Push V, Pull H und Pull V sind verschieden; ohne Richtung haben Push und Pull eigene Figuren: eine drückt gegen eine Wand, eine zieht daran [E-194].

- **Mit Symbol**, wo man ein Muster sucht oder vergleicht: Filter-Chips, Auswahl und Karte „Bewegungsmuster“, Kopf des Steckbriefs, Wochenziele, Fortschritt, Bilanz.
- **Ohne Symbol** in Fließzeilen („Hinge · Push · Squat“): Dort sind es zu viele auf engem Raum, das Wort ist schneller.
- Das Symbol steht nie allein, das Wort bleibt immer dabei.

Test: `tests/app/icons.test.ts`.

## Logo [E-196]

Kettlebell mit Gesicht (wie das Symbol Profil, aber **gefüllt**) in einem Timer-Ring, weiß auf `--acc`. Der Griff sitzt in der Lücke des Rings wie der Knopf einer Stoppuhr.

| Regel | Warum |
|---|---|
| Unter 32 px ohne Ring (`favicon.svg`) | das Gesicht verschwimmt sonst |
| Immer in der blauen Kachel, hell wie dunkel | gleicher Wiedererkennungswert, kein zweiter Farbsatz |
| Für Android steht das Logo etwas kleiner (`maskable-512.png`) | das Handy schneidet das Symbol rund zu, der Ring bleibt ganz |
| Nicht als Symbol **in** der App | dort gelten die Linien-Symbole oben |
| Beim Öffnen bewegt es sich (Ring läuft voll, eine Wiederholung), 128 px, nur mit `transform` und `opacity` [E-230] | so läuft es weiter, während das Handy den Code der App startet; jede andere Eigenschaft bliebe dabei stehen |

Alle Dateien erzeugt `scripts/logo.mjs`, nichts von Hand ändern. Nur die bewegte Fassung steht in `index.html`, weil sie vor dem Code der App da sein muss; ein Test vergleicht ihre Formen mit `logo.svg`. Einen Schriftzug gibt es nicht: Der Name „MetCon Buddy“ [E-197, E-198] steht im Browser-Tab und unter dem Symbol, nicht auf den Seiten der App.

## Offen im Design

| Punkt | Stand |
|---|---|
| Übungsfigur: Hintergrund und Aussehen [F-105, F-106] | bis Stufe 2 zurückgestellt |
| Liste links, geöffnetes Workout rechts am PC | vorerst nicht: zwei Spalten gewählt (E-303), Tobi will es vielleicht später noch einmal ändern |
| Referenzen für Kalender, Auswertung und PC-Listen | fehlen; bisher nur Referenzen für Editor, Timer und Karten |

## Prüfregeln [E-097]

Claude arbeitet beim Design als Design-Artist: Jeder Entwurf wird vor dem Zeigen nach diesen etablierten Regeln geprüft, Befunde werden selbst behoben und in der Antwort als Kritik genannt.

| Regelwerk | Was geprüft wird |
|---|---|
| **WCAG 2.2, Stufe AA** | Text ≥ 4,5:1, große Schrift ≥ 3:1 (1.4.3); Symbole, Feldränder, leere Sterne ≥ 3:1 (1.4.11); Information nie nur über Farbe (1.4.1); Zielgröße mindestens 24 px (2.5.8), bei uns 48 px; Text bis 200 % vergrößerbar ohne Verlust (1.4.4) |
| **Plattform-Richtlinien** | Material 3 (Tippfläche 48 dp, Navigationsleiste mit 3 bis 5 Zielen) und Apple HIG (44 pt) als Untergrenze |
| **Nielsens 10 Heuristiken** | vor allem Einheitlichkeit, Wiedererkennen statt Erinnern (Bereichsnamen statt Kürzel), sichtbarer Systemstatus, Fehler vermeiden, Rückgängig statt Nachfrage |
| **Gestaltgesetze** | Gleiches sieht gleich aus (Ähnlichkeit), Zusammengehöriges steht zusammen (Nähe); eine Information je Bildschirm nur einmal |
| **Fitts und Hick** | Trainingsaktionen groß und unten in Daumennähe; wenige Optionen je Schritt |
| **Texte [E-164]** | Erklärungen und Hinweise nur, wo man sie wissen muss: Sie beantworten eine Frage, die beim Inhalt logisch aufkommt (Was bewirkt die Wahl? Worin unterscheiden sich die Optionen? Warum ist etwas gesperrt?). Präzise und klar, so kurz wie möglich, so lang wie nötig; ein konkretes Beispiel statt einer Umschreibung. Was die Beschriftung schon sagt oder die Seite gleich zeigt, wird nicht wiederholt; nichts ankündigen, was es noch nicht gibt (E-167, Test in `tests/app/terms.test.ts`). Reicht ein kurzer Satz nicht, steht die Erklärung hinter einem Fragezeichen [E-269]. |
| **Begriffe und Aufbau [E-166]** | Ein Ding = ein Wort in der ganzen App, ein Wort = ein Ding ([Wörterbuch](../spezifikation/begriffe.md)). Das Wort sagt ohne Erklärung, was es ist: Alltagssprache oder etablierter Trainingsbegriff, kein Hilfswort wie „Art“ oder „Typ“, keine zwei Wörter für dasselbe („Gerät“ und „Equipment“). Gleiches steht überall an derselben Stelle in derselben Reihenfolge: was es ist → womit es wiegt → was damit möglich ist. Neue Begriffe erst ins Wörterbuch, dann in `de.ts`; verbotene Wörter prüft `tests/app/terms.test.ts` (P-21). |
| **Eigene Regeln** | Gestaltungsregeln oben: Schriftgrößen-Skala, Raster, Tasten, Seitenarten, Status-Farben, Standard ohne Bild |

**Vor und nach jeder Änderung [E-124]:** Nicht nur neue Entwürfe, auch jede Änderung am gebauten Produkt wird vorher (passt der Plan zu den Grundlagen?) und nachher (Messung und Sichtprüfung) geprüft: Grundlagen und Prinzipien eingehalten, Abstände im Raster, Gleiches sieht gleich aus, alles wirkt als ein Produkt.

**Mehrere Entwürfe zur Auswahl [E-124, E-153]:** Nur bei echten Richtungsfragen zeigt Claude zwei bis drei Entwürfe nebeneinander, mit Empfehlung und Kritik; Tobi wählt. Kleine sichtbare Änderungen und eindeutige Korrekturen (Fehler, Abstände, Einheitlichkeit) baut Claude direkt.

**Ablauf je Runde:** (1) Messung per Skript über alle Bildschirme hell und dunkel: Kontrast jedes Texts, Größe runder Tasten, verwendete Schriftgrößen, Überlauf über den Bildschirmrand (`audit.js` im Projektordner `design/`). (2) Sichtprüfung jedes Bildschirms als Bild. (3) Befunde beheben, dann zeigen; was bewusst bleibt, wird begründet.

## Technik fürs Design

- **Design-Tokens als CSS-Variablen** (Farben, Abstände, Schriftgrößen) in einer Datei; hell/dunkel/Training als Themes. Keine CSS-Bibliothek, Svelte-Komponenten mit eigenem CSS (16).
- **Erst eingebaute Browser-Elemente** (`<dialog>`, `<input type="range">`, Formulare), weil sie barrierefrei und klein sind (KISS, YAGNI). Eine Headless-Bibliothek wie **Bits UI** (2.24, Stand npm 16.12.2026) nur, wenn ein Baustein (z. B. Popover, Combobox) sonst aufwendig würde.
- **Drag & Drop:** eigene kleine Lösung im Editor (`editor/drag.ts`); Antippen bleibt am Handy der Hauptweg.
- **Symbole:** eigene SVG-Pfade statt einer Bibliothek; Equipment und Muster hat keine in unserem Stil.
- **Schrift:** **Archivo** [E-090] (eigene Schrift mit Charakter, E-089), als variable WOFF2-Datei mit Breiten- und Stärke-Achse **selbst ausgeliefert**, nicht von einem fremden Server (Datenschutz, CSP in 16); Systemschrift nur als Ausweichschrift. Ziffern per `font-variant-numeric: tabular-nums` gleich breit. Begründung siehe [Schrift](#schrift-archivo-e-090).

## Stilrichtung [E-093]

Gewählt aus drei Entwürfen (A Kraftvoll, B Ruhig, C Farbflächen):

- **Grundlage A:** breite, schwere Titel; geplantes Workout als Akzent-Fläche; Karten mit Radius 24.
- **Editor wie B:** normale Schriftbreite und halbfette Titel, damit der Inhalt im Vordergrund steht.
- **Timer hell wie C** (volle Akzent-Fläche), **Timer dunkel wie A** (Fast-Schwarz, Zeit schmal und riesig).

## Referenzen [E-089]

Tobis Vorgaben: **Liftosaur** ist die Hauptreferenz, das ganze Design einschließlich der timer-ähnlichen Ansicht mit Satz-Timern im Auto-Modus. Dazu vier Behance-Projekte und ein Dribbble-Shot. Ausgewertet am 16.12.2026 an den Projektbildern.

| Referenz | Was auffällt | Was wir übernehmen |
|---|---|---|
| [Liftosaur](https://www.liftosaur.com) (Hauptreferenz) | Dunkles und helles Theme; ein kräftiges Violett plus Korallen-Akzent; geometrische Schrift (Poppins); Übungen als Karten mit kleinem Bild und Fortschritt (z. B. 0/3); Satzzeilen mit Eingabefeldern und Haken; untere Leiste mit **erhöhtem Mittelknopf „Workout“**; Satz-Timer, die im Auto-Modus nach jedem abgehakten Satz loslaufen | Aufbau von Übungs- und Satzzeilen, Haken je Satz, Mittelknopf als Startaktion, beide Themes, Timer läuft ohne Zusatz-Tipp weiter. **Nur das Modell, kein Code (AGPL, E-035)** |
| [Home workout app (FitLoop)](https://www.behance.net/gallery/251510807/Home-workout-app-for-fitness) | Fast schwarz (#0F1012) mit **Neon-Lime** (#B2EE37) als einzigem Akzent; große Kennzahlen; Karten mit großem Radius; Pillen-Tasten; untere Tab-Leiste | Dunkel zuerst, ein starker Akzent, große Zahlen, große Radien |
| [Spotify HIIT workout](https://www.behance.net/gallery/139723411/Spotify-HIIT-workout) | Bunte, flache Farbflächen (Blau, Rot, Gelb, Mint), verspielte Illustrationen; Restzeit groß auf einer Farbfläche | **Farbflächen für Arbeit/Pause** im Timer (passt zu Tabata Timer, E-052); keine Illustrationen (Aufwand, YAGNI) |
| [CORE Workout Tracker](https://www.behance.net/gallery/255239911/CORE-Workout-Tracker-AI-Companion-UIUX) | Schwarz-weiß-grau, breite, technische Schrift für Titel, dichte ruhige Listen, weiße Pillen-Taste als Hauptaktion | Breite Schrift für Überschriften, ruhige dichte Listen im Planen-Modus |
| [Luna Bakery](https://www.behance.net/gallery/259363377/Luna-Bakery-Caf-Brand-Identity) | Kräftiges Blau-Violett (~#3D3FF5) auf Weiß, Verlauf, runde freundliche Formen; Sora als Zweitschrift | Freundlicher, runder Charakter im hellen Theme; Sora als Schrift-Kandidat |
| [Fitness App (Dribbble)](https://dribbble.com/shots/27364944-Fitness-App-Training-Plans-Activity) | Ruhige Blau-Grau-Palette, leichte Schrift, klare Listen mit Chips („4 series · 8–12 reps“) | **Chips für Dosierung** (Wdh, Last, RPE) in Listen und Fokus-Karte |
| Tabata Timer (Tobis Timer, E-052) | Vollflächige Farben für Arbeit/Pause, riesige Zeit | Mindeststandard für den Timer |
| Material Design 3, WCAG 2.2 | Größen, Abstände, Kontrast | Regeln oben |

**Gemeinsame Linie** (daraus wurde die [Stilrichtung](#stilrichtung-e-093)):

1. **Dunkel zuerst, hell gleichwertig.** Fast-Schwarz statt reinem Schwarz, im Hellen warmes Off-White statt reinem Weiß.
2. **Ein starker Akzent**, sonst Grautöne. Signalfarben (Arbeit, Pause, Vorwarnung) nur im Timer, dort gern vollflächig.
3. **Karten mit großem Radius** (etwa 20–24 px), **Pillen** für Tasten und Chips.
4. **Große Zahlen** als Gestaltungsmittel: Zeit, Runden, Wochenbilanz.
5. **Untere Leiste mit Mittelknopf** für die Hauptaktion (Workout starten/bauen), wie bei Liftosaur [E-090, E-096].
6. **Eine Schrift mit Charakter**, kräftig in Überschriften und Zahlen, ruhig im Fließtext.

## Schrift: Archivo [E-090]

Geprüft wurden freie Schriften, die selbst ausgeliefert werden dürfen. Alle drei Kandidaten haben die SIL Open Font License, gleich breite Ziffern (tabular) und Umlaute; die Größen gelten für eine variable WOFF2-Datei mit lateinischen Zeichen (Fontsource, 16.12.2026).

| Schrift | Charakter | Datei | Passt zu |
|---|---|---|---|
| **Archivo** (gewählt) | Sportliche Grotesk mit **Breiten-Achse** (62–125 %) und Stärken 100–900 | ~90 KB | Breite Überschriften wie CORE, schmale riesige Timer-Ziffern (mehr Ziffernhöhe bei gleicher Breite), kräftige Zahlen wie FitLoop; eine Datei für alles |
| Sora | Geometrisch, freundlich-technisch | ~34 KB | Nah an Liftosaur (Poppins) und Luna; eher rund als sportlich |
| Space Grotesk | Technisch, eigenwillige Formen | ~22 KB | Wirkt wie ein Messinstrument; Stärken nur 300–700 |

Verworfen: Lexend (keine gleich breiten Ziffern), Unbounded und Saira (sehr breit bzw. groß, im Fließtext anstrengend), Manrope, Outfit, Plus Jakarta Sans, Barlow (gut, aber weniger eigen). **Warum Archivo:** Die Breiten-Achse löst zwei Aufgaben mit einer Datei: breite, kräftige Überschriften für den Charakter und schmale, sehr hohe Ziffern für die Zeit im Training. Nachteil: die größte Datei (~90 KB), einmal geladen und danach offline im Cache.

## Kritik (ehrlich)

- **„Aus 3 m lesbar“ gilt am Handy nur für die Zeit.** Übungsname und Last sind aus 3 m nur lesbar, wenn die Karte sehr knapp ist. Für Workouts mit vielen Angaben ist der PC-Bildschirm im Training deutlich besser.
