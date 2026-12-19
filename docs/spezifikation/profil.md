# Tab Profil

Adressen `#/profil`, `#/profil/equipment`, `#/profil/equipment/<eid>`, `#/profil/orte`, `#/profil/ort/<id>`, `#/profil/ort/<id>/equipment/<eid>`. Quelle: E-098..E-101, E-136, E-151, E-152, Doku 14, Entwürfe O-Koerpergewicht, O-Orte, O-Ort, O-Geraet, O-Barbell, O-Weste.

Alles hier wird **sofort** gespeichert (keine Speichern-Taste), außer in Eingabe-Blättern, die mit ihrer eigenen Taste übernehmen. Körpergewicht und Ausstattung bleiben nur auf dem Gerät (E-007).

## Profil (`#/profil`, Tab-Seite)

1. Titel „Profil“.
2. Karte **Training**:
   - **Körpergewicht** „82 kg · 17. Dez“ bzw. „nicht eingetragen“ → Blatt: Zahl 20–400 (Komma erlaubt), darunter die letzten fünf Einträge. Speichern legt einen Eintrag mit heutigem Datum an; ein zweiter Eintrag am selben Tag ersetzt den ersten.
   - **Equipment** „25 · 6 ausgeblendet“ → Equipment.
   - **Orte** „2 Orte · aktiv: Home Gym“ → Orte.
3. Hinweis, was noch kommt (Timer-Standards, Klänge, Darstellung, Sync).

## Equipment (`#/profil/equipment`, Unterseite)

Ein Katalog mit allem, was Übungen brauchen, jedes Equipment genau **einmal** (E-151). Die Gewichte stehen nicht hier, sondern je Ort.

Kopfzeile Zurück; Titel „Equipment“ mit Untertitel „Alles, was deine Übungen brauchen. Gewichte stellst du je Ort ein.“

1. Liste, eine Karte je Equipment (Vorbild Liftosaur): **Symbol** (24 px im Kreis 40 px) · **Name** · darunter Gewichtsart und Orte, z. B. „Fest · Home Gym, Box“, „Scheiben · an keinem Ort“, ohne Gewichtsart nur die Orte („Home Gym, Box“) · Pfeil. Zwei Karten: **„Mit Gewichten · 6“** und **„Ohne Gewichte · 7“** (Entwurf B). Antippen → Equipment-Seite. Innerhalb der Karten alphabetisch.
2. **Ausgeblendet (12)**: zugeklappte Zeile; aufgeklappt dieselben Karten, gedimmt. Ausgeblendetes Equipment erscheint nicht in der Auswahl am Ort.
3. Taste **„Equipment anlegen“** → Blatt: **Symbol** (Raster aller Symbole, eins gewählt), **Name** (1–40 Zeichen), **Passt zu Übungen mit** (Mehrfachauswahl aus den Arten der Übungsbibliothek, Chips zum Umschalten; keine Auswahl = „keiner“; z. B. „Laufband“ → Laufen, „Rig“ → Klimmzugstange und Ringe, E-152), Schalter **„Mit Gewichten“** und darunter die Gewichtsart. Ohne gültigen Namen erscheint der Hinweis im Blatt. „Anlegen“ öffnet die neue Equipment-Seite.

Der Katalog startet mit allen eingebauten Equipments (Kettlebell, Kurzhantel, Langhantel, Hantelscheiben, Klimmzugstange, Ringe, Springseil, Box, Wall Ball, Medizinball, Sandbag, Kletterseil, GHD, Parallettes, Rudergerät, Airbike, SkiErg, BikeErg, Lauffläche, Laufband, Loading Pin, Weste, Dip-Gürtel, Rucksack, Widerstandsband). Gespeichert wird eingebautes Equipment erst, wenn es geändert wird.

## Equipment-Seite (`#/profil/equipment/<eid>`, Unterseite)

Kopfzeile Zurück · **„Fertig“** (beide nur zurück, alles ist gespeichert). Titel = Symbol + Name, darunter „eingebaut“ bzw. „eigenes“ und „passt zu: Laufen“, bei mehreren Arten „passt zu: Wall Ball · Medizinball“.

