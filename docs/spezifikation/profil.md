# Tab Profil

Adressen `#/profil`, `#/profil/orte`, `#/profil/ort/<id>`, `#/profil/ort/<id>/auswahl`, `#/profil/ort/<id>/equipment/<gid>`, `#/profil/ort/<id>/scheiben/<sid>`. Quelle: E-098..E-101, E-136, E-151..E-153, Doku 14, Vorbild Liftosaur (Gyms), Entwürfe O-Koerpergewicht, OE-* (E-153).

Alles hier wird **sofort** gespeichert (keine Speichern-Taste), außer in Eingabe-Blättern, die mit ihrer eigenen Taste übernehmen. Körpergewicht und Ausstattung bleiben nur auf dem Gerät (E-007).

## Profil (`#/profil`, Tab-Seite)

1. Titel „Profil“.
2. Karte **Training**:
   - **Körpergewicht** „82 kg · 17. Dez“ bzw. „nicht eingetragen“ → Blatt: Zahl 20–400 (Komma erlaubt), darunter die letzten fünf Einträge. Speichern legt einen Eintrag mit heutigem Datum an; ein zweiter Eintrag am selben Tag ersetzt den ersten.
   - **Orte und Equipment** „2 Orte“ bzw. „noch kein Ort“ → Orte.
3. Hinweis, was noch kommt (Timer-Standards, Klänge, Darstellung, Sync).

## Orte (`#/profil/orte`, Unterseite)

Kopfzeile Zurück; Titel „Orte und Equipment“ mit Untertitel „Jeder Ort hat sein eigenes Equipment. Ein Workout nutzt die Gewichte seines Ortes.“ Liste der Orte (Name, „12 Equipment · 1 Bedingung“) → Ort. Ohne Orte ein Hinweis. Taste **„Ort anlegen“** → Blatt Name (1–40 Zeichen) → legt einen **leeren** Ort an (kein Equipment) und öffnet ihn.

Es gibt **keinen aktiven Ort** mehr (E-153): Welcher Ort gilt, bestimmt das Workout.

## Ort (`#/profil/ort/<id>`, Unterseite)

Kopfzeile Zurück · **„Umbenennen“**. Titel = Name, darunter „12 Equipment · 1 Bedingung“.

1. **Equipment** an diesem Ort, zwei Gruppen „Mit Gewichten · n“ und „Ohne Gewichte · n“ (Entwurf B, E-151); je Zeile Symbol · Name · was hier vorhanden ist („8–24 kg · 6 Stück“; ohne Gewichte „2 Stück“, bei 1 „vorhanden“) · Pfeil → Equipment am Ort. Ohne Equipment: „Noch kein Equipment. Wähle aus, was es hier gibt.“
2. Taste **„Equipment auswählen“** → Auswahl (Unterseite).
3. **Hantelscheiben** (E-153, Tobi): Scheiben-Sätze dieses Ortes, je Zeile Symbol · Name („50 mm“) · „1,25–20 kg · 14 Stück“ bzw. „noch keine Scheiben“ → Scheiben-Satz. Taste **„Scheiben-Satz anlegen“** → Blatt: Durchmesser als Chips **50 mm** (Standard, Olympic) · **30 mm** · **25 mm** oder eigener Name (1–40 Zeichen); „Anlegen“ öffnet den Satz. Ohne Sätze: „Keine Hantelscheiben. Barbell und Co. rechnen dann nur mit eigenen Scheiben.“
4. **Bedingungen**: je Bedingung eine Zeile mit Symbol ⇄, „Nur eins gleichzeitig“ mit den Namen („Rower · Air Bike“) → Blatt zum Ändern oder **Löschen**. Taste **„Bedingung anlegen“** → Blatt: Equipment dieses Ortes abhaken, mindestens 2; „Anlegen“. Ohne Bedingungen ein Satz: „Kannst du zwei Equipments nicht gleichzeitig nutzen, z. B. wegen Platz? Lege eine Bedingung an.“
5. **„Kopieren“** (Blatt Name, Vorschlag „Name (Kopie)“; kopiert Equipment mit allen Einstellungen, Scheiben-Sätze und Bedingungen) und **„Ort löschen“** mit Rückfrage → zurück zur Liste (P-13). Workouts mit diesem Ort haben danach „kein Ort“.

