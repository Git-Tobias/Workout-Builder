# Tab Profil

Adressen `#/profil`, `#/profil/orte`, `#/profil/ort/<id>`, `#/profil/ort/<id>/geraet/<gid|scheiben>`. Quelle: E-098..E-101, E-136, Doku 14, Entwürfe O-Koerpergewicht, O-Orte, O-Ort, O-Geraet, O-Barbell, O-Weste.

Alles hier wird **sofort** gespeichert (keine Speichern-Taste), außer in Eingabe-Blättern, die mit ihrer eigenen Taste übernehmen. Körpergewicht und Ausstattung bleiben nur auf dem Gerät (E-007).

## Profil (`#/profil`, Tab-Seite)

1. Titel „Profil“.
2. Karte **Training**:
   - **Körpergewicht** „82 kg · 17. Dez“ bzw. „nicht eingetragen“ → Blatt: Zahl 20–400 (Komma erlaubt), darunter die letzten fünf Einträge. Speichern legt einen Eintrag mit heutigem Datum an; ein zweiter Eintrag am selben Tag ersetzt den ersten.
   - **Orte** „2 Orte“ → Orte.
3. Hinweis, was noch kommt (Timer-Standards, Klänge, Darstellung, Sync).

## Orte (`#/profil/orte`, Unterseite)

Kopfzeile Zurück; Titel „Orte“ mit Untertitel. Liste der Orte (Name, Abzeichen „aktiv“, Kurzfassung der Ausstattung) → Ort. Hinweis, dass der aktive Ort für Arbeitsgewichte, Runden und Bereitlegen zählt. Ohne Orte ein Hinweis. Taste **„Ort anlegen“** → Blatt Name (1–40 Zeichen) → legt an und öffnet den neuen Ort.

## Ort (`#/profil/ort/<id>`, Unterseite)

Kopfzeile Zurück · **„Umbenennen“**. Titel = Name; ist der Ort aktiv: „aktiver Ort · 5 Geräte“, sonst Taste **„Als aktiven Ort wählen“**.

1. **Mit Gewichten:** zuerst „Scheiben“ (einmal je Ort, von allen Stangen geteilt, E-101), dann jedes Gerät mit Gewichten (Name, Kurzfassung).
2. **Ohne Gewichte** (nur wenn vorhanden): Rower, Klimmzugstange …
3. **„Ort kopieren“** (Blatt Name, Vorschlag „Name (Kopie)“; die Kopie ersetzt den Ort in der Geschichte) und **„Gerät hinzufügen“** (Blatt mit Chips je Geräteart, vorhandene markiert, und „Eigenes Gerät …“ mit Name). Ein neues Gerät öffnet sofort seine Seite.
4. **„Ort löschen“** mit Rückfrage → zurück zur Liste (P-13).

## Gerät (`…/geraet/<gid>`, Unterseite)

Kopfzeile Zurück · **„Fertig“** (beide nur zurück; alles ist schon gespeichert). Titel = Gerätename, darunter „Ort · eingebaut“ bzw. „eigenes“. Aufbau immer gleich (E-101): **Gewichtsart → Gewichte → Rechnen**.

- **Gewichtsart** (nicht bei Geräten ohne Gewicht wie Rower, Box …): Fest · Scheiben · Stapel · Bänder. Eigene Geräte haben zusätzlich den Schalter „Mit Gewichten“.
- **Ohne Gewicht:** Anzahl Stück 1–20.
- **Fest / Bänder:** Liste der Gewichte mit Anzahl (−/+ je Gewicht, Gewicht hinzufügen).
- **Scheiben / Stapel:** Grundgewicht (Stange bzw. Weste leer, Blatt kg ≤ 500) und Quelle „Scheiben des Ortes“ | „eigene“ (bei Stapel: Einsätze); bei „eigene“ eine eigene Gewichtsliste.
- **Möglich:** leichteste Last · Schritt · schwerste Last, sonst „Noch keine Gewichte eingetragen“.
- **Rechnen:** Runden „abrunden“ | „nächstes“; bei Stapel „tragbar“ (lässt sich zu anderen Übungen mitnehmen); **„Körpergewicht einrechnen“** mit Anteil 5–100 % und Richtung „kommt dazu“ | „hilft“ (nicht ohne Gewichtsart); Vorschau „Bei 82 kg Körpergewicht“ und darunter „82 kg bis 122 kg“ bzw. Hinweis, dass das Körpergewicht fehlt.
- **Name** → Blatt (1–40 Zeichen).
- **„Gerät entfernen“** mit Rückfrage → zurück zum Ort.

**Scheiben** (`…/geraet/scheiben`): Titel „Scheiben“, Ort, Gewichtsliste (Standard-Anzahl 2 je Gewicht) mit Hinweis.

## Regeln

- Fehler beim Speichern stehen unter dem Inhalt der Seite bzw. im Blatt (P-19).
- Zahlen und Texte nur über `num`/`kg`/`shortDate` und `de.ts` (P-14).
- Ein Gerät gilt für eine Übung, wenn sein Typ zum Gerät der Übung passt; die Anzahl gleichzeitig (z. B. 2 Kettlebells) kommt aus dem Steckbrief (Doku 14).

## Abweichungen (Code ≠ Spezifikation, offen)

Keine bekannten (behoben: Geräte-Zähler und „bis“ in der Vorschau standen im Code, der Hinweis nannte Wochenziele als „kommt noch“, obwohl es sie im Kalender gibt; B-036).

## Offen (bekannt, noch nicht gebaut)

- Einstellungen: Timer-Standards (z. B. Vorbereitung vor Zeit-Übungen, heute fest 3 s), Klänge, Ansagen an/aus (E-113, Stufe 2), hell/dunkel wählen, Startansicht Kalender (E-095), Sync (M3.3).
