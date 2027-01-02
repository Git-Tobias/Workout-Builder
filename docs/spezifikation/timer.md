# Modus Timer

Startet nur über das Briefing ([start.md](start.md)). Ganzer Bildschirm, keine Leiste, kein Zurück-Pfeil. Endet in [danach.md](danach.md). Hintergrund und Formate: Doku 06, E-033, E-039, E-054, E-055, E-122..E-131, E-210, E-224, E-261, E-264, E-281, E-341, E-342, E-344. Rechenkern: `src/core/timer/engine.ts` (reine Funktion `replay(workout, plan, events, now)`); die Oberfläche zeigt nur, was `replay` liefert.

## Ablauf

- **Plan:** Vorlauf (10 s, im Profil einstellbar, 0 = keiner; E-200) → je Modul seine Abschnitte (For Time je Runde ein Abschnitt, wahlweise mit Pause dazwischen, E-186; AMRAP ein Abschnitt; EMOM/Alle … je Fenster einer; Intervalle Arbeit/Pause je Runde, letzte Pause wahlweise weg; Pause-Modul ein Abschnitt) → zwischen Modulen der Übergang (direkt, Pause, Countdown).
- **Ereignisse** werden mit Zeitstempel gespeichert (Autosave nach jedem Ereignis). Neuladen oder Absturz: Heute und Start bieten „Workout läuft noch“ mit Fortsetzen/Verwerfen; der Stand wird aus den Ereignissen nachgerechnet (P-11). Der Stand bleibt auch nach dem Ende, bis in [Danach](danach.md) gespeichert oder verworfen ist (E-206).
- **Beschädigter Stand:** Lässt sich ein gespeichertes Workout nicht nachrechnen, verwirft es die App beim Öffnen; alles andere ist wie immer da (B-302).
- Bildschirm bleibt an, solange das Workout läuft (Wake Lock). Kein App-Update während eines Workouts (B-003).
- Klänge (`src/core/timer/cues.ts`, E-050, E-051): 3-2-1 in den letzten drei Sekunden jedes herunterzählenden Abschnitts; „los“ bei Beginn der Arbeit (einmal je Runde bzw. Fenster), **im AMRAP bei jeder neuen Runde** (E-342), ob mit „Runde +1“ getippt oder von selbst nach einer Haltezeit; fällt etwas anderes als die Ansage eines Einschubs darauf, klingt nur „los“. So hört man nach jedem Rundentipp, dass er zählt: Der Ton kommt von der gezählten Runde, nicht von der Taste; zählt ein Tipp nicht, bleibt es still. **Letzte Runde** (E-260): Beginnt in einem Modul die letzte von mehreren Runden („Runde 5 von 5“, die letzte Stufe eines Schemas, das letzte Fenster, der letzte Arbeitsabschnitt), klingt statt „los“ ein eigener Ton aus zwei Stufen nach oben. Nicht bei nur einer Runde und nicht im AMRAP, dort steht die letzte nicht fest; eigener Ton bei Pause oder Übergang, auch wenn „Runde fertig“ im EMOM den Rest des Fensters zur Pause macht (E-342; endet das Fenster von selbst mit einer Haltezeit, klingt deren Ende); leiser Ton je Sekunde in der Vorbereitung vor einer Haltezeit (3 s, im Profil einstellbar, 0 = keine; E-200), Ton bei Beginn und Ende der Haltezeit; Schlusston. **Endspurt** (E-201): drei kurze Klopfer, wenn 10 Sekunden Arbeit übrig sind, im AMRAP, im EMOM-Fenster, im Intervall und vor dem Cap. Nicht bei Arbeit unter 30 Sekunden (z. B. Tabata; mit Cap zählt die Zeit vom Beginn des Moduls bis zum Cap), nicht nach „Runde fertig“, nicht in Pause, Übergang und Vorlauf und nicht, solange der Timer selbst durch Haltezeiten führt. Im Profil abschaltbar. **Einschub** (E-264): fünf Sekunden vorher zwei lange, tiefe Töne nach oben; fällt etwas anderes darauf, klingt nur er. **„Runde zurück“** klingt nicht (B-339), sonst klänge es wie eine weitere Runde. Nie zwei auf einmal: Fällt der Endspurt mit einem anderen Ton zusammen, klingt der andere; beim Fortsetzen keine nachgeholten Klänge. Die Lautstärke (Aus · Leise · Normal · Laut) kommt aus dem Profil (E-199). Hält das Handy den Ton an (z. B. bei einem Anruf), schaltet ihn der nächste Klang wieder ein; ab dem folgenden ist alles zu hören (B-160, Test: `tests/adapters/audio.test.ts`).
- **Vibration** (`src/adapters/haptics.ts`, E-224), im Profil abschaltbar, unabhängig von den Klängen: ein kurzer Impuls bei jeder Taste der Steuerung (Pause, Fortsetzen, Weiter, Runde zurück …), damit man blind merkt, dass der Tipp zählt. Ein Rundentipp vibriert nur, wenn er zählt, und so deutlich wie der Ton, der zu ihm gehört: „Runde +1“ wie ein Start, „Runde fertig“ wie das, was danach beginnt (E-342). Deutlicher, wenn der Timer selbst etwas tut, mit denselben Ereignissen wie die Klänge: ein langer Impuls, wenn Arbeit beginnt, zwei lange zur letzten Runde (E-260); zwei kürzere, wenn Pause oder Übergang beginnt; mittel bei Beginn und Ende einer Haltezeit; drei kurze zum Endspurt (nur wenn er an ist); kurz und lang vor einem Einschub (E-264); drei, der letzte lang, am Ende. 3-2-1 und die Vorbereitung vibrieren nicht. Trifft ein Ereignis auf einen Tipp, gilt das Ereignis. Test: `tests/adapters/haptics.test.ts`, `tests/e2e/settings.spec.ts`.

