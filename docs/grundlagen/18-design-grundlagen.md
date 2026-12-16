# 18 – Design-Grundlagen

_Status: Entwurf v0.1 – Grundlage für das Design [F-69, E-046, E-069]. Alles ohne Entscheidungsverweis ist [Annahme]. Umfang: die Bildschirme des MVP ([17](17-mvp.md)). Das Aussehen selbst (Farben, Schrift, Stil) legen wir erst nach Tobis Antworten auf F-97 bis F-102 fest._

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
| Farben | hell oder dunkel nach Systemeinstellung [F-99] | immer dunkel, starke Signalfarben |
| Schrift | normale Größen | Zeit riesig, Übung groß |
| Bedienung | alles erreichbar | nur Pause, Runde, nächste Übung, Finish |

## Aufbau der App (MVP)

```
Handy: Leiste unten                         PC: Leiste links
┌───────────────────────────┐               ┌──────────┬────────────────────────────┐
│                           │               │ Heute    │                            │
│        Inhalt             │               │ Workouts │        Inhalt              │
│                           │               │ Übungen  │   (Liste | Detail oder     │
│                           │               │ Kalender │    Bibliothek | Editor)    │
├──────┬──────┬──────┬──────┤               │          │                            │
│Heute │Work- │Übun- │Kalen-│               │ ⚙ Einst. │                            │
│      │outs  │gen   │der   │               └──────────┴────────────────────────────┘
└──────┴──────┴──────┴──────┘
```

| Bereich | Inhalt | Wichtigste Aktion |
|---|---|---|
| **Heute** | Heute geplantes Workout, Wochenstand je Muster (Soll/Ist, zuletzt vor X Tagen, E-083), zuletzt gemachte Workouts | **Starten** |
| **Workouts** | Workout-Bibliothek mit Suche und Muster-Filter; Detail mit Verlauf und Bestergebnis | **Neues Workout** / Bearbeiten / Kopieren / Planen |
| **Übungen** | Bibliothek und Meine Übungen; Steckbrief mit 1RM und vier Arbeitsgewichten | Gewicht anpassen |
| **Kalender** | Woche mit geplanten und gemachten Workouts, Wochenziele eingeben (Vorwoche kopieren) | Wochenziele eintragen |
| Einstellungen | Orte und Ausstattung, Timer-Standards, Klänge, Sync, Export | – |

**Editor und Timer sind eigene Vollbild-Ansichten** ohne Navigationsleiste, damit nichts ablenkt.

## Bildschirme im MVP

| Bildschirm | Hauptaufgabe | Kern-Elemente |
|---|---|---|
| Heute | in 2 Tipps zum Start | Karte „Heute“, Wochenstand je Muster, Start-Taste |
| Workout-Bibliothek | finden | Liste mit Dauer, Mustern, Sternen; Suche, Filter |
| Workout-Detail | entscheiden | Module kompakt, Verlauf, Bestergebnis, Planen/Starten/Kopieren |
| **Editor** | bauen | Modulbaum, Gesamtbilanz-Leiste, Bibliothek (PC daneben, Handy als Sheet) |
| Übungsbibliothek | Übungen und Gewichte pflegen | Liste nach Muster, Meine Übungen, Suche |
| Steckbrief | eine Übung | Muster, Gerät, Hinweis, 1RM, Heavy/Moderate/Light/Volume |
| Kalender + Wochenziele | Woche planen | Wochenleiste, Soll je Muster [F-96, E-088] |
| Briefing | vorbereiten | ganzes Workout, Gewichte zum Bereitlegen, Start |
| **Timer** | geführt werden | Zeit, Fokus-Karte, Runde, nächste Übung (06) |
| **Danach** | in unter 1 min fertig | Ergebnis je Modul, ein Regler je Übung, Sterne, Notiz (E-085) |
| Einstellungen | einrichten | Orte, Timer, Klänge, Sync |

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
| Farben | **Semantisch**, nicht dekorativ: Arbeit, Pause, Vorwarnung, Fertig, Akzent, Warnung. Farbe nie allein, immer mit Text oder Form (NFA-10). Muster bekommen **keine** neun eigenen Farben, sondern Kürzel-Plaketten (zu viele Farben sind nicht unterscheidbar). |
| Kontrast | Mindestens WCAG AA (4,5:1 für Text); im Trainingsmodus AAA (7:1) |
| Schrift | Eine Schriftfamilie; **Ziffern gleich breit** (tabular), damit die Zeit nicht springt; Zeit im Training ≥ 25 % der Bildschirmhöhe |
| Lesbarkeit aus der Ferne | Faustregel aus der Beschilderung: etwa 2,5 cm Zeichenhöhe je 3 m Abstand für sicheres Lesen (Praxis-Evidenz). Am Handy erreicht das nur die Zeit; deshalb ist die Fokus-Karte so knapp wie möglich |
| Größen | Tipp-Ziele ≥ 48 × 48 px; Hauptaktionen im Training ≥ ¼ Bildschirmbreite (NFA-04) |
| Raster | 4-px-Raster für Abstände; wenige feste Stufen |
| Symbole | Eine Symbol-Familie, immer mit Beschriftung bei Hauptaktionen |
| Bewegung | sparsam und kurz; „Bewegung reduzieren“ des Systems wird beachtet |
| Sprache | deutsche Oberfläche, Übungsnamen englisch (E-086); kurze Verben auf Tasten („Starten“, „Runde +1“) |

