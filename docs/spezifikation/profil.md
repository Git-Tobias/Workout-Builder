# Tab Profil

Adressen `#/profil`, `#/profil/orte`, `#/profil/ort/<id>`, `#/profil/ort/<id>/auswahl`, `#/profil/ort/<id>/equipment/<gid>`, `#/profil/ort/<id>/scheiben/<sid>`. Quelle: E-098..E-101, E-136, E-151..E-154, Doku 14, Vorbild Liftosaur (Gyms), Entwürfe O-Koerpergewicht, OE-* (E-154).

Alles hier wird **sofort** gespeichert (keine Speichern-Taste), außer in Eingabe-Blättern, die mit ihrer eigenen Taste übernehmen. Körpergewicht und Ausstattung bleiben nur auf dem Gerät (E-007).

## Profil (`#/profil`, Tab-Seite)

1. Titel „Profil“.
2. Karte **Training**:
   - **Körpergewicht** „82 kg · 17. Dez“ bzw. „nicht eingetragen“ → Blatt: Zahl 20–400 (Komma erlaubt), darunter die letzten fünf Einträge. Speichern legt einen Eintrag mit heutigem Datum an; ein zweiter Eintrag am selben Tag ersetzt den ersten.
   - **Orte und Equipment** „2 Orte“ bzw. „noch kein Ort“ → Orte.
3. Hinweis, was noch kommt (Timer-Standards, Klänge, Darstellung, Sync).

## Orte (`#/profil/orte`, Unterseite)

Kopfzeile Zurück; Titel „Orte und Equipment“ mit Untertitel „Jeder Ort hat sein eigenes Equipment. Ein Workout nutzt die Gewichte seines Ortes.“ Liste der Orte (Name, „12 Equipment · 1 Bedingung“) → Ort. Ohne Orte ein Hinweis. Taste **„Ort anlegen“** → Blatt Name (1–40 Zeichen) → legt einen **leeren** Ort an (kein Equipment) und öffnet ihn.

Es gibt **keinen aktiven Ort** mehr (E-154): Welcher Ort gilt, bestimmt das Workout.

## Ort (`#/profil/ort/<id>`, Unterseite)

Kopfzeile Zurück · **„Umbenennen“**. Titel = Name, darunter „12 Equipment · 1 Bedingung“.

1. **Hantelscheiben** (E-154, Tobi; ganz oben, E-155): Scheiben-Sätze dieses Ortes, je Zeile Symbol · Name („50 mm“) · „1,25–20 kg · 14 Stück“ bzw. „noch keine Scheiben“ → Scheiben-Satz. Taste **„Scheiben-Satz anlegen“** → Blatt: Durchmesser als Chips **50 mm** (Standard, Olympic) · **30 mm** · **25 mm** oder eigener Name (1–40 Zeichen); „Anlegen“ öffnet den Satz. Ohne Sätze: „Keine Hantelscheiben. Barbell und Co. rechnen dann nur mit eigenen Scheiben.“
2. **Equipment** an diesem Ort, zwei Gruppen „Mit Gewichten · n“ und „Ohne Gewichte · n“ (Entwurf B, E-151); je Zeile Symbol · Name · was hier vorhanden ist („8–24 kg · 6 Stück“; ohne Gewichte „2 Stück“, bei 1 „vorhanden“) · Pfeil → Equipment am Ort. Ohne Equipment: „Noch kein Equipment. Wähle aus, was es hier gibt.“
3. Taste **„Equipment auswählen“** → Auswahl (Unterseite).
4. **Bedingungen**: je Bedingung eine Zeile mit Symbol ⇄, „Nur eins gleichzeitig“ mit den Namen („Rower · Air Bike“) → Blatt zum Ändern oder **Löschen**. Taste **„Bedingung anlegen“** → Blatt: Equipment dieses Ortes abhaken, mindestens 2; „Anlegen“. Ohne Bedingungen ein Satz: „Kannst du zwei Equipments nicht gleichzeitig nutzen, z. B. wegen Platz? Lege eine Bedingung an.“
5. **„Kopieren“** (Blatt Name, Vorschlag „Name (Kopie)“; kopiert Equipment mit allen Einstellungen, Scheiben-Sätze und Bedingungen) und **„Ort löschen“** mit Rückfrage → zurück zur Liste (P-13). Workouts mit diesem Ort haben danach „kein Ort“.

## Equipment auswählen (`#/profil/ort/<id>/auswahl`, Unterseite)

Kopfzeile Zurück · **„Fertig“**; Titel „Equipment“, Untertitel = Ortsname.