1. **Einstellungen** (gelten an allen Orten):
   - Schalter **„Mit Gewichten“** (aus = „wird am Ort nur ausgewählt“: SkiErg, Laufband, Lauffläche, Box …), darunter, wenn an, die **Gewichtsart** Fest · Scheiben · Stapel · Bänder (fünf Optionen passen nicht in eine Reihe, P-12). Wechsel der Gewichtsart fragt nach, wenn an einem Ort schon Gewichte eingetragen sind, und verwirft sie dann.
   - **Rechnen** (nur mit Gewichtsart): Runden „abrunden“ | „nächstes“; bei Stapel „tragbar“; **„Körpergewicht einrechnen“** mit Anteil 5–100 % und Richtung „kommt dazu“ | „hilft“.
   - **Symbol** → Blatt mit dem Raster. **Name** → Blatt (1–40 Zeichen). **Passt zu Übungen mit** → Blatt mit denselben Chips (Mehrfachauswahl, jedes Antippen speichert) und „Fertig“. Bei eingebautem Equipment ist die eigene Art immer gewählt und gesperrt (Hinweis „eingebaut“), weitere lassen sich dazunehmen, z. B. Medizinball auch für Wall Ball (E-152). Hantelscheiben (Scheibenvorrat des Ortes) passen zu keiner Übung; bei ihnen fehlt die Zeile.
   - Schalter **„Ausblenden“**.
2. **Je Ort** (Liste unten): eine Zeile je Ort, an dem das Equipment ausgewählt ist, mit dem, was dort vorhanden ist: „Home Gym · 8–24 kg · 6 Stück“, „Box · 4–32 kg · 14 Stück“, ohne Gewichte „Box · 2 Stück“ bzw. „Box · vorhanden“, ohne Einträge „Home Gym · noch keine Gewichte“. Antippen → Equipment am Ort. Ist es an keinem Ort ausgewählt: „An keinem Ort ausgewählt. Wähle es unter Orte aus.“
3. **„Equipment löschen“** (nur eigene) mit Rückfrage; entfernt es auch an allen Orten und aus allen Bedingungen → zurück zur Liste (P-13). Eingebautes lässt sich nur ausblenden.

## Orte (`#/profil/orte`, Unterseite)

Kopfzeile Zurück; Titel „Orte“ mit Untertitel. Liste der Orte (Name, Abzeichen „aktiv“, „12 Equipment · 1 Bedingung“) → Ort. Hinweis, dass der aktive Ort für Arbeitsgewichte, Runden, Bereitlegen und den Ortsfilter der Bibliothek zählt. Ohne Orte ein Hinweis. Taste **„Ort anlegen“** → Blatt Name (1–40 Zeichen) → legt an und öffnet den neuen Ort.

## Ort (`#/profil/ort/<id>`, Unterseite)

Kopfzeile Zurück · **„Umbenennen“**. Titel = Name; ist der Ort aktiv: „aktiver Ort · 12 Equipment“, sonst Taste **„Als aktiven Ort wählen“**.

1. **Equipment** an diesem Ort: zuerst mit Gewichten, dann ohne; je Zeile Symbol · Name · was hier vorhanden ist („8–24 kg · 6 Stück“; ohne Gewichte „2 Stück“, bei 1 „vorhanden“) · Pfeil → Equipment am Ort.
2. Taste **„Equipment auswählen“** → Blatt: Katalog (ohne Ausgeblendetes) als Liste mit Symbol und Haken, vorhandene angehakt; „Übernehmen“. Abwählen von Equipment mit eingetragenen Gewichten fragt nach. Unten im Blatt „Fehlt etwas? Equipment anlegen“ → Equipment.
3. **Bedingungen**: je Bedingung eine Zeile mit Symbol ⇄, „Nur eins gleichzeitig“ mit den Namen („Rower · Airbike“) → Blatt zum Ändern oder **Löschen**. Taste **„Bedingung anlegen“** → Blatt: Equipment dieses Ortes abhaken, mindestens 2; „Anlegen“. Ohne Bedingungen ein Satz: „Kannst du zwei Equipments nicht gleichzeitig nutzen, z. B. wegen Platz? Lege eine Bedingung an.“
4. **„Kopieren“** (Blatt Name, Vorschlag „Name (Kopie)“; kopiert Auswahl, Gewichte und Bedingungen) und **„Ort löschen“** mit Rückfrage → zurück zur Liste (P-13).