## Technik fürs Design

- **Design-Tokens als CSS-Variablen** (Farben, Abstände, Schriftgrößen) in einer Datei; hell/dunkel/Training als Themes. Keine CSS-Bibliothek, Svelte-Komponenten mit eigenem CSS (16).
- **Erst eingebaute Browser-Elemente** (`<dialog>`, `<input type="range">`, Formulare), weil sie barrierefrei und klein sind (KISS, YAGNI). Eine Headless-Bibliothek wie **Bits UI** (2.24, Stand npm 16.12.2026) nur, wenn ein Baustein (z. B. Popover, Combobox) sonst aufwendig würde.
- **Drag & Drop:** `svelte-dnd-action` (0.9) wie in 16 vorgesehen; Antippen bleibt am Handy der Hauptweg.
- **Symbole:** Lucide (`@lucide/svelte`, 1.x, ISC-Lizenz), nur einzeln importiert.
- **Schrift:** Systemschrift (kein Download, sofort da) oder eine eigene Schrift mit Charakter, selbst ausgeliefert, nicht von einem fremden Server (Datenschutz, CSP in 16) [F-102].

## Wie wir zum Design kommen

1. **Tobi antwortet** auf F-97 bis F-102 (Referenzen, Stil, Farben, Navigation, Schrift).
2. **Zwei bis drei Stilrichtungen** als klickbare Seite zum Ansehen am Handy (Farben, Schrift, Timer- und Editor-Ausschnitt). Das ist ein Entwurf zum Anschauen, kein App-Code im Repo.
3. **Wireframes** der Kernbildschirme (Editor, Timer, Danach, Heute) in der gewählten Richtung.
4. **Klick-Prototyp** von Timer und Editor am Handy ausprobieren, gern mit einem echten Workout.
5. **Design-Tokens und Komponentenliste** festschreiben (dieses Dokument wird v1.0).

## Referenzen zum Auswerten

| Referenz | Was wir daraus lernen wollen |
|---|---|
| Tabata Timer (Tobis Timer, E-052) | Lesbarkeit, Farbflächen für Arbeit/Pause, Bedienung im Training |
| Hevy | Workout-Logging am Handy, schnelle Eingabe, Verlauf |
| Liftosaur | dichte, aber klare Darstellung von Übungen und Gewichten |
| Wodify, SmartWOD | CrossFit-typische Darstellung von Modulen, Wertungen, Timern |
| Material Design 3 (Google) | Größen und Abstände für Android, Bottom Sheets, Navigationsleiste |
| WCAG 2.2 | Kontrast, Tastatur, Barrierefreiheit |

Tobis eigene Referenzen kommen dazu [F-97].

## Kritik (ehrlich)

- **Der Editor ist die schwerste Gestaltungsaufgabe.** Alle Variablen, Gesamtbilanz und Bibliothek auf einem Handy-Bildschirm widersprechen sich ein Stück weit. Die Skizze löst das mit einer einklappbaren Bilanz-Leiste und Bottom Sheets; ob das reicht, zeigt erst der Klick-Prototyp.
- **„Aus 3 m lesbar“ gilt am Handy nur für die Zeit.** Übungsname und Last sind aus 3 m nur lesbar, wenn die Karte sehr knapp ist. Für Workouts mit vielen Angaben ist der PC-Bildschirm im Training deutlich besser.
- **Eigenes Design kostet Zeit.** Ein ruhiges, sachliches Design mit wenigen Farben ist schneller fertig und altert langsamer als ein auffälliger Stil. Ich empfehle, den Charakter über Farbe und Schrift zu holen, nicht über Effekte.

## Fragen an Tobi

Siehe [offene Fragen](../offene-fragen.md#k--design-f-69): F-97 bis F-102.
