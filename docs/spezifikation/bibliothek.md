# Tab Bibliothek

Adressen `#/bibliothek/workouts` und `#/bibliothek/uebungen`; `#/bibliothek` allein zeigt die Workouts. Tab-Seite mit Leiste. Quelle: E-053, E-058, E-064, E-098, E-134..E-141, E-151, E-283, E-286, Entwürfe W-Workouts, BI-Bibliothek, BI-Steckbrief, S-Editor.

## Tab-Seite

1. **Titel** „Bibliothek“, rechts runde Taste **+** (sichtbar 40 px, Tippfläche 48 px): bei Workouts „Neues Workout“, bei Übungen „Neue Übung“.
2. **Umschalter** (derselbe Baustein wie im Kalender, E-178) „Workouts · 42“ | „Übungen · 120“ (Zahl = alle, ungefiltert, ohne [ausgeblendete Sammlungen](profil.md#standardinhalte-e-274)). Der Umschalter ändert die Adresse. **Der Tab öffnet mit den Workouts** (E-276): Übungen sind irgendwann eingerichtet, Workouts sucht man immer wieder.
3. Darunter die Liste der gewählten Hälfte.

| Element | Wirkung |
|---|---|
| + bei Workouts | legt sofort einen leeren **Entwurf** an und öffnet den Editor (`#/bibliothek/workout/<id>`) |
| + bei Übungen | öffnet „Neue Übung“ (`#/bibliothek/uebung/neu/bearbeiten`) |

## Workouts (geteilte Liste, auch auf Start)

Die Liste ist dieselbe wie auf Start ([start.md](start.md)): [Suche und Filter](#suche-und-filter-e-244), Abschnitte, „3× · vor 2 Tagen“.

- Antippen eines fertigen Workouts → Briefing. Antippen eines **Entwurfs** (Abzeichen „Entwurf“) → Editor.
- Lange drücken öffnet ein Blatt zum Einplanen, Anpassen, Einordnen in [Sammlungen](start.md#sammlungen-e-273-e-274) und Löschen (E-228, [start.md](start.md)).
- Eigene Workouts stehen unter „Eigene“, Entwürfe dort mit Abzeichen.

## Suche und Filter (E-244)

Für Übungen und Workouts gleich, überall, wo eine der beiden Listen steht (Bibliothek, Start, Editor, Planen). Von oben:

1. **Suchfeld.** Jedes Suchwort muss vorkommen, die Reihenfolge ist egal („swing kb“ findet KB Swing). Es zählen auch die weiteren Namen der Übungen („hspu“, „t2b“), auch in Workouts. Groß/Klein, Leer- und Satzzeichen zählen nicht („pullup“ findet „Pull-up“); allein sind sie keine Suche (B-191).
2. **Eine Zeile:** fest links die Taste **„Filter“**, daneben die neun Bewegungsmuster mit Symbol (E-191), waagerecht scrollbar. Muster stehen direkt da, weil man nach ihnen am häufigsten wählt; mehrere gewählte müssen alle vorkommen: im Workout irgendwo, bei den Übungen in derselben Übung. Ist beim Öffnen der Liste schon eines gewählt, das rechts nicht mehr ins Bild passt, steht die Zeile gleich dort (E-276). Ist im Blatt etwas gewählt, heißt die Taste „Filter · 2“ (Akzent).
3. **Richtung** (E-283), nur solange Push oder Pull gewählt ist: je Muster eine Zeile „Push“ bzw. „Pull“ mit **Horizontal** und **Vertikal**, jedes mit seiner Figur. Ohne Wahl gilt beides. Regeln unter [Richtung](#richtung-bei-push-und-pull-e-283).
4. **Was gewählt ist:** je Wahl ein Chip mit ×, ein Tipp nimmt nur sie weg („bis 30 min ×“). Ohne Wahl fehlt die Zeile.
5. **Zähler** nur mit Suche oder Filter: „18 von 120 Übungen“, mit Mustern „3 von 120 Übungen mit Squat + Push“ (immer lesbar, auch wenn die Taste des Musters aus dem Bild gescrollt ist, E-276), mit Richtung „8 von 120 Übungen mit Pull vertikal“, mit Ort dahinter „· machbar in Home Gym“; daneben **„Zurücksetzen“** (Suche, Muster und alles im Blatt, auch der Ort). Ohne Filter steht die Zahl schon im Reiter (E-174).
6. Nichts gefunden: „Keine Übung passt …“ bzw. „Kein Workout passt …“, mit Mustern „Keine Übung mit Squat + Carry passt. …“, dazu **„Filter zurücksetzen“**.

**Blatt „Filter“:** alle übrigen Filter untereinander, je Gruppe eine Überschrift und ihre Chips. Zuerst, was von außen vorgegeben ist (Ort, Equipment, Dauer), danach, worauf man Lust hat.

- Jeder Tipp wirkt sofort; die Taste unten zählt mit („18 Workouts zeigen“) und schließt das Blatt. Daneben „Zurücksetzen“, sobald etwas gewählt ist.
- **Keine Sackgassen:** Chips, mit denen nichts mehr übrig bliebe, sind blass und gesperrt. Gewähltes lässt sich immer abwählen. Der Ort selbst ist nie gesperrt. Bei den Workouts sperrt er auch nichts anderes: Was dort nicht geht, steht weiter unten in der Liste.
- Über alle Gruppen hinweg muss alles passen. Wie es innerhalb einer Gruppe ist, steht bei [Übungen](#übungen) und [Workouts](start.md#workout-liste-geteilt-mit-bibliothek--workouts).
- **Erklärungen** (E-319): Neben „Kategorie“ steht ein [Fragezeichen](README.md#fragezeichen-e-269), das alle Kategorien erklärt, auch gesperrte. Sonst reicht ein kurzer Satz unter der Gruppe, sobald die Angabe gewählt ist: bei No Equipment, Bodyweight und Odd Object, bei den Workouts auch bei EMOM („EMOM: jedes feste Intervall, auch „Alle 3:00“.“). Alles andere sagt der Name.
- Gruppen ohne Auswahl fehlen (Ort ohne eingetragene Orte).

**In der Bibliothek bleiben die Filter an, solange man in ihr ist** (E-276):

| Was | Verhalten |
|---|---|
| **Muster** samt Richtung, **No Equipment** | gelten für beide Hälften: In der einen gewählt oder abgewählt, ist es das auch in der anderen, wie dort angetippt |
| **Ort** | gilt wie bisher überall in der App und bleibt gespeichert |
| Suchtext und alles Übrige im Blatt (Sortieren, anderes Equipment, Dauer, Kategorien, Sammlung samt „Favoriten“, Timer, Body Focus) | merkt sich jede Hälfte für sich; beim Zurückwechseln ist es wieder da |

- Sie bleiben beim Umschalten, beim Öffnen von Workout, Übung oder Editor und zurück, nach einem Workout und beim Tipp auf „Bibliothek“, während man schon darin ist.
- **„Zurücksetzen“** leert die sichtbare Liste, also auch Muster, No Equipment und Ort für beide. Was sich die andere Hälfte für sich gemerkt hat, bleibt.
- **Von einem anderen Tab über die Leiste geöffnet, beginnt die Bibliothek ohne Suche und Filter;** nur der Ort bleibt.

Test: `tests/e2e/library.spec.ts`, `tests/app/library-filter.test.ts`.

**Auf Start** bleiben Suche und Filter beim Zurückgehen stehen (B-176); neu geöffnet beginnt die Liste ohne. In Blättern und im Editor beginnt sie immer ohne. Nichts davon ändert die Filter der Bibliothek, außer dem Ort.

### Suche im Kopf (E-347)

Gilt in Bibliothek, Start und im [Verlauf](verlauf.md#verlauf-im-kalender-kalendertagverlauf-tab-seite).

- Sobald das Suchfeld aus dem Bild gescrollt ist, steht im [festen Kopf](README.md#beim-scrollen-e-346) eine **Lupe** (sichtbar 40 px, Tippfläche 48 px).
- Antippen klappt an Ort und Stelle ein schmales Suchfeld über Titel und Tasten auf; man kann gleich tippen. Die Liste bleibt stehen, bis man tippt.
- **Die Treffer beginnen gleich darunter,** egal wie weit man war und wie wenige es sind: erst die Zahl mit „Zurücksetzen“, dann die Liste. Filter gelten weiter.
- **×** oder Escape leert die Suche und schließt das Feld. „Suchen“ auf der Tastatur schließt nur die Tastatur.
- Es ist dieselbe Suche wie im Feld der Seite. Scrollt man nach oben, bis dieses zu sehen ist, geht das schmale zu, und der Text steht dort.
- Es ist kein Schritt für Zurück, wie jede Suche.

Test: `tests/e2e/head.spec.ts`.

### Richtung bei Push und Pull (E-283)

- **Übungen:** höchstens eine Richtung je Muster, denn jede Übung hat höchstens eine (E-268); die andere anzutippen wechselt. Pull vertikal findet Pull-up, aber keine Rows.
- **Workouts:** Jede gewählte Richtung muss vorkommen, auch in verschiedenen Übungen; Horizontal und Vertikal gehen zusammen.
- Noch einmal antippen hebt die Richtung auf, dann gilt wieder beides. Wer Push oder Pull abwählt, wählt auch dessen Richtung ab.
- Sind bei den Workouts beide gewählt, sind sie es auch bei den Übungen; dort zeigt die Liste dann beides und der Zähler nennt nur „Push“.

Test: `tests/core/tags.test.ts`, `tests/core/library-filter.test.ts`, `tests/e2e/library.spec.ts`.

## Übungen

1. **Suche und Filter** wie unter [Suche und Filter](#suche-und-filter-e-244), beim Öffnen des Tabs ohne Wahl: Die Liste zeigt die ganze Bibliothek, nur der Ort behält seine Wahl.
2. Gruppen im Blatt „Filter“: **Ort** · **Equipment** · **Kategorie** · **Sammlung** · **Body Focus**.
   - **Ort** zeigt nur Übungen ohne Equipment oder mit Equipment am Ort (Regel in [profil.md](profil.md#regeln)).
   - **Equipment**: **No Equipment** und die [Tags](#tags-e-169). Hier reicht eines der gewählten, denn jede Übung hat genau einen Tag. **No Equipment** heißt: gar nichts nötig, auch kein weiteres Equipment; Laufen zählt dazu, weil man es überall kann (E-244). „Bodyweight“ ist weiter gefasst, dort gehören auch Pull-up Bar, Rings und Plyo Box dazu. Sobald eines der beiden gewählt ist, steht der Unterschied darunter.
   - **Kategorie** (E-278, E-304): **Warm-up · Mobility · Skill · Explosiv · Grip · Ohne Sprünge**, wofür eine Übung gut ist. Alle gewählten müssen passen (UND): Explosiv + Ohne Sprünge findet KB Swing, aber keinen Box Jump. Was sie heißen, erklärt das Fragezeichen daneben (E-319), auch beim Bearbeiten. Ohne Kategorie in der Bibliothek ist ein Chip blass und gesperrt wie überall. Regeln unter [Tags](#tags-e-169).
   - **Sammlung** (E-279): **Favoriten** zeigt nur diese. Ist keine Übung Favorit, fehlt die Gruppe.
   - **Body Focus**: alle gewählten müssen passen (UND, E-193), wie bei den Mustern: Hinge + Core findet KB Swing, Upper + Core findet Push-up. **Full** steht immer allein: Es wählt die anderen ab und umgekehrt. Upper + Lower findet auch Übungen mit Full, denn genau das heißt Full; mit Core dazu ebenso, weil Full den ganzen Körper meint. Upper + Core oder Lower + Core dagegen sucht gezielt und findet Full nicht. Tests: `tests/core/tags.test.ts`, `library-filter.test.ts`.
3. [Favoriten](#favoriten-e-279-e-308) stehen zuerst, auch bei Suche und Filter. Innerhalb der beiden Teile stehen bei einer Suche zuerst Namen, die so beginnen, dann die mit der Suche am Stück, dann die übrigen („l sit“: L Sit vor Wall Sit).
   **[Pausierte](profil.md#pausieren-e-286) Übungen** stehen ganz unten unter „Pausiert · 9“, auch Favoriten (E-286): Name blasser, darunter mit Pause-Zeichen der Grund, „bis 10. Jan“, „seit 28. Dez“ oder „über Push V, bis 10. Jan“. Antippen wirkt wie bei jeder Zeile, im Editor fügt es sie ein.
4. Liste: Name; darunter Musterfamilien · Equipment. Ergometer ohne Muster: nur Equipment bzw. „ohne Muster“, wenn das Equipment schon im Namen steckt. Bei selbst angelegten steht dahinter „Eigene“ (E-306). Rechts der Pfeil wie bei den Workouts, denn Antippen öffnet den Steckbrief. Mehr steht in der Zeile nicht: Kategorien findet man über den Filter und im Steckbrief.
5. Lädt die Bibliothek noch: „Bibliothek wird geladen …“; Fehler: „Die Bibliothek ließ sich nicht laden.“

Antippen einer Zeile → Steckbrief. Im Editor dagegen fügt Antippen die Übung ein (+ statt Pfeil) und am PC lassen sich Zeilen ziehen.

**Lange drücken** (E-306; halbe Sekunde, am PC Rechtsklick): Blatt mit dem Namen der Übung und zwei Tasten, **„Zu Favoriten hinzufügen“** bzw. **„Aus Favoriten entfernen“** und **„Bearbeiten“**. Nur eine Abkürzung, beides geht auch im Steckbrief. In der Übungsauswahl des Editors gibt es sie nicht.

### Favoriten (E-279, E-308)

Übungen, die man oft braucht, mit einem **Lesezeichen**. Am Anfang ist keine dabei. Favorit kann jede Übung sein, mitgeliefert oder selbst angelegt; eine **eigene Übung** ist nicht von selbst Favorit.

- **Lesezeichen** im Steckbrief neben dem Namen: gefüllt = Favorit, nur Rand = nicht. Antippen wechselt und gilt sofort, auch im Editor. In der Liste geht es mit langem Drücken; ein Zeichen in der Zeile gibt es nicht, die Überschrift sagt es schon (E-306).
- **In der Liste** stehen sie oben unter „Favoriten · 16“, darunter alle anderen unter „Weitere Übungen · 86“, zuletzt Pausierte; keine steht doppelt da. Das gilt auch in der Übungsauswahl des Editors. Mit Suche oder Filter zählen die Überschriften nur die Treffer. Ist unter den Treffern kein Favorit und keine pausierte, bleibt es eine Liste ohne Überschriften.
- Wechselt eine Übung in der Liste den Teil, bleibt die Tastatur an der Stelle, bei der nächsten Zeile.
- **Hinweis** (E-314): Nach jedem Wechsel, im Steckbrief wie in der Liste, steht kurz unten die Leiste mit [„Rückgängig“](README.md#rückgängig-e-225): „KB Swing ist jetzt Favorit“ oder „KB Swing ist kein Favorit mehr“. Die Übung selbst bleibt immer erhalten.
- **Bearbeiten und „Auf Standard zurücksetzen“** ändern das Lesezeichen nicht, und eine Übung mit Lesezeichen gilt nicht als geändert.

Test: `tests/core/library-filter.test.ts`, `tests/core/library-edit.test.ts`, `tests/e2e/favorites.spec.ts`.

## Steckbrief (`#/bibliothek/uebung/<id>`, Unterseite)

Kopfzeile: Zurück, rechts **„Bearbeiten“**. Inhalt von oben:

1. Name (30 px), rechts daneben das [Lesezeichen](#favoriten-e-279-e-308). Ob eine Übung vom Startbestand abweicht, steht hier nicht (E-172); das zeigt beim Bearbeiten die Taste „Auf Standard zurücksetzen“.
2. **Muster und Angaben** (E-307): zuerst jedes Bewegungsmuster mit seiner Figur in Blau, nebeneinander (E-191, E-204). Darunter eine Zeile grauer Text, getrennt mit „·“: das ganze **Equipment** wie in der Liste, weiteres mit „+“ („Körpergewicht + Barbell“, „2 × Dumbbell + Plyo Box“), dann **Body Focus**, Hauptfokus zuerst („Upper“), dann die **Kategorien** („Explosiv“), zuletzt fett **„Eigene“**, nur bei selbst angelegten. Nichts davon ist antippbar, deshalb Text statt Chips. Umbrochen wird nur am „·“.
   Was schon dasteht, fehlt hier: das Equipment, wenn die Übung so heißt (Rower), und ein Body Focus, der wie ein Muster heißt (Plank: Core, E-174). Ohne Muster (Ergometer) fehlt die Zeile mit den Figuren.
   Ist die Übung pausiert, steht darunter die Karte [„Pausiert“](#pausieren-im-steckbrief-e-286).
3. **Ausführung** (E-305): eine Zeile, die das [Blatt](#ausführung-e-305) öffnet. Darunter steht, was drin ist: „Video und Bewegungsstandard“, nur eins davon, sonst „Beschreibung“ oder „Hinweis“. Vorn Play, ohne Video Textzeilen. Hat die Übung nichts davon, fehlt die Zeile.
4. **Last und Tempo** (E-159), siehe unten. Das Equipment entscheidet, was die Karte zeigt; einen Schalter „Mit Arbeitsgewichten“ gibt es nicht.
5. **Equipment am Ort** (nur mit Equipment und wenn es Orte gibt; reine Anzeige, nichts antippbar, E-168): je Ort eine Zeile mit Symbol, Ortsname und rechts ✓ bzw. ✕. Bei ✓ darunter das Equipment, das die Automatik dort nimmt, und was es gibt („Kettlebell · 16–24 kg · 4 Stück“; ohne Gewichte nur der Name, bei mehreren „Bench · 2 Stück“; weiteres mit „+“ hinter dem Namen: „Barbell + Bench · 20 kg + 50 mm“). Bei ✕ darunter im Hinweis-Ton, was fehlt, auch zu wenig Stück („fehlt: 2 × Kettlebell“, bei weiterem Equipment „fehlt: Plyo Box“); ✕ in Bernstein, ✓ neutral (Grün nur für „Ziel erreicht“). Eine Wahl je Ort gibt es nicht: Das Equipment wählt immer die Automatik (Profil, „Welches Equipment eine Übung an einem Ort nutzt“).
6. **Details** (E-170): je Angabe eine Zeile mit Symbol im Kreis, darüber klein die Bezeichnung, darunter der Wert. Hier steht alles zur Übung noch einmal, auch was oben unter dem Namen steht (E-307): **Bewegungsmuster** („Hinge, Push V“, ohne Muster „Keins“; Symbol des ersten), **Equipment** („2 × Dumbbell + Plyo Box“, ohne „Körpergewicht“, nur mit weiterem Equipment „Körpergewicht + Barbell“; Symbol des Equipments, bei eigenem das am Ort gewählte), **Body Focus**, Hauptfokus zuerst (Symbol: Figur im Sucher, bei jedem Wert dasselbe, E-316), **Kategorie** (nur wenn gewählt), **Einheiten**, wie der Editor sie anbietet („Kalorien, Meter oder Zeit“, vorgewählte zuerst), **Seiten** (nur bei „Einseitig“; „Beidseitig“ sagt nichts Neues, E-174), **Weitere Namen** (nur wenn vorhanden), **Eigene Übung** („von dir angelegt“) bzw. **Standardübung** („in der App enthalten“). Bis hier reine Anzeige; zuletzt die Zeile **„Pausieren“** mit Pfeil, solange die Übung keine eigene Pause hat (E-286).
7. **„In 12 Workouts“** (E-182; „In 1 Workout“, ohne Treffer keine Karte): alle Workouts der Bibliothek mit dieser Übung, also eigene (auch Entwürfe), Beispiele und Startbestand ohne ausgeblendete Sammlungen, in der Reihenfolge der Workout-Liste. Zeilen und Antippen wie dort: Name, Muster · Format · Dauer, „3× · vor 2 Tagen“ bzw. „Entwurf“; fertige öffnen das Briefing, Entwürfe den Editor, Zurück führt in den Steckbrief. Zuerst fünf, mehr über **„Alle 12 zeigen“**. Geplante Kopien und der gewählte Ort zählen hier nicht. Test: `workout-library.test.ts`.
8. **Verlauf** (ganz unten, sobald die Übung in einem gemachten Workout vorkam): jedes Mal mit Datum, Workout, Last und RPE, siehe [verlauf.md](verlauf.md) (E-181).

Existiert die Übung nicht: „Diese Übung gibt es nicht (mehr).“ mit Taste zur Liste.

### Ausführung (E-305)

Ein Blatt mit dem Namen der Übung, im Steckbrief und im [Briefing](start.md) dasselbe. Es zeigt von oben, was eingetragen ist:

1. **Video** von YouTube: zuerst eine eigene Fläche mit der Figur des Musters und Play. Vor dem Antippen lädt die App nichts von YouTube. Antippen spielt das Video im Blatt ab, auf Wunsch ab einer Startzeit; darunter steht dann **„Auf YouTube öffnen“**, weil manche Videos nur dort laufen dürfen. Ohne Internet: „Kein Internet. Das Video läuft nur online.“
2. **Beschreibung**: ein, zwei Sätze.
3. **Bewegungsstandard**: je Punkt eine Zeile mit Haken, was für eine gültige Wiederholung zählt.
4. **Hinweis**: derselbe Satz wie im Timer (E-049).
5. Nur im Briefing: Zeile **„Steckbrief“** („Last, Tempo, Verlauf“).

Vier Standardübungen haben schon alles: Air Squat, KB Swing, Pull-up, Thruster. Die übrigen kommen mit der neuen Standardbibliothek (E-275).

Test: `tests/core/video.test.ts`, `tests/e2e/how-to.spec.ts`, `tests/adapters/db.test.ts`.

### Pausieren im Steckbrief (E-286)

- **Zeile „Pausieren“** in den Details öffnet die [Wahl der Dauer](profil.md#pausieren-e-286).
- **Karte unter Muster und Angaben**, solange die Übung pausiert ist, damit man es sofort sieht: Pause-Zeichen, „Pausiert“, „bis 10. Jan · noch 14 Tage“ bzw. „seit 28. Dez · ohne Enddatum“ und die Taste **„Aktivieren“** (sofort, mit [Rückgängig](README.md#rückgängig-e-225)). Antippen der Karte ändert die Dauer.
- **Über ein Muster pausiert** steht dort „Push V ist pausiert“ mit Pfeil: Antippen öffnet die [Übersicht](profil.md#pausieren-e-286), denn aktivieren lässt sich nur das Muster. Die Zeile „Pausieren“ bleibt, falls die Übung länger ruhen soll.

### Tags (E-169)

Tags sind zum Filtern da und werden nicht doppelt gepflegt: Body Focus und Equipment folgen aus dem Steckbrief, nur die Kategorie wählt man selbst.

- **Body Focus**: **Upper · Lower · Full · Core**, ein **Hauptfokus** und beliebig viele weitere (E-193). Übungen findet man über alle, Workouts nur über den Hauptfokus ihrer Übungen. **Full** steht immer allein, weil es die anderen einschließt.
  Ohne eigene Wahl gilt der Vorschlag aus den Mustern. Squat, Lunge, Hinge, Gait, Jump = Lower; Push, Pull = Upper; Core = Core; Carry = Full. Bei mehreren Mustern kommen ihre Regionen zusammen, das erste in der festen Reihenfolge der Muster gibt den Hauptfokus; Upper und Lower zusammen sind Full (Thruster). Ohne Muster kein Vorschlag. Gemerkt wird nur eine Abweichung, sonst folgt der Body Focus weiter den Mustern. Startübungen, bei denen der Vorschlag nicht passt, bringen ihren mit (KB Swing Lower + Core, Toes-to-Bar Core + Upper, Power Clean Full, Push Press Upper + Lower, Row Full, BikeErg Lower).
- **Equipment**, folgt immer aus dem Equipment der Übung: **Bodyweight** (keins und alles ohne Gewicht: Pull-up Bar, Plyo Box, Jump Rope, Running …) · **Kettlebell** · **Dumbbell** · **Barbell** · **Ball** (Wall, Medicine, Slam Ball) · **Odd Object** (Sandbag, Sled, eigenes mit Gewichten) · **Erg** (Rower, Airbike, SkiErg, BikeErg).
- **Kategorie** (E-278, E-304): **Warm-up** (zum Aufwärmen) · **Mobility** (Beweglichkeit) · **Skill** (braucht Technik und Übung) · **Explosiv** (schnell, aus der Hüfte oder als Sprung) · **Grip** (fordert den Griff). Eine Übung kann in mehreren stehen oder in keiner; Standardübungen bringen ihre mit. Die Reihenfolge ist immer dieselbe.
  **Ohne Sprünge** gibt es nur im Filter: Es folgt aus den Mustern (alles ohne Jump) und stünde sonst an fast jeder Übung.
  „Warm-up“ hier ändert nichts daran, was zählt; das sagt nur die Rolle des Moduls (E-277). Workouts haben eigene [Kategorien](start.md#workout-liste-geteilt-mit-bibliothek--workouts).
  Test: `tests/core/library-filter.test.ts`, `tests/core/library-edit.test.ts`, `tests/adapters/db.test.ts`, `tests/e2e/exercise.spec.ts`.

### Last und Tempo (E-071, E-073..E-075, E-099, E-126, E-157..E-159)

**Was die Übung bekommt, folgt aus dem Equipment** (E-159):

| Equipment | Karte |
|---|---|
| mit Gewicht: Kettlebell, Dumbbell, Barbell, Wall Ball, Medicine Ball, Slam Ball, Sandbag, Sled (E-166); eigenes mit Gewichten | **Tabelle** mit Arbeitsgewichten |
| Körpergewicht: keins, Pull-up Bar, Rings, Dip Bar, Parallettes, Plyo Box, Bench, Squat Rack, GHD, Climbing Rope, Jump Rope, Running; eigenes ohne Gewichte | **Zusatz** wählbar; mit mindestens einem Zusatz **Tabelle** mit Gesamtlast, sonst **Tempo je Einheit** |
| Ergometer: Rower, Airbike, SkiErg, BikeErg | nur **Tempo je Einheit** (kein Zusatz) |
| eigenes Equipment (E-165) | mit Gewichten wie „mit Gewicht“, ohne wie „Körpergewicht“ (folgt der Wahl „Gewichte“ des Equipments, E-166) |

**Keine Ausnahmen** (E-174, Tobi): Innerhalb einer Zeile gilt für jede Übung und jedes Equipment dasselbe, auch für Laufen: Standard ist das Körpergewicht, die Bereiche sind Abstufungen mit schwererem Zusatz (z. B. Weight Vest). Jede Startübung mit Körpergewicht bringt mindestens einen passenden Zusatz mit.

Titel „Last und Tempo“, ohne Tempo-Einheit (Plank) „Last“, bei Ergometern „Tempo“. Gezeigt werden nur die Tempo-Einheiten, die beim Bearbeiten unter „Einheiten und Tempo“ gewählt sind (E-160, E-169). Das Tempo dient der Schätzung, wie lange eine Menge und damit das Workout dauert; das Ziel im Workout setzt der Editor. Neben dem Titel steht ein [Fragezeichen](README.md#fragezeichen-e-269), wenn die Karte Arbeitsgewichte oder Zusatz hat; es erklärt, was davon zu sehen ist.

**Einheiten und Tempo** (E-160, E-169): Jede Tempo-Einheit legt fest, womit die Übung im Editor gezählt wird. Zeit geht immer und ist keine Wahl. Gespeichert bleibt die Menge je 10 s, damit ein Wechsel der Schreibweise den Wert behält.

| Einheit im Editor | Tempo, höchstens eins je Zeile | Anzeige und Zähler |
|---|---|---|
| **Wdh** | Wdh/10 s | „3 Wdh/10 s“, Schritt 0,5 |
| **Kalorien** | cal/min · cal/h | „18 cal/min“, Schritt 1 · „900 cal/h“, Schritt 10 |
| **Meter** | m/10 s (Tragen, Bear Crawl) · min/500 m · min/1000 m · min/km | „12 m/10 s“, Schritt 0,5 · „2:00 min/500 m“, „5:30 min/km“, Schritt 5 s |

Geschätzte Zeit einer Menge = Menge ÷ Tempo: 1000 m bei 2:00 min/500 m = 4:00. Sie steckt in der Dauer jedes Moduls und Workouts. min/1000 m und min/km messen dasselbe; getrennt sind sie nur, weil man beim Ergometer in Metern und beim Laufen in Kilometern denkt. Übungen ohne Tempo (Plank, Wall Sit, Hollow Hold) gehen nur nach Zeit und zeigen keine Tempo-Zeilen.

**Start-Tempi** (E-251): Die mitgelieferten Übungen bringen ein Tempo mit, das zügigem Arbeiten ohne Pause entspricht. Damit treffen die geschätzten Zeiten der Klassiker auf etwa 10 % die üblichen Zeiten geübter Athleten (Fran 6–7 min, Cindy 13–17 Runden), und am Ergometer sind Kalorien und Strecke dieselbe Anstrengung (Row 15 cal/min ≈ 2:05 min/500 m). Eine eigene Übung ohne Tempo rechnet mit 4 Wdh/10 s, 15 cal/min bzw. 35 m/10 s. Ändert die App ihre Start-Tempi, bleibt jedes selbst eingestellte stehen. Test: `tests/core/estimates.test.ts`.

**Zusatz** (nur Körpergewicht, E-157): Überschrift „Zusatz“ (was die Wahl bewirkt, erklärt das Fragezeichen am Titel, E-269), Chips Dip Belt · Weight Vest · Backpack · Resistance Band · Carry (E-163), mehrere wählbar, Antippen speichert. Gewählt heißt: passt zu dieser Übung. Nur diese bietet der Editor als Zusatz an (wenn am Ort vorhanden). Startübungen bringen Vorschläge mit: Pull-ups, Muscle-ups, Dips: Dip Belt, Weight Vest, Band; Lunges, Step-up, Sit-up und GHD: Weight Vest, Carry; Run, Shuttle Run: Weight Vest, Backpack, Carry; alle übrigen Körpergewichtsübungen: Weight Vest (E-174). Mit Zusatz darunter **Körperanteil** in % (Zähler, Schritt 5, 5–100): so viel des Körpergewichts bewegt die Übung. Standard 100 %, Push-ups 65 %.

**Tabelle** (eine für beide Arten): Kopf „Bereich“ · „Gewicht“ (bei Körpergewicht „Last“) · je gewähltem Tempo eine Spalte in seiner Einheit (z. B. „Wdh/10 s“). Vier Zeilen Heavy 1–6 · Moderate 7–12 · Light 13–19 · Volume 20+; die Wdh stehen nur dabei, wenn die Übung Wdh zählt (nicht bei Run, Farmer Carry, Plank; E-174):
- **Last** bei Gewicht: das Arbeitsgewicht („32 kg“) oder „–“.
- **Last** bei Körpergewicht: die **Gesamtlast** (E-158, „100 kg“), darunter klein, was sie mit dem heutigen Körpergewicht heißt („BW + 20 kg“, „BW“, „BW − 25 kg“; Körpergewicht aus dem Profil × Körperanteil). Gespeichert ist die Gesamtlast; nimmt man ab, wächst der Zusatz von selbst, ändert man den Körperanteil, ebenso. Ohne eingetragene Last steht dort „BW“: Körpergewicht ist der Standard und bleibt es, auch wenn sich das Körpergewicht ändert (E-174).
- **Tempo** je gewähltem Tempo für diesen Bereich. Ohne eigenen Wert gilt ein Vorschlag aus dem Grundtempo der Einheit (Light = Grundtempo, Heavy × 0,8, Moderate × 0,9, Volume × 1,05, auf 0,5 gerundet). Bei Körpergewicht ist das Grundtempo das ohne Zusatz: Eine Zeile mit „BW“ ist gleich schnell, eine mit Zusatz nie schneller (E-174).
- Antippen → Blatt „Heavy · 1–6 Wdh“ bzw. „Heavy“:
  - bei Gewicht: Gewicht (Zahl > 0 bis 500, Komma erlaubt; leer = entfernen);
  - bei Körpergewicht: Wahl **Nur BW** (Standard, trägt keine Last ein) · **+ Gewicht** (nur mit Dip Belt, Weight Vest, Backpack oder Carry als Zusatz) · **Hilfe** (nur mit Band als Zusatz), darunter Zähler kg (Schritt 2,5, 2,5–200) relativ zum heutigen Körpergewicht, Vorschau „= 100 kg gesamt“ (keine negative Zahl tippen; auf der Ziffern-Tastatur fehlt das Minus); ohne Körpergewicht im Profil steht dort nur der Hinweis „Trag dein Körpergewicht im Profil ein, dann rechnet die App mit der Gesamtlast.“ und es lässt sich nur das Tempo ändern;
  - je gewähltem Tempo ein **Tempo-Zähler** in seiner Einheit, mit −/+ oder eingetippt (E-320). Nur ein vom Vorschlag abweichendes Tempo wird gemerkt.
  - **Übernehmen**.
- **1RM-Zeile** (in der Tabelle, bei Körpergewicht also mit mindestens einem Zusatz; nur wenn die Übung Wdh zählt oder schon ein 1RM hat, E-174; leer = „nicht eingetragen“): Gewicht und Datum; Antippen → Blatt. Bei Körpergewicht ist das 1RM die **Gesamtlast** (E-175): „110 kg“, darunter klein „BW + 30 kg“ mit dem heutigen Körpergewicht; das Blatt hat dieselbe Eingabe wie die Bereiche (Nur BW · + Gewicht · Hilfe, Zähler, Vorschau), **Übernehmen** und, wenn eines eingetragen ist, **Entfernen**. Ohne Körpergewicht im Profil steht dort nur der Hinweis und ggf. „Entfernen“. Es ist ein eigener Wert: Wechselt die Übung ihr Equipment, wird kein 1RM je Hand zur Gesamtlast. Das Datum ändert sich nur, wenn sich der Wert ändert. Nach 12 Wochen steht daneben **„älter als 12 Wochen“** (E-109), im Blatt „Älter als 12 Wochen: neu testen oder mit „Übernehmen“ bestätigen.“ Wer denselben Wert übernimmt, bestätigt ihn, er zählt dann ab heute (E-258); von selbst ändert sich nichts. Das 1RM ändert die Arbeitsgewichte nie (E-077).
- **Zeile „Max-Wdh“** (E-267, bei jeder Körpergewichtsübung, die Wdh zählt, unter dem 1RM bzw. unter dem Tempo; leer = „nicht eingetragen“): wie viele Wdh am Stück gehen, nur mit Körpergewicht: „12 Wdh“, darunter das Datum. Antippen → Blatt mit einer Zahl von 1 bis 999, „am Stück, nur mit Körpergewicht“, bei einseitigen Übungen „am Stück je Seite, nur mit Körpergewicht“; leer = entfernen, **Übernehmen**. Datum und „älter als 12 Wochen“ gelten wie beim 1RM. Bei Übungen mit Gewicht gibt es die Zeile nicht: Dort hängen die Wdh am Gewicht, das sagt das 1RM.
- **1RM und Max-Wdh im Verlauf** (E-290, Test: `past.test.ts`, `laps.spec.ts`): Ein neuer Wert ersetzt den alten nicht mehr, der alte bleibt mit seinem Tag stehen, egal ob von Hand eingetragen oder nach dem Workout angenommen.
  - Ab zwei Werten steht unter „Last und Tempo“ die Karte **„1RM im Verlauf“** bzw. **„Max-Wdh im Verlauf“**. Haben beide mindestens zwei Werte, ist es **eine Karte mit Umschalter** „1RM · Max-Wdh“, zuerst das 1RM; Titel, Linie und Liste wechseln mit.
  - Unter dem Titel der Unterschied vom ersten zum aktuellen Wert: „+12,5 kg seit 4. Mai“; ist er null, steht dort nichts.
  - **Stufenlinie** über die Breite der Karte mit einem Punkt je Wert: Ein Wert gilt, bis der nächste kommt. Links steht der Monat des ersten Werts, rechts „heute“.
  - Darunter alle Werte mit Tag und Unterschied zum vorigen („20. Okt · +5 kg · 85 kg“), der neueste oben; zuerst fünf, dann „Alle 12 zeigen“. Frühere lassen sich mit × löschen, mit Rückfrage; den aktuellen ändert seine Zeile in „Last und Tempo“.
  - **Am selben Tag zählt die letzte Eingabe**, ein Vertipper bleibt also nicht im Verlauf. Wird der aktuelle Wert entfernt, verschwindet einer von heute ganz, ein älterer bleibt gespeichert. Die Karte fehlt dann, bis wieder ein Wert eingetragen ist.
  - Wer einen Wert nach zwölf Wochen bestätigt (E-258), hat ihn danach an beiden Tagen im Verlauf.
  - Werte von vor E-290 kennt die App nicht, sie waren überschrieben. Aus alten Workouts schätzt sie keine: Im MetCon ist man müde, die Schätzung läge meist zu tief.
- **Startwerte**: Gibt es ein 1RM, aber noch keine Last in den Bereichen, erscheint der Vorschlag aus der Nuzzo-Tabelle (auf 2,5 kg abgerundet) mit „Übernehmen“. Bei Körpergewicht wird der Zusatz abgerundet (E-175): 1RM 110 kg bei 80 kg ergibt „BW + 12,5 kg · BW + 2,5 kg · BW − 10 kg · BW − 22,5 kg“. Hat die Übung dafür keinen passenden Zusatz (z. B. kein Band), bleibt der Bereich bei BW; bleiben alle bei BW oder fehlt das Körpergewicht im Profil, gibt es keinen Vorschlag.

**Tempo je Einheit** (ohne Tabelle): eine Zeile je gewählter Einheit, die vorgewählte zuerst mit „im Editor vorgewählt“ klein darunter (nur bei mehreren), rechts „18“ und klein „cal/min“. Antippen → Blatt mit Tempo-Zähler und **Übernehmen**. Ohne eigenen Wert gilt der Vorschlag der Einheit (4 Wdh/10 s, 15 cal/min, 35 m je 10 s). Startwerte (E-251): Row 15 cal/min · 2:05 min/500 m, Airbike 18 cal/min · 3:02 min/1000 m, SkiErg 12 cal/min · 2:20 min/500 m, BikeErg 15 cal/min · 2:05 min/1000 m; Run 4:46 min/km.

Fehler beim Speichern stehen in der Karte. Tempo, Arbeitsgewichte, 1RM und Max-Wdh samt Verlauf und Gesamtlasten sind persönliche Werte: „Auf Standard zurücksetzen“ lässt sie stehen.

## Übung bearbeiten / neu (`…/bearbeiten`, Vollbild ohne Leiste)

Kopfzeile: **Abbrechen** · Titel · **Speichern**. Änderungen gelten erst mit Speichern (Arbeitskopie); mit Ungespeichertem fragen Abbrechen und Zurück nach ([README](README.md#formulare-e-249)).

Felder: Name (≤ 80), weitere Namen (Komma getrennt), Karte **Bewegungsmuster** (E-204): ein Auswahlfeld zeigt alle Muster der Übung mit Symbol und Name nebeneinander, ohne Muster „Keins“ (Ergometer). Antippen öffnet ein Blatt von unten mit allen Mustern, je mit Symbol, zwei Beispielübungen und Haken; Antippen wählt an und ab, „Fertig“ schließt. Bei Push und bei Pull gibt es je Übung **höchstens eine Richtung** (E-268): Push V wählt Push H ab und umgekehrt, Pull ebenso; ausgegraut ist nichts, und alles andere bleibt frei kombinierbar, auch Push V mit Pull H. Eine Übung, die aus älteren Daten beide Richtungen hat, behält sie, bis man eine antippt. Oben im Blatt: „Mehrere möglich, Push und Pull nur H oder V.“ mit [Fragezeichen](README.md#fragezeichen-e-269): was H und V heißt und wann ein weiteres Muster zählt (E-269). Alle sind gleichwertig und stehen immer in derselben Reihenfolge, egal in welcher man sie antippt. Karte **Body Focus** mit vier Chips, mehrere wählbar, vorbelegt mit dem Vorschlag ([Tags](#tags-e-169)); Full wählt die anderen ab und umgekehrt; ist nichts mehr gewählt, gilt wieder der Vorschlag. Bei mehr als einem darunter die Wahl **„Hauptfokus“** als Liste mit Auswahlpunkt und dem Hinweis „Zählt beim Filtern der Workouts.“; ohne eigene Wahl der zuerst gewählte, fällt er weg, rückt der nächste nach (E-193), Karte **Kategorie** (E-304, „Wofür die Übung gut ist. Nur zum Filtern.“) mit fünf Chips, mehrere oder keine wählbar, **Einheiten und Tempo** (E-169, Hinweis „Damit zählt der Editor die Übung. Zeit geht immer.“): je Einheit (Wdh, Kalorien, Meter) eine Zeile mit ihren Tempo-Chips; je Zeile höchstens eins, ein anderes ersetzt es an seiner Stelle, nochmal tippen wählt ab; darunter bei mehr als einer Einheit die Wahl **„Im Editor vorgewählt“** als Liste mit Auswahlpunkt (fällt sie weg, wird die nächste vorgewählt), Karte **Equipment** (E-165, E-173): Auswahlfeld mit Symbol und Name, Antippen öffnet ein Blatt von unten, jede Zeile mit Symbol, Antippen wählt und schließt: „Keins (Körpergewicht)“, das Standard-Equipment in den Gruppen Freie Gewichte · Bank, Box, Rack · Körpergewicht · Ausdauer und **Eigenes** (jedes eigene Equipment aller Orte unter seinem Namen, gleiche Namen einmal, Groß- und Kleinschreibung egal, mit dem am Ort gewählten Symbol), mit **Anzahl gleichzeitig** 1–4 (nur bei Equipment mit Gewichten und bei eigenem, E-174; sonst gilt beim Speichern ein Stück); darunter **Weiteres Equipment** (optional, auch ohne Gerät, E-245; gleiches Feld und Blatt ohne das Gerät selbst, z. B. Plyo Box beim DB Step-up, Barbell beim Bar Facing Burpee; ohne Gewicht und Anzahl; zählt für „Am Ort fehlt“, den Ort-Filter und Bereitlegen), Schalter **„Einseitig“** (E-169, „Den Ablauf der Seiten wählst du im Editor.“; er schaltet nur diese Wahl frei), Hinweis (≤ 140).

**Ausdauer** (E-173): Bei Rower, Airbike, SkiErg, BikeErg und Running fehlt „Einseitig“, der Editor bietet keine Seiten an. Speichern setzt beidseitig; bis dahin bleibt die Eingabe erhalten, falls man das Equipment nur kurz wechselt. Sled gehört nicht dazu.

**Karte Ausführung** (E-305), alles freiwillig:

- **Beschreibung** und **Bewegungsstandard** (je ≤ 400 Zeichen). Beim Bewegungsstandard ist jede Zeile ein Punkt; leere Zeilen und mitkopierte Aufzählungszeichen fallen beim Speichern weg.
- **YouTube-Video**: Link einfügen, wie ihn YouTube beim Teilen oder in der Adresszeile gibt, auch von Shorts und mit Startzeit („?t=90“, „1m30s“). Darunter erscheint das Video zum Ausprobieren. Gespeichert werden nur Kennung und Startzeit, das Feld zeigt danach den kurzen Link. Ist es kein Link zu einem Video, steht „Das ist kein Link zu einem YouTube-Video.“ da, und Speichern wartet. Ist das Feld leer, sucht **„Auf YouTube suchen“** nach dem Namen der Übung.

| Element | Wirkung |
|---|---|
| Speichern (oben und als Taste unten; unten bei einer neuen Übung „Übung anlegen“) | prüft; Fehler stehen als Liste über den Tasten und bleiben im Bild, auch wenn man oben gespeichert hat (B-198). Neu: Steckbrief **ersetzt** das Formular in der Geschichte (B-018, P-13); sonst zurück |
| Abbrechen | zurück; ist etwas geändert, erst „Änderungen verwerfen?“ (E-249) |
| „Auf Standard zurücksetzen“ | nur bei geänderten Übungen des Startbestands; Rückfrage als Blatt (**„Zurücksetzen“**); setzt nur diese Übung zurück, und zwar die Arbeitskopie (Speichern nötig). Persönliche Werte bleiben ([Last und Tempo](#last-und-tempo-e-071-e-073e-075-e-099-e-126-e-157e-159)). Alle auf einmal: [Profil](profil.md#standardinhalte-e-274) |
| „Übung löschen“ | nur eigene Übungen; Rückfrage als Blatt (**„Löschen“**), ein Fehler steht dort (P-19); danach die Seite vor dem Steckbrief, sonst die Liste (P-13) |

## Editor (`#/bibliothek/workout/<id>`, Vollbild ohne Leiste)

Kopfzeile, [beim Scrollen immer da](README.md#beim-scrollen-e-346): Zurück · „Workout bauen“, gescrollt der Name des Workouts mit seiner Dauer (E-346) · Rückgängig · Wiederholen · **Speichern**. Jede Änderung wird nach 0,3 s als Entwurf gesichert (Autosave); klappt es nicht, steht unter dem Namen die Meldung statt „Entwurf gesichert“, bis das nächste Sichern gelingt (B-198). Rückgängig bis 50 Schritte; schnelles Tippen in einem Feld und mehrmals ± hintereinander sind ein Schritt, jede Auswahl ist ein eigener (E-184, B-114). „Fertig“ und Tippen ohne Änderung zählen nicht.

Aufbau: Name (wächst mit), **Ort-Chip** des Workouts (E-154: „kein Ort“ bzw. „Home Gym“; ein neues Workout beginnt immer mit „kein Ort“, E-271; Antippen → Blatt „Ort für dieses Workout“: „Kein Ort“ und je Ort eine Zeile, gespeichert im Workout; ohne Orte nur „Kein Ort“ und ein Verweis auf Profil › Orte und Equipment) · „2 Module · Entwurf gesichert“ bzw. „in der Bibliothek“, **Bilanz-Zeile** (≈ Dauer, bis 3 Muster mit ihrer Menge: Wdh, sonst Meter, sonst Zeit, „Carry 200 m“, E-250; nach der Regel aus [kalender.md](kalender.md#regeln), E-202, Pfeil; Antippen → Blatt Bilanz mit Wochen-Abgleich und Bereitlegen), dann je Modul eine Karte, dazwischen immer der Übergang als Taste („Pause 1:00“, „Countdown 0:10“, „direkt weiter“; E-185), Notiz „So läuft es gut“, darunter ruhig als Text in einer Zeile **„Als Text“**, **„Kopieren“** und **„Löschen“** (Vorleser hören „Workout kopieren“ und „Workout löschen“; diese beiden nicht beim Ändern für einen geplanten Tag), Aktionsleiste **Modul** · **Starten**.

**Bilanz** (Blatt; am PC die rechte Spalte): im Blatt oben „Geschätzt aus Timer und Tempo.“ mit [Fragezeichen](README.md#fragezeichen-e-269) (E-269); dann je Muster eine Zeile mit Symbol, Name und Menge („84 Wdh“, „400 m“, „0:40“, auch gemischt: „30 Wdh · 200 m“), darunter die [Sätze mit Gewicht](kalender.md#sätze-mit-gewicht-e-321) je Bereich, gezählt wie danach im Fortschritt („5 Sätze Heavy“, „3 Sätze Heavy · 2 Sätze Moderate“; E-322). Ohne einen fehlt die Zeile, ein Toes-to-Bar zeigt also nur seine Wdh. Beim AMRAP zählen die geschätzten Runden, auf ganze gerundet, mindestens eine. Zuerst die Muster mit den meisten Wdh, dann die mit Metern, dann die mit Zeit (E-250). Einseitige Übungen zählen mit der Menge je Seite (E-031, [Kalender](kalender.md)). Kalorien zählen für kein Muster, die gibt es nur am Ergometer. Ohne Muster: „Noch keine Übung mit Bewegungsmuster.“ Hat das Workout ein Warm-up oder Cool-down, steht darunter „Ohne Warm-up und Cool-down.“ (E-277). Darunter der Abgleich mit der Woche und Bereitlegen.

**Klickbarkeit** (E-185): Was ein Blatt öffnet, trägt einen Pfeil nach rechts, was einen Wert wählt, einen Pfeil nach unten. Angaben in Zeilen stehen als Text, nicht als Chips; Chips sind nur, was man einzeln antippt.

Modul-Karte: Kopf (Rolle · eigener Titel, groß der Timer mit Runden oder Schema: „Tabata 8 × 20/10“, „For Time · 5 Runden“, „For Time 21-15-9“, ab zehn Stufen kurz „1-2-3 … 10“; rechts ≈ Dauer und Cap; eine Leiter mit gleichem Schritt steht ab sechs Stufen überall kurz, auch bei der Übung: „10-9-8 … 1“) → Blatt Modul. Je Übung eine Zeile mit **Nummer** im Kreis (E-185: Reihenfolge wie im Timer, je Modul ab 1, eine Linie verbindet sie bis zu „+ Übung“ als nächstem Schritt), Name · Equipment, darunter Dosis (einseitig mit „je Seite“ bzw. „Seite je Runde“, B-187) · Gewicht · Bereich, bei Meter und Kalorien mit fester Menge dazu die geschätzte Zeit („≈ 1:50“, aus dem Ziel-Tempo, sonst aus dem Steckbrief, E-159) und das Ziel-Tempo („Ziel 2:00 min/500 m“, E-160) oder die Ziel-RPE („Ziel-RPE 7“, bei Max „bis RPE 8“, E-211), darunter die Notiz der Übung (E-049) → Blatt Eintrag. „+ Übung“ → Blatt mit der Übungsliste. Hat das Modul eine Pause zwischen den Runden, steht sie ganz unten als Zeile „Zwischen den Runden: Pause 1:00“ → Blatt Modul (E-186).

| Element | Wirkung |
|---|---|
| Speichern | geht immer, zurück auf die Seite davor (Liste oder Briefing; bei einer Kopie siehe [start.md](start.md)). Vollständig: Status „gespeichert“. Fehlt etwas zum Starten, bleibt es **Entwurf** und steht so in der Liste (E-184, B-115). Das gilt auch, wenn einem schon gespeicherten Workout später etwas fehlt (B-254) |
| Zurück | schließt zuerst ein offenes Blatt, dann den Editor (E-190); der Stand ist schon gesichert (Entwurf bleibt Entwurf) |
| Starten | fehlt etwas: rote Box „Zum Starten fehlt noch …“ und betroffene Module rot umrandet (E-179); jede Zeile darin ist antippbar und öffnet, was fehlt: Name, Übungsliste oder Blatt Modul (E-184, B-116); sonst sichern und Briefing |
| Modul | hängt ein Modul an und öffnet sein Blatt; gibt es gespeicherte Module, öffnet sich erst die Auswahl „Modul hinzufügen“ ([Module speichern](#module-speichern-e-285)); ab 20 Modulen gesperrt (E-184, B-110) |
| + Übung | die ganze Zeile, nicht nur Symbol und Wort (E-233), öffnet die Übungsauswahl; ab 40 Übungen im Modul ausgeblendet |
| Kopieren | (E-252) legt „Name (Kopie)“ mit allem an, was gerade im Editor steht, und zeigt sie an Stelle des Originals: Zurück führt auf die Seite davor, nicht ins Original. Die Kopie ist ein Entwurf, bis man sie speichert, und bleibt auch ohne Änderung (P-20: löschen geht jederzeit). Ein Workout ohne Namen bleibt auch als Kopie ohne Namen. Fehlt, solange das Workout weder Name noch Übung hat |
| Löschen | Rückfrage „„Name“ löschen?“; löscht das Workout und führt auf die letzte Seite davor, die nicht dieses Workout zeigt, sonst zur Liste (P-13). Pläne und Verlauf bleiben, weil sie Kopien sind |
| Verlassen eines leeren Entwurfs | ein Entwurf ohne Name und ohne Übungen wird beim Verlassen still gelöscht: Er ließe sich ohne Name ohnehin nicht starten, und so sammeln sich keine leeren Entwürfe (B-031) |

**Übungsauswahl** (Blatt „Übung hinzufügen“, E-186): Antippen hängt die Übung ans Ende des Moduls, das Blatt bleibt für weitere offen; Suche und Filter bleiben stehen. Übungen, die schon im Modul stehen, tragen ihre Nummern aus dem Editor („1“, „1 · 3“; ab vier Stellen nur wie oft, „5×“); noch einmal antippen fügt sie noch einmal ein. Der Fuß bleibt beim Scrollen stehen: „2 hinzugefügt, zuletzt KB Swing“, **Rückgängig** (nimmt die zuletzt hier eingefügte Übung zurück) und **Fertig**. Mit der 40. Übung schließt das Blatt von selbst.

**Zahlen eingeben** (E-184, E-320): **In der ganzen App** lässt sich jede Zahl zwischen − und + antippen und eintippen, mit Komma, wo Kommazahlen gehen. − und + sind für schnell, Tippen für genau. Übernommen wird beim Verlassen des Feldes, mit Enter und beim Schließen des Blattes. Wer nach dem Tippen gleich eine Taste drückt, trifft sie immer, auch wenn mit der neuen Zahl darüber eine Zeile dazukommt oder wegfällt; die Taste rechnet schon mit der neuen Zahl (B-248). Keine Zahl: der alte Wert bleibt. Außerhalb der Grenzen gilt die Grenze. ± springt zum nächsten vollen Schritt (225 m wird 230 m), beim Gewicht am Ort zum nächsten vorhandenen; geht es nicht weiter, ist die Taste gesperrt. Muss die Zahl erst gespeichert werden, rechnet der nächste Tipp trotzdem schon mit ihr (B-316).
- **− und + gedrückt halten** (E-340): Nach einer halben Sekunde zählt die Zahl von selbst weiter, zehn Schritte je Sekunde, bis man loslässt, den Finger von der Taste nimmt oder scrollt. An der Grenze bleibt sie stehen. Das Loslassen zählt nicht noch einmal, kurz antippen bleibt genau ein Schritt. Eine eben getippte Zahl gilt vorher. Einmal Halten ist ein Schritt für Rückgängig, im Editor und in den Wochenzielen. Gilt für jeden Zähler der App, mit Finger und Maus. Test: `tests/e2e/repeat.spec.ts`.
- **Uhr** (Pace „2:05“, Einschub „4:00“): Die Zahlentastatur am Handy hat keinen Doppelpunkt, er kommt von selbst: 2 0 5 wird 2:05. Eine oder zwei Ziffern sind Minuten (5 = 5:00); wären das mehr als erlaubt, Sekunden (45 = 0:45).
- **cal/min** nimmt eine Stelle hinter dem Komma, **Cap in Minuten** und **Dauer** auch halbe Minuten („7,5“), obwohl − und + in größeren Schritten gehen.
- **Zusatz** („BW + 10 kg“ in [Danach](danach.md)): Eine Zahl ohne Vorzeichen bleibt auf der Seite, die dasteht: aus „BW − 25 kg“ wird mit 30 „BW − 30 kg“. Steht nur BW da, geht sie in die geplante Richtung, sonst dazu, wenn es am Ort Gewicht dafür gibt. „+“, „−“ und „BW“ gehen auch.
- **Blätter mit „Übernehmen“** (Steckbrief): Wer sie anders schließt, verwirft auch eine eben getippte Zahl (B-317).

Test: `tests/e2e/genau.spec.ts`, `tests/e2e/sheet.spec.ts`, `tests/core/typed.test.ts`.

**Blatt Modul:** Rolle (Chips; fehlt beim Timer Pause, der immer die Rolle „Pause“ hat), Timer (For Time, AMRAP, EMOM/Alle …, Intervalle, Pause, …), je Timer die Felder (Runden bis 200, bei For Time Pause zwischen den Runden, Cap, Dauer, Intervall, beim EMOM „Im Wechsel“, Arbeit/Pause bis 3600 s, letzte Pause weglassen), Schema (frei oder Vorlagen passend zum Timer, „1 bis 10“, beim EMOM auch „Death By“, „Ohne“; nicht bei Intervallen und Pause), eigener Titel, [**Modul speichern**](#module-speichern-e-285), ↑ ↓, **Duplizieren** (Kopie direkt dahinter, ihr Blatt öffnet sich; für A, B, A, B), Entfernen, Fertig.
- **Warm-up und Cool-down** (E-277): Ist eine der beiden Rollen gewählt, steht unter den Chips „Zählt zur Dauer, aber nicht zu den Mustern.“ ([Regel](kalender.md#regeln)), daneben das [Fragezeichen](README.md#fragezeichen-e-269) „Warm-up und Cool-down“ (E-339). Hat das Workout sonst kein Modul (eine Pause ändert nichts), steht dort und in der Bilanz stattdessen „Nur Warm-up und Cool-down: zählt nicht für Woche und Fortschritt.“; starten und einplanen lässt es sich trotzdem ([E-338](kalender.md#nur-warm-up-und-cool-down-e-338)). In der Bilanz fehlen dann Muster und „Diese Woche“.
- **Schema setzen** (B-108): gilt sofort für alle Übungen mit Wdh oder Kalorien und fester Menge; Meter und Zeit behalten ihre Menge je Runde (Run 200 m), lassen sich aber auf „Schema“ stellen. Wird ein vorhandenes Schema geändert, bleiben eigene Mengen eigene.
- **Schema und Runden sind eins** (B-148): Bei For Time ist die Rundenzahl immer die Zahl der Stufen. Auch ein Schema mit nur einer Stufe („For Time 5“) bleibt „Als Text“ erhalten (B-146).
- **Schema entfernen** über „Ohne“ oder leeres Feld (erst beim Verlassen): Jede Übung bekommt ihre mittlere Menge, For Time behält die Rundenzahl.
- **Pause zwischen den Runden** (E-186): Schalter bei For Time ab zwei Runden oder Stufen, eingeschaltet mit 60 s, ± in 15 s, 5 bis 3600 s. Nach der letzten Runde folgt keine. Sie zählt zur geschätzten Dauer und läuft gegen das Cap. EMOM und Intervalle haben ihre Pause im Timer; ein AMRAP mehrmals mit Pause geht über Duplizieren und den Übergang.
- **Timer wechseln:** Zu Intervallen wird aus Schema und Zeit „Max“, zurück aus „Max“ wieder die Standardmenge. Zu Pause fallen Übungen und Schema weg.
- **Intervalle mit mehreren Übungen** laufen reihum, je Runde eine. Darunter steht, wie oft jede drankommt („Reihum: jede Übung 4×.“).
- **EMOM im Wechsel** (E-255): Ein EMOM hat in jedem Fenster alle Übungen (E-039). Ab zwei Übungen schaltet „Im Wechsel“ auf eine je Fenster, reihum: ungerade Minuten A, gerade B. Darunter steht wie bei Intervallen, wie oft jede drankommt. „Nacheinander“ sind auch hier zwei Zeilen, also zwei Fenster (E-128). Ein Schema zählt je Übung: Beim dritten Einsatz gilt die dritte Stufe. Die Karte nennt es: „EMOM × 16 im Wechsel“.
- **Death By** (E-255): Die Vorlage setzt EMOM, 20 Runden und das Schema 1 bis 20, also jede Minute eine Wdh mehr, auch aus einem E2MOM oder „Im Wechsel“ heraus. Schafft man es nicht mehr, beendet man von Hand.

**Blatt „Zwischen den Modulen“** (E-185, über die Taste zwischen zwei Karten): Direkt · Pause · Countdown, dazu die Sekunden. Der Übergang gehört zum Modul davor und wandert mit ihm.

**Blatt Eintrag:** **Einheit** (die im Steckbrief gewählten Einheiten und immer Zeit; neue Einträge starten mit der vorgewählten, ohne Tempo mit Zeit), **Ziel-Tempo** (E-160, nur bei Übungen mit einem Tempo, das nicht Wdh ist: „Ohne“ und je solchem Tempo ein Chip, genau eins; ein gespeichertes Ziel bleibt wählbar, auch wenn die Übung dieses Tempo nicht mehr hat oder gelöscht ist; gewählt → Zähler in seiner Einheit, vorbelegt mit dem Wert aus dem Steckbrief; der Timer zeigt es, die Dauer-Schätzung rechnet damit), **Ziel-RPE** (E-211, bei jeder Übung, siehe unten), Dosis (Schema · × Faktor · Eigene · Max; in Intervallen starten neue Übungen mit Max, eine Zeit-Übung dauert dort so lange wie die Arbeit und zeigt nur „20 s, so lange wie die Arbeit im Intervall“, B-107), Wert, beim Schema darunter die ausgerechneten Mengen, mit Max-Wdh die RPE ausgeruht (E-267, siehe unten), Arbeitsgewicht-Bereich (zuerst „Ohne“, bei Körpergewicht „BW“) und bei 1RM „Nach RPE“ (siehe unten) mit Gewicht ±, Hinweis bei Wdh ↔ Bereich-Widerspruch mit „Moderate nehmen · 40 kg“ (nie eine Sperre), **Zusatz** (nur Körpergewichtsübungen mit passendem Zusatz, nie Ergometer, E-156, E-157, E-159, siehe unten), **Seiten** (E-169, nur bei Übungen mit „Einseitig“: nacheinander · abwechselnd · Seite je Runde; je Eintrag frei, bei „Seite je Runde“ mit ungerader Zahl ein Hinweis „3-mal dran: links einmal öfter als rechts.“ (E-127); vorbelegt mit dem Üblichen der Startübung, Lunge abwechselnd, Row nacheinander, sonst nacheinander; ist die Übung nicht mehr einseitig, bleibt ein gespeicherter Ablauf änderbar und mit „beidseitig“ entfernbar), **Notiz** (E-049, bis 140 Zeichen, „nur für dieses Workout“: „heute sauber, nicht schnell“; steht im Editor, im Briefing und im Timer bei der Übung; der dauerhafte Hinweis bleibt im Steckbrief), ↑ ↓, Duplizieren, Entfernen, Fertig.

**RPE ausgeruht aus den Max-Wdh** (E-267): Hat die Übung im Steckbrief Max-Wdh, steht unter den Wdh, wie schwer sie ausgeruht wären: „Du schaffst 12 am Stück: 10 sind ausgeruht RPE 8, hart.“
- RPE = 10 − (Max-Wdh − Wdh). Bei 12 am Stück: 12 Wdh sind RPE 10, 10 Wdh RPE 8, 8 Wdh RPE 6, 5 Wdh „RPE ≤5, leicht“. Die Wörter sind die der Ziel-RPE.
- Mehr als die Max-Wdh: „Du schaffst 12 am Stück: 15 gehen nur mit Pause.“ Das ist nur ein Hinweis, nie eine Sperre.
- Bei einem Schema zählt der größte Satz: Bei 21-15-9 die 21.
- Der Satz steht nur bei festen Wdh nur mit Körpergewicht. Mit Zusatz oder Hilfe, bei „Max“, Zeit, Meter und Kalorien steht er nicht.

**Ziel-RPE** (E-211): wie anstrengend die Übung am Ende ungefähr sein soll. Eine Richtung, keine genaue Vorgabe: Zum Ende eines intensiven Workouts kann man kaum noch auf einzelne Wdh in Reserve achten. Darum nennt die App ein Wort und keine Reserve; wie viele Wdh ungefähr noch gingen, steht nur als Anhaltspunkt in der Erklärung hinter dem [Fragezeichen](README.md#fragezeichen-e-269) (E-269).
- Zeile **„Ziel-RPE“** mit „Ohne“ (Standard) · 6 · 7 · 8 · 9 · 10, bei jeder Übung, jeder Einheit und jedem Timer. Darunter ein Satz, was sie hier heißt:
  - feste Wdh und Haltezeiten: „Am Ende ungefähr: hart“
  - Zeit, Meter, Kalorien und Max im Intervall: „Tempo frei wählen, am Ende ungefähr: hart“ (nur Übungen mit Tempo)
  - sonst bei Max: „Aufhören bei ungefähr: hart“
  - Wörter: 6 moderat · 7 anstrengend · 8 hart · 9 sehr hart · 10 maximal.
- **Ziel-Tempo und Ziel-RPE** könnten sich widersprechen: Es gilt je Eintrag nur eins, das zuletzt gewählte.
- **„Nach RPE“** in der Zeile Arbeitsgewicht: das Gewicht aus 1RM, Wdh und Ziel-RPE (Nuzzo-Tabelle, RIR = 10 − RPE, auf 2,5 kg abgerundet, dann am Ort gerundet wie jede Last). 1RM 80 kg, 8 Wdh, RPE 7: 60 kg. Bei einem Schema zählt der Durchschnitt der Wdh. Zur Wahl steht es nur, wenn es etwas zu rechnen gibt: Ziel-RPE gewählt, feste Wdh, 1RM im Steckbrief, bei Körpergewicht auch Körpergewicht im Profil (dort rechnet es die Gesamtlast und daraus den Zusatz; passt keiner zur Übung, etwa Hilfe beim Box Jump, steht es nicht zur Wahl).
- Wer eine Ziel-RPE wählt und **noch kein Gewicht** hat („Ohne“ oder ein Bereich ohne Wert im Steckbrief), bekommt „Nach RPE“ von selbst. Ein vorhandenes Gewicht bleibt immer stehen, „BW“ auch: Körpergewicht ist schon eine Last. Danach zählt die Wahl: „Ohne“ bleibt „Ohne“, auch wenn man die RPE ändert.
- Darunter: „Aus deinem 1RM (80 kg) für 8 Wdh, ausgeruht gerechnet.“ und bei mehr als einer Runde „In späteren Runden fühlt es sich schwerer an.“ (Schema: „für im Schnitt 15 Wdh“).
- Das Gewicht **folgt** Wdh, Schema, Ziel-RPE, 1RM, Ort und Körpergewicht, auch im Briefing. Ein Gewicht mit ± oder getippt ist von Hand und bleibt. Über 35 Wdh samt Reserve (30 Wdh mit RPE 6 sind 34) kennt die Tabelle kein Gewicht, das man am Stück schafft; dann steht dort „Für so viele Wdh am Stück lässt sich kein Gewicht rechnen.“ Gibt es gerade nichts zu rechnen (Max, Zeit, zu viele Wdh, 1RM entfernt), steht „Ohne“ da; sind wieder feste Wdh oder ein 1RM da, kommt das Gewicht zurück. „Ohne“ bei der Ziel-RPE nimmt auch „Nach RPE“ weg.
- Arbeitsgewichte im Steckbrief ändern sich dadurch nie (E-077).

Test: `target-rpe.test.ts`, Endtest `editor.spec.ts`.

**Der Bereich folgt den Wdh** (E-323): Aus 10 Wdh Moderate werden mit 5 Wdh von selbst Heavy, egal ob man die Menge der Übung oder das Schema des Moduls ändert oder die Übung in ein anderes Modul zieht. Bei einem Schema zählt der Schnitt seiner Wdh.
- **Das Gewicht wechselt mit**, wenn es aus dem Steckbrief kommt, am Ort gerundet, beim Gewicht je Runde alle. Ein von Hand eingetragenes bleibt stehen, nur der Bereich wechselt.
- **Ein bewusst anderer Bereich bleibt,** mit dem Hinweis „5 Wdh passen zu Heavy, nicht zu Light.“ (beim Schema der Schnitt, „6,5 Wdh“) Passen die Wdh später doch zu ihm, folgt er ihnen wieder.
- **Ohne Wdh** (Max, Meter, Zeit) bleibt der Bereich stehen. Bekommt eine Übung mit Max feste Wdh, folgt er ihnen, wenn noch der vom Anfang gilt (Moderate).
- **„Als Text“:** Ändert man dort nur die Wdh, folgt der Bereich, das Gewicht bleibt, wie es im Text steht.
- „Ohne“, „BW“ und „Nach RPE“ haben keinen Bereich, dort ändert sich nichts. Gemachte Workouts und „Heute leichter oder schwerer“ ändern ihn nie: Dort bleibt das Gewicht, also auch sein Bereich.

Test: `tests/core/range-follow.test.ts`, Endtest `editor.spec.ts`.

**Was dem Steckbrief folgt** (E-188, E-189): Editor und Briefing zeigen immer den heutigen Stand, auch bei Beispielen und Plänen.
- **Last aus einem Bereich:** Gewicht, Anzahl gleichzeitig und Gesamtlast kommen aus dem Steckbrief, am Ort gerundet, egal ob sie dort vor oder nach dem Workout eingetragen, geändert (auch über „Nächstes Mal“ in Danach) oder entfernt wurden.
- **Name, Hinweis und Equipment** der Übung. Ist die Übung gelöscht, bleibt der Eintrag, wie er war.
- **Fest bleibt, was von Hand kommt:** Gewicht mit ± oder getippt, „Als Text“, „Ohne“, die Vorgaben der Beispiele. Ein Tipp auf den Bereich holt den Wert aus dem Steckbrief zurück. „Als Text“ ändert nur, was im Text anders dasteht: Alles Übrige einer Zeile bleibt, wie es war, auch gewähltes Equipment, Bereich (außer er folgt neuen Wdh, E-323), „Ohne“, Seiten, Ziel-Tempo und „Nach RPE“ (B-147). Notizen stehen nicht im Text und bleiben an ihrer Übung (E-049).
- **Körpergewichtsübung ohne Bereich** bleibt nur BW, auch wenn der Steckbrief später Gesamtlasten bekommt.
- **Erst später angelegte Übung** (Name aus dem Text): bekommt Bereich, Gewicht und Seiten wie beim Einfügen; eine Last aus dem Text bleibt.
- Den Editor nur zu öffnen speichert nichts. Gemachte Workouts ändern sich nie (P-25).

Test: `workout-edit.test.ts`, Endtests B-120 und B-123.

**Zusatz** (E-156, E-157): Körpergewichtsübungen bekommen Zusatzgewicht oder Hilfe direkt im Eintrag, aber nur, was im Steckbrief unter „Zusatz“ zur Übung passt. Zusatz-Arten (E-163): Dip Belt, Weight Vest, Backpack, Carry (getragene Last, z. B. Sandbag) geben Gewicht dazu, Band hilft. Zusatz ist immer optional: Die Übung braucht nur ihr eigenes Equipment. Ohne gewählten Zusatz zeigt das Blatt nichts davon.
- **Arbeitsgewicht-Bereich** BW · Heavy · Moderate · Light · Volume wie bei Gewichten; „BW“ = Standard ohne Bereich und Zusatz: der Bereich nimmt die Gesamtlast aus dem Steckbrief, der Zusatz ist Gesamtlast − Körpergewicht × Körperanteil (über null: Zusatzgewicht, unter null: Hilfe, sonst nur BW; ohne passenden Zusatz dieser Wirkung nur BW, B-059), am Ort gerundet; „BW“ im Steckbrief = nur BW. Neue Einträge bekommen den Bereich aus den Wdh automatisch, sobald die Übung eine BW-Gesamtlast hat; zählt der Eintrag Meter oder Zeit, startet er mit BW (E-174); der Hinweis bei Wdh ↔ Bereich-Widerspruch gilt auch hier.
- **Gesamtlast im Eintrag** (E-158, E-176): Nur eine Last **aus einem Bereich** (Heavy bis Volume mit Wert im Steckbrief) merkt sich die Gesamtlast. Im Briefing, im Editor und beim Ortswechsel rechnet die App ihren Zusatz aus dem aktuellen Körpergewicht neu und rundet am Ort: aus „BW + 20 kg“ bei 80 kg werden bei 75 kg „BW + 25 kg“. **Von Hand eingetragener Zusatz bleibt fest** (Zusatz-Chip, ±, „Als Text“, Beispiele wie Murph): „BW + 10 kg“ bleibt „BW + 10 kg“, Hilfe ebenso. Wer nach der Wahl eines Bereichs das Gewicht mit ± ändert, trägt es von Hand ein; der Bereich bleibt markiert (für Tempo und Bilanz), ein Tipp auf den Bereich holt den Wert aus dem Steckbrief zurück. Wechselt nur das Zusatz-Equipment bei gleichem Ziel, bleibt die Gesamtlast. **Nur BW bleibt nur BW** (E-174, B-089). Ohne Körpergewicht im Profil bleibt der Zusatz, wie er ist. „Als Text“ schreibt nur den Zusatz; beim Übernehmen behalten Einträge mit unverändertem Zusatz Bereich und Gesamtlast; die Zeilen einer Übung werden den bisherigen so zugeordnet, dass möglichst wenige als geändert, eingefügt oder gelöscht gelten (B-063, B-094).
- Zeile **„Zusatz“** mit Chips: **„Ohne“** und **ein Chip je Zusatz-Art** (E-163), die laut Steckbrief zur Übung passt und, wenn das Workout einen Ort hat, dort mit Gewichten vorhanden ist (eigenes Equipment der Art oder „Als Zusatz“ dieser Art, E-161); ohne Ort alle passenden Arten. Der Bereich bleibt beim Wechsel stehen; „Ohne“ mit Bereich = nur BW. Eine gewählte Art bleibt auch bei anderem Bereich und anderem Ort gewählt; ohne eigene Wahl nimmt die App an jedem Ort das erste passende (B-149).
- **Equipment je Art** (E-163): Hat der Ort mehrere Equipments der gewählten Art (z. B. zwei Dip Belts), darunter eine zweite Chip-Zeile mit ihren Namen; der Eintrag merkt sich genau dieses (`gearId`), sonst gilt das eigentliche der Art (Weight Vest für Weste), dann das erste in der Liste des Ortes. Wechselt der Ort und gibt es das Equipment dort nicht, gilt dort wieder diese Regel.
- **Kein passender Zusatz am Ort** (E-163): Dann gilt nur BW; das Ziel (Zusatz bzw. Gesamtlast) bleibt gespeichert. Zeile „BW ↓+13“, Blatt „Ziel BW + 13 kg · Home Gym hat keinen passenden Zusatz: nur BW“. Reicht das Gewicht nicht, gilt das schwerste vorhandene mit der Begründung „höchstens …“ (E-162). Liegt das Ziel unter der leichtesten Last, gilt, was näher ist: ab der Hälfte die leichteste, darunter nur BW mit „Ziel BW + 3 kg · Home Gym: Weight Vest mindestens 10 kg, darum nur BW“ (E-174, B-090).
- Gewählt: darunter **Gewicht ±**. Am Ort springt ± durch das, was dieses Equipment dort hergibt (Dip Belt: Leergewicht plus Scheiben; Bänder: was die Bänder einzeln oder kombiniert zählen), ohne Ort in 2,5-kg-Schritten. Erste Wahl = leichteste Last am Ort bzw. 10 kg; Wechsel zu anderem Equipment derselben Wirkung rundet den bisherigen Wert auf dessen Lasten (B-055).
- **Beschriftung der Last** überall (Zeile, Timer, Danach): „BW + 10 kg“, „BW − 25 kg“, mit Bereich ohne Zusatz „BW“. Gerät dazu: „Pull-up Bar + Dip Belt“, bei Bändern deren Namen („Pull-up Bar + Rot“). Bereitlegen trennt beides, siehe [Start](start.md).
- Wechselt der Ort (Editor oder Briefing), rundet die Last auf das Equipment dort; fehlt es dort, bleibt der Wert stehen (Hinweis „Am Ort fehlt“ gilt nur für die Art der Übung).

**Runden am Ort mit Ziel-Gewicht** (E-162, Tobi; Kennzeichnung nach dem Vorbild Liftosaur): Gilt für Gewichte und Zusatz.
- **Ziel** ist das eingegebene oder ausgewählte Gewicht: aus dem Steckbrief über den Bereich, aus „Als Text“ oder aus der Gesamtlast bei Körpergewicht (Zusatz = Gesamtlast − Körpergewicht × Anteil). **Genutzt** wird das, was das Equipment am Ort hergibt, gerundet nach seiner Einstellung (Abrunden/Aufrunden). Weicht beides ab, bleibt das Ziel im Eintrag gespeichert.
- Gerundet wird **immer vom Ziel aus**: Ein anderer Ort rechnet neu vom Ziel, „Kein Ort“ nutzt wieder das Ziel selbst. Ohne passendes Equipment am Ort gilt das Ziel.
- **±** wählt direkt ein vorhandenes Gewicht (am Ort) bzw. springt im Schritt (ohne Ort); das gewählte ist das neue Ziel, es gibt dann nichts zu kennzeichnen.
- **Kennzeichnung:** Zeile im Editor und Ablauf im Briefing zeigen das genutzte Gewicht mit Pfeil und Ziel: „24 kg ↓25“ (abgerundet) bzw. „28 kg ↑25“ (aufgerundet), für Vorleser „24 kg, abgerundet von 25 kg“. Im Blatt Eintrag unter dem Gewicht die Begründung: „Ziel 25 kg · Home Gym: Kettlebell 24 oder 28 kg, abgerundet“; liegt das Ziel außerhalb: „… Kettlebell höchstens 28 kg“ bzw. „mindestens 8 kg“. Timer, Bereitlegen und Danach zeigen nur das genutzte Gewicht.
- „Als Text“ schreibt das Ziel; beim Übernehmen rundet der Editor am Ort des Workouts. Der Text nennt beim Zusatz nur die Art („Dip Belt“), nicht das einzelne Equipment des Ortes, damit er an jedem Ort gilt. Bleibt der Zusatz im Text gleich, bleibt auch das gewählte Equipment (B-147); bei einem neuen Zusatz gilt das erste dieser Art.

**Gewicht je Runde** (E-102, E-125, E-262): Eine Übung kann jede Runde schwerer oder leichter werden, z. B. Deadlift 60, 70, 80 kg.
- Zeile **„Gewicht je Runde“** im Blatt Eintrag unter dem Gewicht: Gleich (Standard) · Schwerer · Leichter. Gewählt → Zähler **„kg je Runde“**, vorbelegt mit dem Abstand zum nächsten Gewicht am Ort (ohne Ort 2,5 kg), darunter alle Gewichte: „60-70-80 kg“. Die Zeile fehlt ohne Gewicht und bei nur einer Runde. Ist etwas am Ort gerundet, steht es darunter.
- **Welche Runde:** Mit Schema gehört jedes Gewicht zu seiner Stufe (5-3-1 mit 60-70-80 kg), auch wenn das Schema im AMRAP von vorn beginnt. Ohne Schema zählt die Runde, im AMRAP die getippte (P-04), in Intervallen und im EMOM im Wechsel jeder Einsatz der Übung.
- **Jedes Gewicht** kommt vom Ziel der ersten Runde aus und wird am Ort gerundet wie jede Last; ändert sich das erste, der Ort oder die Rundenzahl, ändern sich alle mit. Gibt es nichts Schwereres oder Leichteres, bleibt es beim letzten, ebenso ab der 51. Runde.
- **Körpergewicht:** schwerer heißt mehr Zusatz oder weniger Hilfe, über null hinweg, soweit der Zusatz zur Übung passt: „BW + 0-5-10 kg“.
- **Der Bereich wandert mit:** Bleiben die Wdh gleich, zählt jede Runde in Bilanz und Fortschritt für den Bereich, dessen Arbeitsgewicht ihrem Gewicht am nächsten liegt; schwerer nie in einen leichteren Bereich als den der ersten Runde, leichter nie in einen schwereren. Ändern sich mit dem Gewicht auch die Wdh (10-8-6-4-2), entscheiden die Wdh jeder Runde (E-321). Ein Hinweis, dass Wdh und Bereich nicht passen, erscheint hier nicht.
- **Anzeige:** Editor, Briefing und Blatt „Ablauf“ zeigen alle Gewichte, ab sechs kurz „60-65-70 … 95 kg“, im AMRAP ohne Schema offen „16-20-24 … kg“. Bereitlegen nennt jedes, im AMRAP so viele, wie Runden geschätzt sind. Den Bereich nennt die Zeile im Editor nur, wenn er in allen Runden gleich ist.
- **Als Text:** „5x Deadlift w/ 60kg +10kg je Runde“, leichter „-10kg je Runde“. Gelesen wird auch „w/ 60-70-80kg“. Bei ungleichen Schritten oder nur zwei Zahlen („16-24 kg“ ist oft ein Bereich) wird die Zeile gemeldet (B-206).

Test: `tests/core/ramp.test.ts`, Endtest `editor.spec.ts`.

**Arbeit je Runde** (E-102, E-265): In Intervallen kann die Arbeitszeit von Stufe zu Stufe länger oder kürzer werden, z. B. 60-45-30 s.
- Zeile **„Arbeit je Runde“** im Blatt Modul unter der Arbeit: Gleich (Standard) · Länger · Kürzer, wie beim Gewicht je Runde. Gewählt → Zähler **„Sekunden je Runde“**, mit 15 vorbelegt (weniger, wenn die Arbeit kürzer ist), in 5er-Schritten, darunter alle Zeiten: „60-45-30 s“.
- Aus „Runden“ wird dann **„Stufen“** (2 bis 50): In jeder Stufe kommt jede Übung einmal dran, „nacheinander“ je Seite einmal. 3 Stufen mit 3 Übungen sind 9 Runden; kommt eine Übung dazu, sind es 12. Darunter steht „Je Stufe jede Übung einmal: 9 Runden.“ Beim Umschalten bleibt die Rundenzahl, soweit sie aufgeht.
- Die Pause ist immer gleich lang. Die kürzeste Arbeit ist 5 s, die längste 3600 s; weiter lassen sich die Zähler nicht stellen.
- **Mengen:** Max wird je Stufe aus Tempo × Arbeitszeit geschätzt, Zeit-Übungen dauern so lange wie die Arbeit ihrer Stufe. Der Eintrag zeigt „60-45-30 s“.
- **Anzeige:** überall „60-45-30, Pause 15“ statt „9 × 60/15“, ohne Pause nur „60-45-30“, im Editor mit „Intervalle“ davor; ab sechs Stufen kurz „60-55-50 … 30“.
- **Als Text:** „Intervalle 60-45-30, Pause 15“. Gelesen wird auch „Intervals 60-45-30, rest 15“, „60-45-30 s on, 15 s off“, „Intervalle 3-2-1 min, Pause 1 min“ und „1:30-1:00-0:30“. Bei ungleichen Schritten („60-45-20“) wird die Zeile gemeldet, das Modul bekommt die erste Zeit (B-206).

Test: `tests/core/work-steps.test.ts`, Endtest `editor.spec.ts`.

**Einschub** (E-042, E-264): Eine Übung kommt alle X Minuten dran statt in jeder Runde, während das Modul weiterläuft, z. B. AMRAP 20, alle 4 min 10 Burpees. Was der Timer zeigt, steht in [timer.md](timer.md).
- Wahl **In jeder Runde** (Standard) · **Alle X Minuten** im Blatt Eintrag über der Dosis, bei For Time, AMRAP und AMRAP in der Restzeit. Gewählt → Zähler **„Alle (min)“**, 4:00 vorbelegt, in Schritten von 30 Sekunden, 0:30 bis 60:00; darunter „Erster Einschub nach 4:00. Die Uhr läuft weiter.“
- **Höchstens einer je Modul:** Hat das Modul schon einen, fehlt diese Wahl bei den anderen Übungen. EMOM und Intervalle haben eigene Fenster, dort gibt es keinen.
- Ein Einschub hat immer eine feste Menge. Schema, Max und Gewicht je Runde stehen bei ihm nicht zur Wahl; war etwas davon gewählt, gilt die mittlere bzw. die Standardmenge und das erste Gewicht. Ein neues Schema des Moduls ändert ihn nicht.
- Er steht im Modul **immer als letzte Zeile**, mit einem Uhr-Symbol statt der Nummer und „alle 4:00“. Nach oben und unten schieben lässt er sich nicht; ein Einschub, der in ein Modul ohne diese Möglichkeit kommt (anderer Timer, verschoben, dupliziert), wird dort eine normale Übung. Hat das Modul schon einen Einschub, behält es seinen.
- **Wie oft:** Der erste kommt nach dem ersten Abstand, der letzte vor dem Ende: AMRAP 20 mit 4 min sind 4 Einschübe, nicht 5. Jeder zählt als ein Satz in den Mengen je Muster; geschätzte Runden, Dauer und Bereitlegen rechnen ihn mit.
- Ein For Time braucht mindestens eine Übung in der Runde; ein AMRAP nur mit Einschub geht.
- **Anzeige:** im Briefing „10 Burpee · alle 4:00“, im Blatt „Ablauf“ „10 Burpee alle 4:00“.
- **Als Text:** „10x Burpee alle 4 min“. Gelesen wird auch „every 4 min“, „jede Minute“ und „alle 4 min: 10 Burpees“. Steht „Alle 4 min“ allein in einer Zeile oder mit Runden („Alle 4 min x 5“), ist es wie bisher ein eigenes Modul. Passt ein Einschub nicht (EMOM, ein zweiter, Max, noch kein Modul), wird die Zeile gemeldet (B-206).

Test: `tests/core/insert.test.ts`, Endtest `einschub.spec.ts`.

**Blatt Als Text:** Text eintippen/einfügen (Zusatz als „Pull-up w/ +10kg Weight Vest“ bzw. „w/ -25kg Band“, nur BW als „w/ BW“, Ziel-Tempo als „500m Row @ 2:00/500m“, „@ 5:00/km“, „@ 18cal/min“, „@ 900cal/h“, „@ 12m/10s“ (nur, wenn die Übung dieses Tempo hat), Ziel-RPE als „8x Front Squat @ RPE 7“ oder kurz „@7“ (unter 6 gilt 6, über 10 gilt 10, „@“ allein nur mit 6 bis 10; bei „RPE 7-8“ gilt 7; steht auch ein Ziel-Tempo da, gilt die RPE), das Equipment hinter der Last bleibt erhalten, E-156), Vorschau „2 Module · 5 Übungen“, unbekannte Namen mit Vorschlägen (meiste gemeinsame Wörter zuerst, bei Gleichstand die ähnlichere Schreibweise, E-171), Kopieren, Übernehmen (rückgängig machbar). Nie direkt starten.
- **Jede Eingabe bleibt speicherbar** (E-184, B-111): Werte außerhalb der Grenzen werden auf die Grenze gesetzt, „0 kg“ und „Cap 0“ gelten als nicht angegeben, mehr als 20 Module, 40 Übungen oder 50 Stufen fallen weg.
- **Übliche Schreibweisen** (B-112, B-164, E-246, B-224), deutsch und englisch, auch gemischt:

  | Was | Zum Beispiel |
  |---|---|
  | Name | „# Cindy“ oder die erste Zeile, die weder Timer noch Übung mit Menge ist; auch mit Timer oder Schema dahinter: „Cindy – AMRAP 20“, „Fran 21-15-9“, „Fran: 21-15-9 Thrusters and Pull-ups“ |
  | AMRAP | „AMRAP 20“, „15 min AMRAP“, „AMRAP: 12 min“, „AMRAP (12 min)“, „As many rounds as possible in 20 minutes of:“ |
  | EMOM | „EMOM 12 min“, „EMOM x 10“, „EMOM: 10 Runden“, „E2MOM 20 min“ und „E2MOM 20“ (= 10 Runden), „E2MOM x 10“, „E1:30MOM“, „Every 2 min for 20 min“, „Alle 90 s x 8“, „Alle 90 s, 8 mal“; „E2MOM“ und „Alle 2 min“ ohne Zahl sind 10 Runden |
  | EMOM im Wechsel | „EMOM 16: ungerade 12 Wall Balls, gerade 8 Pull-ups“, „EMOM 12 im Wechsel“ oder „alternating EMOM 12“, je Übung eine Zeile, auch „Min 1: 12 cal Row“, „Odd: 10 Burpees“. Es zählen die Nummern, nicht die Reihenfolge der Zeilen: „Min 1+2: Row, Min 3: Burpees“ sind Row, Row, Burpees. Fehlt ein Fenster, ist eines doppelt belegt, eine Pause oder hat es zwei Übungen, wird es gemeldet |
  | Death By | „Death By Burpees“: EMOM mit 20 Runden, jede Minute eine Wdh mehr; „Death By 10 m Run“: je 10 m mehr. Beendet wird von Hand |
  | For Time | „For Time 2 Runden“, „For Time: 3 Runden“, „For Time x 3“, „RFT 3“, „3x:“, „5 rds for time“, „3 Runden auf Zeit“, „3 Sätze“, „5 Runden à 10 Burpees“; auch in zwei Zeilen: „For Time (20 min cap)“, darunter „5 rounds of:“ |
  | Intervalle | „Tabata 6 Runden“, „Tabata 4x“, „Tabata 4 min“ (= 8 Runden), „Tabata 8 x 20/10“, „5 Runden 40/20“, „5x40s/20s“, „40/20 x 5“, „30 sec on, 30 sec off x 10“, in Minuten „5 x 3:00/1:00“, „4 x 4 min on, 2 min off“, „5 x 3 min, 1 min Pause“; reihum „3 Runden, 5 Stationen, 40/20“ und „5 Stationen à 40/20, 3 Runden“ (= 15 Intervalle); je Stufe kürzer oder länger „Intervalle 60-45-30, Pause 15“ (E-265) |
  | Schema | „21-15-9 For Time“, „For Time: 21-15-9 reps of:“ oder „21-15-9“ allein in einer Zeile, vor oder nach dem Timer; ohne Timer ist es For Time, auch mit Übung dahinter („21-15-9 KB Thrusters“). „10 bis 1“ und „10-9-8-…-1“ sind alle Stufen dazwischen, aufwärts nur ab 1. „8 bis 10 Push-ups“ und „8-10 Push-ups“ sind ein Bereich, es gilt die erste Zahl |
  | Cap | „Cap 12“, „Time Cap: 15:00“, „TC 15“, „(20 min cap)“, auch hinter dem Schema („21-15-9, Cap 12“), im Kopf oder in einer eigenen Zeile. Eine Zeit allein neben For Time ist das Cap: „RFT 20 min“, „For Time (20:00)“, „20 min for time“ |
  | Pause zwischen den Runden | „5 Runden For Time, Pause 3“ (Minuten) oder „…, Pause 90 s“ (E-186), „4 Runden, 2 min Pause“, „Rest 1 min between rounds“ in einer eigenen Zeile; auch „1 min Pause“ als letzte Zeile im Absatz der Runden, direkt unter den Übungen. „5 x 500 m Row, 2 min Pause“ sind 5 Runden For Time mit Pause. Bei „1-2 min Pause“ gilt die erste Zahl |
  | Pause als Modul | „Pause 2“, „2 min rest“: in einem eigenen Absatz, wie die App es schreibt, oder ohne Leerzeile direkt vor dem nächsten Timer |
  | Rolle | „Buy-in: …“, „Cash-out: …“ (= Buy-out), „Aufwärmen: …“ (= Warm-up) oder allein in einer Zeile vor dem Timer |
  | Menge | vorn oder hinten: „15x KB Swing“, „KB Swing x 15“, „400 m Run“, „Run 400 m“, „2k Row“, „1 mile Run“ (1600 m), „50 ft Handstand Walk“ (15 m), „0:30 Plank“ |
  | Last | „24kg“, „@ 24 kg“, „2x24kg“, „95 lb“ (auf 0,5 kg umgerechnet: 43 kg), je Runde anders „60-70-80kg“, „60kg +10kg je Runde“ |
  | Werte für Männer/Frauen | „24/16 kg“, „15/12 cal“, „15/10 Pull-ups“: Es gilt der erste |
  | Seiten | „je Seite“, „each arm“, „10/10 DB Snatch“ |
  | Mehrere Übungen in einer Zeile | „10 Burpees, 15 KB Swings, 200 m Run“, auch mit „+“, „und“ oder „and“, wenn jede mit einer Menge beginnt oder jede in der Bibliothek steht: „21-15-9 KB Thrusters und Pull-ups“. Wdh ohne eigene Zahl sind die der Übung davor; zählt eine der beiden Sekunden, Meter oder Kalorien, gilt die Vorbelegung („7 Burpees, Plank“). „and“ und „und“ im Namen lesen sich wie „&“: „KB Clean and Press“; „KB Clean and Press and Pull-ups“ sind zwei |
  | Listen | „- …“, „1. …“, „2) …“, auch vor einem Timer: „A) EMOM 10“ |

- **Nichts fällt still weg** (B-206): Was mit einer Zahl dasteht und nirgends hinpasst, ein Cap oder eine Rundenpause bei einem Timer, der das nicht hat, eine Anzahl, die zu keinem Timer passt („AMRAP 10, 3 Runden“), und eine Übung nach einer Pause ohne neuen Timer stehen unter dem Textfeld: „Zeile 4: „10 Thrusters“ fehlt im Workout.“ Zählwörter wie „Runden“ werden nie zu einer Übung (B-225). „Meintest du …“ steht nur da, wenn es ähnliche Übungen gibt.
- **Hin und zurück ändert nichts** (B-113): Was der Text nicht zeigt (Übergang, eigener Titel, letzte Pause), bleibt beim Übernehmen am passenden Modul; Einheit und Faktor stehen ausgeschrieben.

**PC ab 1100 px:** drei Spalten (Bibliothek · Workout · Bilanz mit Bereitlegen und „Briefing und Start“); Ziehen aus der Bibliothek und zwischen Modulen mit Linie an der Zielstelle; Tastatur Alt+↑/↓, Entf, Strg+Z, Strg+Umschalt+Z / Strg+Y, „/“ sucht. Bei offenem Blatt, auch bei Ort, Löschen und Übernehmen, gelten Strg+Z, Strg+Y und „/“ nicht (B-201).

### Module speichern (E-285)

Ein Modul, das man wieder braucht (Warm-up, Finisher), speichert man einmal und setzt es in jedes Workout ein. Eingesetzt wird **immer eine Kopie**: Was man danach am Workout ändert, ändert das gespeicherte Modul nicht, und umgekehrt.

**Speichern:** Taste **„Modul speichern“** im Blatt Modul, für jede Rolle und jeden Timer. Sie fehlt, solange keine Übung im Modul steht, bei Pause und beim „AMRAP in der Restzeit“, der nur mit dem Modul davor läuft.
- Blatt „Modul speichern“ mit dem Namen (1–60 Zeichen). Hat das Modul schon einen eigenen Titel, steht er da. Darunter steht, wo es dann zu finden ist: „Steht dann bei „+ Modul“ unter Warm-up. Eingesetzt wird immer eine Kopie.“
- Der Name ist der **eigene Titel** des Moduls. Er steht danach auch im Workout am Modul und im Timer.
- **Gibt es den Namen schon** (Groß- und Kleinschreibung egal), steht statt des Hinweises: „„Ganzer Körper“ gibt es schon. Workouts, in denen es steht, bleiben beim Ersetzen gleich.“ Die Taste heißt dann **„Ersetzen“**. So ändert man auch den Inhalt: einsetzen, ändern, unter demselben Namen speichern.
- Danach schließen beide Blätter, unten steht 8 Sekunden lang „„Ganzer Körper“ gespeichert · Rückgängig“. Rückgängig stellt her, was vorher gespeichert war; der Titel im Workout bleibt.
- Gespeichert wird alles am Modul: Timer, Schema, Übungen mit Menge, Last, Seiten, Zielen und Notizen, nur nicht der Übergang zum nächsten Modul.

**Einsetzen:** Taste „+ Modul“. Ohne gespeicherte Module legt sie wie immer gleich ein leeres an. Sonst öffnet sie das Blatt **„Modul hinzufügen“**:
- Gruppen nach Rolle in der Reihenfolge Warm-up · Buy-in · Hauptteil · Finisher · Buy-out · Cool-down, darin nach Name; leere Gruppen fehlen, eine unbekannte Rolle steht unter Hauptteil. Je Zeile Name, Inhalt („For Time · 3 Runden · 8 Goblet Squat 12 kg · 8 Push-up · 30 s Plank“), rechts die Dauer und +.
- Mit Ort am Workout stehen die Lasten wie dort. Was dort nicht geht, steht in seiner Gruppe unten, blasser und mit Grund („Am Ort fehlt: Rower“). Einsetzen geht trotzdem.
- Der Fuß bleibt stehen: **„Bearbeiten“** und **„Leeres Modul“** (wie ohne gespeicherte Module).
- Antippen setzt eine Kopie ein und zeigt sie. Sie kommt **nach ihrer Rolle** an die passende Stelle: hinter das letzte Modul, dessen Rolle in der Reihenfolge oben davor kommt oder gleich ist. Ein Warm-up steht also vorn, ein Cool-down am Ende. Eine Pause zählt wie Hauptteil, und ein „AMRAP in der Restzeit“ bleibt immer direkt hinter seinem Modul. Danach geht es direkt weiter.
- Steht im Workout noch ein **unberührtes leeres Modul**, wie es ein neues Workout mitbringt, nimmt ein Hauptteil dessen Platz ein.
- Lasten aus einem Bereich folgen dem Steckbrief von heute und runden am Ort des Workouts, von Hand eingetragene bleiben (siehe „Was dem Steckbrief folgt“ oben).
- Unten steht „„Ganzer Körper“ eingesetzt · Rückgängig“, das nimmt nur dieses Modul wieder heraus. Verlässt man den Editor, geht die Leiste mit. Rückgängig oben im Editor geht ebenso.

**Bearbeiten:** Blatt „Gespeicherte Module“, dieselben Gruppen. Antippen öffnet „Modul ändern“ mit dem Namen (ein Name, den ein anderes trägt, geht nicht) und **„Modul löschen“** mit Rückfrage. Workouts bleiben beim Umbenennen und Löschen, wie sie sind.

Das alles gilt auch beim Anpassen eines geplanten Workouts. Wird eine Übung gelöscht, bleibt sie im gespeicherten Modul stehen, wie in jedem Workout.

## Regeln

- **Schätzung der Dauer und Wdh** (E-184): Jede Runde zählt mit ihrer eigenen Menge (Leiter „1 bis 10“, B-103); Zeit-Übungen, auch neben Wdh im selben Modul (B-244), und Intervalle haben keinen geschätzten Pausenanteil; im Intervall zählt eine einseitige Übung einfach (B-104). Beim „AMRAP in der Restzeit“ läuft der Übergang davor in der gemeinsamen Uhr (B-105).
- „Seite je Runde“ wechselt in Intervallen jedes Mal, wenn die Übung drankommt, nicht nach der Rundennummer (B-106).
- Kein Speicherfehler nur in der Konsole (P-19): Fehler beim Sichern stehen im Editor unter dem Namen; schlägt das Sichern beim Verlassen fehl, steht die Meldung oben auf der nächsten Seite.
- Zahlen und Daten nur über `num`, `kg`, `shortDate` (P-14), auch Zähler wie „Workouts · 42“ und das 1RM-Datum („17. Dez“).
- Alle Texte in `de.ts` (P-23), auch „Cap“ und „Runde/Runden“ im Modulkopf.

## Abweichungen (Code ≠ Spezifikation, offen)

Keine bekannten.

## Offen

- [Annahme] Beispiele und Klassiker lassen sich nicht löschen oder ausblenden; „Anpassen“ macht eine eigene Kopie.
