# Tab Kalender

Adressen `#/kalender[/<tag>]` (Woche), `#/kalender/<tag>/monat`, `#/kalender/<tag>/planen`, `#/kalender/<tag>/ziele`. Quelle: E-083, E-088, E-095, E-096, E-119, E-142..E-144, Entwürfe KW-Woche, KW-Monat, KW-Planen, W-Ziele.

Gemeinsam: Woche = ISO-Woche Montag bis Sonntag. „Heute“ kommt aus `currentDay` (P-17). Ein Tag gilt als **gemacht**, wenn dort eine Durchführung im Verlauf steht, als **geplant**, wenn ein noch offener Plan dort liegt. Ein gestarteter und gespeicherter Plan zählt nur noch als gemacht (P-16).

**Startansicht** (E-095, E-199): Der Tab Kalender in der Leiste öffnet die Ansicht aus Profil › App › „Kalender öffnet mit“: Woche (Standard), Monat oder Planen, immer für heute. Test: `tests/e2e/settings.spec.ts`.

## Woche (`#/kalender[/<tag>]`, Tab-Seite)

Der gewählte Tag steht in der Adresse (Zurück und Neuladen behalten ihn); ohne Tag gilt heute.

1. Titel **„Woche 51“**, darunter „14.–20. Dez“ und, wenn nicht die aktuelle Woche, Link **„Diese Woche“**. Mit Wochenzielen eine zweite Zeile: ATP-Name · „2/4 Einheiten“ (gemacht/Soll, E-193). Rechts Pfeile vorige/nächste Woche (gleicher Wochentag).
2. Umschalter **Woche | Monat | Verlauf** (E-180), auf allen drei Seiten gleich. Jeder Wechsel ist ein Schritt für Zurück (E-190).
3. **Tagesleiste:** sieben Tasten (Wochentag, Datum, Punkt: gefüllt = gemacht, Ring = geplant); heute hervorgehoben, gewählter Tag gedrückt. Antippen wählt den Tag (ersetzt die Adresse, keine neue Seite).
4. **Karte des Tages:** Kopf „Do 17. Dez · heute“, rechts Link **„Planen“**; je Workout eine Zeile (Name; gemacht: „Brutto 24:10 · Muster“, geplant: Muster) mit grünem Haken bzw. ▶. Leer: „Nichts geplant.“
   **Außerdem in dieser Woche:** Karte mit den Workouts der übrigen Tage (Wochentag, Tag, Name, Muster, ✓ bzw. ▶), damit man in jeder Woche alles Gemachte und Geplante auf einen Blick sieht (E-180). Fehlt, wenn es nichts gibt.
5. **Raster „Bewegungsmuster“:** je Musterfamilie eine Zeile mit Punkt je Tag, Spalte „Woche“ (gemacht bzw. „gemacht/Soll“, mit ✓ wenn erreicht, dahinter „+geplant“), Spalte „zuletzt“ („heute“, „gestern“, „vor 5 T“, sonst „–“). Mit Wdh-Ziel unter dem Namen „120/200 Wdh“ (kräftig, wenn erreicht). Kopf rechts Link **„Ziele“**, ohne Ziele **„Ziele eintragen“** (E-174). Legende gemacht/geplant. Kein Wert ragt in die Nachbarspalte, auch nicht „2/1 ✓ +3“ (B-095).

| Element | Wirkung |
|---|---|
| Zeile geplant | Briefing des Plans (`#/start/<planId>`); nach dem Workout zurück hierher (E-148) |
| Zeile gemacht | Ergebnis-Seite ([verlauf.md](verlauf.md), E-180) |
| Monat | Monat dieses Tages |
| Planen | Planen dieser Woche |
| Ziele / Ziele eintragen | Wochenziele dieser Woche |

## Monat (`#/kalender/<tag>/monat`, Tab-Seite)

1. Titel Monatsname („Dezember“), darunter „2026 · 6 gemacht · 2 geplant“, Pfeile voriger/nächster Monat (springt auf den 1.).
2. Umschalter Woche | Monat | Verlauf. Zurück zur Woche: im aktuellen Monat auf heute, sonst auf den gewählten Tag.
3. **Raster:** je Woche eine Taste: „KW 51“ mit „3 +1“ (gemacht +geplant), sieben Zellen mit Datum und Balken (gemacht/geplant); Tage außerhalb des Monats blass; aktuelle Woche hervorgehoben. Antippen öffnet die Woche (in der aktuellen Woche auf heute, sonst auf dem ersten Tag mit einem Workout, ohne eines auf Montag, E-180).
4. **Bewegungsmuster im Dezember:** je Familie Symbol, Name und ein Balken mit Anzahl gemachter Einheiten. Leer: Hinweis.

## Verlauf (`#/kalender/<tag>/verlauf`, Tab-Seite)