## Aufbau (von oben)

1. **Kopfzeile:** Modul-Überschrift („Buy-in · Tabata“); lange Namen brechen am Punkt in eine zweite Zeile um, erst danach „…“. Zwei Zeilen passen in die Höhe der Tasten daneben, nichts verschiebt sich (B-215). Steht der Name schon im Timer daneben, nur die Rolle („Hauptteil“ neben „AMRAP 12:00“). Ab zwei Modulen steht dahinter ein Pfeil nach unten: Antippen öffnet das Blatt **„Ablauf“** (E-210). Daneben was die Überschrift nicht schon sagt (Cap, Timer; „im Wechsel“ zeigt die markierte Zeile), darunter die **Gesamtzeit**: nur wenn die große Uhr nicht schon alles zeigt (ab 2 Modulen oder 2 festen Abschnitten, E-129; bei einem einzelnen For Time nur in der Pause zwischen den Runden); „Gesamt noch 18:20“ wenn alles feste Dauer hat, sonst „Gesamt 6:12“. Der Vorlauf zählt nie mit (B-014). Rechts: **Runde zurück** (nur 60 s nach einem Rundentipp, E-123) und **Mehr**.
2. **Balken je Modul** (E-210), nur ab zwei Modulen: je Modul ein schmaler Balken, der des laufenden ist doppelt so breit. Erledigte sind voll, kommende leer. Der laufende füllt sich:
   - nach der Zeit, wenn das Ende feststeht (AMRAP, AMRAP in der Restzeit, EMOM/Alle …, Intervalle, Pause);
   - bei For Time mit jeder fertigen Runde (21-15-9: in Dritteln), auch mit Cap. Bei nur einer Runde bleibt er leer, bis sie fertig ist.
   - Im Vorlauf und im Übergang ist der Balken des kommenden Moduls schon der breite und noch leer. Pausiert bleibt er stehen; „Runde zurück“ nimmt auch den Schritt im Balken zurück.
