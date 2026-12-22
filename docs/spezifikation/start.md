# Tab Start und Briefing

Quelle: E-096 (Mittelknopf „Start“), E-103/E-138 (Briefing), E-141 (Workout-Liste), E-142 (Plan starten).

## Tab Start – `#/start`

Tab-Seite mit Leiste. Aufbau:

1. Titel „Start“ (ohne Untertitel: Antippen öffnet das Briefing, das erklärt sich selbst, E-167).
2. Weiter-Karte „Workout läuft noch“ wie auf [Heute](heute.md).
3. **Workout-Liste** – dieselbe Liste wie Bibliothek › Workouts, mit einem Unterschied: **Entwürfe fehlen hier**, weil sie nicht startbar sind.

### Workout-Liste (geteilt mit Bibliothek › Workouts)

- **Bestand:** eigene Workouts (Datenbank) + Beispiele + Startbestand (KB-Komplexe, The Girls, Heroes; fest in der App, E-118).
- **Suche:** jedes Suchwort muss im Namen, einem Modultitel oder einem Übungsnamen vorkommen („fran thruster“); Groß/Klein, Leer- und Satzzeichen egal („pullup“ findet „Pull-up“, `norm`). Die Beschreibung wird nicht durchsucht.
- **Ort-Chip** (E-151) als erster Chip, nur wenn es Orte gibt: aus „Ort ▾“, an „Home Gym ▾“ (Akzent). Antippen → Blatt: „Alle Orte“ (Filter aus, Standard) und je Ort eine Zeile mit „12 Equipment“. Die Wahl bleibt gespeichert, bis sie geändert wird. Machbare Workouts (Regel in [profil.md](profil.md#regeln)) stehen wie gewohnt oben; darunter folgt der Abschnitt **„Hier nicht machbar · n“** mit den übrigen, ausgegraut (Text gedimmt, weiter antippbar), je Zeile statt der Muster je Grund eine Zeile wie im Briefing: „Am Ort fehlt: Barbell · 2 × Kettlebell“, „Nur eins gleichzeitig: Rower · Airbike“ (E-063, E-166). Ein Entwurf ohne Übungen gilt als machbar.
- **Herkunft-Chips** (Eigene, Beispiele, KB-Komplexe, The Girls, Heroes) nur, wenn es mehr als eine Herkunft gibt; ein Chip auf einmal, nochmal tippen hebt auf.
- **Tag-Chips** „Body Focus ▾“ und „Equipment ▾“ (E-169) nach dem Ort-Chip, wie bei den [Übungen](bibliothek.md#übungen): mehrere wählbar; für **jeden** gewählten Tag muss das Workout mindestens eine Übung haben (Upper + Core = eine Upper- und eine Core-Übung).
- **Muster-Chips** (alle neun Familien): mehrere wählbar, ein Workout muss **alle** gewählten Muster enthalten.
- Zähler „N von M Workouts“, nur mit Filter (E-174); mit Ort-Chip zählt N nur die machbaren, dahinter „· machbar in Home Gym“.
- Ohne Filter: Abschnitte je Herkunft mit Überschrift. Mit Filter: eine Liste. Nichts gefunden: „Kein Workout passt …“ mit „Filter zurücksetzen“ (setzt auch den Ort-Chip auf „Alle Orte“).
- **Zeile:** Name (ohne Name „Ohne Namen“), rechts „Entwurf“ oder „3× · vor 2 Tagen“ (wie oft, wann zuletzt); darunter bis zu drei Muster · Formate („AMRAP 20 + For Time“) · geschätzte Dauer („≈ 24 min“, bricht nie um, P-12).
- **Antippen:** Entwurf → Editor; sonst → Briefing.
- Fehler beim Speichern in den Verlauf erscheinen oben auf jeder Seite als Meldung, bis man sie mit × schließt (P-19).

## Briefing – `#/start/<id>`

Vollbild-Unterseite ohne Leiste, Aktionen unten. `<id>` ist ein eigenes Workout, ein Plan (dann gilt die Kopie im Plan, E-061) oder ein Beispiel/Startbestand.

Aufbau:

1. Zurück (zur vorigen Seite, sonst Start).
2. Name; darunter **Ort-Chip** mit dem Ort des Workouts bzw. „kein Ort“ (E-154). Antippen → Blatt „Ort für diesen Start“ („Kein Ort“ und je Ort eine Zeile): gilt **nur für diesen Start**, das Workout behält seinen Ort; Last, Runden und Bereitlegen rechnen sofort neu. Fehlt am gewählten Ort Equipment oder reicht die Anzahl gleichzeitig nicht, steht unter dem Chip „Am Ort fehlt: Barbell · 2 × Kettlebell“; verletzt das Workout eine Bedingung, „Nur eins gleichzeitig: Rower · Airbike“ (Hinweis in Bronze, Starten bleibt möglich, E-166). Daneben „≈ Dauer · bis zu vier Muster“.
3. **Ablauf** wie am Whiteboard: je Modul Kopfzeile „Rolle · Titel/Timer · Schema“, je Übung „Dosis Name · Last · je Seite · je Runde“; zwischen Modulen „dann Pause 1:00“ / „dann Countdown 0:10“ (bei „direkt“ nichts). Modul ohne Übungen: „nur Timer, ohne Übungen“ (nicht bei Pause-Modulen).
   Lasten im Briefing: mit dem Ort gerundet, vom Ziel aus und gekennzeichnet wie im Editor („24 kg ↓25“, E-162); bei Körpergewichtsübungen mit Last aus einem Bereich rechnet das Briefing den Zusatz aus dem aktuellen Körpergewicht im Profil neu, von Hand eingetragener Zusatz bleibt fest (E-158, E-176, siehe Bibliothek „Gesamtlast im Eintrag“).
4. **So läuft es gut:** Beschreibung des Workouts (falls vorhanden), je Modul „Hauptteil ≈ 9 min“ (AMRAP zusätzlich „≈ 4 Runden“), Hinweis „Geschätzt aus deinem Tempo je Übung und Gewicht.“ (Tempo je Messart und Bereich aus dem Steckbrief, E-159; ohne Übung oder Wert der Vorschlag der Messart)
5. **Bereitlegen** (nur wenn etwas nötig ist): Geräte mit Gewichten zum Abhaken mit grünem Haken (E-179; mit Ort: das Equipment, das die Übung dort automatisch nutzt, E-154, E-168; jedes Teil einmal mit den Übungen, die es brauchen; Zusatz und weiteres Equipment sind eigene Punkte und nur das Teil, das wiegt, nennt kg: „Pull-up Bar“, „Weight Vest 9 kg · Run, Pull-up, Push-up“, „Dumbbell 2 × 15 kg“, „Plyo Box“, Bänder mit ihren Namen; ohne Ort heißt der Zusatz nach seiner Art, E-156, E-174), Zähler „2 von 6“. Abhaken gilt nur, solange das Briefing offen ist.
6. **Verlauf** (ganz unten, sobald es gemacht wurde): „3× gemacht, zuletzt gestern“ und die letzten Male, siehe [verlauf.md](verlauf.md) (E-174, E-180).
7. Aktionsleiste: links **„Anpassen“** bzw. bei Plänen **„Umplanen“**, rechts **„Starten“**.

| Taste | Wirkung |
|---|---|
| Anpassen (eigenes Workout) | öffnet den Editor; kam man aus dem Editor, geht es dorthin zurück statt einen zweiten Editor zu stapeln |
| Anpassen (Beispiel/Startbestand) | legt eine Kopie „Name (Kopie)“ an und **ersetzt** das Briefing durch deren Editor (Zurück führt nicht ins Original-Briefing, B-023) |
| Umplanen (Plan) | öffnet Planen der Woche des Plans |
| Starten | unvollständiges eigenes Workout → Editor (zeigt, was fehlt); sonst Timer mit dem Ort aus dem Chip (Lasten, Danach-Angebote); bei einem Plan mit dessen Kennung (danach zählt der Plan als gemacht). Das Briefing verschwindet dabei aus der Geschichte: nach dem Workout steht man auf der Seite davor (E-148, B-022) |

Regeln:

- Dauer und Muster rechnen mit den Übungen der Bibliothek, auch bei Beispielen, die ihre Übungen nur beim Namen kennen (Verknüpfen über den Namen).
- Die Dauer ist eine Schätzung (For Time mit 40 % Pausenanteil, E-099).
- Existiert `<id>` nicht (mehr): „Dieses Workout gibt es nicht mehr.“

## Offen

- [F-112] Ein geplantes Workout lässt sich heute nur umplanen, nicht für diesen einen Tag anpassen. E-061 sieht genau das vor („Kopie, Rückfrage vor Übernahme in die Vorlage“). Gehört das ins MVP?

## Abweichungen (Code ≠ Spezifikation, offen)

Keine bekannten.