## Equipment am Ort (`#/profil/ort/<id>/equipment/<eid>`, Unterseite)

Kopfzeile Zurück · **„Fertig“**. Titel = Symbol + Name, darunter „Home Gym · Fest“. Aufbau wie bisher beim Gerät (E-101): **Gewichte → Möglich**, dann ein Verweis.

- **Ohne Gewichtsart:** Anzahl Stück 1–20.
- **Fest / Bänder:** Liste der Gewichte mit Anzahl (−/+ je Gewicht, Gewicht hinzufügen).
- **Scheiben / Stapel:** Grundgewicht (Stange bzw. Weste leer, Blatt kg ≤ 500) und Quelle „Hantelscheiben des Ortes“ | „eigene“ (bei Stapel: Einsätze); bei „eigene“ eine eigene Gewichtsliste. Sind am Ort keine Hantelscheiben ausgewählt, ein Hinweis mit Taste „Hantelscheiben auswählen“.
- **Hantelscheiben** selbst: Gewichtsliste, Standard-Anzahl 2 je Gewicht, Hinweis „Anzahl = Stück insgesamt“.
- **Möglich:** leichteste Last · Schritt · schwerste Last, sonst „Noch keine Gewichte eingetragen“; mit Körpergewicht die Vorschau „Bei 82 kg Körpergewicht“ und „82 kg bis 122 kg“ bzw. Hinweis, dass das Körpergewicht fehlt.
- Zeile **„Einstellungen für alle Orte“** → Equipment-Seite.
- **„Vom Ort entfernen“** mit Rückfrage (entfernt es auch aus Bedingungen des Ortes) → zurück zum Ort.

## Regeln

- Fehler beim Speichern stehen unter dem Inhalt der Seite bzw. im Blatt (P-19).
- Zahlen und Texte nur über `num`/`kg`/`shortDate` und `de.ts` (P-14).
- Ein Equipment gilt für eine Übung, wenn eine seiner Arten („passt zu“) das Equipment der Übung ist (E-152). Mehrere Equipments können dieselbe Art erfüllen (Lauffläche und Laufband → Laufen), ein Equipment mehrere Arten (Rig → Klimmzugstange und Ringe). Erfüllen am Ort mehrere, nimmt die Übung (Steckbrief, Timer, Rechnen) zuerst eines, dessen eigene Art genau passt (Wall Ball vor Medizinball), sonst das erste der Ortsliste. Run und Shuttle Run brauchen „Laufen“; beim Update bekommen die unveränderten Startübungen diese Art. Die Anzahl gleichzeitig (z. B. 2 Kettlebells) kommt aus dem Steckbrief (Doku 14).
- **Machbar an einem Ort** (für den Ortsfilter, E-151): Jede Übung des Workouts hat am Ort ein passendes Equipment, und keine Bedingung wird verletzt. Eine Bedingung „nur eins gleichzeitig“ ist verletzt, wenn das Workout zwei oder mehr ihrer Equipments braucht: Es gibt Arten, die am Ort nur von Equipments dieser Bedingung erfüllt werden, und kein einzelnes dieser Equipments erfüllt sie alle (ein Rig in einer Bedingung deckt Pull-up und Ring Row zusammen). Das gilt fürs ganze Workout, auch über Module hinweg. Gewichte und Anzahl prüft der Filter (noch) nicht.
- Beim Update werden vorhandene Geräte in den Katalog übernommen: je Art ein Eintrag (Einstellungen vom ersten Ort), Gewichte und Anzahl bleiben am jeweiligen Ort, die Scheiben eines Ortes werden zu „Hantelscheiben“ an diesem Ort, eigene Geräte werden eigene Equipments (gleicher Name = ein Eintrag).

## Abweichungen (Code ≠ Spezifikation, offen)

Keine bekannten (behoben: Geräte-Zähler und „bis“ in der Vorschau standen im Code, der Hinweis nannte Wochenziele als „kommt noch“, obwohl es sie im Kalender gibt; B-036).

## Offen (bekannt, noch nicht gebaut)

- Einstellungen: Timer-Standards (z. B. Vorbereitung vor Zeit-Übungen, heute fest 3 s), Klänge, Ansagen an/aus (E-113, Stufe 2), hell/dunkel wählen, Startansicht Kalender (E-095), Sync (M3.3).
