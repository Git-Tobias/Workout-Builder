# Tab Bibliothek

Adressen `#/bibliothek` (Workouts) und `#/bibliothek/uebungen`. Tab-Seite mit Leiste. Quelle: E-053, E-058, E-064, E-098, E-134..E-141, E-151, Entwürfe W-Workouts, BI-Bibliothek, BI-Steckbrief, S-Editor.

## Tab-Seite

1. **Titel** „Bibliothek“, rechts runde Taste **+** (48 px): bei Workouts „Neues Workout“, bei Übungen „Neue Übung“.
2. **Umschalter** „Workouts · 42“ | „Übungen · 120“ (Zahl = alle, ungefiltert). Der Umschalter ändert die Adresse.
3. Darunter die Liste der gewählten Hälfte.

| Element | Wirkung |
|---|---|
| + bei Workouts | legt sofort einen leeren **Entwurf** an und öffnet den Editor (`#/bibliothek/workout/<id>`) |
| + bei Übungen | öffnet „Neue Übung“ (`#/bibliothek/uebung/neu/bearbeiten`) |

## Workouts (geteilte Liste, auch auf Start)

Die Liste ist dieselbe wie auf Start ([start.md](start.md)): Suche, Herkunft, Muster, Abschnitte, „3× · vor 2 Tagen“.

- Antippen eines fertigen Workouts → Briefing. Antippen eines **Entwurfs** (Abzeichen „Entwurf“) → Editor.
- Eigene Workouts stehen unter „Eigene“, Entwürfe dort mit Abzeichen.

## Übungen

