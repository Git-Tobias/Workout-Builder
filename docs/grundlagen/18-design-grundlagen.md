# 18 – Design-Grundlagen

_Status: Entwurf v0.5 – Grundlage für das Design [F-69, E-046, E-069, E-089, E-090, E-093, E-094, E-095, E-096, E-097, E-098, E-099, E-100, E-101]. Jede Design-Runde wird nach den [Prüfregeln](#prüfregeln-e-097) geprüft. Alles ohne Entscheidungsverweis ist [Annahme]. Umfang: die Bildschirme des MVP ([17](17-mvp.md)). Entschieden: Referenzen, hell und dunkel (E-089), Schrift Archivo, Akzent Blau-Violett, Mittelknopf (E-090). Übungsbilder: Standard ohne Bild, optional Figur oder eigenes Bild (E-091, E-092, Regeln in [19](19-uebungsbilder.md)). Stilrichtung gewählt (E-093): A Kraftvoll als Grundlage, Editor ruhig wie B, Timer hell wie C, dunkel wie A. Offen: Figur-Details [F-105 bis F-107]._

## Wozu dieses Dokument

Es legt fest, **wonach** wir gestalten, bevor wir gestalten: Ziele, Nutzungssituationen, Aufbau der App, Bildschirme, Bedienmuster und Regeln für Farben, Schrift und Größen. So hat jede spätere Design-Entscheidung einen Maßstab, und das Design passt zu Handy und PC gleichermaßen (E-057).

## Design-Ziele aus dem Leitbild [E-065]

1. **Klar vor schön.** Jeder Bildschirm hat eine Hauptaufgabe; alles andere tritt zurück.
2. **Im Training: aus 3 m lesbar, mit einem Tipp bedienbar.** Verschwitzt, außer Atem, Handy am Boden.
3. **Beim Bauen: alles sehen, wenig tippen.** Alle Variablen und die Gesamtbilanz im Blick, sinnvolle Vorbelegung, kein Formular-Gefühl.
4. **Ehrlich.** Schätzungen sind als Schätzung erkennbar (~), Entwürfe als Entwurf, nicht synchronisierte Daten als solche.
5. **Ein Design, zwei Größen.** Handy und PC können alles (E-057); die Anordnung passt sich an, die Bedienlogik bleibt gleich.
6. **Eigenständig.** Eigenes, schlüssiges Design, nicht das des ATP (E-046); ATP-Begriffe bleiben (E-004).

## Nutzungssituationen

| Situation | Gerät | Umstände | Folgen fürs Design |
|---|---|---|---|
| Workout bauen unterwegs | Handy, hoch | eine Hand, kurze Zeitfenster, Unterbrechungen | Daumenzone unten, Autosave, Bottom Sheets statt neuer Seiten |
| Workout bauen am Schreibtisch | PC | Maus und Tastatur, viel Platz | Bibliothek und Workout nebeneinander, Drag & Drop, Tastaturkürzel |
| Training | Handy am Boden oder an der Wand, hoch oder quer | 1–3 m Abstand, Schweiß, Puls hoch | riesige Zeit, große Tipp-Flächen, dunkel, kein Kleingedrucktes nötig |
| Training | PC/Laptop oder Bildschirm | 3–5 m Abstand, Tastatur in Reichweite | Querformat, Übungsliste daneben, Leertaste = Runde |
| Direkt danach | Handy | erschöpft, will fertig werden | eine Seite, vorausgefüllt, ein Regler je Übung, Sterne (E-085) |
| Woche planen | Handy oder PC | ruhig, Überblick | Wochenziele, Soll/Ist je Muster, Kalender |

## Zwei Modi

| | Planen | Trainieren |
|---|---|---|
| Ziel | Überblick, Details, Ändern | Nur das Jetzt |
| Dichte | informationsreich, aber gegliedert | sehr reduziert |
| Farben | helles und dunkles Design, wählbar oder nach Systemeinstellung [E-089] | folgt dem gewählten Design [E-093]: **hell** = volle Blau-Violett-Fläche mit weißer Zeit und weißer Fokus-Karte, **dunkel** = Fast-Schwarz mit schmaler riesiger Zeit und dunkler Fokus-Karte |
| Schrift | normale Größen | Zeit riesig, Übung groß |
| Bedienung | alles erreichbar | nur Pause, Runde, nächste Übung, Finish |

## Aufbau der App (MVP)

```
Handy: Leiste unten                         PC: Leiste links
┌───────────────────────────┐               ┌──────────┬────────────────────────────┐
│                           │               │ Heute    │                            │
│        Inhalt             │               │ Biblioth.│        Inhalt              │
│                           │               │ Kalender │   (Liste | Detail oder     │
│                           │               │ Profil   │    Bibliothek | Editor)    │
├─────┬─────┬─────┬─────┬─────┤             │          │                            │
│Heute│Bibl-│ (▶) │Kalen│Pro- │             └──────────┴────────────────────────────┘
│     │ioth.│Start│der  │fil  │             (PC: „Start“ als hervorgehobene
└─────┴─────┴─────┴─────┴─────┘              Taste oben in der Leiste)
```

**Mittelknopf „Start“ [E-090, E-096]:** erhöht in der Mitte der Leiste, wie bei Liftosaur. Ein Tipp öffnet ein kleines Blatt: heute geplantes Workout starten (wenn vorhanden, oben und groß), ein gespeichertes Workout wählen oder ein neues bauen [Annahme].

| Bereich | Inhalt | Wichtigste Aktion |
|---|---|---|
| **Heute** | Heute geplantes Workout, Wochenstand je Muster (Soll/Ist, zuletzt vor X Tagen, E-083) mit ATP-Wochenname; ein Tipp auf den Wochenblock öffnet die Woche im Kalender [E-096], zuletzt gemachte Workouts | **Starten** |
| **Bibliothek** [E-098] | Ein Ort mit Umschalter **Workouts \| Übungen** (merkt sich die letzte Wahl), gleiche Suche, Filter-Chips und Sortierung in beiden. Workouts: Detail mit Verlauf und Bestergebnis. Übungen: Meine Übungen als Standard-Filter, „Alle“ für die große Bibliothek; Steckbrief mit „Zuletzt in Workout am Datum“, Verlauf, 1RM und vier Arbeitsgewichten | **Neu** (Workout bzw. Übung) / Bearbeiten / Kopieren / Planen |
| **Kalender** | Woche mit Muster-Raster (Standard), Monat, Planen-Modus [E-095]; Wochenziele eingeben (Vorwoche kopieren) | Planen / Wochenziele eintragen |
| **Profil** [E-098] | Einrichtung und Einstellungen an einem Ort: Wochenziele, Orte und Ausstattung, Timer-Standards, Klänge, Bildschirm an, Darstellung, Kalender-Startansicht, Übungsbilder, Sync, Export. Ersetzt das Zahnrad auf Heute | – |

**Editor und Timer sind eigene Vollbild-Ansichten** ohne Navigationsleiste, damit nichts ablenkt.

## Bildschirme im MVP

| Bildschirm | Hauptaufgabe | Kern-Elemente |
|---|---|---|
| Heute | in 2 Tipps zum Start | Karte „Heute“, Wochenstand je Muster, Start-Taste |
| Bibliothek · Workouts | finden | Liste mit Dauer, Mustern, Sternen; Suche, Filter; offene Muster mit Punkt **und** Farbe markiert |
| Workout-Detail | entscheiden | Module kompakt, Verlauf, Bestergebnis, Planen/Starten/Kopieren |
| **Editor** | bauen | Modulbaum, Gesamtbilanz-Leiste, Bibliothek (PC daneben, Handy als Sheet) |
| Bibliothek · Übungen | Übungen und Gewichte pflegen | Liste mit Muster, Gerät, „vor X Tagen“ und Arbeitsgewicht samt Bereichsname; Meine Übungen, Suche, Sortierung „Zuletzt“ |
| Steckbrief | eine Übung | Muster (Haupt gefüllt, Neben mit Faktor), Hinweis, **Zuletzt** (Workout, Datum, vor X Tagen, Ergebnis, Last, Ist-RPE) mit Kennzahlen (wie oft, in wie vielen Workouts, Ø Ist-RPE, Wdh max.), Arbeitsgewichte je Ort mit 1RM und e1RM-Hinweis; bei ballistischen Übungen wie KB Swing steht dort „Kein 1RM“ (Vorschlag aus 12), Verlauf, „In Workouts“, Details (Messart, Rundung, Ausstattung je Ort). Ohne Bild (E-092) |
| Kalender + Wochenziele | Woche planen | Wochenleiste, Soll je Muster [F-96, E-088] |
| Briefing | vorbereiten | Ablauf wie am Whiteboard (Zahl vor Übung), „So läuft es gut“ (Stimulus + geschätzte Zeiten), „Bereitlegen“ zum Abhaken mit „erst im Finisher“; Anpassen · Starten [E-103] |
| **Timer** | geführt werden | Zeit, Fokus-Karte, Runde, nächste Übung (06) |
| **Danach** | in unter 1 min fertig | Ergebnis je Modul, ein Regler je Übung, Sterne, Notiz (E-085) |
| Tempo-Test | Tempo messen | Vollbild im Timer-Design: Vorbereitung, 10 s, dann Wdh eingeben (Schritt 0,5), bisher/neu, Nochmal/Übernehmen [E-100] |
| Schema im Modul | Workout mit Wiederholungsschema bauen und laufen | Editor: Auswahl „Schema für alle Übungen 21-15-9 ▾“ oben im Modul, je Übung echte Dosis als Chip, Übergang als Auswahl zwischen Modulen, Akzent-Chips nur zur Unterscheidung gleicher Übungen; Blatt „Schema wählen“ (Eingabe + Vorlagen nach Gruppen, nur passende zum Format); Blatt je Eintrag (Schema · × Faktor · Eigene, Vorschau der Folge); Timer: Stufen-Leiste statt Fortschrittsbalken, ganze Runde mit Zahlen, Taste „Runde fertig → 9“ [E-102] |
| PC-Ansichten | bauen und trainieren am großen Bildschirm | Leiste links (Start oben), Editor dreispaltig: Bibliothek (Übungen \| Module, Suche „/“) · Workout · Bilanz mit Bereitlegen und „Briefing und Start“; Ziehen zeigt Einfügelinie, Ziel-Modul umrandet und Vorschau „landet im … nach …“; Timer quer: Zeit links (300 px), Runde rechts, Tasten mit Kürzel [E-103] |
| Orte und Ausstattung | Ausstattung pflegen | Orte (aktiv markiert, eigene anlegen, kopieren), Geräte je Ort mit und ohne Gewicht, Gerät: Gewichtsart (Fest, Scheiben · 2 Seiten, Scheiben · 1 Seite, Bänder), Gewichte mit Anzahl, Scheiben aus dem Ort, „tragbar“, Rundung, Körpergewicht einrechnen mit Anteil und Richtung, Vorschau der Gesamtlast [E-099] |
| Profil | einrichten | Wochenziele, Körpergewicht, Darstellung (hell/dunkel/System), Kalender-Startansicht, Übungsbilder an/aus, Orte, Timer, Klänge, Bildschirm an, Sync, Export |

**Entworfen** (16.12.2026, Design-Canvas): Heute, Bibliothek mit Workouts und Übungen (Suche, Filterprofil, Sortierung „Passt heute“ bzw. „Zuletzt“, fehlende Ausstattung ausgegraut mit Grund in voller Stärke), Workout-Detail, Übungs-Steckbrief, Editor, Kalender (drei Ansichten), Wochenziele (schneller Weg „Wie Woche 50 übernehmen?“ oben, dann ATP-Woche, MC-Einheiten und -Minuten, Einheiten und optional Wdh-Ziel je Muster), Timer hell und dunkel, Danach, Profil, Orte und Ausstattung (Orte, Ort mit Geräten, Gerät mit Gewichten und Anzahl, Gerät mit Körpergewicht), Körpergewicht als Blatt im Profil [E-099], Tempo-Test [E-100], Schema im Modul [E-102]; im Canvas „Entwürfe 2“: Briefing, Warnung Wdh ↔ Arbeitsgewicht, Danach mit Schema, PC-Editor und PC-Timer [E-103]. **Noch offen:** PC-Ansichten der übrigen Seiten (Heute, Bibliothek, Kalender), sobald nötig.

### Skizze Editor am Handy

```
┌───────────────────────────────┐
│ ← AMRAP-Tag            ↶  ✓  │   Titel, Rückgängig, Fertig
├───────────────────────────────┤
│ Hinge 30/40  Push 20/20  …    │   Gesamtbilanz-Leiste (Ist/Soll), antippen = Details
│ ~32 min · Load ~350           │
├───────────────────────────────┤
│ ▾ Buy-in · Tabata · 8×20/10   │   Modul-Kopf in einer Zeile
│    ≡ Airbike · max cal        │
│ ▾ Hauptteil · AMRAP 20        │
│    ≡ KB Swing · 15 · 24 kg H  │   Übungszeile: Dosierung, Last, Bereich
│    ≡ Push-up · 10             │
│    ＋ Übung                    │
│ ▸ Buy-out · For Time          │   eingeklappt
│ ＋ Modul                       │
├───────────────────────────────┤
│        [ ▶ Starten ]          │   Daumenzone
└───────────────────────────────┘
```

### Skizze Timer am Handy (hoch)

```
┌───────────────────────────────┐
│ Hauptteil · Runde 4           │
│                               │
│          12:47                │   ≥ 25 % der Höhe, Ziffern gleich breit
│                               │
│ ┌───────────────────────────┐ │
│ │ KB SWING                  │ │   Fokus-Karte (E-054/E-055)
│ │ 15 Wdh · 24 kg · @7       │ │
│ │ Hüfte explosiv            │ │   Hinweis klein
│ └───────────────────────────┘ │
│ Gleich: Push-up · 10          │
│                               │
│ [  Runde +1  ] [ Nächste ▸ ]  │   große Tipp-Flächen (NFA-04)
│        ❚❚ Pause               │
└───────────────────────────────┘
```

## Bedienmuster

- **Auswählen, wo es wirkt [E-100]:** Alles lässt sich dort wählen und ändern, wo es angezeigt wird, nicht nur im Profil: Ort im Editor, beim Start und in der Bibliothek; Gerät je Ort, Rundung, Arbeitsgewicht und Tempo im Steckbrief; Last und Gerät einer Übung im Editor; Körpergewicht in der Vorschau am Gerät. Gewählt wird im Blatt von unten, angezeigt mit Pfeil nach unten. Das Profil sammelt dieselben Einstellungen nur an einem Ort.
- **Keine versteckten Gesten.** Alles Wichtige ist eine sichtbare Taste; Wischen ist höchstens eine Abkürzung.
- **Rückgängig statt Nachfrage.** Löschen eines Moduls oder einer Übung geht sofort und lässt sich rückgängig machen. Nachgefragt wird nur, wenn Verlauf verloren ginge.
- **Zahlen schnell eingeben:** Plus/Minus mit sinnvollen Schritten (Wdh ±1, Last eine Stufe der Ausstattung höher/tiefer) und Antippen für die Zahlentastatur. Lasten kommen vorbelegt (Arbeitsgewicht, E-084).
- **Handy: Bottom Sheets** für Auswahl (Bibliothek, Timer-Art, Last), damit der Kontext sichtbar bleibt.
- **PC: Tastatur** überall (Tab-Reihenfolge, Kürzel: Leertaste = Runde/Weiter, P = Pause, Strg+Z = Rückgängig).
- **Speichern passiert von selbst** (Autosave, FA-114); „Fertig“ heißt nur: Entwurf wird zum Workout.
- **Status ist sichtbar:** synchron / ausstehend / offline als kleines Symbol, nie als Störung.

## Gestaltungsregeln (Grundlage für das Design-System)

| Thema | Regel |
|---|---|
| Akzent | **Blau-Violett** (Richtwert #3D3FF5 wie Luna, genauer Ton und Abstufungen für hell/dunkel im Stil-Entwurf) [E-090]; sonst Grautöne. Im Timer [E-122]: **Arbeit = Akzent-Fläche** (hell #3D3FF5, dunkel #2B2DB8), **Pause, Vorlauf, Übergang = dunkle Fläche** (hell #22242A, dunkel #0F1012), weich übergeblendet, immer mit Text in der Statuszeile |
| Status-Farben | **Gemacht = Akzent gefüllt**, geplant = Akzent-Rand gestrichelt bzw. Ring, heute = Akzent-Rand; **Grün nur für „Ziel erreicht“**, immer mit ✓ (z. B. Pull 1/1 ✓; hell #1B7A3A, dunkel #7AD39A) [E-144]; **Bernstein nur für Hinweise auf Unstimmigkeiten** (hell #FFF1CC/#6B4800, dunkel #3A2F12/#FFD580), immer mit „!“-Zeichen und Text, nie als Sperre [E-103] |
| Farben | **Semantisch**, nicht dekorativ: Arbeit, Pause, Vorwarnung, Fertig, Akzent, Warnung. Farbe nie allein, immer mit Text oder Form (NFA-10). Muster bekommen **keine** neun eigenen Farben, sondern Kürzel-Plaketten (zu viele Farben sind nicht unterscheidbar). |
| Kontrast | Mindestens WCAG AA (4,5:1 für Text); im Trainingsmodus AAA (7:1) |
| Schrift | **Archivo** [E-090], eine Schriftfamilie; **breit (125 %) nur für große Seitentitel und den Timer** (Zeit, Übungsname), Karten- und Modul-Titel überall in normaler Breite [E-094]; **Ziffern gleich breit** (tabular), damit die Zeit nicht springt; Zeit im Training ≥ 25 % der Bildschirmhöhe |
| Lesbarkeit aus der Ferne | Faustregel aus der Beschilderung: etwa 2,5 cm Zeichenhöhe je 3 m Abstand für sicheres Lesen (Praxis-Evidenz). Am Handy erreicht das nur die Zeit; deshalb ist die Fokus-Karte so knapp wie möglich |
| Seitenarten | Die vier **Tab-Seiten** (Heute, Bibliothek, Kalender, Profil) haben den breiten Seitentitel und die Leiste unten. **Unterseiten und Modi** (Editor, Workout-Detail, Steckbrief, Wochenziele, Planen, Danach) haben eine Kopfzeile mit Zurück und ruhigem Titel, keine Leiste, Aktionen unten in einer festen Leiste [Annahme] |
| Tasten | **Alle Tasten rund** [E-094]: Textknöpfe als Pille, Symbolknöpfe als Kreis, Eingabe- und Suchfelder als Pille. **Sichtbare Größe und Tippfläche sind getrennt** [E-097]: Zähler +/− sichtbar **32 px**, Symbolknöpfe (Zurück/Weiter, Neu) sichtbar **40 px**, die Tippfläche ist immer mindestens 48 × 48 px (unsichtbarer Rand). Größere Formen nur beim Mittelknopf, den Timer-Tasten (64 px) und in der unteren Aktionsleiste (56 px) |
| Timer hell und dunkel | gleiche Geometrie [E-094]: Zeit 156 px bei 75 % Breite, gleiche Abstände und Positionen; nur die Farben wechseln. Die Zeit hat in jeder Phase dieselbe Größe [E-122]. Fokus-Rahmen in Karten konzentrisch: Innenradius = Kartenradius − Abstand (24 − 6 = 18) |
| Größen | Tippflächen ≥ 48 × 48 px, auch wenn die Form kleiner ist [E-097]; Hauptaktionen im Training ≥ ¼ Bildschirmbreite (NFA-04) |
| Schriftgrößen | **Feste Skala** [E-097]: 12 (Beschriftung, Leiste) · 13 (Nebeninfo) · 14 (Werte, kleiner Text) · 16 (Listentitel, Tasten) · 18 (Abschnitt) · 22 (Kennzahl) · 30 (Titel Unterseite) · 40 (Titel Tab-Seite) · Timer 156 (PC quer: 300) [E-103]. Andere Größen gibt es nicht |
| Raster | 4-px-Raster für Abstände: Seitenrand 20, Abstand zwischen Karten 12, Innenabstand der Karten 16 |
| Hauptaktion | Je Bildschirm **eine** gefüllte Hauptaktion; Nebenaktionen als Pille mit Rand, gleich hoch |
| Gedämpfte Elemente | Nicht verfügbare Einträge werden blass, **der Grund dazu nicht** (z. B. „Rower fehlt im Home Gym“ bleibt voll lesbar) |
| Leere Sterne, inaktive Tage | Eigene Stufe „dim“ (hell #8E909A, dunkel #6E707C) mit mindestens 3:1, damit die Bewertung auch ohne Farbe lesbar ist |
| Symbole | Eine Symbol-Familie, immer mit Beschriftung bei Hauptaktionen |
| Bilder | **Zusatz, nie Voraussetzung** [E-092]: jeder Bildschirm ist ohne Übungsbild vollständig und ausgewogen; Entwürfe werden zuerst ohne Bild gebaut |
| Bewegung | sparsam und kurz; „Bewegung reduzieren“ des Systems wird beachtet |
| Sprache | deutsche Oberfläche, Übungsnamen englisch (E-086); kurze Verben auf Tasten („Starten“, „Runde +1“) |

## Prüfregeln [E-097]

Claude arbeitet beim Design als Design-Artist: Jeder Entwurf wird vor dem Zeigen nach diesen etablierten Regeln geprüft, Befunde werden selbst behoben und in der Antwort als Kritik genannt.

| Regelwerk | Was geprüft wird |
|---|---|
| **WCAG 2.2, Stufe AA** | Text ≥ 4,5:1, große Schrift ≥ 3:1 (1.4.3); Symbole, Feldränder, leere Sterne ≥ 3:1 (1.4.11); Information nie nur über Farbe (1.4.1); Zielgröße mindestens 24 px (2.5.8), bei uns 48 px; Text bis 200 % vergrößerbar ohne Verlust (1.4.4) |
| **Plattform-Richtlinien** | Material 3 (Tippfläche 48 dp, Navigationsleiste mit 3 bis 5 Zielen) und Apple HIG (44 pt) als Untergrenze |
| **Nielsens 10 Heuristiken** | vor allem Einheitlichkeit, Wiedererkennen statt Erinnern (Bereichsnamen statt Kürzel), sichtbarer Systemstatus, Fehler vermeiden, Rückgängig statt Nachfrage |
| **Gestaltgesetze** | Gleiches sieht gleich aus (Ähnlichkeit), Zusammengehöriges steht zusammen (Nähe); eine Information je Bildschirm nur einmal |
| **Fitts und Hick** | Trainingsaktionen groß und unten in Daumennähe; wenige Optionen je Schritt |
| **Texte [E-164]** | Erklärungen und Hinweise nur, wo man sie wissen muss: Sie beantworten eine Frage, die beim Inhalt logisch aufkommt (Was bewirkt die Wahl? Worin unterscheiden sich die Optionen? Warum ist etwas gesperrt?). Präzise und klar, so kurz wie möglich, so lang wie nötig; ein konkretes Beispiel statt einer Umschreibung. Was die Beschriftung schon sagt oder die Seite gleich zeigt, wird nicht wiederholt; nichts ankündigen, was es noch nicht gibt (E-167, Test in `tests/app/terms.test.ts`). |
| **Begriffe und Aufbau [E-166]** | Ein Ding = ein Wort in der ganzen App, ein Wort = ein Ding ([Wörterbuch](../spezifikation/begriffe.md)). Das Wort sagt ohne Erklärung, was es ist: Alltagssprache oder etablierter Trainingsbegriff, kein Hilfswort wie „Art“ oder „Typ“, keine zwei Wörter für dasselbe („Gerät“ und „Equipment“). Gleiches steht überall an derselben Stelle in derselben Reihenfolge: was es ist → womit es wiegt → was damit möglich ist. Neue Begriffe erst ins Wörterbuch, dann in `de.ts`; verbotene Wörter prüft `tests/app/terms.test.ts` (P-21). |
| **Eigene Regeln** | Gestaltungsregeln oben: Schriftgrößen-Skala, Raster, Tasten, Seitenarten, Status-Farben, Standard ohne Bild |

**Vor und nach jeder Änderung [E-124]:** Nicht nur neue Entwürfe, auch jede Änderung am gebauten Produkt wird vorher (passt der Plan zu den Grundlagen?) und nachher (Messung und Sichtprüfung) geprüft: Grundlagen und Prinzipien eingehalten, Abstände im Raster, Gleiches sieht gleich aus, alles wirkt als ein Produkt.

**Mehrere Entwürfe zur Auswahl [E-124, E-153]:** Nur bei echten Richtungsfragen zeigt Claude zwei bis drei Entwürfe nebeneinander, mit Empfehlung und Kritik; Tobi wählt. Kleine sichtbare Änderungen und eindeutige Korrekturen (Fehler, Abstände, Einheitlichkeit) baut Claude direkt.

**Ablauf je Runde:** (1) Messung per Skript über alle Bildschirme hell und dunkel: Kontrast jedes Texts, Größe runder Tasten, verwendete Schriftgrößen, Überlauf über den Bildschirmrand (`audit.js` im Projektordner `design/`). (2) Sichtprüfung jedes Bildschirms als Bild. (3) Befunde beheben, dann zeigen; was bewusst bleibt, wird begründet.

## Technik fürs Design

- **Design-Tokens als CSS-Variablen** (Farben, Abstände, Schriftgrößen) in einer Datei; hell/dunkel/Training als Themes. Keine CSS-Bibliothek, Svelte-Komponenten mit eigenem CSS (16).
- **Erst eingebaute Browser-Elemente** (`<dialog>`, `<input type="range">`, Formulare), weil sie barrierefrei und klein sind (KISS, YAGNI). Eine Headless-Bibliothek wie **Bits UI** (2.24, Stand npm 16.12.2026) nur, wenn ein Baustein (z. B. Popover, Combobox) sonst aufwendig würde.
- **Drag & Drop:** `svelte-dnd-action` (0.9) wie in 16 vorgesehen; Antippen bleibt am Handy der Hauptweg.
- **Symbole:** Lucide (`@lucide/svelte`, 1.x, ISC-Lizenz), nur einzeln importiert.
- **Schrift:** **Archivo** [E-090] (eigene Schrift mit Charakter, E-089), als variable WOFF2-Datei mit Breiten- und Stärke-Achse **selbst ausgeliefert**, nicht von einem fremden Server (Datenschutz, CSP in 16); Systemschrift nur als Ausweichschrift. Ziffern per `font-variant-numeric: tabular-nums` gleich breit. Begründung siehe [Schrift](#schrift-archivo-e-090).

## Wie wir zum Design kommen

1. **Tobi antwortet** auf F-97 bis F-102 (Referenzen, Stil, Farben, Navigation, Schrift). Erledigt bis auf F-98, F-100, F-101; Schriftwahl F-103.
2. **Drei Stilrichtungen** (16.12.2026, Design-Canvas, nur für Tobi sichtbar): je Richtung Heute hell, Editor hell, Timer und Heute dunkel, alle mit Archivo, Blau-Violett, Mittelknopf und ohne Übungsbilder (E-092) [F-98]:
   - **A Kraftvoll:** breite, schwere Titel; geplantes Workout als volle Akzent-Fläche; Zeit schmal und riesig auf Fast-Schwarz; Karten Radius 24.
   - **B Ruhig:** normale Breite, Titel halbfett; Karten mit feiner Linie, Akzent nur für Hauptaktion und Fortschritt; Radius 14.
   - **C Farbflächen:** Lavendel-Grund, Module farbig getönt (Buy-in Mint, Buy-out Gelb), Timer auf voller Blau-Violett-Fläche mit weißer Fokus-Karte; Radius 28.
   - **Gewählt [E-093]:** A als Grundlage (breite, schwere Titel auf Heute, Übungen, Kalender; geplantes Workout als Akzent-Fläche; Karten Radius 24). **Editor wie B:** normale Schriftbreite, halbfette Titel (Radius 20), damit der Inhalt im Vordergrund steht. **Timer hell wie C** (volle Akzent-Fläche), **Timer dunkel wie A** (Fast-Schwarz).
3. **Kernbildschirme in der gewählten Richtung** (16.12.2026, Design-Canvas oberste Reihe): Heute hell und dunkel, Editor hell und dunkel, Timer hell und dunkel, Danach, Übungen, Kalender. Danach-Bildschirm nach E-085 (Ergebnis, Sterne Pflicht, ein Regler je Übung, Steigern-Angebot).
   - **Kalender [E-095, E-096]:** drei Ansichten, jede in den Einstellungen als Startansicht wählbar, Standard ist die Woche. Jede Woche zeigt ihren **ATP-Wochennamen** (z. B. „Base 2 · W3 · Build“) in der Unterzeile, auch im Planen-Modus. Planen geht per Ziehen **oder** per Antippen eines Tages und Auswahl.
     - **Woche (Standard):** Umschalter Woche/Monat und Taste „Planen“; Tage-Leiste (gemacht = gefüllt, heute = Rand, geplant = gestrichelt), darunter der gewählte Tag mit Start-Taste, dann das Muster-Raster (Muster × Tage, Ist/Soll, zuletzt vor X Tagen). Muster ohne Wochenziel und ohne Einheit sind eingeklappt.
     - **Monat:** Monatsraster mit Kalenderwoche und Ist/Soll links; eine Woche antippen öffnet sie in der Wochenansicht. Darunter die Muster-Verteilung des Monats. Taste „Heute“ springt zurück.
     - **Planen:** Vollbild-Modus aus der Woche (wie der Editor ohne Leiste unten), mit „Fertig“ zurück. Workouts per Ziehen oder Antippen auf Tage legen; unten „Passt in die Woche“ mit Vorschlägen nach offenen Mustern (E-063) oder allen Workouts.
4. **Klick-Prototyp** von Timer und Editor am Handy ausprobieren, gern mit einem echten Workout.
5. **Design-Tokens und Komponentenliste** festschreiben (dieses Dokument wird v1.0).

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

**Gemeinsame Linie** (daraus wird die Stilrichtung):

1. **Dunkel zuerst, hell gleichwertig.** Fast-Schwarz statt reinem Schwarz, im Hellen warmes Off-White statt reinem Weiß.
2. **Ein starker Akzent**, sonst Grautöne. Signalfarben (Arbeit, Pause, Vorwarnung) nur im Timer, dort gern vollflächig.
3. **Karten mit großem Radius** (etwa 20–24 px), **Pillen** für Tasten und Chips.
4. **Große Zahlen** als Gestaltungsmittel: Zeit, Runden, Wochenbilanz.
5. **Untere Leiste mit Mittelknopf** für die Hauptaktion (Workout starten/bauen), wie bei Liftosaur [F-101].
6. **Eine Schrift mit Charakter**, kräftig in Überschriften und Zahlen, ruhig im Fließtext.

## Schrift: Archivo [E-090]

Geprüft wurden freie Schriften, die selbst ausgeliefert werden dürfen. Alle drei Kandidaten haben die SIL Open Font License, gleich breite Ziffern (tabular) und Umlaute; die Größen gelten für eine variable WOFF2-Datei mit lateinischen Zeichen (Fontsource, 16.12.2026).

| Schrift | Charakter | Datei | Passt zu |
|---|---|---|---|
| **Archivo** (gewählt) | Sportliche Grotesk mit **Breiten-Achse** (62–125 %) und Stärken 100–900 | ~90 KB | Breite Überschriften wie CORE, schmale riesige Timer-Ziffern (mehr Ziffernhöhe bei gleicher Breite), kräftige Zahlen wie FitLoop; eine Datei für alles |
| Sora | Geometrisch, freundlich-technisch | ~34 KB | Nah an Liftosaur (Poppins) und Luna; eher rund als sportlich |
| Space Grotesk | Technisch, eigenwillige Formen | ~22 KB | Wirkt wie ein Messinstrument; Stärken nur 300–700 |

Verworfen: Lexend (keine gleich breiten Ziffern), Unbounded und Saira (sehr breit bzw. groß, im Fließtext anstrengend), Manrope, Outfit, Plus Jakarta Sans, Barlow (gut, aber weniger eigen). **Warum Archivo:** Die Breiten-Achse löst zwei Aufgaben mit einer Datei: breite, kräftige Überschriften für den Charakter und schmale, sehr hohe Ziffern für die Zeit im Training (Ziel ≥ 25 % der Bildschirmhöhe). Nachteil: die größte Datei (~90 KB), einmal geladen und danach offline im Cache.

Vergleich mit gleichem Inhalt (Timer, Fokus-Karte, Editor): Design-Canvas „Workout Builder – Schriftvergleich“ (nur für Tobi sichtbar, außerhalb des Repos).

## Übungsbilder [E-091]

Tobi möchte zu jeder Übung ein Bild, damit man sofort sieht, was zu tun ist. Zwei Wege standen zur Wahl:

| | Gekaufte Bilder (Gymvisual, wie Liftosaur) | Eigene Figur als SVG im Spotify-HIIT-Stil |
|---|---|---|
| Aussehen | Realistische 3D-Figuren mit Muskeln; fremder Stil | Flach, farbig, passt zu unserem Design; Farben folgen hell/dunkel und dem Akzent |
| Umfang | Laut Gymvisual-Shop rund 6.700 Illustrationen und 6.500 GIFs (inkl. Varianten) | Was wir anlegen |
| Kosten | Laut [Preisseite](https://gymvisual.com/content/6-price-rules): Illustration 3 $ (unter 10 je Bestellung) bzw. 0,75 $ (ab 10), GIF 3,60 $ bzw. 0,90 $. 150 Übungen also etwa 110–140 $, jede spätere Übung einzeln | Keine; Arbeit für das Anlegen der Posen |
| Lizenz | Einmalig, dauerhaft, für Apps und Webseiten, aber **keine Weitergabe und kein Download-Angebot** (laut Zusammenfassungen der Lizenz; den Originaltext konnte ich nicht abrufen). Bilder dürfen deshalb **nicht ins öffentliche Repo**, nur ins private Daten-Repo | Unsere eigene Arbeit, darf ins öffentliche Repo |
| Neue Übung | Bild suchen und kaufen (macht Tobi, Claude kann nicht kaufen) | Claude legt zwei Posen an; später in der App einstellbar |
| Größe | Rasterbilder bzw. GIFs, deutlich größer | Animiert etwa 6–7 KB je Übung, gepackt etwa 1,5 KB; als Posen-Daten nur rund 200 Bytes |
| Schwächen | Fremder Stil, Kosten je Übung, Lizenzgrenzen | Weniger Details (Griff, Hände, Gesicht); seltene Geräte (Ringe, Rower, Langhantel) müssen gezeichnet werden; komplexe Bewegungen (Snatch, Muscle-up, Turkish Get-up) brauchen drei bis fünf Posen statt zwei |

**Versuch (16.12.2026):** KB Swing, Push-up und Goblet Squat als animierte SVG mit einer gemeinsamen Figur, Start- und Endpose als Gelenkwinkel, im Design-Canvas neben dem Schriftvergleich. Ergebnis: Bewegung ist klar erkennbar, Dateien sind winzig, hell und dunkel funktionieren mit derselben Figur; Feinschliff fehlt noch.

**Entschieden [E-091, E-092]:** **Standard ist die Übung ohne Bild**, darauf liegt der Hauptfokus. Optional je Übung eine eigene Figur (mit Claude erstellt) oder ein eigenes Bild mit transparentem Hintergrund. Regeln für die Figur und Vorgaben für eigene Bilder: [19](19-uebungsbilder.md).

## Kritik (ehrlich)

- **Der Editor ist die schwerste Gestaltungsaufgabe.** Alle Variablen, Gesamtbilanz und Bibliothek auf einem Handy-Bildschirm widersprechen sich ein Stück weit. Die Skizze löst das mit einer einklappbaren Bilanz-Leiste und Bottom Sheets; ob das reicht, zeigt erst der Klick-Prototyp.
- **„Aus 3 m lesbar“ gilt am Handy nur für die Zeit.** Übungsname und Last sind aus 3 m nur lesbar, wenn die Karte sehr knapp ist. Für Workouts mit vielen Angaben ist der PC-Bildschirm im Training deutlich besser.
- **Blau-Violett im Dunkeln:** Das kräftige #3D3FF5 hat auf Fast-Schwarz zu wenig Kontrast für Text (etwa 3:1). Im dunklen Design braucht es eine hellere Stufe für Text und Symbole; die volle Farbe nur für Flächen mit weißer Schrift.
- **Eigenes Design kostet Zeit.** Ein ruhiges, sachliches Design mit wenigen Farben ist schneller fertig und altert langsamer als ein auffälliger Stil. Ich empfehle, den Charakter über Farbe und Schrift zu holen, nicht über Effekte.

## Fragen an Tobi

Siehe [offene Fragen](../offene-fragen.md#k--design-f-69): offen F-98; zu den Übungsbildern F-105 bis F-107 ([19](19-uebungsbilder.md)).
