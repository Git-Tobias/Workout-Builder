# Tab Profil

Adressen `#/profil`, `#/profil/orte`, `#/profil/ort/<id>`, `#/profil/ort/<id>/auswahl`, `#/profil/ort/<id>/equipment/<gid>`, `#/profil/ort/<id>/scheiben/<sid>`. Quelle: E-098..E-101, E-136, E-151..E-154, E-199..E-201, E-224, E-241, E-274, E-286, E-291, E-331, E-341, Doku 14, Vorbild Liftosaur (Gyms), Entwürfe O-Koerpergewicht, OE-* (E-154).

Alles hier wird **sofort** gespeichert (keine Speichern-Taste), außer in Eingabe-Blättern, die mit ihrer eigenen Taste übernehmen. Körpergewicht und Ausstattung bleiben nur auf dem Gerät (E-007).

## Profil (`#/profil`, Tab-Seite)

1. Titel „Profil“.
Fünf Karten, sortiert nach dem, worauf sie wirken (E-200, E-217): erst das Training, dann die Vorschläge, dann der Timer, dann die App selbst, zuletzt die Testdaten. Das Wort „Einstellungen“ steht nirgends: Jede Karte nennt, was sie einstellt.

2. Karte **Training**:
   - **Körpergewicht** „82 kg · 17. Dez“ bzw. „nicht eingetragen“ → Blatt: Zahl 20–400 (Komma erlaubt), darunter die letzten fünf Einträge. Hinweis „kg, gilt ab heute“. Speichern legt einen Eintrag mit heutigem Datum an; ein zweiter Eintrag am selben Tag ersetzt den ersten.
   - **Pausiert** „2 Muster · 2 Übungen“ bzw. „nichts“ → Blatt, siehe [unten](#pausieren-e-286).
   - **Orte und Equipment** „2 Orte“ bzw. „noch kein Ort“ → Orte.
   - **Pausenanteil** „49 %, aus Ergebnissen“, „40 %, üblich“ bzw. „45 %, eigener Wert“ → Blatt, siehe [unten](#pausenanteil-e-099-e-266).
3. Karte **Vorschläge** (E-217; was sie bewirken, steht unter [Planen](kalender.md) und [Heute](heute.md)):
   - **In Planen:** Bis Wochenziel (Standard) · Freie Tage · Aus. Darunter ein Satz zur Wahl: „So viele, wie zum Ziel der Einheiten fehlen.“, „An jedem freien Tag einer.“, „Planen zeigt keine Vorschläge.“
   - **An diesen Tagen:** sieben Tasten Mo bis So, Standard alle an. Fehlt bei „Aus“.
   - **Dauer** „ohne Grenze“ (Standard) → Blatt „Wie lang höchstens?“ wie auf Heute. Gilt in Planen und als Anfang auf Heute.
   - **Fragezeichen neben „Vorschläge“** (E-218, E-269) → Blatt „So wählt die App aus“ mit der Regel in sechs kurzen Punkten: fehlende Muster, Erholung, Umfang, keine großen Sprünge, Abwechslung, Vorlieben. Es zeigt nur, was unter [Welches Workout passt](heute.md#welches-workout-passt-e-063-e-217-e-218) steht.
4. Karte **Timer**:
   - **Farben:** Blau (Standard) · Grün und Rot (E-341). Vor jedem Namen stehen zwei Punkte in den Farben, die der Timer dann hat: links Arbeit, rechts Pause. Darunter „Arbeit blau, Pause dunkel.“ bzw. „Arbeit grün, Pause rot.“ Gilt sofort, auch für ein unterbrochenes Workout; wo welche Farbe steht, sagt [timer.md](timer.md#farben-e-341).
   - **Klänge:** Aus · Leise · Normal (Standard) · Laut. Jede Wahl außer „Aus“ spielt einmal den Startton in dieser Lautstärke. Derselbe Umschalter steht im Timer unter „Mehr“ ([timer.md](timer.md)).
   - **Endspurt** „Klopfen 10 Sekunden vor Ende der Arbeit“: Schalter, Standard an (E-201; wann genau, steht in [timer.md](timer.md)). Einschalten spielt das Klopfen einmal vor. Stehen die Klänge auf „Aus“, steht darunter „Die Klänge sind aus.“
   - **Vibration** „Bei jedem Tipp, bei Start, Wechsel und Ende“: Schalter, Standard an (E-224; was wann vibriert, steht in [timer.md](timer.md)). Einschalten vibriert einmal zur Probe. Die Zeile fehlt auf Geräten, die nicht vibrieren können: PC und iPhone (Safari kann es nicht).
   - **Vorlauf** „Sekunden bis zum Start“: Zähler 0–60 in Fünferschritten, Standard 10. Bei 0 beginnt das Workout sofort.
   - **Vorbereitung** „Sekunden vor Zeit-Übungen wie Plank“: Zähler 0–10, Standard 3 (E-123). Bei 0 beginnt die Zeit sofort.
   - Vorlauf und Vorbereitung gelten ab dem nächsten Start; ein laufendes oder unterbrochenes Workout behält seine.
5. Karte **App**:
   - **Darstellung:** System (Standard) · Hell · Dunkel. Gilt sofort für die ganze App, auch für Timer und Danach, und schon beim Öffnen der App. Bei System steht darunter „Wie am Handy oder PC eingestellt.“; stellt das Handy um, folgt die App ohne Neuladen.
   - **Kalender öffnet mit:** Woche (Standard) · Monat · Planen (E-095). Gilt für den Tab Kalender in der Leiste ([kalender.md](kalender.md)). Links wie der Wochenblock auf Heute führen weiter genau dorthin, was sie nennen.
   - **Figur:** Männlich (Standard) · Weiblich, darunter „Für die Körperregionen im Fortschritt.“ ([kalender.md](kalender.md#figur-e-291), E-291).
   - **Standardinhalte** „alle sichtbar“ bzw. „1 ausgeblendet“ → Blatt, siehe [unten](#standardinhalte-e-274).
   - **Fehlerbericht** „Version 267 · 31. Dez“ → Blatt, siehe [unten](#fehlerbericht-e-331). So sieht man, ob eine neue Fassung schon da ist.
6. Karte **Testdaten** (E-241), siehe [unten](#testdaten-e-241).

Was hier gewählt wird, gilt nur auf diesem Gerät. Unlesbare gespeicherte Werte fallen einzeln auf den Standard zurück. Lässt sich etwas nicht speichern, steht der Fehler direkt darunter (P-19).

Test: `tests/core/settings.test.ts`, `tests/e2e/settings.spec.ts`.

## Pausenanteil (E-099, E-266)

So viel der Zeit verschnauft man in For Time und AMRAP. Die App lernt ihn aus den Ergebnissen, damit Dauer und Runden zu einem passen. Üblich sind 40 %.

**Blatt „Pausenanteil“:** der Satz „So viel der Zeit verschnaufst du in For Time und AMRAP. Damit schätzt die App Dauer und Runden.“, darunter der Umschalter **Aus Ergebnissen** (Standard) | **Eigener Wert**.
- **Aus Ergebnissen:** der Wert, darunter „Mittlerer Wert der letzten 5 Ergebnisse:“ und je Ergebnis eine Zeile Workout · Datum · Anteil, neueste zuerst. Unter drei Ergebnissen steht statt des Werts, wie viele noch fehlen: „Noch 2 For Times oder AMRAPs, dann rechnet die App mit deinem Wert. Bis dahin mit 40 %, üblich für die meisten.“
- **Eigener Wert:** Zähler „Anteil in %“, 0 bis 80 in 5er-Schritten, vorbelegt mit dem Wert, der gerade gilt.

**Was als Ergebnis zählt:**
- Nur das Modul, das für das Workout steht ([verlauf.md](verlauf.md)), und davon nur das Endergebnis: bei For Time die Zeit, bei AMRAP die Runden und Wdh. Zeiten je Runde und Tipps auf Übungen spielen keine Rolle. Wer das Ergebnis korrigiert, korrigiert den Anteil mit.
- **Rechnung:** Anteil = 1 − Arbeitszeit ÷ Zeit. Arbeitszeit ist die gemachte Menge beim Tempo der Übung; Rundenpausen, Zeit-Übungen wie Plank und Laufen, Rudern, Rad und SkiErg sind vorher abgezogen. Beispiel Fran: 3:20 Arbeit in 6:25 sind 48 %.
- Es gelten die letzten **zehn** Ergebnisse, davon der mittlere Wert (Median), auf ganze Prozent. Ein Ausreißer ändert fast nichts. Schneller als das Tempo der Übungen zählt als 0 %.
- **Zählt nicht:** vorzeitig beendet, am Cap geendet, ein AMRAP ohne Runden, Nachgetragenes ohne eigenes Ergebnis, Übungen mit „Max“ (die Menge ist nur geschätzt), nur Zeit-Übungen, nur Ausdauer, und mehr als 80 % (dann fehlen getippte Runden).

**Wirkt überall, wo die App Zeit, Runden oder Wdh vor dem Workout schätzt:** Editor, Briefing, Bibliothek, Kalender, Vorschläge und Nachtragen. Vergangenes ändert sich nicht.

Test: `tests/core/rest-share.test.ts`, Endtest `settings.spec.ts`.

## Pausieren (E-286)

Was gerade nicht geht oder nicht guttut, bleibt eine Zeit lang außen vor: einzelne **Übungen** und ganze **Muster**, mit Enddatum oder ohne. Ein Muster ist hier immer mit Richtung gemeint (Push V, nicht Push). Test: `tests/core/pause.test.ts`, `tests/e2e/pause.spec.ts`.

**Wo:** eine Übung in ihrem [Steckbrief](bibliothek.md#pausieren-im-steckbrief-e-286), ein Muster nur hier. Die Übersicht hier zeigt beides.

**Blatt „Pausiert“:**
- **Bewegungsmuster:** je pausiertem Muster eine Zeile mit Symbol, Name, „bis 10. Jan · noch 14 Tage“ (am letzten Tag „letzter Tag“) bzw. „seit 28. Dez · ohne Enddatum“ und der Taste **„Aktivieren“**. Darunter „Noch eins pausieren:“ und jedes übrige Muster als Chip; ist keines pausiert, „Antippen pausiert ein Muster.“ Ein Chip öffnet die Wahl der Dauer.
- **Übungen:** ebenso, nach Name, ohne Symbol. Darunter „Weitere pausierst du in ihrem Steckbrief.“, ohne eine „Übungen pausierst du in ihrem Steckbrief.“
- **Zeile antippen** öffnet die Wahl der Dauer, um sie zu ändern.
- **„Aktivieren“** gilt sofort. Die Zeile bleibt mit „wieder aktiv“ und **„Rückgängig“** stehen, bis man das Blatt schließt, denn die Leiste [Rückgängig](README.md#rückgängig-e-225) läge darunter.

**Blatt „KB Swing pausieren“** (Dauer; läuft schon eine Pause, heißt es „KB Swing ist pausiert“):
- Oben, was es bewirkt: „Wird nicht vorgeschlagen, bleibt aber wählbar.“; beim Muster „Betrifft 14 Übungen, z. B. Strict Press, Dip.“ und „Keine Vorschläge, aber weiter wählbar.“, dazu das Wochenziel (B-259): „Das Wochenziel entfällt, wenn die Pause bis Sonntag reicht.“, bei Push und Pull, solange die andere Richtung am Sonntag aktiv ist, „Das Wochenziel für Push bleibt und gilt für Push H.“
- **Ohne Enddatum** · **1 Woche** · **2 Wochen** · **4 Wochen**, je mit dem letzten Tag („bis So 10. Jan“), und **Eigenes Datum**. Ein Tipp genügt: Das Blatt schließt, unten steht „KB Swing pausiert“ mit Rückgängig (aus der Übersicht geöffnet nicht, dort steht die neue Zeile mit „Aktivieren“).
- **Eigenes Datum** öffnet „Pausieren bis einschließlich“: fünf Wochen ab dieser, mit Pfeilen für spätere. Vergangene Tage sind gesperrt.
- Läuft schon eine Pause, ist ihre Dauer gewählt, und darunter steht **„Aktivieren“** (aus der Übersicht geöffnet nicht, dort steht es in der Zeile). Eine neue Dauer rechnet ab heute; „seit“ bleibt der erste Tag.

**Regeln:**
- **„Bis 10. Jan“ ist der letzte pausierte Tag.** Am 11. ist alles von selbst wieder aktiv. 1 Woche ab Mo 28. Dez endet also So 3. Jan.
- **Eine Übung ist pausiert, sobald eines ihrer Muster es ist.** Hat sie auch eine eigene Pause, gilt diese als Grund, sonst die Muster-Pause, die am längsten läuft, bei Gleichstand die ihres ersten Musters. Jede wird für sich aktiviert; läuft dann noch die eines Musters, steht statt „wieder aktiv“ „noch über Hinge pausiert“ (B-258).
- **Was Pausiertes bewirkt:** Es kommt in keinem [Vorschlag](heute.md#welches-workout-passt-e-063-e-217-e-218) vor, steht in jeder [Übungsliste](bibliothek.md#übungen) unten, bleibt aber wählbar. Geplantes bleibt geplant und bekommt im [Briefing](start.md#briefing--startid) einen Hinweis. Gemachtes ändert sich nicht. Einen Ersatz sucht die App nicht.
- **Wochenziel:** Wer ein Muster pausiert, muss es nicht schaffen. Ziele gibt es nur für die ganze Familie; bei Push und Pull fällt das Ziel erst weg, wenn **beide Richtungen** pausiert sind, sonst gilt es für die andere. Es zählt der **Sonntag** der Woche: Ist das Muster dann noch pausiert, hat es in dieser Woche kein Ziel; endet die Pause vorher, bleibt es. Das eingetragene Ziel geht nicht verloren und gilt nach der Pause wieder. Vergangene Wochen bleiben, wie sie waren ([Wochenziele](kalender.md#wochenziele-kalendertagziele-vollbild-ohne-leiste)).
- **Die App sagt auf [Heute](heute.md#aufbau-von-oben) Bescheid:** wenn eine Pause abgelaufen ist, und bei einer ohne Enddatum nach vier Wochen einmal, ob sie weiterlaufen soll.
- Eine gelöschte Übung verschwindet auch aus der Übersicht. „Auf Standard zurücksetzen“ ändert Pausen nicht.

## Standardinhalte (E-274)

Was die App mitbringt, ist fest eingebaut: Man kann es ausblenden und ändern, aber nie verlieren. Test: `tests/e2e/collections.spec.ts`, `tests/core/library-edit.test.ts`.

**Blatt „Standardinhalte“:**
- **Sammlungen anzeigen:** je mitgelieferter Sammlung (Beispiele, KB-Komplexe, The Girls, Heroes) ein Schalter mit „5 Workouts“ darunter, Standard an. Er wirkt sofort.
  - **Ausgeblendet** heißt: Ihre Workouts fehlen überall, wo man eines wählt: Start, Bibliothek, Filter, Planen, Nachtragen, Vorschläge und „In 12 Workouts“ im Steckbrief.
  - **Es bleibt**, was schon geplant oder gemacht ist, samt Briefing und Verlauf, und jedes Workout daraus, das in einer [eigenen Sammlung](start.md#sammlungen-e-273-e-274) steht. Solange etwas ausgeblendet ist, steht darunter „Workouts daraus bleiben sichtbar, wenn sie in einer eigenen Sammlung sind.“
- **Standardübungen:** „3 Übungen geändert“ bzw. „Alles auf Standard.“
- **„Auf Standard zurücksetzen“** (gesperrt, wenn nichts geändert und nichts ausgeblendet ist) fragt nach und setzt dann alle Standardübungen zurück und blendet alle Sammlungen wieder ein.
  - Es gilt dieselbe Regel wie beim Zurücksetzen [einer einzelnen Übung](bibliothek.md#übung-bearbeiten--neu-bearbeiten-vollbild-ohne-leiste): Gewichte, 1RM, Max-Wdh, Tempo und Favoriten bleiben. Es bleiben auch eigene Übungen, Workouts, gespeicherte Module und Sammlungen, Pläne und Verlauf.
  - Kein Name steht danach zweimal da (B-253): Heißt inzwischen eine eigene Übung wie die Standardübung, behält diese ihren geänderten Namen.
  - Standard-Workouts brauchen kein Zurücksetzen: „Anpassen“ ändert nie das Original, sondern legt eine Kopie an.

## Fehlerbericht (E-331)

Was Claude braucht, um einen Fehler nachzustellen, in einem Text zum Kopieren. Die App verschickt und speichert ihn nicht. Test: `tests/app/report.test.ts`, `tests/e2e/report.spec.ts`.

**Version:** die Nummer der letzten Änderung an der App auf GitHub („267“ für PR 267) und ihr Tag. Änderungen nur an Doku oder Tests ergeben keine neue Version, und kein Handy lädt dafür neu. Ein Stand, der noch nicht gemerged ist, zeigt statt der Nummer seine Kurzkennung.

**Blatt „Fehlerbericht“:** der Satz „Zum Einfügen in eine Nachricht. Trainings- und Körperdaten stehen nicht darin.“, darunter der ganze Text, dann **„Fehlerbericht kopieren“**, danach „Kopiert“. Geht das Kopieren nicht, steht der Grund darüber, und der Text lässt sich von Hand markieren.

**Was darin steht:**
- Zeitpunkt, Version mit Uhrzeit und Kurzkennung,
- Größe der Ansicht, hell oder dunkel, installiert oder im Browser, der Browser,
- die letzten **fünf** verschiedenen Fehler seit dem Öffnen, der neueste zuletzt: Uhrzeit, Adresse der Seite, die Meldung wie in der App, die Stellen im Code. Derselbe Fehler auf derselben Seite steht einmal da, mit „3-mal“. Ohne Fehler: „Fehler seit dem Öffnen: keine“.

Nach dem Neuladen beginnt die Liste leer. Deshalb steht „Fehlerbericht kopieren“ auch auf der Seite, die bei einem [Programmfehler](README.md#wenn-etwas-nicht-speichert-oder-lädt) erscheint.

## Testdaten (E-241)

Damit man alles ausprobieren kann, ohne wochenlang zu trainieren. Eine Karte mit einem Satz und einer Taste. Test: `tests/app/test-data.test.ts`, `tests/adapters/test-data.test.ts`, `tests/e2e/test-data.spec.ts`.

- **„Testdaten laden“** (darüber „Workouts, Pläne, Verlauf, Ziele und Orte zum Ausprobieren. Was du selbst angelegt hast, bleibt.“) legt alles auf einmal an, passend zum heutigen Tag. Danach steht dort „Geladen am 25. Dez.“ und die Taste **„Testdaten entfernen“**.
- **„Testdaten entfernen“** fragt nach und nimmt alles wieder weg, auch was man daran geändert hat, und Pläne und Ergebnisse, die zu einem Test-Workout gehören. Eigenes bleibt. Kopien, die man selbst angelegt hat, sind Eigenes.
- Sind schon welche da, etwa aus einem zweiten Fenster, ändert erneutes Laden nichts.
- Wer Testdaten für einen neuen Tag will, entfernt sie und lädt sie neu.
- Klappt es nicht, ist nichts davon gespeichert, und der Grund steht in der Karte bzw. im Blatt (P-19).

**Was kommt:**

| Was | Inhalt |
|---|---|
| Workouts | rund 20 eigene mit verschiedenen Namen: jeder Timer, jede Rolle, Seiten, Zeit, Meter, Kalorien, Zusatz und Band, Ziel-RPE, „Nach RPE“, Ziel-Tempo, eine Übung, die es nicht in der Bibliothek gibt, ein sehr langer Name, eins ohne Übungen, eins, das am Ort nicht geht, zwei Entwürfe |
| Verlauf | die letzten zwölf Wochen mit zwei bis fünf Einheiten, eine davon ganz ohne, dazu einzelne bis zum Vorjahr. Mit und ohne Bewertung, Cap erreicht, vorzeitig beendet, leichter als geplant, angepasst, nachgetragen, freies Training, mehrere Male dasselbe Workout |
| Pläne | heute eins, morgen frei, übermorgen zwei, dazu in den nächsten Wochen; in der letzten Woche ein verpasstes |
| Wochenziele | die letzten fünf Wochen, diese und die nächsten zwei; davor und danach keine |
| Orte | Garage, Box und Park mit Equipment, Scheiben und einer Bedingung |
| Gewichte | Arbeitsgewichte, 1RM und Max-Wdh für die Übungen darin, allgemeine Werte (E-007) |
| Körpergewicht | vier Einträge |
| Sammlungen | drei eigene: Urlaub, Hyrox-Vorbereitung und Tests, auch mit mitgelieferten Workouts; gibt es den Namen schon, kommt sie nicht dazu |
| Gespeicherte Module | sechs für Warm-up, Hauptteil, Finisher und Cool-down, eins davon mit Rower, den die Garage nicht hat; gibt es den Namen schon, kommt es nicht dazu |

**Eigenes hat Vorrang:** Eine Übung, die schon ein Gewicht, 1RM oder Max-Wdh hat, behält alles, wie es ist. Eine Woche mit eigenen Zielen behält sie. Körpergewicht kommt nur dazu, wenn noch keines eingetragen ist.

## Orte (`#/profil/orte`, Unterseite)

Kopfzeile Zurück; Titel „Orte und Equipment“ mit Untertitel „Jeder Ort hat sein eigenes Equipment. Ein Workout nutzt die Gewichte seines Ortes.“ Liste der Orte (Name, „12 Equipment · 1 Bedingung“) → Ort. Ohne Orte ein Hinweis. Taste **„Ort anlegen“** → Blatt Name (1–40 Zeichen) → legt einen **leeren** Ort an (kein Equipment) und öffnet ihn.

Es gibt **keinen aktiven Ort** mehr (E-154): Welcher Ort gilt, bestimmt das Workout.

## Ort (`#/profil/ort/<id>`, Unterseite)

Kopfzeile Zurück · **„Umbenennen“**. Titel = Name, darunter „12 Equipment · 1 Bedingung“.

1. **Hantelscheiben** (E-154, Tobi; ganz oben, E-155): Scheiben-Sätze dieses Ortes, je Zeile Symbol · Name („50 mm“) · „1,25–20 kg · 14 Stück“ bzw. „noch keine Gewichte“ → Scheiben-Satz. Taste **„Scheiben-Satz anlegen“** → Blatt: Durchmesser als Chips **50 mm** (Standard, Olympic) · **30 mm** · **25 mm** oder eigener Name (1–40 Zeichen); „Anlegen“ öffnet den Satz. Ohne Sätze: „Noch keine Hantelscheiben. Equipment mit Scheiben nutzt dann nur eigene.“
2. **Equipment** an diesem Ort, zwei Gruppen „Mit Gewichten · n“ und „Ohne Gewichte · n“ (Entwurf B, E-151); je Zeile Symbol · Name · was hier vorhanden ist („8–24 kg · 6 Stück“; mit Scheiben „20 kg + 50 mm“, ohne Leergewicht nur „50 mm“; ohne Gewichte „2 Stück“, bei einem Stück nichts, E-174) · Pfeil → Equipment am Ort. Ohne Equipment: „Noch kein Equipment. Wähle aus, was es hier gibt.“
3. Taste **„Equipment auswählen“** → Auswahl (Unterseite).
4. **Bedingungen**: je Bedingung eine Zeile mit Symbol ⇄, „Nur eins gleichzeitig“ mit den Namen („Rower · Airbike“) → Blatt zum Ändern oder **Löschen**. Taste **„Bedingung anlegen“** → Blatt mit dem Satz „Nur eins gleichzeitig: Workouts, die zwei davon brauchen, sind hier nicht machbar.“: Equipment dieses Ortes abhaken, mindestens 2; „Anlegen“. Mit weniger als zwei Stück Equipment ist die Taste gesperrt, darunter steht „Eine Bedingung geht erst ab zwei Stück Equipment.“ Ohne Bedingungen ein Satz: „Geht etwas nicht gleichzeitig, z. B. aus Platzgründen? Lege dafür eine Bedingung an.“
5. **„Kopieren“** (Blatt Name, Vorschlag „Name (Kopie)“; kopiert Equipment mit allen Einstellungen, Scheiben-Sätze und Bedingungen) und **„Ort löschen“** mit Rückfrage → zurück zur Liste (P-13). Workouts mit diesem Ort haben danach „kein Ort“.

## Equipment auswählen (`#/profil/ort/<id>/auswahl`, Unterseite)

Kopfzeile Zurück · **„Fertig“**; Titel „Equipment“, Untertitel = Ortsname.

1. **Standard-Equipment** (fest in der App, E-166: für jede Übung des Startbestands das etablierte Equipment, keine Maschinen außer Ergometern), in Gruppen mit Überschrift, je Zeile Symbol · englischer Name · darunter klein der deutsche Begriff, wenn er anders lautet · Haken rechts. Hantelscheiben stehen als Scheiben-Sätze auf der Ortsseite.
   - **Freie Gewichte:** Kettlebell, Dumbbell, Barbell, Sandbag, Wall Ball, Medicine Ball, Slam Ball.
   - **Bank, Box, Rack:** Bench, Plyo Box, Squat Rack.
   - **Körpergewicht:** Pull-up Bar, Rings, Dip Bar (E-155), Parallettes, GHD, Climbing Rope, Jump Rope.
   - **Ausdauer:** Rower, Airbike, SkiErg, BikeErg, Sled, Outdoor Run, Treadmill.
   - **Zusatz** mit dem Satz „Gewicht oder Hilfe bei Körpergewichtsübungen.“: Weight Vest, Dip Belt, Backpack, Loading Pin, Resistance Band. Antippen schaltet um und speichert sofort. Abwählen von Equipment mit eingetragenen Gewichten fragt nach („Bei „Kettlebell“ sind schon Gewichte eingetragen. Abwählen verwirft sie.“); es fällt auch aus den Bedingungen des Ortes.
2. **Eigenes Equipment** dieses Ortes (falls vorhanden) mit Haken an, Abwählen = vom Ort löschen (Rückfrage).
3. Taste **„Eigenes Equipment anlegen“** → Blatt: **Symbol** (Raster), **Name** (1–40 Zeichen), **Nutzbar als** und **Als Zusatz** wie in den Blättern der Equipment-Seite unten (gleiche Gruppen, Zeilen und Erklärungen), **Gewichte** als Liste mit Auswahlpunkt wie das Blatt „Gewichte“ unten (Standard „Keine“). „Anlegen“ fügt es dem Ort hinzu und öffnet es.

Neue Auswahl startet mit den Vorgaben aus Doku 14 (Gewichte, Leergewicht), aber ohne eingetragene Gewichte. Eigenes Equipment mit einem Namen, den es schon gibt (Groß- und Kleinschreibung egal, „sled“ = „Sled“), ist dasselbe Equipment für Übungen (E-165, E-166). Heißt eigenes Equipment wie Standard-Equipment („sled“), ist es nutzbar als dieses: der Standard-Chip ist gewählt und gesperrt, auch nach dem Umbenennen; der eigene Name steht dann nicht noch einmal unter „Eigenes“.

## Equipment am Ort (`#/profil/ort/<id>/equipment/<gid>`, Unterseite)

Kopfzeile Zurück · **„Fertig“**. Titel = Symbol + Name, darunter „Home Gym · 8–24 kg · 6 Stück“ (was es dort gibt, wie in der Liste des Ortes). **Alles gilt nur für diesen Ort** (E-154: der Dip-Gürtel im Home Gym kann anders sein als in der Box).

Reihenfolge von oben (E-155, E-164, E-166: erst, was das Equipment ist, dann womit es wiegt, dann welche Last möglich ist): Abschnittstitel „Einstellungen · nur Home Gym“, dann

1. **Wofür** (eine Karte ohne Titel): bei eigenem Equipment **Name** und **Symbol**; dann, bei eigenem Equipment und Standard-Equipment mit einer Übungsart (also nicht bei Zusatz wie Weight Vest, Dip Belt, Backpack, Loading Pin, Resistance Band), zwei Zeilen mit Wert:
   - **Nutzbar als** („Sandbag · Kettlebell“, sonst „keiner“) → Blatt **„Nutzbar als“**: ein Satz „Übungen, die eines davon brauchen, können es nutzen.“, darunter das Equipment, das Übungen brauchen, als Chips in denselben Gruppen wie bei der Auswahl, ohne Zusatz (**Freie Gewichte** · **Bank, Box, Rack** · **Körpergewicht** · **Ausdauer** mit Running statt Outdoor Run und Treadmill) · **Eigenes** (eigenes Equipment aller Orte mit anderem Namen, nur wenn es welches gibt; z. B. „Schlitten“ nutzbar als „Sled“, E-165); mehrere wählbar (E-155, E-152). Eigenes Equipment ist immer unter seinem eigenen Namen nutzbar: Sein Chip unter „Eigenes“ ist gewählt und gesperrt, darunter „Unter seinem eigenen Namen immer nutzbar.“; der Wert der Zeile nennt den Namen zuerst („Sled · Barbell“) (E-165). **Umbenennen** nimmt Übungen und anderes Equipment mit, die den alten Namen nutzen, solange kein anderes eigenes Equipment mehr so heißt. Die eigene Art von Standard-Equipment ist gesperrt, darunter „Sandbag bleibt als Standard-Equipment immer gewählt.“
   - **Als Zusatz** („Carry“, sonst „nein“) → Blatt **„Als Zusatz“** (E-161, E-163): ein Satz „Im Editor bei Körpergewichtsübungen als Zusatz wählbar.“, darunter je Zusatz-Art eine Zeile mit Haken, Name und Beispiel: **Dip Belt** „Hängt am Gürtel, z. B. Pull-up, Dip“ · **Weight Vest** „Am Oberkörper, z. B. Push-up, Run“ · **Backpack** „Auf dem Rücken, z. B. Step-up, Run“ · **Carry** „In der Hand oder auf der Schulter, z. B. Lunge“ · **Resistance Band** „Hilft, macht leichter, z. B. Pull-up“; mehrere wählbar. Ist „Gewichte“ auf „Keine“ und eine Art gewählt, steht im Hinweis-Ton darüber „Wirkt erst mit Gewichten.“ Gewählt heißt: Das Equipment dient bei Körpergewichtsübungen als dieser Zusatz (z. B. Sandbag als Carry bei Lunges), bleibt aber normales Equipment seiner Übungsarten. Übungen mit diesem Equipment als Gerät haben ohnehin keinen Zusatz (Gewicht-Gerät, E-159).
2. **Gewichte** (eine Karte): erste Zeile **„Gewichte“** mit Wert → Blatt „Gewichte“ (Liste mit Punkt; Erklärung nur, wo der Name allein nicht reicht, E-164):
   - **Keine** (ohne Erklärung).
   - **Einzeln** – „Jedes Stück ein Gewicht, z. B. Kettlebell“.
   - **Scheiben je Seite** – „Stange mit Scheiben links und rechts, z. B. Barbell“.
   - **Scheiben an einer Stelle** – „z. B. Loading Pin, Dip Belt“.
   - **Bänder** – „Jedes Band zählt als kg-Wert“.
   Wechsel fragt nach, wenn Gewichte eingetragen sind („Gewichte ändern“), und verwirft sie dann. Einen Schalter „Mit Gewichten“ gibt es nicht (E-166).
   Darunter in derselben Karte:
   - **Keine:** **Anzahl Stück** 1–20.
   - **Scheiben (beide):** **Anzahl Stück** 1–20 (z. B. 2 verstellbare Dumbbells; jedes Stück bekommt seine eigenen Scheiben), Zeile **„Leergewicht“** („zählt zur Last“, Blatt kg ≤ 500) und **Scheiben**: je Scheiben-Satz des Ortes ein Chip („50 mm“, „30 mm“) und „eigene“. Ohne eigene Wahl gilt der Satz „50 mm“, sonst der erste. Hat der Ort keine Sätze, gibt es keine Wahl: gleich die eigene Liste und ein Hinweis mit Taste „Scheiben-Satz anlegen“.
3. **Liste** darunter:
   - **Einzeln:** Karte mit Spaltenköpfen „Gewicht“ · „Anzahl“; je Zeile Gewicht · − Anzahl + · **X** (entfernt das Gewicht). Anzahl 1–99, auch eingetippt (E-320). Taste **„+ Gewicht“** (ganze Zeile, E-233) → Blatt **„Gewichte hinzufügen“**.
   - **Scheiben mit „eigene“:** dieselbe Liste mit Kopf „Eigene Scheiben“.
   - **Bänder** (wie Liftosaur): je Zeile Farbpunkt · Name (leer = Farbe) · „zählt als 15 kg“ · − Anzahl + · X, die Anzahl auch eingetippt (E-320). Zeile antippen → Blatt **„Band ändern“**, Taste **„+ Band“** (ganze Zeile, E-233) → Blatt **„Band hinzufügen“**: Farbe aus Gelb · Orange · Rot · Schwarz · Lila · Grün · Blau · Grau (vorgewählt die erste noch freie), Name (höchstens 40 Zeichen, leer = Farbe), **„Zählt als kg“** (über 0 bis 500), Anzahl; „Übernehmen“. Darunter Schalter **„Bänder kombinierbar“** (Standard an: mehrere Bänder zugleich, ihre Werte zählen zusammen; aus: immer nur ein Band).
4. **Mögliche Last** (nicht bei „Keine“): leichteste Last · kleinster Schritt · schwerste Last, sonst „Noch keine Last möglich: Gewichte oder Scheiben eintragen.“ Bei „Scheiben je Seite“ darunter: „Je Seite eine Scheibe: der Schritt ist zwei kleinste Scheiben.“ (Barbell mit 2 × 20 kg: Schritt 40; Dip Belt „an einer Stelle“: Schritt 20.) In derselben Karte **Rundung** „Abrunden“ | „Aufrunden“ mit Erklärung darunter: „Schwerstes Gewicht bis zum Ziel.“ bzw. „Leichtestes Gewicht ab dem Ziel.“ Kein „Körpergewicht einrechnen“ und kein „tragbar“ am Equipment (E-156): Zusatzgewicht und Hilfe wählt der Eintrag im Editor.
5. **„Vom Ort entfernen“** mit Rückfrage (entfernt es auch aus Bedingungen des Ortes) → zurück zum Ort.

**Blatt „Gewichte hinzufügen“** (E-155; die Zifferntastatur am Handy hat kein „/“, kein Leerzeichen, kein Minus): oben Umschalter **Einzeln** | **Von–bis**.
- **Einzeln:** ein Feld „Gewicht in kg“, Taste **„Hinzufügen“** fügt hinzu, leert das Feld und zeigt „Hinzugefügt: 12 kg“; so geht das nächste sofort. **„Fertig“** schließt.
- **Von–bis:** drei Felder „Von kg“ · „Bis kg“ · „Schritt kg“, darunter die Vorschau „4 · 8 · 12 kg (3 Gewichte)“; höchstens 60 Gewichte, bis 500 kg, auf 10 g genau (B-150). „Hinzufügen“ fügt alle hinzu und schließt.
- Beide: **„Anzahl je Gewicht“** (1–99, Standard 1, bei Scheiben 2); ein schon vorhandenes Gewicht bekommt die neue Anzahl.

## Scheiben-Satz (`#/profil/ort/<id>/scheiben/<sid>`, Unterseite)

Kopfzeile Zurück · **„Fertig“**. Titel = Name des Satzes („50 mm“), darunter Ortsname und „Hantelscheiben“. Gewichtsliste wie bei Einzeln (−/+ je Gewicht, „+ Gewicht“), Standard-Anzahl 2 je Gewicht, Hinweis „Anzahl = Stück insgesamt“. **„Umbenennen“** (Blatt 1–40 Zeichen) und **„Satz löschen“** mit Rückfrage; Equipment, das ihn nutzt, fällt auf den Standard-Satz zurück. Gilt nur für diesen Ort.

## Regeln

- Fehler beim Speichern stehen im offenen Blatt (Name, Körpergewicht, Kopieren …), sonst auf der Seite ([README](README.md#wenn-etwas-nicht-speichert-oder-lädt)).
- Jede Änderung am Equipment eines Ortes ändert nur ihr eigenes Feld auf dem gespeicherten Stand: Schnell nacheinander Getipptes überschreibt sich nicht (B-067, B-202).
- Zahlen und Texte nur über `num`/`kg`/`shortDate` und `de.ts` (P-14).
- **Namen englisch** wie die Übungen (E-154), Liste und Gruppen oben unter „Equipment auswählen“. Begriffe der Oberfläche: [begriffe.md](begriffe.md). Arten für Übungen ebenso (Laufen = „Running“). Deutsch nur klein in der Auswahl.
- **Jede Übung funktioniert immer** (E-154), mit oder ohne Equipment, mit oder ohne Ort. Equipment und Orte schränken nie ein, sie liefern nur Gewichte zum Runden, Bereitlegen und den Ortsfilter.
- **Welches Equipment eine Übung an einem Ort nutzt:** automatisch das erste, das ihre Art erfüllt („nutzbar als“, E-152; zuerst eines mit genau dieser eigenen Art, Wall Ball vor Medicine Ball). Eine eigene Wahl je Übung und Ort gibt es nicht (E-168). Run und Shuttle Run brauchen „Running“. Die Anzahl gleichzeitig (z. B. 2 Kettlebells) kommt aus dem Steckbrief (Doku 14); die Automatik nimmt zuerst Equipment, von dem es genug gibt.
- **Machbar an einem Ort** (für den Ortsfilter, E-151): Jede Übung des Workouts mit Equipment hat am Ort eines **in der Anzahl gleichzeitig** (was die Automatik wählt), und keine Bedingung wird verletzt. **Genug** heißt (E-166): bei „Keine“ und Scheiben mindestens so viele Stück; bei „Einzeln“ ein Gewicht mit mindestens so vielen Stück (Double KB braucht 2 × dasselbe), ohne eingetragene Gewichte zählt es als genug; Bänder zählen immer als genug. Weiteres Equipment braucht ein Stück. Eigene Namen vergleicht die App ohne Groß- und Kleinschreibung. Eine Bedingung „nur eins gleichzeitig“ ist verletzt, wenn das Workout zwei oder mehr ihrer Equipments braucht: Es gibt Arten, die am Ort nur von Equipments dieser Bedingung erfüllt werden, und kein einzelnes dieser Equipments erfüllt sie alle. Das gilt fürs ganze Workout, auch über Module hinweg. Ob das Gewicht schwer genug ist, prüft der Filter nicht: das zeigt die Last im Editor und Briefing („24 kg ↓32“, E-162).
- **Übernahme beim Update (E-154):** Jeder Ort bekommt eine eigene Kopie der bisherigen Katalog-Einstellungen seines Equipments (Gewichte, Rundung, Nutzbar als, Symbol, Name); Gewichte und Anzahl bleiben; die bisherigen Hantelscheiben eines Ortes werden sein Satz „50 mm“. Eigenes Katalog-Equipment wird eigenes Equipment an jedem Ort, an dem es ausgewählt war. Equipment, das an keinem Ort ausgewählt war, und „ausgeblendet“ fallen weg. Der bisher aktive Ort wird zum Ort aller vorhandenen eigenen Workouts, damit sich Gewichte nicht ändern.

## Abweichungen (Code ≠ Spezifikation, offen)

Keine bekannten.

## Offen

Nichts. Was beschlossen, aber noch nicht gebaut ist (z. B. Sync, Export), steht in [einer Liste](../grundlagen/17-mvp.md#beschlossen-aber-noch-nicht-gebaut-stufe-2).