## Equipment auswählen (`#/profil/ort/<id>/auswahl`, Unterseite)

Kopfzeile Zurück · **„Fertig“**; Titel „Equipment“, Untertitel = Ortsname.

1. **Standard-Equipment** (fest in der App): alle 24 als Liste (Hantelscheiben stehen als Scheiben-Sätze auf der Ortsseite), je Zeile Symbol · englischer Name · darunter klein der deutsche Begriff · Haken rechts. Antippen schaltet um und speichert sofort. Abwählen von Equipment mit eingetragenen Gewichten fragt nach („Die Gewichte hier gehen verloren.“); es fällt auch aus den Bedingungen des Ortes.
2. **Eigenes Equipment** dieses Ortes (falls vorhanden) mit Haken an, Abwählen = vom Ort löschen (Rückfrage).
3. Taste **„Eigenes Equipment anlegen“** → Blatt: **Symbol** (Raster), **Name** (1–40 Zeichen), **Passt zu Übungen mit** (Mehrfachauswahl der Arten, keine = „keiner“, E-152), Schalter **„Mit Gewichten“** und darunter die Gewichtsart. „Anlegen“ fügt es dem Ort hinzu und öffnet es.

Neue Auswahl startet mit den Vorgaben aus Doku 14 (Gewichtsart, Leergewicht, tragbar, Körpergewicht), aber ohne Gewichte.

## Equipment am Ort (`#/profil/ort/<id>/equipment/<gid>`, Unterseite)

Kopfzeile Zurück · **„Fertig“**. Titel = Symbol + Name, darunter „Home Gym · Fest“. **Alles gilt nur für diesen Ort** (E-153: der Dip-Gürtel im Home Gym kann anders sein als in der Box).

1. **Gewichte** (nur mit Gewichtsart), Aufbau wie bisher (E-101):
   - **Ohne Gewichtsart:** Anzahl Stück 1–20.
   - **Fest / Bänder:** Liste der Gewichte mit Anzahl (−/+ je Gewicht, Gewicht hinzufügen).
   - **Scheiben / Stapel:** Grundgewicht (Stange bzw. Weste leer, Blatt kg ≤ 500) und **Quelle**: je Scheiben-Satz des Ortes ein Chip („50 mm“, „30 mm“) und „eigene“; bei „eigene“ eine eigene Gewichtsliste. Ohne eigene Wahl gilt der Satz „50 mm“, sonst der erste. Hat der Ort keine Sätze, steht nur „eigene“ und ein Hinweis mit Taste „Scheiben-Satz anlegen“.
2. **Möglich:** leichteste Last · Schritt · schwerste Last, sonst „Noch keine Gewichte eingetragen“; mit Körpergewicht die Vorschau „Bei 82 kg Körpergewicht“ und „82 kg bis 122 kg“ bzw. Hinweis, dass das Körpergewicht fehlt.
3. **Einstellungen:** Schalter **„Mit Gewichten“** mit Gewichtsart Fest · Scheiben · Stapel · Bänder (Wechsel fragt nach, wenn Gewichte eingetragen sind, und verwirft sie dann); **Rechnen**: Runden „abrunden“ | „nächstes“, bei Stapel „tragbar“, **„Körpergewicht einrechnen“** mit Anteil 5–100 % und Richtung „kommt dazu“ | „hilft“; **Passt zu Übungen mit** (Chips, eigene Art von Standard-Equipment gesperrt, E-152; nur bei eigenem Equipment und Standard-Equipment mit einer Übungsart, also nicht bei Plates und Zusatz-Equipment wie Weight Vest, Dip Belt, Backpack, Loading Pin, Resistance Band); bei eigenem Equipment **Symbol** und **Name**.
4. **„Vom Ort entfernen“** mit Rückfrage (entfernt es auch aus Bedingungen des Ortes) → zurück zum Ort.

## Scheiben-Satz (`#/profil/ort/<id>/scheiben/<sid>`, Unterseite)