3. **Schema-Leiste** bei For Time mit Schema: „✓21 · 15 · 9“, aktuelle Stufe hervorgehoben.
4. **Große Uhr** (156 px, auf schmalen Handys und ab 100 Minuten so groß wie die Breite erlaubt, B-163; zählt bei fester Dauer herunter, sonst hoch) und **Statuszeile**: „Gleich geht’s los“, „Pause · Gleich: Runde 3 von 8“, „Gleich: Finisher · For Time“, „Runde 4“ (AMRAP), „Runde 2 von 3 · Cap noch 4:10“, „Pausiert“. Hat das Modul nur eine Runde, steht keine Runde da, nur „Cap noch 4:10“ oder nichts; die Zeile behält ihren Platz, nichts verschiebt sich (E-281).
5. **Liste der Runde:** je Übung Dosis (Stufe der aktuellen Runde), Name mit Gerät (samt Zusatz, z. B. „Pull-up Bar + Rot“, E-156), das Ziel-Tempo, nur wenn es im Editor gewählt ist („Rower · Ziel 2:00 min/500 m“, „Ziel 18 cal/min“, E-160) oder die Ziel-RPE („Barbell · Ziel-RPE 7“; bei Max außerhalb von Intervallen „bis RPE 8“, denn dort sagt sie, wann Schluss ist, E-211) und Seite (feste Seite fett, E-128), darunter die Notiz für dieses Workout (E-049, bei jeder Übung, die eine hat), Last und Bereich dieser Runde (bei Körpergewicht „BW + 10 kg“, „BW − 25 kg“, „BW“, E-157; steigt das Gewicht je Runde, zeigt die Pause schon das nächste, E-262); die Übung im Fokus hervorgehoben, mit dem dauerhaften Hinweis aus dem Steckbrief. **Mehr Übungen als Platz:** Die Liste scrollt in ihrer Karte, Uhr und Tasten bleiben stehen, keine Zeile wird kleiner als ihr Text; die Übung im Fokus rückt von selbst nach oben ins Bild (E-127, B-209). Haltezeiten: Ladebalken und „in 3“ / „12 s“. **Intervalle und EMOM im Wechsel** (E-255): alle Übungen des Moduls, die laufende hervorgehoben, in der Pause schon die nächste (E-210), im EMOM also auch im Rest des Fensters; Menge, Stufe des Schemas und Seite gelten für den nächsten Einsatz der Übung. **Timer ohne Übungen** (E-124): Liste der Schritte des Moduls mit Zeiten, laufender Schritt mit Balken.
   **Einschub** (E-264): immer die letzte Zeile, unter dem Gerät „Einschub, alle 4:00“, rechts die Zeit bis zum nächsten (hat er ein Gewicht, steht es darunter). Ist er dran, ist seine Zeile markiert und rechts steht „jetzt“; die Übungen der Runde bleiben sichtbar, keine ist markiert. Kommt vor dem Ende des Moduls keiner mehr, steht rechts nichts. Regeln unten.
6. **Steuerung unten:** runde Taste **Pause/Fortsetzen** (64 px) und die **Hauptaktion** (breit).

## Farben (E-341)

Die ganze Fläche zeigt, ob Arbeit oder Pause ist. Zwei Paare stehen im [Profil](profil.md) zur Wahl, jedes hell und dunkel:

| | Arbeit | Pause, Vorlauf, Übergang, Rest des Fensters |
|---|---|---|
| **Blau** (Standard) | Blau | fast Schwarz |
| **Grün und Rot** | Smaragdgrün | Weinrot |

- Die Pause ist in beiden Paaren deutlich dunkler als die Arbeit. So sind sie auch bei Farbsehschwäche zu unterscheiden; das Wort „Pause“ steht immer dabei.
- Hauptaktion, markierte Zeile, ihre Menge und ihr Zeitbalken nehmen die Farbe der Fläche an. Die Blätter „Mehr“ und „Ablauf“ und [Danach](danach.md) sehen in beiden Paaren gleich aus.
- **Statusleiste** der installierten App: hat während des Workouts die Farbe der Fläche, sonst das Blau der App.
- Angehalten behält der Timer seine Farbe, nur die Uhr wird blasser.

Test: `tests/e2e/timer-colors.spec.ts`.

## Querformat am PC (E-261)

Ab 1000 px Breite und 560 px Höhe im Querformat steht derselbe Inhalt nebeneinander, damit man ihn aus ein paar Metern liest. Am Handy und in kleineren Fenstern bleibt der Aufbau oben. Test: `tests/e2e/timer-pc.spec.ts`.

