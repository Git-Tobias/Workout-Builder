# Spezifikation – die Bauanleitung je Tab

Die Grundlagen-Dokumente (`docs/grundlagen/`) erklären **warum**. Die Spezifikation beschreibt **was genau**: Für jede Seite steht hier, was sie zeigt, was jede Taste tut, welche Zustände und Grenzfälle es gibt und welche Regel dahintersteckt. Ziel (Tobi, 17.12.2026): Aus diesen Dateien lässt sich die App jederzeit vollständig neu bauen, ohne raten zu müssen.

## Regeln

- **Erst die Spezifikation, dann der Code.** Jede Änderung an Verhalten oder Oberfläche ändert zuerst die passende Datei hier, dann kommen Tests aus genau diesen Sätzen, dann der kleinste Code, der sie erfüllt. Kein App-PR ohne aktualisierte Spezifikation.
- **Ein Satz = eine prüfbare Regel.** Wo möglich nennt der Satz den Test, der ihn prüft (`Test:`).
- **Lücken sichtbar machen.** Was noch nicht geklärt ist, steht als `[F-xx]` (Frage an Tobi) oder `[Annahme]` (Vorschlag von Claude). Was der Code heute anders macht als hier beschrieben, steht unter „Abweichungen“ der Seite, bis es behoben ist.
- **Stand** in der Tabelle unten = letzter Abgleich von Spezifikation und App. Der letzte Abgleich aller Tabs war am 28.12.2026 (Gesamtprüfung, B-301 bis B-303).
- **Beschlossen, aber noch nicht gebaut** steht nicht hier, sondern in [einer Liste in Doku 17](../grundlagen/17-mvp.md#beschlossen-aber-noch-nicht-gebaut-stufe-2). Diese Dateien beschreiben nur, was die App heute tut.
- Texte stehen wörtlich in `src/i18n/de.ts`; hier steht nur, welcher Text wo erscheint, wenn er für das Verhalten wichtig ist.

## Begriffe

| Begriff | Bedeutung |
|---|---|
| **Tab** | einer der fünf Punkte der Leiste unten: Heute, Bibliothek, Start, Kalender, Profil (E-098). Start ist der erhöhte Mittelknopf. [Am PC](#am-pc-e-303) steht die Leiste links |
| **Tab-Seite** | die Seite, die ein Tab öffnet: breiter Titel (40 px), Leiste unten sichtbar |
| **Unterseite** | aus einem Tab geöffnet (Steckbrief, Editor, Briefing, Wochenziele …): Kopfzeile mit Zurück, ruhiger Titel; Vollbild-Unterseiten ohne Leiste, Aktionen in fester Leiste unten |
| **Modus** | Timer und Danach: ganzer Bildschirm, keine Leiste, kein Zurück-Pfeil; die Zurück-Taste des Geräts beendet nie ein Workout (siehe unten) |
| **Karte** | ein abgerundeter Kasten auf einer Seite |
| **Blatt** | schiebt sich von unten über die Seite (Auswahl, Bearbeiten) |

## Öffnen und Zurück (E-187, E-190, E-223)

**Zurück schließt immer nur den letzten Schritt.** Das gilt überall gleich für die Zurück-Taste und -Geste des Handys, die Zurück-Taste des Browsers und den Pfeil oben links. Ein Schritt ist alles, was man geöffnet hat: jede Seite, jeder Reiter (Workouts/Übungen, Woche/Monat/Fortschritt/Verlauf) und jedes Blatt, auch ein Blatt über einem Blatt.

- Beispiel: Bibliothek › Workout › Anpassen › Modul. Zurück schließt das Modul, dann den Editor, dann das Briefing und landet in der Bibliothek.
- **Selbst geschlossen zählt nicht mehr:** Ein Blatt, das man mit „Fertig“, „Abbrechen“, Tipp daneben, Wischen nach unten oder Escape schließt, kommt bei Zurück nicht wieder. Escape schließt wie Zurück nur das oberste Blatt.
- **Speichern, Löschen und Anlegen schließen, was damit erledigt ist** (P-13): Zurück führt nie in ein erledigtes Formular oder Blatt und nie auf eine Seite von etwas Gelöschtem.
- **Kein eigener Schritt** ist, was nur die Anzeige ändert: Filter, Suche, ein anderer Tag, eine andere Woche, ein anderer Monat.
- **Workout läuft** (P-11): Zurück öffnet das Menü „Mehr“, noch einmal schließt es. In „Danach“ fragt Zurück wie die Taste „Verwerfen“ nach: „Ergebnis verwerfen?“ (E-209). Nach dem Workout steht man auf der Seite vor dem Briefing.
- **Zurück bleibt im Tab** (E-223): Ein Tipp in der Leiste unten ist ein Wechsel, kein Schritt. Zurück geht nur durch das, was man seit diesem Tipp geöffnet hat, dann zu Heute, und von Heute aus verlässt die Taste des Geräts die App. Beispiel: Bibliothek › Übung, dann Kalender › Monat, dann Profil: Zurück führt zu Heute, das nächste Zurück aus der App.
- **Der Tab, in dem man schon ist,** führt an seinen Anfang und nach oben, egal wie tief man darin war.
- **Was man auf einer Seite antippt, bleibt ein Schritt,** auch wenn es zu einem anderen Tab gehört: Vom Wochenblock auf Heute führt Zurück zu Heute, von der Übung über ein Workout zurück zur Übung.
- **Link direkt geöffnet:** Ohne Seite davor führt der Pfeil auf die passende Übersicht; die Taste des Geräts verlässt die App.
- Nach dem Neuladen ist ein offenes Blatt zu; die Schritte davor bleiben.

Test: `tests/e2e/back.spec.ts`.

- **Was man öffnet, beginnt oben:** jede Seite, jeder Modus und jedes Blatt, egal wie weit die Seite davor gescrollt war.
- **Lange Listen antworten sofort** (E-256): Workouts und Übungen zeigen die ersten 30 Zeilen gleich, der Rest folgt von selbst darunter, ohne dass etwas springt.
- **Zurück führt an die Stelle, an der man war**, z. B. zur angetippten Übung in der Liste. **Suche und Filter** der Liste stehen noch da (B-176); auch nach einem Workout. Wer den Tab neu öffnet, sieht wieder die ganze Liste (E-171); innerhalb der Bibliothek [bleiben sie immer](bibliothek.md#suche-und-filter-e-244) (E-276).
- **Nach dem Workout** beginnt die Seite, auf der man landet, oben.
- **Wechsel innerhalb derselben Kalender-Seite** (anderer Tag, andere Woche, anderer Monat), mit Pfeil oder Wisch (E-226), öffnet nichts: Die Seite bleibt stehen.
- „Modul duplizieren“ öffnet das Blatt der Kopie, also oben.

Test: `tests/e2e/scroll.spec.ts`.

## Beim Scrollen (E-346)

Auf jeder Seite bleibt oben eine Zeile von 56 px stehen: wo man ist und was man dort am häufigsten braucht. Ungescrollt sieht alles aus wie vorher.

- **Tab-Seiten und Danach:** Der große Titel gleitet beim Scrollen klein in diese Zeile, so weit, wie man scrollt. Darunter steht klein die wichtigste Angabe:

| Seite | unter dem Titel | rechts |
|---|---|---|
| Heute | der Tag | – |
| Woche, Monat | Zeitraum; der ATP-Name fehlt dann | „Zu heute“, Pfeile |
| Fortschritt | Zeitraum als Taste, darunter seine Tage, enger gesetzt ([E-349](kalender.md#fortschritt-kalendertagfortschritt-tab-seite-e-203)) | „Zu heute“, Pfeile |
| Verlauf | Monat, der gerade oben steht („Dezember · 15“) | Lupe |
| Bibliothek, Start | Abschnitt der Liste, der gerade oben steht („The Girls“) | Lupe, **+** |
| Profil | – | – |
| Danach | Name und Brutto-Zeit | „Workout fortsetzen“ oder „Runde zurück“, solange es angeboten wird |

Was neben den Tasten keinen Platz hat, endet mit „…“.

- **Unterseiten:** Die Kopfzeile mit Zurück und der Textaktion bleibt stehen. Ist die Überschrift aus dem Bild, steht ihr Text klein darin, darunter das Wichtigste dazu: Dauer und Muster im Briefing, Muster im Steckbrief, Datum im Ergebnis, Zeitraum in Planen, der Ort bei Equipment, Scheiben-Satz und Auswahl.
- **Editor und [Formulare](#formulare-e-249):** Speichern, Abbrechen und im Editor Rückgängig sind immer da. Im Editor steht statt „Workout bauen“ der Name des Workouts mit seiner Dauer, sobald das Namensfeld aus dem Bild ist.
- **Suche und Treffer:** Mit Suche oder Filter nennt die Zeile statt des Abschnitts die Treffer („3 von 42 Workouts“), sobald sie aus dem Bild sind. Die Lupe klappt das Suchfeld auf, siehe [Suche im Kopf](bibliothek.md#suche-im-kopf-e-347).
- **Passt die Seite ganz auf den Bildschirm,** steht der Titel groß da, auch wenn man gescrollt aus einer längeren Woche dorthin blättert (B-349).
- **Nichts springt:** Was unter dem Kopf steht, bewegt sich nur mit dem Finger. Was im Kopf steht, gibt es nur einmal, auch für Vorleser.
- **Nichts verschwindet darunter:** Was die Tastatur ansteuert, worin man tippt und wohin die App springt, landet unter dem Kopf. Ebenso Fehlermeldungen, auch die für die ganze App, und die Wochen in der Tabelle der Wochenziele. Umgekehrt verdeckt keine Meldung den Kopf (B-346).
- Mit „Bewegung reduzieren“ und in Browsern, die das Gleiten nicht können, steht der kleine Titel da, sobald der große aus dem Bild ist.
- Filter, Umschalter und Tage bleiben nicht stehen: Sie nähmen der Liste zu viel Platz.

Test: `tests/e2e/head.spec.ts`.

## Blatt (E-221)

- **Offenes Blatt, feste Seite:** Solange ein Blatt offen ist, scrollt die Seite darunter nicht, egal wo man wischt. Liegt ein Blatt über einem Blatt, steht auch das untere fest. Ist das Blatt länger als sein Platz, scrollt nur das Blatt; an seinem Ende bleibt es stehen. Am PC springt die Seite beim Öffnen nicht zur Seite (Fenster ab 600 px).
- **Der Kopf** (Griff und Titel) bleibt beim Scrollen oben im Blatt stehen. Ungescrollt verdeckt er nichts vom Inhalt darunter (B-249).
- **Nach unten wischen schließt:** Wer den Kopf nach unten zieht, zieht das Blatt mit. Ab 80 px oder nach einem kurzen schnellen Wisch schließt es, sonst springt es zurück. Am PC geht dasselbe mit der Maus.
- Wischen tut genau dasselbe wie Tipp daneben: Getippte Zahlen sind übernommen, eine Rückfrage ist abgebrochen, bei Blatt über Blatt schließt nur das obere.
- Im Inhalt des Blattes scrollt Wischen nur, es schließt nie.
- **Der erste Tipp wirkt** (B-247): Nach dem Wischen, egal ob das Blatt dabei schließt, tut gleich der nächste Tipp, was er soll. Dasselbe gilt nach dem Wischen im Kalender.

Test: `tests/e2e/sheet.spec.ts`.

## Einmal ist einmal (B-257, B-301)

- **Doppelt getippt zählt einmal:** Der zweite schnelle Tipp auf dieselbe Stelle gilt nur derselben Taste. Hat der erste die Seite gewechselt, ein Blatt geöffnet oder geschlossen oder eine Zeile entfernt, trifft er nichts, was jetzt zufällig dort liegt.
- **Was anlegt, speichert oder zurückführt, läuft nur einmal,** bis es fertig ist: ein neues Workout, eine Kopie, ein Plan, ein Satz Gewichte, eine Seite zurück. Auch Enter zweimal schnell in einem Feld speichert nur einmal.
- Wo eine Taste nur weiterzählt oder blättert (− und +, Pfeile), zählt weiter jeder Tipp. Im laufenden Timer gilt ein strengerer [Schutz](timer.md#regeln) (E-344). − und + zählen auch [gedrückt gehalten](bibliothek.md) weiter (E-340).
- **Scheitert das Speichern,** steht der Grund dort, wo man getippt hat: im offenen Blatt, sonst auf der Seite (P-19). Er verschwindet mit dem nächsten Versuch.

Test: `tests/e2e/once.spec.ts`, `tests/e2e/collections.spec.ts` (B-257).

## Fragezeichen (E-269)

Ein kleines **?** im Ring, grau wie Nebenschrift, steht direkt neben dem Wort, das eine Frage aufwirft. Antippen öffnet ein Blatt mit einem oder zwei Sätzen, einem kleinen Bild aus Bausteinen der App und bei Bedarf ein paar Stichworten. Geht es nur um Wörter zur Wahl, steht statt des Bildes je Wort ein Satz mit Beispiel (E-319). Zurück schließt nur dieses Blatt, auch über einem anderen Blatt; an den Eingaben ändert sich nichts. Vorleser hören „Erklärung: Belastung“.

**Nur wo alle vier Punkte zutreffen**, sonst bleibt es bei einem klaren Namen oder einem kurzen Satz:
1. Der Inhalt wirft eine Frage auf, die der Name nicht beantwortet.
2. Ein kurzer Satz reicht nicht.
3. Die Antwort ändert, was man einträgt oder wie man eine Zahl liest.
4. Sie ist immer dieselbe. Was vom Eingetragenen abhängt („Schwerstes Gewicht bis zum Ziel.“), steht offen da.

Höchstens eins je Karte. Nie im Timer, nie an Zeilen einer Liste.

| Erklärung | Wo | Bild |
|---|---|---|
| **Ziel-RPE** | Blatt Eintrag, neben „Ziel-RPE“ | 6 bis 10 mit ihrem Wort; bei Wdh daneben, wie viele ungefähr noch gingen (10 − RPE), sonst wie gut man noch sprechen könnte |
| **Gesamt-RPE** | Danach, Ergebnis bearbeiten, Nachtragen, neben „Gesamt-RPE“ | ≤5 bis 10 mit ihrem Wort und wie gut man noch sprechen konnte; mit Warm-up oder Cool-down eine Leiter von ≤2 bis 10 für beide Reihen (E-280) |
| **Warm-up und Cool-down** (E-339) | Blatt Modul, neben dem Satz unter der Rolle; bei einem Workout nur daraus auch Briefing und Ergebnis-Seite neben „zählt nicht mit“ und statt der Gesamt-RPE neben dem Hinweis (Danach, Ergebnis bearbeiten, Nachtragen) | Tabelle, was „Im Workout“ und was „Allein“ zählt: Einheit und Minuten, Belastung, Muster und Sätze, Verlauf |
| **Nächstes Mal** | Danach, neben dem Titel der Karte (E-288) | 12 Wdh mit 24 kg → 8 Wdh mit 28 kg |
| **Belastung** | Karte „Belastung der Woche“ (Woche, Planen); Fortschritt, Karte mit den Gesamtwerten, solange „Belastung“ und keine Woche gewählt ist | 20 Minuten × RPE 8 = 160, dazu der Satz zu Warm-up und Cool-down (E-280); bei „Belastung der Woche“ dazu der Balken mit gemacht, geplant und Schnitt |
| **Sätze mit Gewicht** (E-321) | Fortschritt: Karte mit den Gesamtwerten, solange „Sätze“ und keine Woche gewählt ist, und Karte „Bewegungsmuster“ neben „Sätze mit Gewicht“ (Bereiche, Figur) | die vier Bereiche mit ihren Wdh, darunter „Welcher Bereich“, „Was zählt“ und „Alle zusammen“ (E-324) |
| **Last** | Steckbrief, neben dem Titel der Karte „Last und Tempo“ bzw. „Last“, wenn sie Arbeitsgewichte oder Zusatz hat | mit Gewicht: Vorschlag aus 1RM 100 kg; bei Körpergewicht: 80 kg + 10 kg Dip Belt = 90 kg |
| **Bewegungsmuster** | Übung bearbeiten, im Blatt Bewegungsmuster neben dem Hinweis | Push H, Push V, Pull H, Pull V mit Richtung und Beispielen |
| **Kategorie** eines Workouts (E-319) | Blatt „Filter“ der Workouts, neben „Kategorie“ | Hybrid, Ausdauer, Power, Strength, Bodyweight mit je einem Satz und Beispiel; die Grenzen für Wdh sind dieselben, nach denen der Filter sucht |
| **Kategorie** einer Übung (E-319) | Blatt „Filter“ der Übungen und Übung bearbeiten, neben „Kategorie“ | Warm-up, Mobility, Skill, Explosiv, Grip mit je einem Satz und Beispielen, im Filter auch „Ohne Sprünge“ |
| **So schätzt die App** | Bilanz im Editor; Briefing neben den Zeiten, wenn dort „≈“ steht | 6:00 Arbeit + 4:00 Verschnaufen = ≈ 10:00, darunter der eigene Pausenanteil; in der Bilanz auch, welche Sätze zählen (E-322) |
| **So wählt die App aus** | Profil, neben „Vorschläge“ | die sechs Regeln, je mit Symbol |

**Kommt etwas Neues in die App** (Wort, Zahl, Feld, Karte), werden die vier Punkte oben dafür durchgegangen. Treffen alle zu, bekommt es eine Erklärung und eine Zeile in dieser Tabelle; sonst nicht. Ändert sich eine Regel, wird ihre Erklärung mit geändert (P-41).

Test: `tests/e2e/help.spec.ts`; `tests/app/help.test.ts` findet offene Hinweissätze über 90 Zeichen.

## Formulare (E-249)

Übung bearbeiten, Nachtragen, Ergebnis bearbeiten und Wochenziele gelten erst mit „Speichern“. Überall sonst (Editor, Orte, Equipment, Einstellungen) ist jede Änderung sofort gespeichert.

- **Kopf:** Abbrechen · Titel · **Speichern**, auf allen vieren gleich und [beim Scrollen immer da](#beim-scrollen-e-346). Ein langer Titel endet mit „…“.
- **Nichts geht mit einem Tipp verloren:** Ist etwas geändert, fragen „Abbrechen“ und Zurück erst nach: „Änderungen verwerfen?“ („Was du eingetragen hast, wird nicht gespeichert.“) mit Abbrechen und **Verwerfen**. Noch einmal Zurück schließt nur die Rückfrage. Abbrechen im Blatt lässt alles stehen. Ist auf der Seite noch ein Blatt offen, schließt Zurück erst dieses.
- **Ohne Änderung keine Frage,** auch nicht, wenn man sie selbst zurückgenommen hat. Beim Nachtragen zählt die Wahl des Workouts nicht als Änderung, die ist mit einem Tipp wieder da.

Test: `tests/e2e/forms.spec.ts`, `tests/e2e/history.spec.ts`.

## Schreibweise und Schrift (E-300)

- **Was man antippt, beginnt groß:** jede Taste, jede Wahl in einem Umschalter und jeder Chip („Gleich · Schwerer · Leichter“). Klein beginnt nur, was hinter oder unter einem Namen steht und ihn ergänzt („nichts“, „ohne Grenze“, „nicht eingetragen“).
- **Gleiches sieht überall gleich aus:** Seitentitel, Kartentitel, Beschriftung, Hinweis und Feld haben je eine Größe und Stärke für die ganze App ([Schriftrollen](../grundlagen/18-design-grundlagen.md#schriftrollen-e-300)).

Test: `tests/app/type-scale.test.ts`.

## Muster eines Workouts (E-327)

Wo ein Workout seine Bewegungsmuster in einer Zeile nennt, stehen die mit den meisten Wdh vorn, höchstens drei, im Briefing vier. Hat es mehr, steht hinter dem letzten, wie viele fehlen: „Squat · Push · Hinge +2“. Die Zahl bricht nie allein in die nächste Zeile um. Das gilt in der Workout-Liste, im Briefing, auf Heute, in der Kalender-Woche und im Verlauf. Der Filter findet ein Workout auch über die Muster, die nicht dastehen. Test: `tests/app/family-names.test.ts`, `tests/e2e/library.spec.ts`.

## Am PC (E-303)

Ab 1100 px Fensterbreite nutzt die App den Platz. Darunter und am Handy bleibt alles in einer Spalte. Inhalt, Reihenfolge und Tasten sind überall dieselben, nur die Anordnung ändert sich. Test: `tests/e2e/pc.spec.ts`.

- **Leiste links** statt unten: oben **Start** als gefüllte Taste, darunter Heute, Bibliothek, Kalender und Profil. Der offene Tab ist hinterlegt; ist es Start, ist keiner der anderen hinterlegt. Seiten, die am Handy keine Leiste haben, haben auch hier keine.
- **Listen in zwei Spalten:** Workouts, Übungen und Verlauf zeigen zwei Zeilen nebeneinander, gelesen von links nach rechts. Antippen öffnet wie am Handy eine eigene Seite.
- **Karten in zwei Spalten:**

| Seite | links | rechts |
|---|---|---|
| Heute | Fortsetzen, Workouts von heute oder Vorschlag | Woche |
| Woche | Tage, gewählter Tag, übrige Tage | Zahlen, Belastung, Bewegungsmuster |
| Fortschritt | Gesamtwerte mit Diagramm | Bewegungsmuster |
| Planen | Zahlen, Belastung, Bewegungsmuster | die sieben Tage |
| Profil | Training, Vorschläge | Timer, App, Testdaten |
| Briefing | Ablauf, So läuft es gut | Bereitlegen, Sammlungen, Verlauf |
| Ergebnis | Ergebnis, Kennzahlen, Bewertung | Verlauf, Seitdem geändert, Nochmal machen |
| Steckbrief | Ausführung, Last und Tempo, Verlauf der Last, Equipment am Ort | Details, Workouts, Verlauf |

- Bleibt eine Seite der Tabelle leer (freies Training hat keinen Verlauf), nimmt die andere den ganzen Platz. Der **Monat** hat nur eine Karte und nutzt die ganze Breite.
- **Was man ausfüllt, bleibt eine schmale Spalte** in der Mitte, damit man es von oben nach unten durchgeht: Übung bearbeiten, Nachtragen, Danach, Ergebnis bearbeiten, Orte und Equipment. Blätter kommen weiter von unten. Die **Wochenziele** sind eine Tabelle und nutzen die Breite für acht Wochen (E-325).
- Eigene Aufteilungen haben der [Editor](bibliothek.md) und der [Timer](timer.md#querformat-am-pc-e-261).

## Tastatur und Vorleser (E-248)

- **Was man sieht, wird auch vorgelesen:** Zeilen, die man antippt, heißen so, wie ihr Text lautet, samt Zustand („gemacht“, „geplant“, „verpasst“), auch wenn der nur als Zeichen da ist.
- **Jede Seite hat genau eine Hauptüberschrift,** auch Editor und Timer; dort ist sie bei wenig Platz bzw. immer nur für Vorleser da. Darunter wird keine Ebene übersprungen.
- **Offenes Blatt:** Die Tastatur bleibt darin. Tab geht im Kreis durch das Blatt, nie auf die Seite dahinter; nach dem Schließen steht sie wieder auf der Taste, die es geöffnet hat (B-211).
- **Eins von mehreren** (Umschalter, Sterne, RPE, Listen mit Auswahlpunkt, Symbole, Bandfarben) ist für Tab ein einziger Halt; die Pfeiltasten gehen hindurch, Leertaste oder Enter wählt. Die Pfeile wählen nie selbst: Manche Auswahl schließt gleich ihr Blatt.
- **Text ist überall lesbar:** Kontrast mindestens 4,5 : 1, hell und dunkel (großer Text 3 : 1). Ausgenommen ist, was gerade nicht geht; das ist überall gleich blass.
- Tasten im Timer am PC: [timer.md](timer.md); im Editor: [bibliothek.md](bibliothek.md).

Test: `tests/e2e/pages.spec.ts` prüft alle Seiten, die wichtigsten Blätter, Timer und Danach mit den Testdaten, hell und dunkel; `tests/e2e/sheet.spec.ts`.

## Tastatur am Handy (E-272)

Öffnet sich zum Tippen die Tastatur, verdeckt sie nichts:

- **Die Seite endet über der Tastatur.** Ein Blatt steht auf ihr, samt Tasten und Fehlermeldung, und scrollt in sich, wenn es höher ist als der Platz.
- **Das Feld, in das man tippt, ist ganz zu sehen,** dazu ein Streifen darüber und darunter für Beschriftung und Meldung. Liegt es zu tief, rückt es von selbst hoch.
- **Feste Leisten unten** (Tabs, Aktionstasten, „Rückgängig“) machen Platz, solange die Tastatur offen ist, und kommen mit ihrem Schließen zurück, auch wenn der Fokus im Feld bleibt.
- Beim Drehen des Handys gilt das weiter, bis die Tastatur schließt (B-251).
- Am PC ändert sich nichts. Gebaut ist es für Chrome am Android-Handy (E-030).

Das gilt für jedes Feld, auch für künftige, ohne dass eine Seite etwas dafür tut. Test: `tests/e2e/keyboard.spec.ts` tippt in jedes Feld aller Seiten und Blätter aus `tests/e2e/places.ts`, in weitere Blätter mit Feldern und in „Danach“.

## Rückgängig (E-225)

- Was sich mit einem Tipp entfernen lässt und leicht wieder herzustellen ist, fragt nicht nach. Stattdessen steht unten 8 Sekunden lang eine dunkle Leiste: links, was passiert ist („Fran entfernt“), rechts **„Rückgängig“**. Heute gilt das für geplante Workouts, die man aus dem Plan nimmt oder verschiebt ([kalender.md](kalender.md#umplanen-e-237)), wenn man eine Übung als Favorit festlegt oder herausnimmt ([bibliothek.md](bibliothek.md#favoriten-e-279-e-308)), und wenn man im Steckbrief eine Übung pausiert oder aktiviert ([E-286](bibliothek.md#pausieren-im-steckbrief-e-286)) oder auf Heute etwas aktiviert. Auch neue ATP-Namen für mehrere Wochen und gespeicherte Wochenziele lassen sich so zurücknehmen ([E-310](kalender.md#mesozyklus-anlegen-e-310), [E-325](kalender.md#wochenziele-kalendertagziele-vollbild-ohne-leiste)). Dieselbe Leiste steht nach dem Speichern und Einsetzen eines Moduls ([bibliothek.md](bibliothek.md#module-speichern-e-285)), nach dem Speichern in Danach mit gewählten Vorschlägen und nach „Auf diesen Stand zurück“ oder „So übernehmen“ ([E-297](verlauf.md)).
- „Rückgängig“ stellt genau das Entfernte wieder her, mit Tag und Anpassungen, und schließt die Leiste. Verschobenes liegt wieder auf dem Tag davor (E-237).
- Die Leiste bleibt beim Wechsel der Seite stehen und verdeckt weder die Leiste unten (am PC links, E-303) noch die Aktionstasten. Sie ist kein Schritt für Zurück, liegt unter Blättern und fehlt im Timer. Etwas Neues ersetzt sie.
- Was viel mehr mitreißt oder sich nicht herstellen lässt (Workout, Übung, Ort, Ergebnis löschen), fragt weiter vorher nach.
- Solange die Leiste steht, wartet ein Update der App.

Test: `tests/e2e/undo.spec.ts`.

## Übergänge (E-229, E-235)

- Eine Seite, die man öffnet oder zu der man zurückgeht, blendet kurz ein (0,15 s), auch Timer und Danach. Ein Blatt schiebt sich von unten herein und die Seite dahinter wird weich dunkel (0,2 s); die Leiste „Rückgängig“ ebenso von unten.
- **Was hereinkommt, geht auf demselben Weg hinaus** (E-235): Ein Blatt gleitet beim Schließen nach unten, und der dunkle Hintergrund wird zugleich wieder hell (0,2 s). Das ist immer gleich, egal wie es schließt: Wischen, Zurück, Tipp daneben, Escape, „Fertig“, eine Auswahl oder der Wechsel auf eine andere Seite. Die Leiste „Rückgängig“ geht ebenso nach unten weg.
- **Beim Ziehen am Kopf** wird der Hintergrund mit dem Finger heller; beim Loslassen geht es von dort weiter, ohne Sprung.
- Bedienen lässt sich alles sofort, niemand wartet auf eine Bewegung: Ein Blatt ist mit dem Tipp geschlossen, das Hinausgleiten ist nur noch ein Bild davon.
- Wechselt nur das Datum auf derselben Kalender-Seite, blendet nichts ein.
- Mit „Bewegung reduzieren“ (Einstellung des Geräts) bewegt sich nichts.

Test: `tests/e2e/motion.spec.ts`.

## Start der App (E-230)

- Beim Öffnen steht das Logo in der Mitte, bis die App da ist: Der Timer-Ring läuft voll, die Kettlebell macht dabei eine Wiederholung und landet genau, wenn der Ring voll ist; dann blinzelt sie. Dauert das Laden länger, beginnt es alle 1,6 s von vorn.
- **Der Start wird dadurch nicht länger:** Sobald die erste Seite steht, ist sie bedienbar, und das Logo blendet in 0,15 s aus. Eine Mindestdauer gibt es nicht.
- **Die erste Seite ist gleich richtig** (E-256): Sie kommt, sobald die gespeicherten Daten gelesen sind und die Schrift geladen ist, nie erst mit „noch nichts geplant“ und wechselnden Vorschlägen (B-226) oder in einer Ersatzschrift, nach der alle Zeilen rücken (B-231). Hängt der Speicher oder die Schrift, kommt sie nach 3 s trotzdem.
- Die Bewegung beginnt beim stehenden Logo. In der installierten App ist es sofort da, denn das Handy zeigt davor selbst das App-Symbol. Im Browser erscheint es erst nach 0,2 s, damit bei einem schnellen Start nichts aufblitzt; ist die App früher da, erscheint es gar nicht (B-179).
- Der Hintergrund ist der der App, hell oder dunkel wie im Profil gewählt, vom ersten Bild an.
- Mit „Bewegung reduzieren“ steht das Logo still.
- Nur beim Öffnen und Neuladen der App, nie zwischen Tabs, Seiten und Blättern: Dort liegt alles schon auf dem Gerät.

Test: `tests/e2e/splash.spec.ts`, `tests/app/logo.test.ts`.

## Kurzbefehle am App-Symbol (E-227)

- Wer am Handy lange auf das Symbol von MetCon Buddy drückt (am PC: Rechtsklick), bekommt drei Sprünge: **Start** (Tab Start), **Planen** (Planen dieser Woche) und **Nachtragen** (Nachtragen für heute). Mehr als drei zeigt Android nicht.
- Dafür steht `heute` in der Adresse für den heutigen Tag: `#/kalender/heute/planen`.
- Läuft gerade ein Workout, bleibt der Timer offen; die Seite wartet darunter. Der gesicherte Stand bleibt in jedem Fall (P-11).
- Es gibt sie nur in der installierten App. Eine schon installierte übernimmt sie von selbst, meist in ein bis zwei Tagen (Android prüft höchstens einmal am Tag und aktualisiert beim Laden im WLAN). Safari am iPhone kennt sie nicht.

Test: `tests/e2e/shortcuts.spec.ts`, Symbole `tests/app/logo.test.ts`.

## Name der App (E-197, E-198)

- Die App heißt **MetCon Buddy**. So steht es im Browser-Tab, beim Installieren und unter dem Symbol auf dem Startbildschirm.
- Ist unter dem Symbol zu wenig Platz, kürzt oder umbricht das Handy den Namen selbst.
- Auf den Seiten der App steht kein Name und kein Schriftzug.
- Die Web-Adresse (`/Workout-Builder/`) und der Name des Speichers auf dem Gerät (`workout-builder`) bleiben: Sonst wären die installierte App und alles darin Gespeicherte weg.

Test: `tests/app/name.test.ts`.

## Logo (E-196)

- **App-Symbol** auf dem Startbildschirm: die gefüllte Kettlebell mit Gesicht aus dem Tab Profil, weiß auf Akzentblau, in einem Timer-Ring. Der Griff ragt oben durch den Ring; links ist ein Stück des Rings blasser.
- **Im Browser-Tab** steht die Kettlebell ohne Ring, weil das Gesicht bei 16 px sonst verschwimmt.
- Hell und dunkel sind gleich.

Test: `tests/app/logo.test.ts`. Quelle: `scripts/logo.mjs`, erzeugt alle Dateien in `public/icons/`, auch die Symbole der Kurzbefehle (E-227): das Zeichen aus der App, weiß auf einer Scheibe in Akzentblau.

## Wenn etwas nicht speichert oder lädt

- **Geht Speichern nicht** (z. B. Speicher voll), steht dort, wo man gerade ist, was nicht ging und warum: bei offenem Blatt im Blatt, sonst auf der Seite (P-19, B-197). Eingetragenes bleibt stehen, man kann es noch einmal versuchen. Ist das Handy voll, steht da „Kein Speicherplatz mehr frei.“; anderes nennt den Grund im Wortlaut des Browsers (B-203).
- **Die Meldung bleibt im Bild,** egal wie weit die Seite gescrollt ist (B-198).
- **Fehler beim Verlassen einer Seite** (Editor) stehen oben auf der nächsten, auch beim Scrollen, bis man sie schließt.
- **Solange etwas lädt,** steht „…“ oder „wird geladen“, nie „gibt es nicht mehr“ (B-199).
- **Lassen sich gespeicherte Daten nicht lesen** (Übungen, Workouts, gespeicherte Module, Sammlungen, Pläne, Ziele, Verlauf, Orte), steht das oben auf jeder Seite. Eine leere Liste heißt immer: Es gibt nichts (B-154).
- **Lässt sich nur ein einzelner Eintrag nicht lesen**, zeigt die Liste alle anderen, und oben steht einmal, wo wie viele fehlen: „Ein Teil deiner Daten ist nicht lesbar und fehlt hier: Verlauf (2) · Workouts (1). Gelöscht ist nichts.“ Der Eintrag bleibt gespeichert (B-158). Dazu gehört auch ein Tag, den es nicht gibt („2026-13-45“, B-228).
- **Was sich nicht laden ließ, lässt sich auch nicht überschreiben:** Ohne geladene Wochenziele gibt es kein leeres Formular dafür (B-200).
- **Ein Programmfehler in einer Ansicht** lässt nie eine leere oder eingefrorene App zurück (B-208): An ihrer Stelle steht „Diese Seite hat einen Fehler“ mit der Meldung im Wortlaut, „Neu laden“, „Zu Heute“ und „Fehlerbericht kopieren“ ([Fehlerbericht](profil.md#fehlerbericht-e-331)); die Leiste unten geht weiter, jede andere Seite auch. Im Timer läuft das Workout weiter: „Dein Workout läuft weiter. Lade neu und tippe auf „Fortsetzen“.“
- **Unerwartete Fehler ohne eigene Stelle** stehen oben auf der Seite: „Unerwarteter Fehler: …“. Was der Browser nur abgebrochen hat, zählt nicht. Während des Workouts erscheint die Meldung erst danach (P-11).
- **Unlesbare Adressen** (vertippt, abgeschnitten, unmöglicher Tag) führen auf die nächste passende Seite, nie auf eine leere App; Kalendertage gelten von 2000 bis 2099 (B-155).

Test: `tests/e2e/robust.spec.ts`, `tests/app/failure.test.ts`, `tests/adapters/db.test.ts`.

## Updates und Speicher (E-124, E-207)

- **Neue Versionen** sucht die App beim Öffnen und jedes Mal, wenn sie aus dem Hintergrund zurückkommt. Sie lädt sie im Hintergrund und startet sich dafür selbst neu. Welche gerade läuft, steht im [Profil](profil.md#fehlerbericht-e-331).
- **Nie beim Tun:** Der Neustart wartet, solange ein Workout läuft, bewertet wird oder fortgesetzt werden kann, solange ein Vollbild ohne Leiste offen ist (Editor, Übung bearbeiten, Briefing, Planen, Wochenziele, Ergebnis bearbeiten) und solange ein Blatt offen ist (B-159). Danach holt ihn die App nach. Liefert der Browser die neue Version erst später, gilt dieselbe Regel noch einmal (B-161).
- **Dauerhafter Speicher:** Bei jedem Start bittet die App den Browser, ihre Daten auch bei vollem Gerät nicht zu löschen, bis er es zusagt. Eine Meldung dazu gibt es nicht. Löscht man die Browserdaten selbst, sind sie trotzdem weg.
- **Nur Eigenes:** Die App lädt nichts von fremden Adressen und spricht mit keiner; der Browser sperrt es (Content Security Policy). Einzige Ausnahme ist der Player eines YouTube-Videos, und erst, wenn man es antippt (E-305).
- **Größe:** Der übertragene Code bleibt unter 320 kB (E-343). Offline liegt alles bereit außer den Schriftteilen für osteuropäische und vietnamesische Zeichen; ohne Netz erscheinen solche Zeichen in der Schrift des Geräts.

Test: `tests/e2e/build.spec.ts`, `tests/adapters/pwa.test.ts`, `tests/adapters/storage.test.ts`.

## Dateien

| Datei | Inhalt | Stand |
|---|---|---|
| [heute.md](heute.md) | Tab Heute | 25.12.2026 |
| [start.md](start.md) | Tab Start, Briefing, Sammlungen | 27.12.2026 |
| [danach.md](danach.md) | Modus Danach | 24.12.2026 |
| [timer.md](timer.md) | Modus Timer | 26.12.2026 |
| [bibliothek.md](bibliothek.md) | Tab Bibliothek: Workouts, Übungen, Steckbrief, Bearbeiten, Editor | 28.12.2026 |
| [kalender.md](kalender.md) | Tab Kalender: Woche, Monat, Planen, Wochenziele | 30.12.2026 |
| [verlauf.md](verlauf.md) | Gemachte Workouts: Ergebnis-Seite, Verlauf im Workout, im Steckbrief und im Kalender | 26.12.2026 |
| [profil.md](profil.md) | Tab Profil: Körpergewicht, Orte, Equipment, Timer, Darstellung, Standardinhalte, Fehlerbericht | 31.12.2026 |
| [begriffe.md](begriffe.md) | Wörterbuch der Oberfläche: ein Ding, ein Wort (E-166) | 28.12.2026 |