1. **Standard-Equipment** (fest in der App): alle 25 als Liste (darunter **Dip Bar** „Dip-Barren“, E-155) (Hantelscheiben stehen als Scheiben-Sätze auf der Ortsseite), je Zeile Symbol · englischer Name · darunter klein der deutsche Begriff · Haken rechts. Antippen schaltet um und speichert sofort. Abwählen von Equipment mit eingetragenen Gewichten fragt nach („Die Gewichte hier gehen verloren.“); es fällt auch aus den Bedingungen des Ortes.
2. **Eigenes Equipment** dieses Ortes (falls vorhanden) mit Haken an, Abwählen = vom Ort löschen (Rückfrage).
3. Taste **„Eigenes Equipment anlegen“** → Blatt: **Symbol** (Raster), **Name** (1–40 Zeichen), **Nutzbar als** und **Als Zusatz** wie in den Blättern der Equipment-Seite unten (gleiche Gruppen, Zeilen und Erklärungen), Schalter **„Mit Gewichten“** und darunter die Gewichtsart als Liste mit Erklärung (wie das Blatt „Gewichtsart“ unten). „Anlegen“ fügt es dem Ort hinzu und öffnet es.

Neue Auswahl startet mit den Vorgaben aus Doku 14 (Gewichtsart, Eigengewicht), aber ohne Gewichte.

## Equipment am Ort (`#/profil/ort/<id>/equipment/<gid>`, Unterseite)

Kopfzeile Zurück · **„Fertig“**. Titel = Symbol + Name, darunter „Home Gym · Fest“. **Alles gilt nur für diesen Ort** (E-154: der Dip-Gürtel im Home Gym kann anders sein als in der Box).

Reihenfolge (E-155, E-164: erst, was das Equipment ist, dann womit es wiegt, was geht und wie gerechnet wird): Abschnittstitel „Einstellungen · nur Home Gym“, dann

0. **Wofür** (eine Karte ohne Titel): bei eigenem Equipment **Name** und **Symbol**; dann, bei eigenem Equipment und Standard-Equipment mit einer Übungsart (also nicht bei Plates und Zusatz-Equipment wie Weight Vest, Dip Belt, Backpack, Loading Pin, Resistance Band), zwei Zeilen mit Wert:
   - **Nutzbar als** („Sandbag · Kettlebell“, sonst „keiner“) → Blatt **„Nutzbar als“**: ein Satz „Übungen mit diesen Geräten können Sandbag nutzen.“, darunter die Übungsarten als Chips in drei Gruppen **Gewichte** (Kettlebell, Dumbbell, Barbell, Sandbag, Wall Ball, Medicine Ball) · **Körpergewicht** (Pull-up Bar, Rings, Dip Bar, Parallettes, GHD, Climbing Rope, Plyo Box, Jump Rope) · **Ausdauer** (Rower, Air Bike, SkiErg, BikeErg, Running) · **Eigenes** (eigenes Equipment aller Orte mit anderem Namen, nur wenn es welches gibt; z. B. „Schlitten“ nutzbar als „Sled“, E-165); mehrere wählbar (E-155, E-152). Eigenes Equipment ist immer unter seinem eigenen Namen nutzbar: Sein Chip unter „Eigenes“ ist gewählt und gesperrt, darunter „Unter seinem eigenen Namen immer nutzbar.“; der Wert der Zeile nennt den Namen zuerst („Sled · Barbell“) (E-165). **Umbenennen** nimmt Übungen und anderes Equipment mit, die den alten Namen nutzen, solange kein anderes eigenes Equipment mehr so heißt. Die eigene Art von Standard-Equipment ist gesperrt, darunter „Sandbag bleibt als Standard-Equipment immer gewählt.“
   - **Als Zusatz** („Carry“, sonst „nein“) → Blatt **„Als Zusatz“** (E-161, E-163): ein Satz „Im Editor bei Körpergewichtsübungen als Zusatz wählbar.“, darunter je Zusatz-Art eine Zeile mit Haken, Name und Beispiel: **Dip Belt** „Hängt am Gürtel, z. B. Pull-up, Dip“ · **Weight Vest** „Am Oberkörper, z. B. Push-up, Run“ · **Backpack** „Auf dem Rücken, z. B. Step-up, Run“ · **Carry** „In der Hand oder auf der Schulter, z. B. Lunge“ · **Resistance Band** „Hilft, macht leichter, z. B. Pull-up“; mehrere wählbar. Ist „Mit Gewichten“ aus und eine Art gewählt, steht im Hinweis-Ton darüber „Wirkt erst mit Gewichten.“ Gewählt heißt: Das Equipment dient bei Körpergewichtsübungen als dieser Zusatz (z. B. Sandbag als Carry bei Lunges), bleibt aber normales Equipment seiner Übungsarten. Übungen mit diesem Equipment als Gerät haben ohnehin keinen Zusatz (Gewicht-Gerät, E-159).