- Das **ganze Fenster** hat die Farbe von Arbeit oder Pause.
- Oben über die ganze Breite: Kopfzeile (Cap und Gesamtzeit nebeneinander) und die Balken je Modul.
- **Links:** Schema-Leiste, große Uhr mit Statuszeile, darunter Pause-Taste und Hauptaktion. Die Uhr ist höchstens 300 px groß, sonst so groß, wie Spalte und Höhe es erlauben, auch ab 100 Minuten.
- **Rechts:** die Liste der Runde (ohne Übungen die Schritte), in der Mitte der Höhe. Ist sie länger als der Platz, scrollt sie in ihrer Karte.
- An der Hauptaktion steht **„Leertaste“**, solange die Leertaste sie auslöst: nicht, wenn die Taste gesperrt ist, nicht, wenn man mit Tab bei einer anderen Taste steht (B-210), und nicht auf Geräten ohne Maus.

## Tasten × Zustand (P-01)

| Zustand | Hauptaktion | Wirkung |
|---|---|---|
| pausiert | **Fortsetzen** | Uhr läuft weiter |
| Vorlauf, Pause, Übergang | **Weiter** (letzter Abschnitt: **Fertig**) | überspringt nur diesen Abschnitt, nie das Modul (E-131) |
| For Time | **Runde fertig** bzw. „Runde fertig → 15“ (nächste Stufe) | nächste Runde; nach der letzten Ende des Moduls. Hat das Modul nur eine Runde (Murph, Buy-in), heißt die Taste **Fertig** (E-301) |
| AMRAP, AMRAP in der Restzeit | **Runde +1** | zählt eine Runde; nächste Stufe/Seite folgt der getippten Runde (P-04) |
| EMOM/Alle … | **Runde fertig** | Rest des Fensters wird Pause; im Rest gesperrt (E-039) |
| zeitgesteuert (Intervalle, nur Haltezeiten) | „Läuft automatisch“ (keine Taste) | — |

| Element | Wirkung |
|---|---|
| Pause-Taste | pausiert bzw. setzt fort (Beschriftung für Vorleser: „Pause“ bzw. „Fortsetzen“) |
| Übung antippen | wählt sie als Fokus (E-127); im zeitgesteuerten Modul springt der Ablauf dorthin. Laufende Zeile gesperrt (B-008). In Intervallen und im EMOM im Wechsel gibt der Timer die Übung vor, dort ist nichts antippbar |
| Schritt antippen (Timer ohne Übungen) | springt zu diesem Schritt im selben Modul; nicht bei For Time |
| Modulname mit Pfeil (ab zwei Modulen) | öffnet das Blatt **„Ablauf“**: alle Module mit Timer, Übungen, Mengen und Lasten; erledigte mit Haken, das laufende mit „Jetzt“. Nur zum Ansehen, die Uhr läuft weiter. Schließen, Tipp daneben oder Zurück schließt |
| Runde zurück | nimmt den letzten Rundentipp zurück (60 s lang); kurzer Impuls, kein Ton (B-339). Nach „Modul beenden“ führt dieselbe Taste eine Minute lang dorthin zurück und heißt für Vorleser **Modul fortsetzen** (E-345) |
| Mehr › **Modul beenden** | nur mitten in einem Modul, nach dem noch eines kommt (B-012); Modul gilt als „vorzeitig beendet“. Eine Minute lang rückgängig (E-345) |
| Mehr › **Workout beenden** | beendet alles → Danach; im Vorlauf ohne Ergebnis direkt verworfen (E-124). Eine Minute lang rückgängig, dort (E-345) |
| Mehr › **Klänge** | Aus · Leise · Normal · Laut, dieselbe Einstellung wie im Profil (E-199); gilt ab dem nächsten Ton. Ohne Probeton, damit im Workout nichts Falsches klingt. Das Menü bleibt offen |
| Mehr › Schließen | schließt das Menü |
| Zurück-Taste des Geräts | öffnet „Mehr“, noch einmal schließt es; beendet nie das Workout, der Timer läuft weiter (E-190, P-11). Das hält zehnmal Zurück hintereinander, jeder Tipp zählt neu; mehr lässt der Browser nicht zu. Selbst danach geht nichts verloren: Der Stand ist gesichert, Heute und Start bieten „Fortsetzen“ |

