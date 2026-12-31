# Tab Start und Briefing

Quelle: E-096 (Mittelknopf „Start“), E-103/E-138 (Briefing), E-141 (Workout-Liste), E-142 (Plan starten), E-228 (langes Drücken), E-237 (Umplanen), E-244 (Filter), E-273 und E-274 (Sammlungen), E-286 (Pausieren).

## Tab Start – `#/start`

Tab-Seite mit Leiste. Aufbau:

1. Titel „Start“ (ohne Untertitel: Antippen öffnet das Briefing, das erklärt sich selbst, E-167), rechts die runde Taste **+** „Neues Workout“, dieselbe wie in der [Bibliothek](bibliothek.md#tab-seite) (E-193): legt einen leeren Entwurf an und öffnet den Editor; Zurück führt wieder auf Start.
2. Weiter-Karte „Workout läuft noch“ bzw. „Noch nicht gespeichert“ wie auf [Heute](heute.md).
3. **Workout-Liste** – dieselbe Liste wie Bibliothek › Workouts, auch mit **Entwürfen** (Abzeichen „Entwurf“, Antippen öffnet den Editor): Was man hier anlegt und halb fertig verlässt, findet man hier wieder (E-193).

### Workout-Liste (geteilt mit Bibliothek › Workouts)

- **Bestand:** eigene Workouts (Datenbank) + Beispiele + Startbestand (KB-Komplexe, The Girls, Heroes; fest in der App, E-118). Im Profil ausgeblendete Sammlungen fehlen ([unten](#sammlungen-e-273-e-274)).
- **Suche und Filter** stehen in [bibliothek.md](bibliothek.md#suche-und-filter-e-244), für beide Listen gleich. Die Suche geht über Name, Modultitel und Übungen mit ihren weiteren Namen („fran thruster“, „hspu“). Die Beschreibung wird nicht durchsucht.
- **Bewegungsmuster:** Das Workout muss **alle** gewählten enthalten. Es zählen alle Muster einer Übung (E-204); „Core“ findet keine Workouts, in denen nur KB Swings vorkommen, denn die sind Hinge. Push und Pull lassen sich auf [horizontal oder vertikal](bibliothek.md#richtung-bei-push-und-pull-e-283) eingrenzen.
- **Warm-up und Cool-down beschreiben das Workout nicht** (E-277): Bewegungsmuster, Body Focus, Kategorie und Timer sehen nur die übrigen Module; mit Rudern zum Aufwärmen wird ein Workout nicht „Hybrid“. Ort, Equipment, Dauer und Suche zählen alles, denn das braucht man auch dafür.
- **Gruppen im Blatt „Filter“**, in dieser Reihenfolge (E-244):

| Gruppe | Zur Wahl | Regel |
|---|---|---|
| **Sortieren** | Lange nicht gemacht · Beste zuerst, eine | ordnet nur um und blendet nichts aus (FA-97, E-258), siehe unten |
| **Ort** | die eigenen Orte, einer | gespeichert, bis man ihn ändert; siehe unten |
| **Equipment** | No Equipment · Kettlebell · Dumbbell · Barbell · Ball · Odd Object · Erg | für **jedes** gewählte gibt es im Workout eine Übung. **No Equipment**: keine einzige Übung braucht etwas, auch kein Zusatzgewicht; Laufen zählt dazu. Es steht allein und wählt anderes ab. „Bodyweight“ steht bei den Kategorien, weil es hier das ganze Workout meint |
| **Dauer bis … min** | 10 · 15 · 20 · 30 · 45 · 60, eine | geschätzte Dauer, gerechnet mit den Minuten, die in der Zeile stehen: „≈ 20 min“ passt in 20 (B-192). Ein leerer Entwurf hat noch keine Dauer |
| **Kategorie** | Hybrid · Ausdauer · Power · Strength · Bodyweight, eine | gilt immer für das ganze Workout, siehe unten |
| **Sammlung** | Eigene · Beispiele · KB-Komplexe · The Girls · Heroes, dahinter die [eigenen Sammlungen](#sammlungen-e-273-e-274) nach Name | eine der gewählten reicht: The Girls + Heroes zeigt alle Benchmarks, Heroes + „Urlaub“ beides zusammen. Neben der Überschrift steht **„Bearbeiten“** (Vorleser: „Eigene Sammlungen bearbeiten“), nicht in Blättern, in denen man nur auswählt |
| **Timer** | For Time · AMRAP · EMOM · Intervalle, einer | kommt in mindestens einem Modul vor. EMOM meint jedes feste Intervall („Alle 3:00“), „AMRAP in der Restzeit“ zählt als AMRAP |
| **Body Focus** | Upper · Lower · Full · Core | für **jeden** gewählten gibt es eine Übung (Upper + Core = eine Upper- und eine Core-Übung). Es zählt nur der **Hauptfokus**, sonst fände „Core“ jedes Workout mit KB Swings (E-193). Upper + Lower findet auch Workouts mit einer Full-Übung (Karen: nur Wall Balls), mit Core dazu ebenso (E-195) |

- **Sortieren** (E-258): Beides steht wie ein Filter als Chip über der Liste, die dann eine Liste statt Abschnitte ist, und lässt sich mit Filtern verbinden („Kettlebell, bis 20 min, lange nicht gemacht“). Mit Ort ordnet es beide Teile für sich. Ohne Wahl bleibt die gewohnte Reihenfolge. Gibt es noch kein passendes Workout im Verlauf, ist die Wahl gesperrt.
  - **Lange nicht gemacht:** Das älteste letzte Mal steht oben, nie Gemachtes am Ende.
  - **Beste zuerst:** nach den Sternen der letzten Bewertung; bei gleich vielen Sternen steht oben, was länger her ist. Nicht Bewertetes steht am Ende.
- **Kategorien** folgen aus Übungen, Wdh und Timer, man pflegt sie nicht; ein [Fragezeichen](README.md#fragezeichen-e-269) neben „Kategorie“ erklärt sie (E-319). Wie das Briefing rechnen alle Filter mit dem heutigen Steckbrief und Körpergewicht (P-29, B-196). Ein Workout kann in keiner oder in mehreren stehen. Eine Übung, die es in der Bibliothek nicht gibt, passt nie zu „nur …“. Test: `tests/core/library-filter.test.ts`.
  - **Hybrid:** Laufen oder Ergometer und dazu andere Übungen (Helen, Murph, Jackie).
  - **Ausdauer:** nur Laufen oder Ergometer.
  - **Power:** nur Übungen mit Gewicht oder Zusatzgewicht, eher schwer: höchstens 8 Wdh je Satz (E-317; beim Schema zählt der größte) und nicht im Bereich Light oder Volume, bei Gewicht je Runde in keiner Runde (B-319). DT mit 12 Deadlifts gehört also nicht dazu. Wo es keine Wdh gibt (Max, Meter, Zeit), muss der Bereich Heavy oder Moderate sein.
  - **Strength** (E-318): für Maximalkraft, also schwer und mit Pause. Nur Übungen mit Gewicht oder Zusatzgewicht, höchstens 6 Wdh je Satz (so weit reicht der Bereich Heavy; beim Schema zählt der größte), und jedes Modul mit Übungen gibt Pause: EMOM bzw. „Alle 3:00“, Intervalle mit Pause oder For Time mit Pause zwischen den Runden. AMRAP und For Time ohne Pause gehören nicht dazu, ein eigenes Modul „Pause“ ändert daran nichts. Ist ein Bereich gewählt, muss es Heavy sein, bei Gewicht je Runde in jeder Runde; ohne Wdh (Max, Meter, Zeit) muss er gewählt sein. Was unter Strength steht, steht auch unter Power.
  - **Bodyweight:** nur Übungen ohne eigenes Gewicht, auch mit Stange, Ringen oder Box (Cindy, Angie); nur Laufen ist Ausdauer.
- **Mit Ort** (E-151): Machbare Workouts (Regel in [profil.md](profil.md#regeln)) stehen wie gewohnt oben; darunter folgt der Abschnitt **„Hier nicht machbar · n“** mit den übrigen, ausgegraut (Text gedimmt, weiter antippbar), je Zeile statt der Muster je Grund eine Zeile wie im Briefing: „Am Ort fehlt: Barbell · 2 × Kettlebell“, „Nur eins gleichzeitig: Rower · Airbike“ (E-063, E-166). Ein Entwurf ohne Übungen gilt als machbar. Der Zähler „N von M Workouts“ zählt nur die machbaren.
- Ohne Filter: Abschnitte je fester Sammlung mit Überschrift. Eigene Sammlungen sind keine Abschnitte, sonst stünde dasselbe Workout mehrfach da. Mit Filter: eine Liste.
- **Zeile:** Name (ohne Name „Ohne Namen“), rechts „Entwurf“ oder „3× · vor 2 Tagen“ (wie oft, wann zuletzt; ab einem Monat „am 24. Okt“, in einem anderen Jahr „am 27. Dez 2025“, B-185); darunter [bis zu drei Muster](README.md#muster-eines-workouts-e-327), bei mehr mit „+2“ dahinter (E-327) · Formate („AMRAP 20 + For Time“) · geschätzte Dauer („≈ 24 min“, bricht nie um, P-12).
- **Antippen:** Entwurf → Editor; sonst → Briefing.
- **Lange drücken** (E-228; halbe Sekunde, am PC Rechtsklick): Blatt mit dem Namen des Workouts, um etwas zu tun, ohne es zu öffnen. Nur eine Abkürzung, alles geht auch auf dem normalen Weg. Sie gibt es auf Start und in der Bibliothek, nicht in Blättern, in denen man ein Workout auswählt. Test: `tests/e2e/hold.spec.ts`.
  - **Einplanen:** die Wochenliste wie beim [Umplanen](kalender.md#umplanen-e-237) (E-238): je Tag, was dort schon liegt, die Belastung und „Hierhin“, mit Pfeilen für spätere Wochen; sie beginnt mit der aktuellen Woche. Ein Tipp legt eine Kopie auf den Tag und schließt das Blatt; unten steht „Für Sa 26. Dez geplant“ mit [Rückgängig](README.md#rückgängig-e-225). Fehlt bei Entwürfen, denn die lassen sich nicht planen.
  - **Anpassen:** wie im Briefing (eigenes → Editor, sonst Kopie → deren Editor).
  - **Sammlungen:** öffnet an Stelle des Menüs das [Blatt „Sammlungen“](#sammlungen-e-273-e-274), auch bei Entwürfen; „Fertig“ und Zurück führen in die Liste.
  - **Workout kopieren** und **Workout löschen:** nur bei eigenen, wie im [Editor](bibliothek.md) (E-252). Die Kopie öffnet sich dort gleich; Zurück führt wieder in die Liste.
  - Wer den Finger bewegt, scrollt; dann öffnet sich nichts. Loslassen tippt nichts an. Zurück schließt das Blatt (E-190).

### Sammlungen (E-273, E-274)

Eine Sammlung fasst Workouts unter einem Namen zusammen, die die App nicht selbst als Gruppe erkennt („Urlaub“, „Tests“, „Mit Partner“). Dauer, Equipment, Muster und Kategorie findet der Filter von allein. Test: `tests/e2e/collections.spec.ts`, `tests/core/collection.test.ts`, `tests/adapters/collections.test.ts`.

**Feste Sammlungen:** Jedes Workout hat genau eine: „Eigene“ für selbst angelegte, sonst Beispiele, KB-Komplexe, The Girls oder Heroes. Sie lassen sich weder ändern noch löschen; die mitgelieferten lassen sich im [Profil](profil.md#standardinhalte-e-274) ausblenden.

**Eigene Sammlungen:**
- Jedes Workout kann hinein, auch ein mitgeliefertes und ein Entwurf, und in beliebig viele. Es bleibt dabei ein einziges Workout: Verlauf, Pläne und die feste Sammlung ändern sich nicht. Ein kopiertes Workout beginnt ohne eigene Sammlungen.
- **Name:** 1–40 Zeichen, jeder nur einmal, Groß und Klein egal, auch nicht der einer festen („Diesen Namen gibt es schon.“).
- **Workout gelöscht:** Es verschwindet auch aus seinen Sammlungen. **Sammlung gelöscht:** Die Workouts bleiben. War danach gefiltert, fällt nur dieser Filter weg.

**Blatt „Sammlungen“** eines Workouts, aus dem Menü beim langen Drücken und aus dem Briefing: oben die feste mit Haken und „gehört fest dazu“, blass und nicht abwählbar, darunter jede eigene nach Name mit Haken. Jeder Tipp gilt sofort. **„Neue Sammlung“** → Blatt mit Name; „Übernehmen“ legt sie an, und das Workout ist gleich darin. „Fertig“ schließt.

**Blatt „Eigene Sammlungen“** über „Bearbeiten“ im Blatt „Filter“: je Sammlung eine Zeile mit Name und „3 Workouts“. Antippen → Blatt „Sammlung ändern“ mit dem Namen und **„Sammlung löschen“** (Rückfrage „„Urlaub“ löschen? Die Workouts darin bleiben.“). Darunter „Neue Sammlung“ (hier noch leer) und „Fertig“. Ohne eigene: „Noch keine eigene Sammlung, zum Beispiel „Urlaub“ oder „Tests“.“ Eine leere Sammlung ist im Filter gesperrt wie jede Wahl ohne Treffer.

## Briefing – `#/start/<id>`

Vollbild-Unterseite ohne Leiste, Aktionen unten. `<id>` ist ein eigenes Workout, ein Plan (dann gilt die Kopie im Plan, E-061) oder ein Beispiel/Startbestand.

Aufbau:

1. Zurück (zur vorigen Seite, sonst Start).
2. Bei einem Plan über dem Namen, für welchen Tag er gilt: „Geplant für Do 24. Dez“, am selben Tag „Geplant für heute, Do 24. Dez“, egal von welcher Seite man kommt (E-237). Dann der Name; weicht der Plan vom Original ab, darunter „weicht vom Original ab“ (E-183); dann **Ort-Chip** mit dem Ort des Workouts bzw. „kein Ort“ (E-154). Antippen → Blatt „Ort für diesen Start“ („Kein Ort“ und je Ort eine Zeile): gilt **nur für diesen Start**, das Workout behält seinen Ort; Last, Runden und Bereitlegen rechnen sofort neu. Fehlt am gewählten Ort Equipment oder reicht die Anzahl gleichzeitig nicht, steht unter dem Chip „Am Ort fehlt: Barbell · 2 × Kettlebell“; verletzt das Workout eine Bedingung, „Nur eins gleichzeitig: Rower · Airbike“ (Hinweis in Bronze, Starten bleibt möglich, E-166). Daneben der Chip **„Leichter oder schwerer“** ([E-298](#heute-leichter-oder-schwerer-e-298)), dann „≈ Dauer · bis zu vier Muster“, bei mehr mit [„+2“](README.md#muster-eines-workouts-e-327) dahinter (E-327).
   Enthält es etwas, das an diesem Tag [pausiert](profil.md#pausieren-e-286) ist, steht darunter im selben Hinweis-Ton je Grund eine Zeile (E-286): „KB Gorilla Row ist pausiert bis 3. Jan“, „Push V ist pausiert bis 10. Jan: Strict Press, Dip“. Es zählt der Tag des Plans, frühestens heute. Gesperrt wird nichts.
3. **Ablauf** wie am Whiteboard: je Modul Kopfzeile „Rolle · Titel/Timer · Schema“ (For Time ohne Schema: „· 3 Runden“, B-117; bei einer Pause nur „Pause 2:00“), je Übung „Dosis Name · Last · Ziel · je Seite · je Runde“ (Ziel nur, wenn im Editor gewählt: Ziel-Tempo oder Ziel-RPE wie im Timer, E-211; wechselt die Seite mit der Runde, „Seite je Runde“ statt „je Seite“, B-187), klein darunter die Notiz der Übung für dieses Workout (E-049). Hat die Übung etwas zur [Ausführung](bibliothek.md#ausführung-e-305), steht rechts ein Pfeil, und Antippen öffnet das Blatt (E-305); zwischen Modulen „dann Pause 1:00“ / „dann Countdown 0:10“ (bei „direkt“ nichts). Unter den Übungen „Zwischen den Runden: Pause 1:00“, wenn eingestellt (E-186). Modul ohne Übungen: „nur Timer, ohne Übungen“ (nicht bei Pause-Modulen).
   Lasten im Briefing: mit dem Ort gerundet, vom Ziel aus und gekennzeichnet wie im Editor („24 kg ↓25“, E-162); Lasten aus einem Bereich, Name und Equipment kommen immer aus dem heutigen Steckbrief (E-189); bei Körpergewichtsübungen mit Last aus einem Bereich rechnet das Briefing den Zusatz aus dem aktuellen Körpergewicht im Profil neu, von Hand eingetragener Zusatz bleibt fest (E-158, E-176, siehe Bibliothek „Gesamtlast im Eintrag“).
4. **So läuft es gut:** Beschreibung des Workouts (falls vorhanden), je Modul „Hauptteil ≈ 9 min“; steht die Dauer fest (AMRAP, EMOM, Intervalle), ohne „≈“ wie im Editor: „Hauptteil 12 min“ (B-188), beim AMRAP dazu „≈ 4 Runden“. Ist etwas geschätzt, steht dahinter ein [Fragezeichen](README.md#fragezeichen-e-269) „So schätzt die App“ (E-269; Tempo je Einheit und Bereich aus dem Steckbrief, E-159; ohne Übung oder Wert der Vorschlag der Einheit)
5. **Bereitlegen** (nur wenn etwas nötig ist): Geräte mit Gewichten zum Abhaken mit grünem Haken (E-179; mit Ort: das Equipment, das die Übung dort automatisch nutzt, E-154, E-168; jedes Teil einmal mit den Übungen, die es brauchen; Zusatz und weiteres Equipment sind eigene Punkte und nur das Teil, das wiegt, nennt kg: „Pull-up Bar“, „Weight Vest 9 kg · Run, Pull-up, Push-up“, „Dumbbell 2 × 15 kg“, „Plyo Box“, was in der größeren Zahl schon enthalten ist, fehlt: für 24 kg und 2 × 24 kg liegt „Kettlebell 2 × 24 kg“ bereit (B-189), Bänder mit ihren Namen; ohne Ort heißt der Zusatz nach seiner Art, E-156, E-174), Zähler „2 von 6“. Abhaken gilt nur, solange das Briefing offen ist.
6. **Sammlungen** (E-273): Zeile, darunter klein alle Sammlungen des Workouts, die feste zuerst („The Girls · Tests“) → [Blatt „Sammlungen“](#sammlungen-e-273-e-274). Bei einem Plan gilt sie dem Original; gibt es das nicht mehr, fehlt die Zeile.
7. **Verlauf** (ganz unten, sobald es gemacht wurde): „3× gemacht, zuletzt gestern“ und die letzten Male, siehe [verlauf.md](verlauf.md) (E-174, E-180).
8. Aktionsleiste: links **„Anpassen“**, rechts **„Starten“**. Bei Plänen steht oben rechts **„Umplanen“**.

| Taste | Wirkung |
|---|---|
| Anpassen (eigenes Workout) | öffnet den Editor; Zurück führt wieder ins Briefing (E-190) |
| Anpassen (Beispiel/Startbestand) | legt eine Kopie „Name (Kopie)“ an und öffnet deren Editor. Zurück führt wieder ins Briefing des Originals (E-190); eine unveränderte Kopie verschwindet dabei (P-20). „Speichern“ führt auf die Seite vor dem Briefing, z. B. in die Liste, in der die Kopie jetzt steht (B-023) |
| Anpassen (Plan) | öffnet den Editor nur für diesen Tag, siehe [unten](#geplantes-workout-anpassen-startidanpassen-e-183) |
| Umplanen (Plan) | öffnet über dem Briefing das [Blatt „Umplanen“](kalender.md#umplanen-e-237): Ein Tipp auf einen Tag legt das Workout dorthin, das Briefing bleibt offen und zeigt oben den neuen Tag. „Aus dem Plan nehmen“ führt auf die Seite vor dem Briefing |
| Leichter oder schwerer | öffnet das [Blatt](#heute-leichter-oder-schwerer-e-298) mit der Wahl für diesen Start |
| Starten | unvollständiges eigenes oder geplantes Workout → sein Editor, dort steht sofort die rote Box mit dem, was fehlt (B-102); sonst Timer mit dem Ort und der Fassung aus den Chips (Lasten, Vorschläge in Danach); bei einem Plan mit dessen Kennung (danach zählt der Plan als gemacht). Wartet auf der Weiter-Karte noch ein Workout, kommt erst die Rückfrage „Ergebnis verwerfen?“ („„Fran“ ist noch nicht gespeichert. Nach dem Verwerfen startet das neue Workout.“) mit **Verwerfen** und Abbrechen (E-206). Nach dem Workout steht man auf der Seite vor Briefing und Editor (E-148, B-022) |

Regeln:

- Dauer und Muster rechnen mit den Übungen der Bibliothek, auch bei Beispielen, die ihre Übungen nur beim Namen kennen (Verknüpfen über den Namen).
- Die Dauer ist eine Schätzung (For Time mit dem Pausenanteil aus dem [Profil](profil.md#pausenanteil-e-099-e-266), E-099). Laufen, Rudern, Rad und SkiErg (nach dem Equipment der Übung) zählen ohne Pausenanteil: 5.000 m Row dauern so lange, wie das Tempo sagt (E-243, B-186).
- Angaben brechen nur am Punkt um, nie zwischen Zahl und Einheit („2 × 20 kg“) oder im Schema (P-12, B-190).
- Existiert `<id>` nicht (mehr): „Dieses Workout gibt es nicht mehr.“

## Heute leichter oder schwerer (E-298)

Für Tage, an denen das Workout passt, die Form aber nicht. Eine Wahl für das ganze Workout, **nur für diesen Start**: Original, Plan und Arbeitsgewichte bleiben, wie sie sind. Ohne Wahl ist alles wie immer.

Antippen des Chips öffnet das Blatt „Heute leichter oder schwerer“. Zuerst „Wie es ist“ (gewählt), dann je Weg eine Zeile, darunter die neue Dauer und was sich ändert („≈ 12 statt 15 min · 5 → 4 Runden“); ab drei Änderungen steht nur die erste da und „und 3 weitere“, denn nach der Wahl zeigt der Ablauf alles. Unten: „Gilt nur für diesen Start.“ Ein Weg, der hier nichts ändern kann, fehlt: etwa Haltezeiten in Intervallen (dort gibt der Timer die Zeit vor) oder ein Schema, dem keine Übung folgt (B-297).

| Zeile | Was sie ändert |
|---|---|
| Kürzer · Länger | For Time, EMOM und Intervalle: ein Fünftel weniger bzw. ein Zehntel mehr Runden, mindestens eine; AMRAP: ebenso viel Zeit, in ganzen Minuten. Zwei Runden bleiben mindestens. Reihum (Intervalle, EMOM im Wechsel) fallen ganze Durchgänge weg, damit jede Übung gleich oft drankommt. Mit Schema bleibt die Zahl der Runden. Ein For Time vor einem AMRAP in der Restzeit bleibt, sonst würde nur der AMRAP länger |
| Weniger je Übung · Mehr je Übung | feste Mengen (Wdh, m, s, cal) um rund ein Fünftel weniger bzw. ein Zehntel mehr; ein Schema wird kleiner oder größer wie bei [Nächstes Mal](danach.md#nächstes-mal-e-288) (21-15-9 → 18-12-6). Nicht im AMRAP: Dort hieße weniger je Übung nur mehr Runden. Mehr nur, solange es ins Fenster des EMOM passt, auch beim Schema (B-294) |
| Leichtere Gewichte · Schwerere Gewichte | jedes Gewicht rund ein Zehntel leichter bzw. ein Zwanzigstel schwerer, so nah es mit dem Equipment am Ort geht (Thruster 40 → 35 kg, Kettlebell 24 → 20 kg). Ein Zusatz (Weste, Band) ist neben dem Körper klein, er wird rund halb so schwer bzw. ein Viertel schwerer. Ist das nächste schwerere Gewicht mehr als ein Drittel schwerer (Kurzhantel 15 → 22,5 kg), bleibt es. Ohne Ort nur die Langhantel, in Schritten von 2,5 kg |

- Warm-up, Cool-down und Pausen ändern sich nie. Ebenso Max, „Nach RPE“ (mit weniger Wdh würde das Gewicht sonst schwerer; folgt so eine Übung dem Schema, bleibt auch das Schema, B-295), Stufen je Intervall und Ziel-Tempo.
- Länger oder mehr gibt es in einem For Time nur, solange die Schätzung unter dem Cap bleibt.
- Nach der Wahl ist der Chip gefüllt und heißt „Heute leichter“ bzw. „Heute schwerer“, darunter steht, was anders ist („5 → 4 Runden, nur für diesen Start“). Ablauf, Dauer und Bereitlegen rechnen sofort neu; nach anderen Gewichten beginnt das Abhaken von vorn. Der Verlauf unten vergleicht weiter mit dem Original.
- **Lange nichts gemacht:** Liegt das letzte Mal im Verlauf, egal welches Workout (außer [nur Warm-up und Cool-down](kalender.md#nur-warm-up-und-cool-down-e-338)), mindestens 14 Tage zurück, steht unter dem Chip „Letztes Workout vor 16 Tagen. Zum Einstieg reicht etwa die Hälfte.“, und „Kürzer“ und „Weniger je Übung“ halbieren (21-15-9 → 11-8-5). Es zählt der ganze Verlauf, nicht dieses Workout: Wer oft trainiert, ist auch für ein altes Workout in Form. Grenze und Hälfte nach den Empfehlungen von CSCCa und NSCA (2019) für die erste Woche nach mindestens zwei Wochen Pause. Bei einem Plan für einen späteren Tag steht nichts.
- **Danach** gibt es an so einem Tag keine Vorschläge für „Nächstes Mal“: Die RPE gilt für die geänderte Fassung und sagt nichts über das Original. Aus demselben Grund zählt der Tag nicht für „zum 2. Mal zu leicht“. 1RM- und Max-Hinweise gibt es weiter, sie rechnen mit dem, was gemacht wurde.
- **Im Verlauf** steht das Gemachte; auf der Ergebnis-Seite steht beim Datum „leichter als geplant“ bzw. „schwerer als geplant“, und als „Bestes“ zählt es nur gegen Male, die ebenso leichter oder schwerer waren. Hat sie sich bewährt, übernimmt „So übernehmen“ dort die Fassung ins Workout ([verlauf.md](verlauf.md#ergebnis-seite-kalenderergebnisid-unterseite-mit-leiste)).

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