Kopfzeile Zurück · **„Fertig“**. Titel = Name des Satzes („50 mm“), darunter Ortsname und „Hantelscheiben“. Gewichtsliste wie bei Fest (−/+ je Gewicht, „Gewicht hinzufügen“), Standard-Anzahl 2 je Gewicht, Hinweis „Anzahl = Stück insgesamt“. **„Umbenennen“** (Blatt 1–40 Zeichen) und **„Satz löschen“** mit Rückfrage; Equipment, das ihn nutzt, fällt auf den Standard-Satz zurück. Gilt nur für diesen Ort.

## Regeln

- Fehler beim Speichern stehen unter dem Inhalt der Seite bzw. im Blatt (P-19).
- Zahlen und Texte nur über `num`/`kg`/`shortDate` und `de.ts` (P-14).
- **Namen englisch** wie die Übungen (E-153): Kettlebell, Dumbbell, Barbell, Pull-up Bar, Rings, Jump Rope, Plyo Box, Wall Ball, Medicine Ball, Sandbag, Climbing Rope, GHD, Parallettes, Rower, Air Bike, SkiErg, BikeErg, Outdoor Run, Treadmill, Loading Pin, Weight Vest, Dip Belt, Backpack, Resistance Band. Arten für Übungen ebenso (Laufen = „Running“). Deutsch nur klein in der Auswahl.
- **Jede Übung funktioniert immer** (E-153), mit oder ohne Equipment, mit oder ohne Ort. Equipment und Orte schränken nie ein, sie liefern nur Gewichte zum Runden, Bereitlegen und den Ortsfilter.
- **Welches Equipment eine Übung an einem Ort nutzt:** automatisch das erste, das ihre Art erfüllt („passt zu“, E-152; zuerst eines mit genau dieser eigenen Art, Wall Ball vor Medicine Ball). Im Steckbrief lässt sich das je Ort ändern (anderes Equipment des Ortes oder „keins“); diese Wahl gilt dann vor der Automatik. Run und Shuttle Run brauchen „Running“. Die Anzahl gleichzeitig (z. B. 2 Kettlebells) kommt aus dem Steckbrief (Doku 14).
- **Machbar an einem Ort** (für den Ortsfilter, E-151): Jede Übung des Workouts mit Equipment hat am Ort eines (Automatik oder eigene Wahl; „keins“ zählt als machbar), und keine Bedingung wird verletzt. Eine Bedingung „nur eins gleichzeitig“ ist verletzt, wenn das Workout zwei oder mehr ihrer Equipments braucht: Es gibt Arten, die am Ort nur von Equipments dieser Bedingung erfüllt werden, und kein einzelnes dieser Equipments erfüllt sie alle. Das gilt fürs ganze Workout, auch über Module hinweg. Gewichte und Anzahl prüft der Filter (noch) nicht.
- **Übernahme beim Update (E-153):** Jeder Ort bekommt eine eigene Kopie der bisherigen Katalog-Einstellungen seines Equipments (Gewichtsart, Rechnen, Passt zu, Symbol, Name); Gewichte und Anzahl bleiben; die bisherigen Hantelscheiben eines Ortes werden sein Satz „50 mm“. Eigenes Katalog-Equipment wird eigenes Equipment an jedem Ort, an dem es ausgewählt war. Equipment, das an keinem Ort ausgewählt war, und „ausgeblendet“ fallen weg. Der bisher aktive Ort wird zum Ort aller vorhandenen eigenen Workouts, damit sich Gewichte nicht ändern.

## Abweichungen (Code ≠ Spezifikation, offen)

Keine bekannten (behoben: Geräte-Zähler und „bis“ in der Vorschau standen im Code, der Hinweis nannte Wochenziele als „kommt noch“, obwohl es sie im Kalender gibt; B-036).

## Offen (bekannt, noch nicht gebaut)

- Einstellungen: Timer-Standards (z. B. Vorbereitung vor Zeit-Übungen, heute fest 3 s), Klänge, Ansagen an/aus (E-113, Stufe 2), hell/dunkel wählen, Startansicht Kalender (E-095), Sync (M3.3).