1. Suchfeld „Übung suchen“ (Name und weitere Namen).
2. Chips: **„Meine Übungen“** (beim Öffnen an, E-058), dann der **Ort-Chip** wie bei Workouts (gleiche Wahl, E-151; zeigt nur Übungen ohne Equipment oder mit Equipment am Ort, Regel in [profil.md](profil.md#regeln)), dann je Musterfamilie ein Chip. Mehrere Muster = alle gewählten müssen passen.
3. Zeile „18 von 120 Übungen“, mit Ort-Chip dahinter „· machbar in Home Gym“.
4. Liste: Name; darunter Musterfamilien (Hauptmuster zuerst) · Gerät. Ergometer ohne Muster: nur Gerät bzw. „ohne Muster“, wenn das Gerät schon im Namen steckt.
5. Nichts gefunden: „Keine Übung passt …“ und, wenn ein Filter aktiv ist, **„Filter zurücksetzen“** (setzt auch „Meine Übungen“ aus).
6. Lädt die Bibliothek noch: „Bibliothek wird geladen …“; Fehler: „Die Bibliothek ließ sich nicht laden.“

Antippen einer Zeile → Steckbrief. Im Editor dagegen fügt Antippen die Übung ein (+ statt Pfeil) und am PC lassen sich Zeilen ziehen.

## Steckbrief (`#/bibliothek/uebung/<id>`, Unterseite)

Kopfzeile: Zurück, rechts **„Bearbeiten“**. Inhalt von oben:

1. Name (30 px), darunter Gerät bzw. „Körpergewicht“ · „beidseitig“ oder „einseitig, nacheinander“ · „eigene“ bzw. „geändert“ (weicht vom Startbestand ab).
2. Muster als Chips: Hauptmuster hervorgehoben, Nebenmuster mit Faktor („Core × 0,5“).
3. Karte mit Schalter **„Meine Übungen“** (speichert sofort).
4. **Arbeitsgewichte** (nur wenn „Mit Arbeitsgewichten“ an), siehe unten.
   **Zusatz und Körpergewicht** (nur wenn „Mit Arbeitsgewichten“ aus, E-157), siehe unten.
5. **Je Ort** (nur mit Gerät und wenn es Orte gibt, E-154): eine Zeile je Ort mit Name · Equipment, das die Übung dort nutzt, und was es dort gibt („Home Gym · Kettlebell · 8–24 kg“); „automatisch“ klein, solange keine eigene Wahl gilt; fehlt passendes Equipment: „Home Gym · nichts Passendes“ (Hinweis-Ton, keine Sperre). Antippen → Blatt „Equipment in Home Gym“: **Automatisch** (mit dem Namen, den die Automatik nimmt), jedes Equipment des Ortes, das als Art der Übung nutzbar ist (eigene Art oder „Nutzbar als“, E-157; nie Zusatz-Equipment wie Dip Belt), **Keins** (ohne Gerät); eine frühere Wahl, die nicht mehr passt, gilt nicht (Automatik); Antippen speichert und schließt. Ohne Orte: „Lege unter Profil › Orte und Equipment Orte an, dann steht hier, was die Übung dort nutzt.“
6. Hinweis (Cue), wenn eingetragen.
7. **Details:** Messarten (Standard zuerst), Gerät mit Anzahl, Mit Arbeitsgewichten ja/nein, Seiten-Ablauf, Tempo in der Standard-Messart (nicht bei Sekunden), weitere Namen.

Existiert die Übung nicht: „Diese Übung gibt es nicht.“ mit Taste zur Liste.

### Arbeitsgewichte (E-071, E-073..E-075, E-099, E-126)

- Vier Zeilen Heavy 1–6 · Moderate 7–12 · Light 13–19 · Volume 20+: Gewicht (oder „–“), daneben das Tempo „3 /10 s“.
- Antippen → Blatt mit Gewicht (Zahl > 0 bis 500, Komma erlaubt; leer = entfernen) und Tempo-Zähler (Schritt 0,5). Nur ein vom Standard abweichendes Tempo wird gemerkt.
- **1RM-Zeile:** Gewicht und Datum; Antippen → Blatt. Das Datum ändert sich nur, wenn sich der Wert ändert. Das 1RM ändert die Arbeitsgewichte nie (E-077).
- **Startwerte:** Gibt es ein 1RM, aber noch keine Arbeitsgewichte, erscheint einmal der Vorschlag aus der Nuzzo-Tabelle (auf 2,5 kg abgerundet) mit „Übernehmen“.
- Fehler beim Speichern stehen in der Karte.

### Zusatz und Körpergewicht (E-157)

Nur bei Übungen ohne Arbeitsgewichte (Pull-up, Dip, Push-up, Run …).

- **Zusatz:** Chips Dip Belt · Weight Vest · Backpack · Resistance Band, mehrere wählbar, Antippen speichert. Gewählt heißt: passt zu dieser Übung. Nur diese bietet der Editor als Zusatz an (wenn am Ort vorhanden). Nichts gewählt: kein Zusatz im Editor. Startübungen bringen Vorschläge mit: Pull-ups, Muscle-ups, Dips: Dip Belt, Weight Vest, Band; Push-ups, Burpee, Squats, Lunges, Step-up, Pistol, Bear Crawl: Weight Vest; Run, Shuttle Run: Weight Vest, Backpack.
- Erst mit mindestens einem Zusatz darunter:
  - **Körperanteil** in % (Zähler, Schritt 5, 5–100): so viel des Körpergewichts bewegt die Übung. Standard 100 %, Push-ups 65 %.
  - **Arbeitsgewichte** als **Gesamtlast** (E-158): vier Zeilen Heavy · Moderate · Light · Volume mit der Gesamtlast („100 kg“) oder „–“, darunter klein, was das mit dem heutigen Körpergewicht heißt („BW + 20 kg“, „BW“, „BW − 25 kg“; Körpergewicht aus dem Profil × Körperanteil). Gespeichert ist die Gesamtlast; nimmt man ab, wächst der Zusatz von selbst, ändert man den Körperanteil, ebenso. Antippen → Blatt: Wahl **Nur BW** · **+ Gewicht** (nur mit Dip Belt, Weste oder Rucksack gewählt) · **Hilfe** (nur mit Band gewählt), darunter Zähler kg (Schritt 2,5, 2,5–200) relativ zum heutigen Körpergewicht, Vorschau „= 100 kg gesamt“, **Übernehmen**, **Entfernen** (Zeile wieder „–“). Keine negative Zahl tippen (auf der Ziffern-Tastatur fehlt das Minus). Ohne Körpergewicht im Profil lassen sich die Zeilen nicht antippen; Hinweis „Trag dein Körpergewicht im Profil ein, dann rechnet die App mit der Gesamtlast.“
- Fehler beim Speichern stehen in der Karte.

## Übung bearbeiten / neu (`…/bearbeiten`, Vollbild ohne Leiste)

Kopfzeile: **Abbrechen** · Titel · **Speichern**. Änderungen gelten erst mit Speichern (Arbeitskopie).

Felder: Name (≤ 80), weitere Namen (Komma getrennt), Hauptmuster (oder keins), Nebenmuster mit Faktor 0,25–1 (+ hinzufügen, × entfernen; ein Nebenmuster kann nie das Hauptmuster sein), Messarten als Chips (erste = Standard, „· Standard“), Tempo (nicht bei Sekunden), Gerät mit Anzahl 1–4, Schalter „Mit Arbeitsgewichten“, Schalter „Einseitig“ mit Ablauf, Hinweis (≤ 140), Schalter „Meine Übungen“.

| Element | Wirkung |
|---|---|
| Speichern / Übernehmen (neu: „Hinzufügen“) | prüft; Fehler stehen als Liste über den Tasten. Neu: Steckbrief **ersetzt** das Formular in der Geschichte (B-018, P-13); sonst zurück |
| Abbrechen | verwirft die Arbeitskopie, zurück |
| „Auf Standard zurücksetzen“ | nur bei geänderten Übungen des Startbestands; Rückfrage; setzt die Arbeitskopie zurück (Speichern nötig) |
| „Übung löschen“ | nur eigene Übungen; Rückfrage; danach Liste (ersetzt, P-13) |

## Editor (`#/bibliothek/workout/<id>`, Vollbild ohne Leiste)

Kopfzeile: Zurück · „Workout bauen“ · Rückgängig · Wiederholen · **Speichern**. Jede Änderung wird nach 0,3 s als Entwurf gesichert (Autosave), Rückgängig bis 50 Schritte.

Aufbau: Name (wächst mit), **Ort-Chip** des Workouts (E-154: „kein Ort“ als Standard bzw. „Home Gym“; Antippen → Blatt „Ort für dieses Workout“: „Kein Ort“ und je Ort eine Zeile, gespeichert im Workout; ohne Orte nur „Kein Ort“ und ein Verweis auf Profil › Orte und Equipment) · „2 Module · Entwurf gesichert“ bzw. „in der Bibliothek“, **Bilanz-Leiste** (≈ Dauer, bis 4 Muster mit Wdh; Antippen → Blatt Bilanz mit Wochen-Abgleich und Bereitlegen), dann je Modul eine Karte, dazwischen Übergänge („dann Pause 1:00“), Notiz „So läuft es gut“, **„Als Text“**, **„Workout löschen“** (nur eigene Workouts), Aktionsleiste **Modul** · **Starten**.

Modul-Karte: Kopf (Rolle · eigener Titel, groß der Timer, rechts Cap/Runden/≈ Dauer) → Blatt Modul. Schema-Zeile „21-15-9“. Je Übung eine Zeile mit Dosis-, Gewicht- und Bereich-Chips → Blatt Eintrag. „+ Übung“ → Blatt mit der Übungsliste.

| Element | Wirkung |
|---|---|
| Speichern | Status „gespeichert“, zurück zur Liste |
| Zurück | zurück; der Stand ist schon gesichert (Entwurf bleibt Entwurf) |
| Starten | fehlt etwas: rote Box „Zum Starten fehlt noch …“ und betroffene Module markiert; sonst sichern und Briefing |
| Workout löschen | Rückfrage „„Name“ löschen?“; löscht das Workout, Editor wird durch die Liste ersetzt (P-13). Pläne und Verlauf bleiben, weil sie Kopien sind |
| Verlassen eines leeren Entwurfs | ein Entwurf ohne Name und ohne Übungen wird beim Verlassen still gelöscht: Er ließe sich ohne Name ohnehin nicht starten, und so sammeln sich keine leeren Entwürfe (B-031) |

**Blatt Modul:** Rolle (Chips), Timer (For Time, AMRAP, EMOM/Alle …, Intervalle, Pause, …), je Timer die Felder (Runden, Cap, Dauer, Intervall, Arbeit/Pause, letzte Pause weglassen), Schema (frei oder Vorlagen passend zum Timer, „1 bis 10“), eigener Titel, Übergang danach (direkt/Pause/Countdown + Sekunden; nicht beim letzten Modul), ↑ ↓, „Modul entfernen“, Fertig.

**Blatt Eintrag:** Messart, Dosis (Schema · × Faktor · Eigene · Max), Wert, Vorschau, Arbeitsgewicht-Bereich (nur Übungen mit Arbeitsgewichten) mit Gewicht ±, Hinweis bei Wdh ↔ Bereich-Widerspruch mit „Moderate nehmen · 40 kg“ (nie eine Sperre), **Zusatz** (nur Übungen ohne Arbeitsgewichte mit passendem Zusatz, E-156, E-157, siehe unten), Seiten, ↑ ↓, Duplizieren, Entfernen, Fertig.

**Zusatz** (E-156, E-157): Körpergewichtsübungen bekommen Zusatzgewicht oder Hilfe direkt im Eintrag, aber nur, was im Steckbrief unter „Zusatz“ zur Übung passt. Ohne gewählten Zusatz zeigt das Blatt nichts davon.
- **Arbeitsgewicht-Bereich** Heavy · Moderate · Light · Volume · Ohne wie bei Gewichten: der Bereich nimmt die Gesamtlast aus dem Steckbrief, der Zusatz ist Gesamtlast − Körpergewicht × Körperanteil (über null: Zusatzgewicht, unter null: Hilfe, sonst nur BW; ohne passenden Zusatz dieser Wirkung nur BW, B-059), am Ort gerundet; „–“ im Steckbrief = nur BW. Neue Einträge bekommen den Bereich aus den Wdh automatisch, sobald die Übung eine BW-Gesamtlast hat; der Hinweis bei Wdh ↔ Bereich-Widerspruch gilt auch hier.
- **Gesamtlast im Eintrag** (E-158): Jeder Körpergewichts-Eintrag mit Last merkt sich mit dem Körpergewicht von heute auch die Gesamtlast (auch nach Zusatz-Chip und ±). Im Briefing (vor jedem Start) und beim Ortswechsel rechnet die App den Zusatz aus dem aktuellen Körpergewicht neu und rundet am Ort: aus „BW + 20 kg“ bei 80 kg werden bei 75 kg „BW + 25 kg“. Ohne Körpergewicht im Profil bleibt der Zusatz, wie er ist. „Als Text“ schreibt nur den Zusatz; beim Übernehmen kommt die Gesamtlast mit dem Körpergewicht von heute dazu (B-063).
- Zeile **„Zusatz“** mit Chips: **„Ohne“** und, wenn das Workout einen Ort hat, je passendem Zusatz-Equipment dort (laut Steckbrief) ein Chip mit seinem Namen: Dip Belt, Weight Vest, Backpack = **Zusatzgewicht**, Bänder = **Hilfe**. Ohne Ort: „+ Gewicht“ und „Hilfe“, soweit passend. Der Bereich bleibt beim Wechsel stehen; „Ohne“ mit Bereich = nur BW.
- Gewählt: darunter **Gewicht ±**. Am Ort springt ± durch das, was dieses Equipment dort hergibt (Dip Belt: Eigengewicht plus Scheiben; Bänder: was die Bänder einzeln oder kombiniert zählen), ohne Ort in 2,5-kg-Schritten. Erste Wahl = leichteste Last am Ort bzw. 10 kg; Wechsel zu anderem Equipment derselben Wirkung rundet den bisherigen Wert auf dessen Lasten (B-055).
- **Beschriftung der Last** überall (Zeile, Bilanz, Bereitlegen, Timer, Danach): „BW + 10 kg“, „BW − 25 kg“, mit Bereich ohne Zusatz „BW“. Gerät dazu: „Pull-up Bar + Dip Belt“, bei Bändern deren Namen („Pull-up Bar + Rot“).
- Wechselt der Ort (Editor oder Briefing), rundet die Last auf das Equipment dort; fehlt es dort, bleibt der Wert stehen (Hinweis „Am Ort fehlt“ gilt nur für die Art der Übung).

**Blatt Als Text:** Text eintippen/einfügen (Zusatz als „Pull-up w/ +10kg Weight Vest“ bzw. „w/ -25kg Band“, nur BW als „w/ BW“, das Equipment hinter der Last bleibt erhalten, E-156), Vorschau „2 Module · 5 Übungen“, unbekannte Namen mit Vorschlägen, Kopieren, Übernehmen (rückgängig machbar). Nie direkt starten.

**PC ab 1100 px:** drei Spalten (Bibliothek · Workout · Bilanz mit Bereitlegen und „Briefing und Start“); Ziehen aus der Bibliothek und zwischen Modulen mit Linie an der Zielstelle; Tastatur Alt+↑/↓, Entf, Strg+Z, Strg+Umschalt+Z / Strg+Y, „/“ sucht.

## Regeln

- Kein Speicherfehler nur in der Konsole (P-19): Fehler beim Sichern stehen im Editor; schlägt das Sichern beim Verlassen fehl, steht die Meldung oben auf der nächsten Seite.
- Zahlen und Daten nur über `num`, `kg`, `shortDate` (P-14), auch Zähler wie „Workouts · 42“ und das 1RM-Datum („17. Dez“).
- Alle Texte in `de.ts`, auch „Cap“ und „Runde/Runden“ im Modulkopf.

## Abweichungen (Code ≠ Spezifikation, offen)

- **Steckbrief „Verlauf“ und „In Workouts“** (E-098: „Zuletzt in Workout am Datum“, Verlauf, In Workouts) fehlen noch; der Steckbrief sagt „kommen mit der Workout-Bibliothek“, die es inzwischen gibt. Wird mit der Bibliothek-Runde gebaut.

## Offen

- [Annahme] Beispiele und Klassiker lassen sich nicht löschen oder ausblenden; „Anpassen“ macht eine eigene Kopie.