**Tastatur am PC:** Leertaste = Hauptaktion, P = Pause, ↓ = nächster Fokus, Rücktaste = Runde zurück. Gehaltene Tasten wiederholen nicht. Das gilt auch nach einem Mausklick auf eine Taste (B-210); wer mit Tab zu einer Taste geht, löst mit der Leertaste diese aus. Ihr Rahmen ist dann weiß, in der Liste in der Farbe der markierten Zeile, damit man ihn auf jeder Fläche sieht (B-338).

## Regeln

- Ein Tipp kurz (3 s) nach einem automatischen Rundenschritt zählt nicht doppelt (P-10).
- **Schutz vor versehentlichen Tipps** (E-344, B-341): Ein Tipp, der nicht zählt, bleibt ohne Ton und Vibration. Gilt auch für die Tastatur. Test: `tests/core/taps.test.ts`.
  - **Zweimal dieselbe Taste** innerhalb einer Sekunde ist ein Tipp: Runde, Pause/Fortsetzen, „Weiter“, „Runde zurück“.
  - **Die Haupttaste wirkt erst eine Sekunde, nachdem sie eine neue Bedeutung hat:** nach dem Start, nach „Weiter“, „Pause“ und „Fortsetzen“ und wenn ein Abschnitt beginnt, auch von selbst. Sonst zählte ein Tipp, der noch der Pause oder dem Fenster davor galt, schon als Runde (E-186).
  - Verschiedene Tasten nacheinander gehen sofort, zum Beispiel Runde und gleich Pause. Nach „Runde zurück“ zählt der nächste Rundentipp sofort.
- **Zurücknehmen** (E-123, E-345) geht immer nur für das Letzte: Runde, „Modul beenden“ oder „Workout beenden“. Es ist, als hätte man nie getippt: Die Uhr ist weitergelaufen, war sie angehalten, steht sie noch. Endete die Zeit inzwischen von selbst, gilt dieses Ende, mit frischer Ergebnis-Seite.
- **Pause zwischen den Runden** (E-186): Uhr zählt sie herunter, die Liste zeigt schon die nächste Runde, 3-2-1 davor. Die For-Time-Uhr und das Cap laufen weiter; endet das Cap in der Pause, endet das Modul.
- **Einschub** (E-042, E-264): Alle X Minuten ab Beginn des Moduls ist er dran, der erste nach X Minuten, nie genau am Ende. Die große Uhr und das Cap laufen weiter, bei „Pausiert“ steht auch er; in der Pause zwischen den Runden kommt er trotzdem. Ein For Time nur über Zeit kennt sein Ende: Danach kommt keiner, auch keine Ansage. ↓ beendet ihn auch in der Pause.
  - **Man muss nichts antippen:** „jetzt“ steht so lange da, wie die Menge beim Tempo der Übung dauert, mindestens 5 Sekunden und höchstens bis 5 Sekunden vor dem nächsten. Dann geht es an derselben Stelle weiter.
  - **Früher weiter:** „Runde +1“ bzw. „Runde fertig“ zählt die Runde wie immer und beendet das „jetzt“. Ein Tipp auf die Übung, bei der man war, oder ↓ beendet es ohne Wechsel, ein Tipp auf eine andere wechselt dorthin.
  - **Haltezeiten warten:** Läuft gerade eine, bleibt sie stehen und läuft danach weiter, auch wenn der Timer selbst durch Haltezeiten führt.
  - Fällt er mit dem Ende einer Runde zusammen, endet zuerst die Runde, auch wenn man sie antippt. Er zählt nie als Runde.
- Keine Uhr unter 0, keine rückwärts laufende Zeit, kein „vorzeitig“ ohne Ende-Taste, kein Balken über seine Grenzen (P-07, `tests/core/invariants.test.ts`).
- Brutto = Start bis Ende ohne Pause-Taste und ohne Vorlauf (P-05).
- Zahlen über `num()`, Texte (auch Vorleser-Beschriftungen) in `de.ts` (P-14).

## Abweichungen (Code ≠ Spezifikation, offen)

Keine bekannten (behoben B-037: die Pause-Taste hieß für Vorleser im pausierten Zustand „Weiter“ statt „Fortsetzen“, Rundenzahlen und „Cap“ liefen an `num()`/`de.ts` vorbei).

## Offen

Nichts. Ansagen, Pacer, Vorbereitung je Übung, Takt und Fernbedienung sind gestrichen (E-281).