1. **„Mit Gewichten“** (Schalter) und darunter, nur wenn an, die Zeile **Gewichtsart** mit Wert → Blatt „Gewichtsart“ (Liste mit Punkt, je Art eine kurze Erklärung):
   - **Fest** – „Jedes Stück ein Gewicht, z. B. Kettlebell“.
   - **Scheiben · 2 Seiten** – „Stange plus Scheiben je Seite, z. B. Barbell“.
   - **Scheiben · 1 Seite** – „Scheiben an einer Stelle, z. B. Loading Pin“.
   - **Bänder** – „Bänder mit Wert in kg, kombinierbar“.
   Ist der Schalter aus, steht darunter „ohne Last, z. B. Rower“.
   Wechsel fragt nach, wenn Gewichte eingetragen sind, und verwirft sie dann.
2. **Gewichte** direkt darunter:
   - **Ohne Gewichte:** Anzahl Stück 1–20.
   - **Fest:** Liste der Gewichte, je Zeile Gewicht · − Anzahl + · **X** (entfernt das Gewicht). „−“ geht bis 1. Taste **„+ Gewicht“** → Blatt **„Gewichte hinzufügen“**.
   - **Scheiben (beide Arten):** Zeile **„Eigengewicht“** („Gewicht ohne Scheiben, zählt zur Last“, Blatt kg ≤ 500) und **Scheiben**: je Scheiben-Satz des Ortes ein Chip („50 mm“, „30 mm“) und „eigene“; bei „eigene“ eine eigene Gewichtsliste wie bei Fest. Ohne eigene Wahl gilt der Satz „50 mm“, sonst der erste. Hat der Ort keine Sätze, gibt es keine Wahl: gleich die eigene Liste und ein Hinweis mit Taste „Scheiben-Satz anlegen“.
   - **Bänder** (wie Liftosaur): je Zeile Farbpunkt · Name (leer = Farbe) · „zählt als 15 kg“ · − Anzahl + · X. Zeile antippen → Blatt **„Band ändern“**, Taste **„+ Band“** → Blatt **„Band hinzufügen“**: Farbe aus Gelb · Orange · Rot · Schwarz · Lila · Grün · Blau · Grau (vorgewählt die erste noch freie), Name (höchstens 40 Zeichen, leer = Farbe), **„Zählt als kg“** (über 0 bis 500), Anzahl; „Übernehmen“. Darunter Schalter **„Bänder kombinierbar“** (Standard an: mehrere Bänder zugleich, ihre Werte zählen zusammen; aus: immer nur ein Band).
3. **Was geht:** leichteste Last · kleinster Schritt · schwerste Last, sonst „Noch keine Last möglich“. Bei „Scheiben · 2 Seiten“ darunter: „Je Seite eine Scheibe: der Schritt ist zwei kleinste Scheiben.“ (Barbell mit 2 × 20 kg: Schritt 40; Dip Belt mit „1 Seite“: Schritt 20.)
4. **Rechnen:** **Rundung** „Abrunden“ | „Aufrunden“ mit Erklärung darunter: Abrunden nimmt das schwerste vorhandene Gewicht, das nicht über dem Ziel liegt (lieber etwas leichter); Aufrunden das leichteste, das nicht unter dem Ziel liegt (lieber etwas schwerer). Kein „Körpergewicht einrechnen“ und kein „tragbar“ am Equipment (E-156): Zusatzgewicht und Hilfe wählt der Eintrag im Editor.
Symbol und Name, Nutzbar als und Als Zusatz stehen oben unter „Wofür“ (E-164).

**Blatt „Gewichte hinzufügen“** (E-155; die Zifferntastatur am Handy hat kein „/“, kein Leerzeichen, kein Minus): oben Umschalter **Einzeln** | **Von–bis**.
- **Einzeln:** ein Feld „Gewicht in kg“, Taste **„Hinzufügen“** fügt hinzu, leert das Feld und zeigt „Hinzugefügt: 12 kg“; so geht das nächste sofort. **„Fertig“** schließt.
- **Von–bis:** drei Felder „Von kg“ · „Bis kg“ · „Schritt kg“, darunter die Vorschau „4 · 8 · 12 kg (3 Gewichte)“; höchstens 60 Gewichte, bis 500 kg. „Hinzufügen“ fügt alle hinzu und schließt.
- Beide: **„Anzahl je Gewicht“** (1–99, Standard 1, bei Scheiben 2); ein schon vorhandenes Gewicht bekommt die neue Anzahl.

