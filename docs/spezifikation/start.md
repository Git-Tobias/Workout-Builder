# Tab Start und Briefing

Quelle: E-096 (Mittelknopf „Start“), E-103/E-138 (Briefing), E-141 (Workout-Liste), E-142 (Plan starten), E-228 (langes Drücken), E-237 (Umplanen).

## Tab Start – `#/start`

Tab-Seite mit Leiste. Aufbau:

1. Titel „Start“ (ohne Untertitel: Antippen öffnet das Briefing, das erklärt sich selbst, E-167), rechts die runde Taste **+** „Neues Workout“, dieselbe wie in der [Bibliothek](bibliothek.md#tab-seite) (E-193): legt einen leeren Entwurf an und öffnet den Editor; Zurück führt wieder auf Start.
2. Weiter-Karte „Workout läuft noch“ bzw. „Noch nicht gespeichert“ wie auf [Heute](heute.md).
3. **Workout-Liste** – dieselbe Liste wie Bibliothek › Workouts, auch mit **Entwürfen** (Abzeichen „Entwurf“, Antippen öffnet den Editor): Was man hier anlegt und halb fertig verlässt, findet man hier wieder (E-193).

### Workout-Liste (geteilt mit Bibliothek › Workouts)

- **Bestand:** eigene Workouts (Datenbank) + Beispiele + Startbestand (KB-Komplexe, The Girls, Heroes; fest in der App, E-118).
- **Suche:** jedes Suchwort muss im Namen, einem Modultitel oder einem Übungsnamen vorkommen („fran thruster“); Groß/Klein, Leer- und Satzzeichen egal („pullup“ findet „Pull-up“, `norm`). Die Beschreibung wird nicht durchsucht.
- **Ort-Chip** (E-151) als erster Chip, nur wenn es Orte gibt: aus „Ort ▾“, an „Home Gym ▾“ (Akzent). Antippen → Blatt: „Alle Orte“ (Filter aus, Standard) und je Ort eine Zeile mit „12 Equipment“. Die Wahl bleibt gespeichert, bis sie geändert wird. Machbare Workouts (Regel in [profil.md](profil.md#regeln)) stehen wie gewohnt oben; darunter folgt der Abschnitt **„Hier nicht machbar · n“** mit den übrigen, ausgegraut (Text gedimmt, weiter antippbar), je Zeile statt der Muster je Grund eine Zeile wie im Briefing: „Am Ort fehlt: Barbell · 2 × Kettlebell“, „Nur eins gleichzeitig: Rower · Airbike“ (E-063, E-166). Ein Entwurf ohne Übungen gilt als machbar.
- **Herkunft-Chips** (Eigene, Beispiele, KB-Komplexe, The Girls, Heroes) nur, wenn es mehr als eine Herkunft gibt; ein Chip auf einmal, nochmal tippen hebt auf.
- **Tag-Chips** „Body Focus ▾“ und „Equipment ▾“ (E-169) nach dem Ort-Chip, wie bei den [Übungen](bibliothek.md#übungen): mehrere wählbar; für **jeden** gewählten Tag muss das Workout mindestens eine Übung haben (Upper + Core = eine Upper- und eine Core-Übung). Beim Body Focus zählt nur der **Hauptfokus** jeder Übung, sonst fände „Core“ jedes Workout mit KB Swings (E-193). Upper + Lower findet auch Workouts mit einer Full-Übung (Karen: nur Wall Balls), mit Core dazu ebenso, wie bei den Übungen (E-195). Der Chip zeigt die Wahl mit „+“ („Upper + Core“).
- **Chips Bewegungsmuster** (alle neun Familien, je Symbol und Name, E-191): mehrere wählbar, ein Workout muss **alle** gewählten Muster enthalten. Es zählen alle Muster einer Übung (E-204); „Core“ findet keine Workouts, in denen nur KB Swings vorkommen, denn die sind Hinge.
- Zähler „N von M Workouts“, nur mit Filter (E-174); mit Ort-Chip zählt N nur die machbaren, dahinter „· machbar in Home Gym“.
- Ohne Filter: Abschnitte je Herkunft mit Überschrift. Mit Filter: eine Liste. Nichts gefunden: „Kein Workout passt …“ mit „Filter zurücksetzen“ (setzt auch den Ort-Chip auf „Alle Orte“).
- **Zeile:** Name (ohne Name „Ohne Namen“), rechts „Entwurf“ oder „3× · vor 2 Tagen“ (wie oft, wann zuletzt; ab einem Monat „am 24. Okt“, in einem anderen Jahr „am 27. Dez 2025“, B-185); darunter bis zu drei Muster · Formate („AMRAP 20 + For Time“) · geschätzte Dauer („≈ 24 min“, bricht nie um, P-12).
- **Antippen:** Entwurf → Editor; sonst → Briefing.
- **Lange drücken** (E-228; halbe Sekunde, am PC Rechtsklick): Blatt mit dem Namen des Workouts, um etwas zu tun, ohne es zu öffnen. Nur eine Abkürzung, alles geht auch auf dem normalen Weg. Sie gibt es auf Start und in der Bibliothek, nicht in Blättern, in denen man ein Workout auswählt. Test: `tests/e2e/hold.spec.ts`.
  - **Einplanen:** die Wochenliste wie beim [Umplanen](kalender.md#umplanen-e-237) (E-238): je Tag, was dort schon liegt, die Belastung und „Hierhin“, mit Pfeilen für spätere Wochen; sie beginnt mit der aktuellen Woche. Ein Tipp legt eine Kopie auf den Tag und schließt das Blatt; unten steht „Für Sa 26. Dez geplant“ mit [Rückgängig](README.md#rückgängig-e-225). Fehlt bei Entwürfen, denn die lassen sich nicht planen.
  - **Anpassen:** wie im Briefing (eigenes → Editor, sonst Kopie → deren Editor).
  - **Workout löschen:** nur bei eigenen, mit derselben Rückfrage wie im Editor.
  - Wer den Finger bewegt, scrollt; dann öffnet sich nichts. Loslassen tippt nichts an. Zurück schließt das Blatt (E-190).

## Briefing – `#/start/<id>`

Vollbild-Unterseite ohne Leiste, Aktionen unten. `<id>` ist ein eigenes Workout, ein Plan (dann gilt die Kopie im Plan, E-061) oder ein Beispiel/Startbestand.

Aufbau:

1. Zurück (zur vorigen Seite, sonst Start).
2. Bei einem Plan über dem Namen, für welchen Tag er gilt: „Geplant für Do 24. Dez“, am selben Tag „Geplant für heute, Do 24. Dez“, egal von welcher Seite man kommt (E-237). Dann der Name; weicht der Plan vom Original ab, darunter „weicht vom Original ab“ (E-183); dann **Ort-Chip** mit dem Ort des Workouts bzw. „kein Ort“ (E-154). Antippen → Blatt „Ort für diesen Start“ („Kein Ort“ und je Ort eine Zeile): gilt **nur für diesen Start**, das Workout behält seinen Ort; Last, Runden und Bereitlegen rechnen sofort neu. Fehlt am gewählten Ort Equipment oder reicht die Anzahl gleichzeitig nicht, steht unter dem Chip „Am Ort fehlt: Barbell · 2 × Kettlebell“; verletzt das Workout eine Bedingung, „Nur eins gleichzeitig: Rower · Airbike“ (Hinweis in Bronze, Starten bleibt möglich, E-166). Daneben „≈ Dauer · bis zu vier Muster“.
3. **Ablauf** wie am Whiteboard: je Modul Kopfzeile „Rolle · Titel/Timer · Schema“ (For Time ohne Schema: „· 3 Runden“, B-117; bei einer Pause nur „Pause 2:00“), je Übung „Dosis Name · Last · Ziel · je Seite · je Runde“ (Ziel nur, wenn im Editor gewählt: Ziel-Tempo oder Ziel-RPE wie im Timer, E-211; wechselt die Seite mit der Runde, „Seite je Runde“ statt „je Seite“, B-187); zwischen Modulen „dann Pause 1:00“ / „dann Countdown 0:10“ (bei „direkt“ nichts). Unter den Übungen „Zwischen den Runden: Pause 1:00“, wenn eingestellt (E-186). Modul ohne Übungen: „nur Timer, ohne Übungen“ (nicht bei Pause-Modulen).
   Lasten im Briefing: mit dem Ort gerundet, vom Ziel aus und gekennzeichnet wie im Editor („24 kg ↓25“, E-162); Lasten aus einem Bereich, Name und Equipment kommen immer aus dem heutigen Steckbrief (E-189); bei Körpergewichtsübungen mit Last aus einem Bereich rechnet das Briefing den Zusatz aus dem aktuellen Körpergewicht im Profil neu, von Hand eingetragener Zusatz bleibt fest (E-158, E-176, siehe Bibliothek „Gesamtlast im Eintrag“).
4. **So läuft es gut:** Beschreibung des Workouts (falls vorhanden), je Modul „Hauptteil ≈ 9 min“; steht die Dauer fest (AMRAP, EMOM, Intervalle), ohne „≈“ wie im Editor: „Hauptteil 12 min“ (B-188), beim AMRAP dazu „≈ 4 Runden“. Ist etwas geschätzt, der Hinweis „Geschätzt aus deinem Tempo je Übung und Gewicht.“ (Tempo je Messart und Bereich aus dem Steckbrief, E-159; ohne Übung oder Wert der Vorschlag der Messart)
5. **Bereitlegen** (nur wenn etwas nötig ist): Geräte mit Gewichten zum Abhaken mit grünem Haken (E-179; mit Ort: das Equipment, das die Übung dort automatisch nutzt, E-154, E-168; jedes Teil einmal mit den Übungen, die es brauchen; Zusatz und weiteres Equipment sind eigene Punkte und nur das Teil, das wiegt, nennt kg: „Pull-up Bar“, „Weight Vest 9 kg · Run, Pull-up, Push-up“, „Dumbbell 2 × 15 kg“, „Plyo Box“, was in der größeren Zahl schon enthalten ist, fehlt: für 24 kg und 2 × 24 kg liegt „Kettlebell 2 × 24 kg“ bereit (B-189), Bänder mit ihren Namen; ohne Ort heißt der Zusatz nach seiner Art, E-156, E-174), Zähler „2 von 6“. Abhaken gilt nur, solange das Briefing offen ist.
6. **Verlauf** (ganz unten, sobald es gemacht wurde): „3× gemacht, zuletzt gestern“ und die letzten Male, siehe [verlauf.md](verlauf.md) (E-174, E-180).
7. Aktionsleiste: links **„Anpassen“**, rechts **„Starten“**. Bei Plänen steht oben rechts **„Umplanen“**.

| Taste | Wirkung |
|---|---|
| Anpassen (eigenes Workout) | öffnet den Editor; Zurück führt wieder ins Briefing (E-190) |
| Anpassen (Beispiel/Startbestand) | legt eine Kopie „Name (Kopie)“ an und öffnet deren Editor. Zurück führt wieder ins Briefing des Originals (E-190); eine unveränderte Kopie verschwindet dabei (P-20). „Speichern“ führt auf die Seite vor dem Briefing, z. B. in die Liste, in der die Kopie jetzt steht (B-023) |
| Anpassen (Plan) | öffnet den Editor nur für diesen Tag, siehe [unten](#geplantes-workout-anpassen-startidanpassen-e-183) |
| Umplanen (Plan) | öffnet über dem Briefing das [Blatt „Umplanen“](kalender.md#umplanen-e-237): Ein Tipp auf einen Tag legt das Workout dorthin, das Briefing bleibt offen und zeigt oben den neuen Tag. „Aus dem Plan nehmen“ führt auf die Seite vor dem Briefing |
| Starten | unvollständiges eigenes oder geplantes Workout → sein Editor, dort steht sofort die rote Box mit dem, was fehlt (B-102); sonst Timer mit dem Ort aus dem Chip (Lasten, Danach-Angebote); bei einem Plan mit dessen Kennung (danach zählt der Plan als gemacht). Wartet auf der Weiter-Karte noch ein Workout, kommt erst die Rückfrage „Ergebnis verwerfen?“ („„Fran“ ist noch nicht gespeichert. Nach dem Verwerfen startet das neue Workout.“) mit **Verwerfen** und Abbrechen (E-206). Nach dem Workout steht man auf der Seite vor Briefing und Editor (E-148, B-022) |

Regeln:

- Dauer und Muster rechnen mit den Übungen der Bibliothek, auch bei Beispielen, die ihre Übungen nur beim Namen kennen (Verknüpfen über den Namen).
- Die Dauer ist eine Schätzung (For Time mit 40 % Pausenanteil, E-099). Laufen, Rudern, Rad und SkiErg (nach dem Equipment der Übung) zählen ohne Pausenanteil: 5.000 m Row dauern so lange, wie das Tempo sagt (E-243, B-186).
- Angaben brechen nur am Punkt um, nie zwischen Zahl und Einheit („2 × 20 kg“) oder im Schema (P-12, B-190).
- Existiert `<id>` nicht (mehr): „Dieses Workout gibt es nicht mehr.“

## Geplantes Workout anpassen (`#/start/<id>/anpassen`, E-183)

Derselbe Editor wie in der [Bibliothek](bibliothek.md), aber für die Kopie im Plan (E-061). Beispiel: „Engine und Beine“ am Donnerstag nur 8 statt 12 Minuten. Das Original in der Bibliothek und andere geplante Tage bleiben, wie sie sind.

- Kopf: Titel „Für Do 24. Dez“ statt „Workout bauen“. Neben dem Ort-Chip steht „2 Module · wie das Original“ bzw. „· weicht vom Original ab“; gibt es das Original nicht mehr, nur „2 Module“.
- Jede Änderung wird sofort am Plan gesichert. **Speichern** und Zurück führen zurück ins Briefing des Plans. **Starten** öffnet das Briefing, Zurück führt von dort wieder in den Editor (E-190); nur, wenn nichts fehlt (rote Box wie im Editor).
- „Diese Woche“ in der Bilanz rechnet mit der Woche des Plans („Woche 52“) und ohne diesen Plan selbst, sonst wäre alles, was er abdeckt, schon erledigt.
- **„Ins Original übernehmen“** (statt „Workout löschen“; nur bei eigenen Workouts und nur, wenn der Plan abweicht): Rückfrage „„Engine und Beine“ in der Bibliothek wird durch diese Fassung ersetzt. Andere geplante Tage und der Verlauf bleiben.“, Bestätigen mit „Übernehmen“. Danach steht dort „wie das Original“. Fehlt noch etwas, erscheint stattdessen die rote Box.
- Aus dem Plan nehmen oder verschieben: „Umplanen“ im Briefing.
- Im Verlauf steht, was wirklich gemacht wurde. Als „Bestes“ zählt es nur gegen vergleichbare Male ([verlauf.md](verlauf.md)).
- Plan gibt es nicht (mehr): „Dieses Workout gibt es nicht mehr.“

## Offen

- Ein geplantes Beispiel oder ein Klassiker (Cindy) lässt sich für den Tag anpassen, aber nicht in ein eigenes Workout übernehmen; dafür in der Bibliothek „Anpassen“ antippen (legt eine Kopie an).

## Abweichungen (Code ≠ Spezifikation, offen)

Keine bekannten.