Siehe [verlauf.md](verlauf.md).

## Planen (`#/kalender/<tag>/planen`, Vollbild ohne Leiste)

Kopfzeile Zurück · **„Fertig“** (beide zurück auf die Seite davor, meist die Woche). Ist Planen die Startansicht und über den Tab geöffnet, führt „Fertig“ in die Woche, Zurück auf die Seite davor (E-190, E-199). Titel „Woche 51 planen“ mit Hinweis „Geplant wird eine Kopie, das Original bleibt.“

Je Tag eine Karte: „Do 17.“; Chips der Workouts (gemacht: „Name ✓“ mit grünem ✓, nicht antippbar; geplant: antippbar), rechts **+**.

| Element | Wirkung |
|---|---|
| + | Blatt „Workout für Do 17. Dez“: Umschalter **Passt in die Woche \| Alle Workouts**. Passt in die Woche = gespeicherte eigene Workouts und Katalog, die offene Muster der Woche abdecken (offene Muster als Zeile darüber, Treffer hervorgehoben); ohne offene Muster ein Hinweis. Alle Workouts = die Workout-Liste mit Suche. Antippen legt eine **Kopie** samt Ort auf den Tag (E-061, B-101) und schließt das Blatt |
| Chip geplant | Blatt „Name verschieben“: je Wochentag eine Taste (eigener Tag gesperrt) und **„Name aus dem Plan nehmen“** |

Entwürfe lassen sich nicht planen (nur gespeicherte Workouts). Das Blatt öffnet mit „Passt in die Woche“, wenn es Vorschläge gibt, sonst mit „Alle Workouts“, auch wenn die Bibliothek beim Antippen noch lädt (B-084).

## Wochenziele (`#/kalender/<tag>/ziele`, Vollbild ohne Leiste)

Kopfzeile Zurück (verwirft) · **„Speichern“** (speichert, zurück). Titel „Woche 51“, Zeitraum, rechts **„Vorwoche kopieren“** (gesperrt ohne Vorwoche; übernimmt alles in den Entwurf).

Felder: ATP-Name (≤ 60, z. B. „Base 2 · W3 · Build“), Einheiten 0–21, Minuten 0–1500 (Schritt 5), je mit „Vorwoche 4“ daneben, wenn die Vorwoche einen Wert hat; Karte **Bewegungsmuster**: je Musterfamilie (mit Symbol) Einheiten 0–14 und optional ein Wdh-Ziel (ganze Zahl 1–5000, leer = keins). 0 Einheiten ohne Wdh-Ziel = kein Ziel für das Muster. Ein ungültiges Wdh-Ziel zeigt darunter „Ganze Zahl von 1 bis 5000 …“, und „Speichern“ wartet, bis es stimmt (B-034, Endtest E-144).

Gespeichert wird erst mit „Speichern“; bis die Datenbank geantwortet hat, steht „wird geladen“ (sonst würde ein leerer Entwurf gespeicherte Ziele überdecken).

## Regeln

- **Was zählt** (E-202): eine Übung für ihr Hauptmuster und für Nebenmuster mit Faktor 1 (Thruster = Squat und Push), kleinere Faktoren nicht (KB Swing = nur Hinge). Eine Einheit ist ein Workout mit mindestens einer solchen Übung. Push H und Push V sind ein Push, Pull ebenso.
- **Gemachtes zählt nach dem Ergebnis** (B-131): AMRAP mit den eingetragenen Runden und den Wdh der angefangenen Runde (in der Reihenfolge der Übungen); For Time, EMOM und Intervalle ganz, nach Cap oder vorzeitigem Ende nur die abgeschlossenen Runden, auch nach übersprungener Pause; ein EMOM-Fenster mit „Runde fertig“ ist abgeschlossen (B-133). Module, die nicht mehr dran waren, zählen nicht. „Max“ bleibt geschätzt. Test: `pattern-count.test.ts`.
- Gemacht und geplant nie in einer Zahl (P-16); „+geplant“ steht immer getrennt.
- Grün ist nur der Haken an einem erledigten Workout. Tagesleiste, Monat, Muster und Ziele bleiben Blau und Schwarz; „Ziel erreicht“ zeigt ein ✓ in Schriftfarbe (E-179).
- Alle Zahlen über `num()` (P-14), auch Tageszahlen und Raster-Zähler.

## Offen (bekannt, noch nicht gebaut)

- **Ziehen am PC** beim Planen (E-095).
- **Auslassen:** ein vergangener, nicht gemachter Plan bleibt „geplant“. [Annahme] Vergangene offene Pläne als „ausgelassen“ zeigen und nicht mehr als geplant zählen.
- **Minuten Ist/Soll:** Minuten werden als Ziel gespeichert, aber noch nirgends mit dem Ist verglichen.