6. **„Vom Ort entfernen“** mit Rückfrage (entfernt es auch aus Bedingungen des Ortes) → zurück zum Ort.

## Scheiben-Satz (`#/profil/ort/<id>/scheiben/<sid>`, Unterseite)

Kopfzeile Zurück · **„Fertig“**. Titel = Name des Satzes („50 mm“), darunter Ortsname und „Hantelscheiben“. Gewichtsliste wie bei Fest (−/+ je Gewicht, „Gewicht hinzufügen“), Standard-Anzahl 2 je Gewicht, Hinweis „Anzahl = Stück insgesamt“. **„Umbenennen“** (Blatt 1–40 Zeichen) und **„Satz löschen“** mit Rückfrage; Equipment, das ihn nutzt, fällt auf den Standard-Satz zurück. Gilt nur für diesen Ort.

## Regeln

- Fehler beim Speichern stehen unter dem Inhalt der Seite bzw. im Blatt (P-19).
- Zahlen und Texte nur über `num`/`kg`/`shortDate` und `de.ts` (P-14).
- **Namen englisch** wie die Übungen (E-154): Kettlebell, Dumbbell, Barbell, Pull-up Bar, Rings, Jump Rope, Plyo Box, Wall Ball, Medicine Ball, Sandbag, Climbing Rope, GHD, Parallettes, Dip Bar (Übung „Dip“, E-155), Rower, Air Bike, SkiErg, BikeErg, Outdoor Run, Treadmill, Loading Pin, Weight Vest, Dip Belt, Backpack, Resistance Band. Arten für Übungen ebenso (Laufen = „Running“). Deutsch nur klein in der Auswahl.
- **Jede Übung funktioniert immer** (E-154), mit oder ohne Equipment, mit oder ohne Ort. Equipment und Orte schränken nie ein, sie liefern nur Gewichte zum Runden, Bereitlegen und den Ortsfilter.
- **Welches Equipment eine Übung an einem Ort nutzt:** automatisch das erste, das ihre Art erfüllt („nutzbar als“, E-152; zuerst eines mit genau dieser eigenen Art, Wall Ball vor Medicine Ball). Im Steckbrief lässt sich das je Ort ändern (anderes Equipment des Ortes oder „keins“); diese Wahl gilt dann vor der Automatik. Run und Shuttle Run brauchen „Running“. Die Anzahl gleichzeitig (z. B. 2 Kettlebells) kommt aus dem Steckbrief (Doku 14).
- **Machbar an einem Ort** (für den Ortsfilter, E-151): Jede Übung des Workouts mit Equipment hat am Ort eines (Automatik oder eigene Wahl; „keins“ zählt als machbar), und keine Bedingung wird verletzt. Eine Bedingung „nur eins gleichzeitig“ ist verletzt, wenn das Workout zwei oder mehr ihrer Equipments braucht: Es gibt Arten, die am Ort nur von Equipments dieser Bedingung erfüllt werden, und kein einzelnes dieser Equipments erfüllt sie alle. Das gilt fürs ganze Workout, auch über Module hinweg. Gewichte und Anzahl prüft der Filter (noch) nicht.
- **Übernahme beim Update (E-154):** Jeder Ort bekommt eine eigene Kopie der bisherigen Katalog-Einstellungen seines Equipments (Gewichtsart, Rechnen, Nutzbar als, Symbol, Name); Gewichte und Anzahl bleiben; die bisherigen Hantelscheiben eines Ortes werden sein Satz „50 mm“. Eigenes Katalog-Equipment wird eigenes Equipment an jedem Ort, an dem es ausgewählt war. Equipment, das an keinem Ort ausgewählt war, und „ausgeblendet“ fallen weg. Der bisher aktive Ort wird zum Ort aller vorhandenen eigenen Workouts, damit sich Gewichte nicht ändern.

## Abweichungen (Code ≠ Spezifikation, offen)

Keine bekannten (behoben: Geräte-Zähler und „bis“ in der Vorschau standen im Code, der Hinweis nannte Wochenziele als „kommt noch“, obwohl es sie im Kalender gibt; B-036).

## Offen (bekannt, noch nicht gebaut)

- Einstellungen: Timer-Standards (z. B. Vorbereitung vor Zeit-Übungen, heute fest 3 s), Klänge, Ansagen an/aus (E-113, Stufe 2), hell/dunkel wählen, Startansicht Kalender (E-095), Sync (M3.3).
