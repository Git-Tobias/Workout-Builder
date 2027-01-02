# Tab Kalender

Adressen `#/kalender[/<tag>]` (Woche), `#/kalender/<tag>/monat`, `#/kalender/<tag>/fortschritt`, `#/kalender/<tag>/planen`, `#/kalender/<tag>/ziele`, `#/kalender/<tag>/nachtragen[/<planId>]`; statt eines Tages geht auch `heute` (E-227). Quelle: E-083, E-088, E-095, E-096, E-119, E-142..E-144, E-214, E-215, E-217, E-226, E-231..E-234, E-237, E-240, E-286, E-291, E-309, E-310, E-311, E-313, E-321, E-325, Entwürfe KW-Woche, KW-Monat, KW-Planen, W-Ziele.

Gemeinsam: Woche = ISO-Woche Montag bis Sonntag. „Heute“ kommt aus `currentDay` (P-17). Ein Tag gilt als **gemacht**, wenn dort eine Durchführung im Verlauf steht, als **geplant**, wenn ein noch offener Plan dort liegt. Ein gestarteter und gespeicherter Plan zählt nur noch als gemacht (P-16).

**Verpasst** heißt ein Plan für einen Tag vor heute, der nicht gemacht ist (B-184). Er zählt nirgends mit und sieht nirgends aus wie Geplantes (E-311): Er hat keinen Punkt und keinen Balken, sein ▶ und sein Chip sind grau statt blau, und überall steht „verpasst“ dabei. Antippen geht weiter, denn man kann ihn nachholen oder umplanen. **Geplant wird nur ab heute** (E-311); was man schon gemacht hat, trägt man nach. Test: `tests/e2e/test-data.spec.ts`.

**Startansicht** (E-095, E-199): Der Tab Kalender in der Leiste öffnet die Ansicht aus Profil › App › „Kalender öffnet mit“: Woche (Standard), Monat oder Planen, immer für heute. Test: `tests/e2e/settings.spec.ts`.

**Wischen** (E-226): In Woche, Monat und Fortschritt wechselt ein waagerechter Wisch irgendwo auf der Seite den Zeitraum, genau wie die Pfeile: nach links weiter, nach rechts zurück. Die Seite folgt dem Finger; ab 60 px oder nach einem kurzen schnellen Wisch kommt der neue Zeitraum von der Seite herein, sonst springt sie zurück. Senkrecht scrollt wie immer, und was unter dem Finger liegt, wird beim Wischen nicht angetippt; der nächste Tipp danach wirkt sofort (B-247). Die Pfeile bleiben, denn sie sieht man; die Maus am PC wischt nicht. Mit „Bewegung reduzieren“ wechselt der Zeitraum ohne Bewegung. Ein Wisch ist kein Schritt für Zurück. Test: `tests/e2e/swipe.spec.ts`.

## Woche (`#/kalender[/<tag>]`, Tab-Seite)

Der gewählte Tag steht in der Adresse (Zurück und Neuladen behalten ihn); ohne Tag gilt heute.

1. Titel **„Woche 51“**, darunter „14.–20. Dez“ (über den Monatswechsel „28. Dez – 3. Jan“, B-182). In der aktuellen Woche steht dahinter **„· diese Woche“**, ein Hinweis als reiner Text in derselben Schrift, nicht antippbar (E-240). In jeder anderen Woche fehlt er, dafür steht vor den Pfeilen die Taste **„Zu heute“** (B-183). Mit ATP-Name in den Wochenzielen steht er als zweite Zeile darunter. Rechts Pfeile vorige/nächste Woche (gleicher Wochentag).
2. Umschalter **Woche | Monat | Fortschritt | Verlauf** (E-180, E-203), auf allen vier Seiten gleich und an derselben Stelle, auch im Verlauf ohne Pfeile: Wer hin und her wechselt, trifft ihn ohne hinzusehen (B-303). Auch bei 360 px ganz zu lesen. Jeder Wechsel ist ein Schritt für Zurück (E-190).
3. **Tagesleiste:** sieben Tasten (Wochentag, Datum, **je Workout ein Punkt**: gefüllt = gemacht, Ring = geplant, Verpasstes hat keinen, ebenso ein Workout [nur aus Warm-up und Cool-down](#nur-warm-up-und-cool-down-e-338); so zeigt die Leiste genau die Einheiten, die darunter stehen, B-311); sind es viele, werden sie schmaler. Vorleser hören sie: „Fr 25. Dez · gemacht · geplant“. Heute hervorgehoben, gewählter Tag gedrückt. Antippen wählt den Tag (ersetzt die Adresse, keine neue Seite).
4. **Karte des Tages:** Kopf „Do 17. Dez · heute“, rechts Link **„Planen“** (fehlt in einer Woche, die vorbei ist, B-312); je Workout eine Zeile (Name; gemacht: „Brutto 24:10 · Muster“, geplant: Muster; verpasst, also geplant für einen Tag vor heute: „verpasst · Muster“, B-184; nur Warm-up und Cool-down: statt der Muster „zählt nicht mit“, E-338; [höchstens drei Muster, dann „+2“](README.md#muster-eines-workouts-e-327), E-327) mit grünem Haken bzw. ▶ (blau, bei Verpasstem grau). Leer: „Nichts geplant.“, an einem vergangenen Tag „Nichts gemacht.“ (B-314) Darunter, an heutigen und vergangenen Tagen, **„+ Nachtragen“** (E-215), über die ganze Breite der Karte antippbar (E-233). Steht an dem Tag etwas Verpasstes, heißt es **„+ Anderes nachtragen“** (E-313).
   **Unter jedem verpassten Workout,** auch in „Außerdem in dieser Woche“, stehen zwei kleine Tasten (E-313): **„Nachtragen“**, falls man es doch gemacht hat, und **„Auf heute legen“**, um es nachzuholen. Test: `tests/e2e/missed.spec.ts`.
   **Außerdem in dieser Woche:** Karte mit den Workouts der übrigen Tage (Wochentag, Tag, Name, Muster, ✓ bzw. ▶), damit man in jeder Woche alles Gemachte und Geplante auf einen Blick sieht (E-180). Fehlt, wenn es nichts gibt.
5. **Umfang und Belastung** der Woche in drei Kennzahlen, darunter die Belastung gegen den eigenen Schnitt (E-208, E-214, siehe unten). Fehlt ohne Gemachtes, Geplantes und Ziel.
6. **Karte „Bewegungsmuster“**, die kurze Übersicht (E-203): je Muster mit Ziel, Gemachtem oder Geplantem ein Feld, zwei nebeneinander: Symbol, Name, schmaler Balken (Felder wie im Fortschritt). Rechts steht nur, was noch zu tun ist: **„fehlt 1“** (Soll ohne Gemachtes und Geplantes), sonst mit offenem Wdh-Ziel „120/200 Wdh“, sonst „+1 geplant“; ✓, wenn das Ziel erreicht ist. Ein Muster, das [die Woche über pausiert ist](profil.md#pausieren-e-286), steht immer da, mit Pause-Zeichen und **„pausiert“** statt „fehlt 1“ (E-286). Passt das nicht neben den Namen, steht es darunter (B-134). Kopf rechts Link **„Ziele“**, ohne Ziele **„Ziele eintragen“** (E-174). Leer: „Noch nichts gemacht oder geplant.“, in einer Woche, die vorbei ist, „Nichts gemacht.“ (B-314) Alles Genaue steht im Fortschritt.

| Element | Wirkung |
|---|---|
| Zeile geplant | Briefing des Plans (`#/start/<planId>`); nach dem Workout zurück hierher (E-148) |
| Zeile gemacht | Ergebnis-Seite ([verlauf.md](verlauf.md), E-180) |
| Monat | Monat dieses Tages |
| Planen | Planen dieser Woche |
| Nachtragen, Anderes nachtragen | Seite „Nachtragen“ für diesen Tag, siehe unten; unter einem verpassten Workout ist dieses schon gewählt |
| Auf heute legen | legt das Workout samt Anpassungen auf heute, ohne die Woche zu verlassen; unten steht „Auf Di 29. Dez verschoben“ mit [Rückgängig](README.md#rückgängig-e-225). Lässt es sich nicht speichern, steht der Grund unter dem Workout (P-19) |
| Feld eines Musters | Fortschritt bis zu dieser Woche, dieses Muster aufgeklappt |
| Ziele / Ziele eintragen | Wochenziele ab dieser Woche; „Ziele eintragen“, solange nichts als höchstens der ATP-Name dasteht (E-310) |

## Monat (`#/kalender/<tag>/monat`, Tab-Seite)

1. Titel Monatsname („Dezember“), darunter „2026 · 6 gemacht · 2 geplant“, Pfeile voriger/nächster Monat (springt auf den 1.). In jedem anderen als dem aktuellen Monat steht vor den Pfeilen die Taste **„Zu heute“** wie in der Woche (E-242).
2. Umschalter wie in der Woche. Zurück zur Woche: im aktuellen Monat auf heute, sonst auf den gewählten Tag.
3. **Je Woche eine Taste** (E-309), die aktuelle hervorgehoben:
   - **„KW 51“ und der ATP-Name** aus den Wochenzielen; ein langer Name kürzt mit „…“. Ohne Namen steht nur „KW 51“.
   - **Einheiten und Minuten** wie in [Umfang und Belastung](#umfang-und-belastung-e-013-e-208): „2/5 Einheiten · 20/120 min · 3 geplant“, mit ✓ am erreichten Ziel. Ohne Ziel nur das Gemachte („1 Einheit · 30 min“). Eine kommende Woche nennt ihr Ziel: „Ziel 4 Einheiten · 110 min · 1 geplant“. Eine vergangene oder laufende Woche mit Ziel, in der nichts gemacht ist, zeigt „0/3 Einheiten · 0/60 min“. Gibt es weder Ziel noch Gemachtes noch Geplantes, fehlt die Zeile. Sie bricht nur am „·“ um.
   - **Sieben Tage** mit Datum und **je Workout einem Balken** (gefüllt = gemacht, Rand = geplant, Verpasstes hat keinen, B-311); mehrere an einem Tag stehen schmaler nebeneinander. Tage außerhalb des Monats blass, ihre Balken bleiben.
   - **Name, Zahlen und Balken gelten für die ganze Woche**, auch am Monatsrand. Nur die Summe unter dem Titel zählt den Monat.
   - Antippen öffnet die Woche (in der aktuellen Woche auf heute, sonst auf dem ersten Tag mit einem Balken, ohne einen auf Montag, E-180).

   Eine Woche, die nur Ziele für Muster hat, nennt sie: „Ziel für 6 Muster“ (B-332). Sonst stehen Belastung und Muster bewusst nicht hier, sondern im Fortschritt. Test: `tests/e2e/month.spec.ts`.
4. **„Ziele planen“** unter der Karte öffnet die [Wochenziele](#wochenziele-kalendertagziele-vollbild-ohne-leiste) ab dieser Woche, in einem anderen Monat ab seiner ersten (E-325).
5. **„+ Mesozyklus anlegen“** darunter öffnet das gleichnamige [Blatt](#mesozyklus-anlegen-e-310), sobald die Wochenziele geladen sind (B-310).

## Fortschritt (`#/kalender/<tag>/fortschritt`, Tab-Seite, E-203)

Die eine Stelle für alles Genaue: Umfang und Belastung je Woche und die Bewegungsmuster (wie viel, in welchem Bereich, in welcher Richtung, in welcher Woche, mit welchen Workouts). Test: `tests/core/progress.test.ts`, `tests/app/chart-labels.test.ts`, `tests/e2e/progress.spec.ts`, `tests/e2e/ranges.spec.ts`.

1. Titel **„Fortschritt“**, darunter als Taste mit ▾ der **Zeitraum** (E-348): „Woche 49 bis 52 · 4 Wochen“, bei einer Woche nur „Woche 52“. Darunter klein die Tage dazu (E-349): „30. Nov – 27. Dez“. Antippen öffnet die Wahl **1 Woche · 4 Wochen · 12 Wochen** (Standard 4); er gilt für alles darunter und endet immer mit der Woche des Tages in der Adresse. Endet er nicht mit der aktuellen Woche, steht vor den Pfeilen die Taste **„Zu heute“** wie in der Woche; am kleinen Handy fällt dann „· 4 Wochen“ weg, der Pfeil ▾ und die Tage bleiben. Pfeile: ein Zeitraum früher/später.
   Die Taste [bleibt beim Scrollen oben stehen](README.md#beim-scrollen-e-346). So lässt sich der Zeitraum auch unten bei den Mustern wechseln, und die Seite bleibt dabei an ihrer Stelle (E-329).
2. Umschalter wie in der Woche.
3. **Karte mit den Gesamtwerten** (E-324): vier Tasten nebeneinander, **Einheiten · Minuten · Belastung · Sätze**, je mit der Zahl des Zeitraums, Einheiten und Minuten mit Ziel („14/18“) und ✓, wenn es erreicht ist. Hat kein Workout eine Gesamt-RPE, steht bei Belastung „–“. „Sätze“ sind die [Sätze mit Gewicht](#sätze-mit-gewicht-e-321) aller Muster. Antippen wählt, was das Diagramm darunter zeigt; zuerst sind es die Minuten (E-328), die Wahl bleibt, bis man die App schließt.
   - **Diagramm:** ein Balken je Woche mit Zahl und Wochennummer, bei 1 und 4 Wochen die letzten acht Wochen, sonst zwölf. Die Wochen des Zeitraums liegen auf einer Fläche und haben kräftige Zahlen, die davor stehen zum Vergleich da. Bei Sätzen ist jeder Balken nach Bereichen geteilt, Heavy unten.
   - **Geplantes** steht in der laufenden und in kommenden Wochen als Rand über dem Gemachten, nicht bei Sätzen; die Zahl nennt nur Gemachtes und steht direkt über ihm (hat der Rand dafür keinen Platz, über beidem), ohne Gemachtes „≈ 240“.
   - **Zahlen, die breiter sind als ihre Spalte** (vierstellig bei zwölf Wochen), stehen nur, wo die Nachbarn niedriger sind, und immer an der höchsten und an der gewählten Woche. Alle anderen Zahlen bleiben stehen.
   - **Ein Punkt über dem Balken** sagt, dass in der Zahl etwas fehlt: bei Sätzen „trainiert, ohne Gewicht“ in Wochen ohne einen Satz (fehlen dort nur die eingetragenen Runden: „trainiert, Sätze unbekannt“), bei Belastung „mit Workout ohne RPE“ (B-327). Die Legende steht darunter, wenn es einen Punkt gibt.
   - **Eigener Schnitt** als gestrichelte Linie bei Minuten und Belastung, darunter „Schnitt der Wochen 49 bis 52: 434“ mit den Wochen, aus denen er kommt (Regel unten); sind es weniger als vier, „Schnitt aus 3 der Wochen 49 bis 52: 434“.
   - **Zeile unter dem Diagramm:** bei Sätzen der Zeitraum mit seiner Summe („Woche 50 bis 53 · 85 Sätze“) und darunter die vier Bereiche mit Zahl und Name, auch die 0. Sonst, was in den Zahlen oben nicht steckt: „+4 geplant“, „≈ 157 geplant“, „2 ohne RPE“; gibt es davon nichts, fehlt sie. Bei Belastung und bei Sätzen steht dort das [Fragezeichen](README.md#fragezeichen-e-269).
   - **Woche antippen** wählt sie: Die anderen Balken werden blass, ihre Nummer steht auf dunklem Grund, und die Zeile nennt nur diese Woche, bei Sätzen je Bereich („Woche 51 · 31 Sätze · 4 Einheiten“), sonst Wert und Einheiten („Woche 52 · Belastung 1.008 · 5 Einheiten · 2 ohne RPE“). Eine leere Woche sagt „nichts gemacht“. Antippbar ist die ganze Spalte, auch die Wochen vor dem Zeitraum. Ein zweiter Tipp oder das × zeigt wieder den Zeitraum, ebenso jeder Wechsel des Zeitraums. Die Zahlen auf den vier Tasten gelten immer für den ganzen Zeitraum.
   - Gibt es nichts: „In diesen 8 Wochen nichts gemacht.“, „Noch kein Workout mit Gesamt-RPE in diesen Wochen.“ bzw. „Keine Sätze mit Gewicht in diesen 8 Wochen.“
4. **Karte „Bewegungsmuster“** mit Umschalter **Einheiten | Bereiche | Figur** (E-291, E-324); zuerst „Einheiten“ (E-328), die Wahl bleibt, bis man die App schließt. Die Figur steht [unten](#figur-e-291). In den beiden anderen Ansichten steht je Muster in fester Reihenfolge eine Zeile, immer alle neun:
   - **Bereiche:** oben „Sätze mit Gewicht“ und die vier Bereiche mit ihrer Farbe, dann je Zeile Symbol, Name, ein geteilter Balken und rechts die Summe der Sätze. Die Balken aller Zeilen haben denselben Maßstab. Ein Bereich ohne Satz fehlt im Balken. Statt eines Balkens steht „ohne Gewicht“, wenn das Muster nur ohne Gewicht dran war, „Sätze unbekannt“, wenn dafür Runden und Wdh fehlen, und ohne Training „zuletzt vor 12 Tagen“ bzw. „noch nie“; endet der Zeitraum vor dieser Woche, nur „nichts gemacht“ (B-314). Darunter klein Einheiten („5/7 Einheiten“, ohne Ziel „5 Einheiten“, ✓ wenn erreicht) und Menge. Vorleser hören die Sätze je Bereich.
   - **Einheiten:** je Zeile Symbol, Name, Balken und Einheiten („4/8“, ohne Ziel „4“, ✓ wenn erreicht), darunter die Menge. Der Balken hat ein Feld je Einheit, in allen Zeilen gleich breit: gefüllt = gemacht, Rand = geplant, grau = fehlt zum Ziel; ein Strich zeigt das Ziel. Über 12 Wochen oder bei mehr als 14 Feldern ein durchgehender Balken im selben Maßstab. Die Legende darunter nennt nur, was zu sehen ist.
   - **Ziel** nur, wenn jede Woche des Zeitraums Ziele hat; es ist die Summe der Wochen. Wochen, in denen das Muster pausiert war, zählen darin 0 (E-286). Sonst stünde Gemachtes aus Wochen ohne Ziel gegen ein zu kleines Soll.
   - **Menge:** „225 Wdh“, dazu Meter und Zeit, wenn es sie gibt („300 m · 2:00 min“); mit Wdh-Ziel „120/200 Wdh“. Nichts gemacht: unter „Einheiten“ dieselben Worte wie oben statt des Balkens. Gemacht, aber ohne bekannte Menge (freies Training, E-215): „ohne Menge“, ebenso in der Liste der Workouts. War das Muster im ganzen Zeitraum pausiert, steht davor „pausiert · “ (E-286).
5. **Muster antippen** klappt es an Ort und Stelle auf, ein zweiter Tipp zu; offen ist immer nur eins. Darin steht nur, was die Zeile noch nicht sagt:
   - **„Je Woche“:** dasselbe Diagramm wie oben für dieses Muster, mit Umschalter über alles, was es in diesen Wochen gibt: **Sätze · Wdh · m** (ab 1000 m in einer Woche **km**) **· min · Belastung** (E-214, E-324). Gibt es nur eines davon, steht es im Titel („Wdh je Woche“). Zuerst sind es die Sätze; die Wahl bleibt, bis man die App schließt, und gilt auch für das nächste Muster, wenn es sie dort gibt.
   - **Ein Punkt** steht in jeder Woche, in der das Muster dran war und das Gewählte trotzdem fehlt: „trainiert, ohne Gewicht“ bzw. „Sätze unbekannt“, „ohne Wdh“, „ohne Strecke“, „ohne Zeit“, bei Belastung „mit Workout ohne RPE“ (B-325).
   - **Zeile darunter und Woche antippen** wie oben: bei Sätzen die vier Bereiche des Zeitraums bzw. der Woche, sonst erst nach dem Antippen Wert und Einheiten.
   - **Belastung** zählt jedes Workout, in dem das Muster vorkam, ganz; darunter steht „Belastung aller Workouts mit Squat, nicht nur von Squat“. Aufgeteilt wird sie nicht, denn keine RPE gilt für ein einzelnes Muster.
   - **Push und Pull** nach Richtung: je Zeile Name, „in 4 Einheiten“ (+geplant) und Menge. Zusammen können es mehr Einheiten sein als in der Zeile des Musters, weil ein Workout beide Richtungen haben kann.
   - **„Workouts“** des Zeitraums mit diesem Muster, neueste zuerst: Name, Tag und Belastung („22. Dez · Belastung 240“, E-214), rechts Menge bzw. „geplant“. Zuerst drei, dann „Alle 6 zeigen“. Ohne Workout im Zeitraum fehlt der Abschnitt; gibt es auch keine Balken, steht „In diesen 8 Wochen nichts gemacht.“
6. Zeitraum, gewählte Woche, aufgeklapptes Muster und „Alle … zeigen“ bleiben, bis man die App schließt oder ein anderes Muster öffnet; Zurück aus einem Workout führt also an dieselbe Stelle (B-135). Nichts davon ist ein eigener Schritt für Zurück.

| Element | Wirkung |
|---|---|
| Zeitraum-Chip | Blatt „Zeitraum“ mit den drei Wahlen; Antippen wählt und schließt |
| Einheiten, Minuten, Belastung, Sätze | das Diagramm zeigt diese Zahl je Woche |
| Spalte einer Woche | wählt sie, noch einmal oder × hebt die Wahl auf |
| Workout gemacht / geplant | Ergebnis-Seite / Briefing des Plans |

### Sätze mit Gewicht (E-321)

Wie sich das Training auf Heavy, Moderate, Light und Volume verteilt, zum Vergleichen und um zu sehen, wo etwas fehlt. Nur ein Protokoll: ohne Ziel, Idealwert oder Vorschlag. Test: `tests/core/range-sets.test.ts`, `tests/e2e/ranges.spec.ts`.

- **Ein Satz** ist eine Übung in einer Runde bzw. einem Intervall (E-014), auch wenn man absetzt. Links und rechts zusammen sind ein Satz, und fehlt nur auf einer Seite etwas, zählt die andere; bei „Seite je Runde“ zählt je Bereich die Seite mit mehr Runden, drei Runden sind also zwei Sätze.
- **Was zählt:** gemachte Sätze von Übungen, deren Equipment Gewichte hat, und von Körpergewichtsübungen mit Zusatz, der schwerer macht („BW + 10 kg“). Nicht: nur Körpergewicht, Bänder, Geplantes, Warm-up, Cool-down und freies Training. Es gilt die Last, die es wirklich war (E-213): Den geplanten Dip Belt weggelassen, zählt der Satz nicht.
- **Bereich:** der im Editor gewählte, sonst nach den Wdh je Satz (1–6 Heavy, 7–12 Moderate, 13–19 Light, ab 20 Volume). Ein anderes Gewicht als geplant ändert ihn nicht. Nach Metern oder Zeit (Carry, Sled) zählt nur, was einen gewählten Bereich hat.
- **Gewicht je Runde** (E-262): Ändern sich auch die Wdh (10-8-6-4-2), entscheiden die Wdh jeder Runde. Bleiben sie gleich, gilt der gewählte Bereich der ersten Runde und wandert mit dem Gewicht mit.
- **Angefangen zählt ganz:** Ein Satz, von dem etwas fehlt, ist ein Satz; steht bei der Übung 0, zählt keiner (B-324). Fehlen so viele Wdh, dass hinten ganze Sätze wegfallen, zählen diese nicht. Zusätzliche Wdh machen keinen neuen Satz; nur wer bei einem AMRAP statt der Runden die Wdh einer Übung einträgt, bekommt so viele Sätze, wie sie füllen, Runde für Runde nach dem Schema. Bei „Max“ zählt jede Runde, in der etwas ging; ohne gewählten Bereich entscheidet der Schnitt der eingetragenen Wdh je Satz, sonst die Schätzung.
- **Muster und Regionen** zählen jede ihrer Übungen voll (Thruster = Squat und Push), die Gesamtzahl aller Muster jeden Satz nur einmal. Die Zeilen ergeben zusammen also mehr als die Gesamtzahl; das Fragezeichen erklärt es.
- **Nichts eingetragen:** Ist keine Runde getippt oder geschafft und auch sonst nichts eingetragen, weiß niemand, wie viele Sätze es waren: ein AMRAP ohne getippte Runden, ein For Time, bei dem das Cap oder „Workout beenden“ schon in der ersten Runde kam. Dann steht unter den Sätzen des Zeitraums oder der gewählten Woche „1 Workout ohne eingetragene Runden oder Wdh fehlt darin.“, unter „Bereiche“ und in der Figur nur, wenn die Karte darüber gerade etwas anderes zeigt.
- **Wo sie stehen** (E-324): alle Muster zusammen in der Karte mit den Gesamtwerten, je Woche und für den Zeitraum; je Muster unter „Bereiche“ und aufgeklappt je Woche; je Region in der Figur. Push und Pull zählen als je ein Muster, nicht je Richtung.
- **Balken:** ein Teil je Bereich, Heavy links bzw. unten, Länge = Sätze, je schwerer, desto kräftiger. Wo Zahlen je Bereich stehen, steht auch die 0.
- Ein [Fragezeichen](README.md#fragezeichen-e-269) neben „Sätze mit Gewicht“ und neben der Summe in den Gesamtwerten erklärt Satz, Bereich, was zählt und die Gesamtzahl.

### Figur (E-291)

Wo die Woche am Körper angekommen ist: ein Körper von vorn und von hinten, männlich oder weiblich nach dem [Profil](profil.md#profil-profil-tab-seite). Test: `tests/core/body.test.ts`, `tests/e2e/figure.spec.ts`, `tests/e2e/ranges.spec.ts`.

- **Über der Figur** (E-321) steht der Balken [Sätze mit Gewicht](#sätze-mit-gewicht-e-321) aller Muster, auch mit 0 Sätzen, darunter je Bereich eine Taste mit Zahl und Name. Antippen wählt den Bereich: Die Figur zeigt dann seine Sätze, sein Teil des Balkens steht höher als die anderen, und die Taste ist gefüllt und hat ein ×. Ein zweiter Tipp nimmt die Wahl zurück. Zuerst ist keiner gewählt; die Wahl bleibt, bis man die App schließt.

- **Acht Regionen**, nur aus den Bewegungsmustern. Bei keiner Übung trägt man Muskeln ein (E-048). Kopf, Hände, Knie und Füße gehören zu keiner und sind blass:

| Region | Muster |
|---|---|
| Brust, Schultern, Trizeps | Push |
| Oberer Rücken, Bizeps | Pull |
| Bauch | Core |
| Oberschenkel vorn | Squat, Lunge |
| Gesäß | Squat, Lunge, Hinge |
| Oberschenkel hinten, unterer Rücken | Hinge |
| Waden | Jump, Gait |
| Unterarme, Nacken | Pull, Hinge, Carry |

- **Farbe ohne gewählten Bereich** = Arbeitszeit je Woche, für alle Regionen im selben Maßstab: **nichts** (grau), **wenig** (unter 3 min), **mittel** (ab 3 min), **viel** (ab 6 min). Verglichen werden ganze Minuten, wie sie unter der Figur stehen (B-321). Je kräftiger, desto mehr. Darunter die Legende mit „Arbeitszeit je Woche, ohne Pausen“. Zahlen stehen nie in der Figur.
- **Farbe mit gewähltem Bereich** (E-321) = Sätze dieses Bereichs je Woche: **nichts**, **wenig** (unter 3), **mittel** (ab 3), **viel** (ab 6). Die Legende sagt „Heavy: Sätze je Woche“.
- **Arbeitszeit** ist die gemachte Menge beim Tempo der Übung, wie bei den Vorschlägen (E-218); so zählen Wdh, Meter und Zeit gleich. Trifft eine Übung dieselbe Region über zwei Muster (Squat Clean: Gesäß), zählt sie dort einmal.
- **Über mehrere Wochen** ist es der Schnitt je Woche. Tage, die noch kommen, und die Zeit vor dem ersten Training verdünnen ihn nicht; mindestens zählt eine Woche.
- **Freies Training** (E-215) kennt nur Minuten und Muster: Seine Zeit ohne den [Pausenanteil](profil.md#pausenanteil-e-099-e-266) verteilt sich gleich auf seine Muster.
- **Gemacht, aber ohne bekannte Menge** (keine Runde getippt): „wenig“, denn trainiert wurde es.
- Geplantes, Warm-up, Cool-down und Ergometer färben nichts.
- **Region antippen** umrandet sie und zeigt darunter Name, Stufe, „≈ 45 min Arbeit · 11 je Woche“ (bei einer Woche nur „≈ 11 min Arbeit“) und jedes ihrer Muster mit derselben Menge wie unter „Einheiten“. Dazwischen steht der Balken mit den Sätzen der Region, ohne einen Satz „Keine Sätze mit Gewicht.“ (E-321). Ist ein Bereich gewählt, stehen statt der Arbeitszeit seine Sätze da („13 Sätze Heavy · 3,3 je Woche“ bzw. „kein Satz Heavy“) und bei jedem Muster ebenso („5 Sätze Heavy“); hat die Region gar keinen Satz, bleibt dort die Menge. Ein zweiter Tipp schließt es. Schmale Regionen treffen auch 24 px daneben. Die Wahl bleibt, bis man die App schließt.
- **Muster darunter antippen** wechselt zu „Bereiche“, klappt dieses Muster auf und holt es ins Bild.
- **Tastatur und Vorleser** wählen aus den acht Regionen, je mit Stufe („Waden: viel“); die Region mit dem Fokus ist in der Figur umrandet.
- Die Zeichnung lädt erst, wenn man sie öffnet; ihr Platz ist bis dahin frei, nichts springt. Lässt sie sich nicht laden, steht dort der Grund.

## Umfang und Belastung (E-013, E-208)

Drei Kennzahlen nebeneinander, gleich in Woche und Planen; im Fortschritt stehen dieselben Zahlen auf den Tasten der ersten Karte, Geplantes und „ohne RPE“ dort in der Zeile unter dem Diagramm (E-324). Test: `tests/core/volume.test.ts`, `tests/core/load.test.ts`, `tests/e2e/progress.spec.ts`, `tests/e2e/load.spec.ts`.

- **Einheiten:** gemachte Workouts, auch nachgetragene und freies Training (E-216), ohne die [nur aus Warm-up und Cool-down](#nur-warm-up-und-cool-down-e-338), mit Ziel „2/4“ und ✓, wenn es erreicht ist; darunter „+2 geplant“.
- **Minuten:** Brutto-Zeit derselben Workouts, erst die Summe wird gerundet; mit Ziel „75/120“ und ✓; darunter „≈ 40 geplant“, die geschätzte Dauer der Pläne.
- **Belastung:** je Workout Gesamt-RPE × Brutto-Minuten, gerundet, dann die Summe. ≤5 zählt als 5, bei Warm-up und Cool-down ≤2 als 2 und ≥7 als 7. Workouts ohne Gesamt-RPE fehlen darin, und darunter steht, wie viele: „1 ohne RPE“. Hat keines eine, steht „–“. Ein Ziel gibt es nicht. Darunter „≈ 240 geplant“, die geschätzte Belastung der Pläne (E-214).
- **Belastung mit Warm-up und Cool-down** (E-280): Jedes solche Modul zählt mit seiner Zeit × seiner eigenen RPE, der Rest des Workouts samt Übergängen und Pausen mit Rest der Zeit × Gesamt-RPE; beides zusammen ist die Belastung. 15 Minuten Warm-up mit RPE 5 und 10 Minuten Hauptteil mit RPE 9 sind 75 + 90 = 165. Hat das Modul keine eigene RPE, zählt dort die Gesamt-RPE, so auch bei allen älteren Einträgen. Brutto und Minuten bleiben ganz. Bei Nachgetragenem kennt die App nur die Minuten des ganzen Workouts; sie teilt sie so auf wie die am Tag des Eintragens geschätzte Dauer (bei Einträgen von vor E-280 am Tag des Bearbeitens, B-256). Test: `tests/core/easy-load.test.ts`.
- **Geschätzte Belastung** eines noch nicht gemachten Workouts (E-214): geschätzte Dauer × erwartete Gesamt-RPE. Erwartet wird die RPE vom letzten Mal dieses Workouts, sonst der Schnitt der letzten zehn Workouts mit Gesamt-RPE. Gibt es noch keines, fehlt die Schätzung; die App erfindet keinen Wert. Warm-up und Cool-down gehen auch hier für sich ein (E-280): mit der RPE vom letzten Mal dieses Moduls, sonst mit dem Schnitt der letzten zehn bewerteten Module derselben Rolle, sonst mit der erwarteten Gesamt-RPE.
- **Eigener Schnitt** (E-214): Belastung je Woche im Mittel der letzten vier abgeschlossenen Wochen vor der gezeigten; die laufende Woche zählt nie mit. Eine Woche ohne Training zählt als 0, aber erst ab dem ersten gemachten Workout. Wochen mit einem Workout ohne Gesamt-RPE bleiben draußen, denn ihre Belastung ist unbekannt. Unter zwei solchen Wochen gibt es keinen Schnitt. Bei Minuten zählt jede Woche. Sind es weniger als vier, steht die Zahl dabei: „Schnitt aus 3 der 4 Wochen davor: 434“ (B-313). Im Fortschritt nennt er seine Wochen, denn dort läse sich „davor“ wie vor dem Zeitraum (B-326).
- **Karte „Belastung der Woche“** in Woche und Planen (E-214), sobald es einen Schnitt und Belastung (gemacht oder geplant) gibt: ein Balken (gefüllt = gemacht, Rand = geplant) mit einem Strich beim eigenen Schnitt, daneben „Schnitt der 4 Wochen davor: 410“. Kein Urteil und keine Farbe für „zu viel“: Ob mehr richtig ist, entscheidet der Trainingsplan. Ein [Fragezeichen](README.md#fragezeichen-e-269) neben dem Titel erklärt Rechnung und Balken (E-269).
- **Ziel** über mehrere Wochen: die Summe, nur wenn jede Woche eines hat; Einheiten und Minuten getrennt geprüft.
- **Geplant** nur ab heute, wie bei den Mustern.
- Die Ergebnis-Seite zeigt die Belastung des einen Workouts neben Brutto und Gesamt-RPE ([verlauf.md](verlauf.md)).

### Nur Warm-up und Cool-down (E-338)

Ein Workout, das nur aus Warm-up und Cool-down besteht (Pausen dazwischen ändern nichts), macht man vor oder nach etwas anderem, etwa vor dem Laufen. Es lässt sich speichern, starten, einplanen und nachtragen wie jedes andere, **zählt aber in keiner Statistik**, geplant wie gemacht, auch für schon Gemachtes. Test: `tests/core/easy-modules.test.ts`, `tests/e2e/prep.spec.ts`.

- **Zählt nicht** bei Einheiten, Minuten, Belastung, Mustern, Sätzen, Figur, Wochenzielen und eigenem Schnitt, nicht als „ohne RPE“ und nicht für die Schätzung der Belastung anderer Workouts. Es hat keinen Punkt in Tagesleiste und Monat und fehlt in den Zahlen von Monat und Wochenblock. Für „Letztes Workout vor 16 Tagen“ im [Briefing](start.md#heute-leichter-oder-schwerer-e-298) zählt es auch nicht, und in seinem eigenen steht der Satz nie.
- **Zu sehen** ist es überall, wo Workouts einzeln stehen: Heute, Tag, Woche, Planen, Umplanen, Verlauf, Verlauf des Workouts und der Übung, „4× · vor 2 Tagen“ in den Listen. Damit niemand die Zahl daneben für falsch hält, steht statt der Muster **„zählt nicht mit“** (Workout-Listen, Briefing, Heute, Woche, Verlauf, Ergebnis-Seite).
- **Vorschläge ändert es nicht** (E-339, R-14): Sein Tag gilt als frei, und Auswahl und Reihenfolge bleiben, wie sie ohne es wären. Selbst vorgeschlagen wird so ein Workout nie (R-02).
- **Erklärt** wird das hinter dem [Fragezeichen](README.md#fragezeichen-e-269) „Warm-up und Cool-down“ (E-339).
- **Keine RPE** in Danach, beim Bearbeiten und beim Nachtragen, weil keine Belastung daraus entsteht.
- Sobald ein anderes Modul dazukommt, das keine Pause ist, zählt das ganze Workout wie immer. Wurde ein Workout mit Hauptteil schon im Warm-up beendet, zählt es weiter: Es war ein begonnenes Training.

## Verlauf (`#/kalender/<tag>/verlauf`, Tab-Seite)

Siehe [verlauf.md](verlauf.md).

## Planen (`#/kalender/<tag>/planen`, Vollbild ohne Leiste)

Kopfzeile Zurück · **„Fertig“** (beide zurück auf die Seite davor, meist die Woche). Ist Planen die Startansicht und über den Tab geöffnet, führt „Fertig“ in die Woche, Zurück zu Heute (E-199, E-223). Titel „Woche 51 planen“, darunter wie in der Woche Zeitraum, „· diese Woche“ und ATP-Name, rechts Pfeile vorige/nächste Woche (E-325); vor die aktuelle Woche geht es nicht, dort ist der Pfeil gesperrt. Darunter der Hinweis „Geplant wird eine Kopie, das Original bleibt.“ Blättern ist kein Schritt für Zurück.

Darunter **Umfang und Belastung** und die **Karte „Bewegungsmuster“** wie in der Woche, damit man beim Planen sieht, was fehlt; ihre Felder sind hier nicht antippbar. „Ziele“ bzw. „Ziele eintragen“ in ihrem Kopf öffnet die Wochenziele dieser Woche (E-325).

Je Tag eine Karte: links der Tag wie in jeder Liste („Do“ über „17“, heute im Kreis); Chips der Workouts (gemacht: „Name ✓“ mit grünem ✓, nicht antippbar; geplant: blau, verpasst: grau mit „· verpasst“, beide antippbar), rechts **+**, nur ab heute (B-312). Ein langer Name kürzt mit „…“, bevor er das + erreicht (B-178). Darunter die Belastung des Tages als schmaler Balken mit Zahl („240“, geplant „≈ 160“, beides „240 +≈ 160“), alle Tage im selben Maßstab (E-214): So sieht man harte und leichte Tage. Hat ein gemachtes Workout des Tages keine Gesamt-RPE, fehlt es darin, und darunter steht wie bei der Woche „1 ohne RPE“ (B-315). Ein Tag ohne Belastung hat keinen Balken; Vergangenes, das nur geplant war, zählt nicht.

**Vorschläge an freien Tagen** (E-217, E-218): ein gestrichelter Kasten „Vorschlag“ mit Name, Grund und „≈ 16 min · Belastung ≈ 112“ wie auf [Heute](heute.md). Oben rechts, in der Zeile von „Vorschlag“, steht klein **„Einplanen“** (32 px mit dünnem Rand, Tippfläche 48 px; sie wächst nach oben, ein Tipp auf den Namen öffnet das Blatt, B-180, E-234). Er zählt nirgends mit, bis er eingeplant ist. Test: `tests/core/suggest.test.ts`, `tests/e2e/suggest.spec.ts`.

- **Frei** ist ein Tag ab heute, an dem nichts gemacht und nichts geplant ist (nur ein Warm-up oder Cool-down zählt dafür nicht, der Vorschlag steht dann darunter, E-339) und der im [Profil](profil.md) gewählt ist.
- **Wie viele** (Profil): „Bis Wochenziel“ (Standard) = so viele, wie zum Ziel der Einheiten fehlen, gemacht und geplant abgezogen; ohne dieses Ziel so viele, bis Muster, Wdh und Minuten der Woche erreicht sind oder mehr Tage nichts davon voranbringen (B-172). Bei Wdh und Minuten reichen 90 %. Ohne eigene Musterziele ist „jedes Muster einmal“ nur eine Richtung: Schluss ist, sobald ein Tag mehr nichts dazubringt. „Freie Tage“ = an jedem freien Tag. „Aus“ = keine.
- **Welche Tage** (E-218): möglichst viel Pause zwischen allen Trainingstagen, auch zu den Nachbarwochen. Zwei Tage hintereinander zählen viermal so schlecht wie einer mit einem Tag dazwischen, ab zwei Tagen Pause ist es egal; bei Gleichstand die früheren Tage. Auf Sonntag folgt wieder Montag: Eine leere Woche mit drei Einheiten ergibt Mo, Mi, Fr, mit zwei Mo und Do. Gibt es weniger freie Tage oder Workouts, kommen weniger Vorschläge.
- **Welches Workout** (E-218): Alle Vorschläge der Woche werden **zusammen** ausgesucht, nach der Regel auf [Heute](heute.md#welches-workout-passt-e-063-e-217-e-218); keines kommt zweimal vor. Was ein früherer Tag abdeckt, steht beim nächsten nicht mehr als offen. Nimmt man einen Vorschlag an, bleiben die Tage der anderen stehen und fast immer auch ihre Workouts.

| Element | Wirkung |
|---|---|
| „Einplanen“ | legt eine Kopie auf den Tag, wie die Auswahl über + |
| Vorschlag antippen | öffnet das Blatt von + |
| + | an einem leeren Tag ohne Vorschlag die ganze Karte (E-233). Hat der Tag einen Vorschlag, steht dieser oben und trägt über dem Namen klein „Vorschlag“ (E-231), darunter andere. Blatt „Workout für Do 17. Dez“: oben die Nachbartage (siehe unten), dann Umschalter **Passt in die Woche \| Alle Workouts**. Passt in die Woche = die fünf passendsten Workouts nach derselben Regel (E-218), darüber die offenen Muster („offen: Push, Hinge“, Treffer hervorgehoben) oder „Alle Muster sind diese Woche schon dabei.“; passt keines, ein Hinweis. Alle Workouts = die Workout-Liste mit Suche. Antippen legt eine **Kopie** samt Ort auf den Tag (E-061, B-101) und schließt das Blatt |
| Chip geplant oder verpasst | öffnet das Blatt [„Umplanen“](#umplanen-e-237) für dieses Workout |

**Nachbartage** (E-214): je eine Zeile für den Tag davor und danach, wenn dort etwas gemacht oder noch geplant ist: „Am Tag davor: Squat 180 Wdh · Push 60 Wdh · Belastung 720“, bei Geplantem mit „≈“ vor jeder Zahl. Genannt werden die zwei Muster mit der größten Menge (Wdh vor Metern vor Zeit), Mengen eines Tages zusammengezählt; ein Muster ohne bekannte Menge steht hinter den anderen nur mit Namen („Gait · Belastung 270“, E-215). Ohne Muster steht nur die Belastung, ohne beides der Name des Workouts. Die Zeile sagt nur, was war; „zu viel“ sagt sie nicht. Test: `tests/core/load.test.ts`.

**Zeile in „Passt in die Woche“** (E-236): wie in der Workout-Liste, der Name links, rechts „4× · vor 2 Tagen“ (wie oft gemacht, wann zuletzt; noch nie gemacht: nichts). Darunter „≈ 20 min · Belastung ≈ 160“, dann **jedes Muster** des Workouts als kleines Feld, das man nicht antippen kann: offene zuerst und blau (Vorleser hören „Push offen“), die übrigen grau. Zuletzt, falls etwas zutrifft, was auffällt: „Squat: 70 Wdh fehlen · Push auch am Tag davor · ungewohnt lang“ ([Gründe](heute.md#gründe)); trifft gar kein Grund zu, „noch nie gemacht“. Test: `tests/e2e/suggest.spec.ts`.

Entwürfe lassen sich nicht planen (nur gespeicherte Workouts). Das Blatt öffnet mit „Passt in die Woche“, wenn es Vorschläge gibt, sonst mit „Alle Workouts“, auch wenn die Bibliothek beim Antippen noch lädt (B-084).

## Umplanen (E-237)

Ein Blatt für ein geplantes Workout, immer dasselbe: aus dem [Briefing](start.md#briefing--startid) über „Umplanen“ und aus Planen über den Chip. Man sieht, welches Workout man verschiebt und was an jedem Tag schon liegt, ohne die Seite zu verlassen. Test: `tests/e2e/replan.spec.ts`.

1. **Titel** ist nur der Name des Workouts, auch lange Namen stehen ganz da (E-232).
2. **Woche:** „Woche 52 · diese Woche“, darunter „21.–27. Dez“, rechts die Pfeile. Es beginnt mit der Woche des Plans; liegt sie schon zurück, mit der aktuellen. Weiter zurück als die aktuelle Woche geht es nicht, der Pfeil ist dort gesperrt.
3. **Je Tag eine Zeile** (dieselbe Wochenliste wie beim [Einplanen nach langem Drücken](start.md#workout-liste-geteilt-mit-bibliothek--workouts), E-238): Wochentag und Datum (heute im Kreis), die Workouts des Tages (Gemachtes mit grünem ✓, Verpasstes mit „· verpasst“, B-312), ohne eines „frei“; darunter die Belastung des Tages wie in Planen, auch mit „1 ohne RPE“, alle Tage der Woche im selben Maßstab. Lange Namen kürzen mit „…“.
   - **Tage ab heute:** rechts **„Hierhin“**. Antippbar ist die ganze Zeile.
   - **Der Tag, an dem es liegt:** rechts „bisher“, nicht antippbar.
   - **Vergangene Tage** sind blass und nicht antippbar. Was man schon gemacht hat, trägt man [nach](#nachtragen-kalendertagnachtragen-vollbild-ohne-leiste).
4. **„Aus dem Plan nehmen“**, ohne Rückfrage.

- **Ein Tipp auf einen Tag genügt:** Das Workout liegt samt Anpassungen dort, das Blatt schließt, und unten steht „Auf So 27. Dez verschoben“ mit [Rückgängig](README.md#rückgängig-e-225).
- **Liegt am neuen Tag schon etwas,** kommt das Workout dazu; getauscht oder ersetzt wird nichts.
- „Aus dem Plan nehmen“ schließt das Blatt, unten steht „Fran entfernt“ mit Rückgängig (E-225).
- Lässt es sich nicht speichern, steht der Grund im offenen Blatt (P-19).

## Nachtragen (`#/kalender/<tag>/nachtragen`, Vollbild ohne Leiste)

Für Training, das nicht über den Timer lief, z. B. ein Hyrox-Workout mit der Uhr (E-215). Test: `tests/core/logged.test.ts`, `tests/e2e/nachtragen.spec.ts`.

Kopfzeile **Abbrechen** · „Nachtragen“ · **Speichern** ([Formulare](README.md#formulare-e-249)); darunter der Tag („Do 17. Dez 2026“). Ein Tag in der Zukunft in der Adresse gilt als heute.

1. Umschalter **Workout | Freies Training**. Was schon eingetragen ist, bleibt beim Wechsel stehen.
2. **Workout:** Feld „Workout“, öffnet das Blatt „Welches Workout?“: oben, was an diesem Tag noch offen geplant ist („Für diesen Tag geplant“), darunter die Workout-Liste mit Suche (ohne Entwürfe). Schon gewählt ist das verpasste Workout, unter dem man „Nachtragen“ angetippt hat (E-313), sonst nur heute das einzige, das noch offen geplant ist. Wer ein geplantes Workout nachträgt, macht damit den Plan zu gemacht, auch wenn man es über die Liste wählt. Namen und Gewichte stehen wie im Briefing nach dem Steckbrief von heute da (B-168).
3. **Freies Training:** Name (Pflicht, bis 80 Zeichen) und **Bewegungsmuster** (Auswahl wie im Steckbrief, mehrere möglich, keins ist erlaubt; anders als bei einer Übung gehen beide Richtungen, denn gemeint ist ein ganzes Workout, E-268).
4. **Minuten** (1–1440, −/+ in Fünferschritten oder eintippen; bei einem Workout steht darunter „geschätzt ≈ 35 min“) und **Gesamt-RPE** (≤5 bis 10, mit [Fragezeichen](README.md#fragezeichen-e-269), E-269). Beides ist Pflicht, denn daraus entsteht die Belastung. Hat das Workout ein Warm-up oder Cool-down, steht darunter wie in [Danach](danach.md) je Modul eine eigene Reihe, freiwillig (E-280). Besteht es [nur daraus](#nur-warm-up-und-cool-down-e-338), gibt es keine RPE, und Pflicht sind nur die Minuten (E-338).
5. Nur bei einem Workout: je Modul (ohne Pausen) die Karte wie in [Danach](danach.md), ohne Zeiten, mit **„Anpassen“**. Beim AMRAP sind die Runden vorausgefüllt und als „geschätzt“ markiert, bis man sie ändert. Beim For Time lässt sich dort die Zeit eintragen, freiwillig (E-257); sie steht dann groß auf der Karte und zählt als Ergebnis.
6. **Mehr bewerten** (zugeklappt) wie in Danach, dazu die Sterne; alles freiwillig.

**Speichern** legt den Eintrag in den Verlauf dieses Tages und führt zurück in die Woche. Fehlt etwas, steht oben „Es fehlt noch: Minuten, Gesamt-RPE“. Scheitert das Speichern, bleibt die Seite mit allen Eingaben offen.

Regeln:

- Ein nachgetragenes **Workout** zählt überall wie jedes gemachte: Einheiten, Minuten, Belastung, Muster, Wochenziele, eigener Schnitt; eines nur aus Warm-up und Cool-down also nirgends (E-338).
- Muster und Mengen eines nachgetragenen Workouts kommen aus dem Workout; ohne Anpassung gilt es als ganz geschafft, ein AMRAP nach der Schätzung vom Tag des Eintragens.
- **Freies Training** zählt genauso (E-216): Einheiten, Minuten, Belastung, Wochenziele, eigener Schnitt. Nachgetragen werden MetCons und ähnliche Einheiten.
- **Muster bei freiem Training:** je gewähltem Muster eine Einheit. Wdh, Meter und Zeit je Muster bleiben unbekannt, die App erfindet keine.
- Mehrere an einem vergangenen Tag stehen in der Reihenfolge da, in der man sie nachträgt (B-229).
- Angebote zu Gewicht und 1RM gibt es hier nicht, die gehören zu [Danach](danach.md).
- Ansehen, bearbeiten und löschen: [verlauf.md](verlauf.md).

## Wochenziele (`#/kalender/<tag>/ziele`, Vollbild ohne Leiste)

Ziele für mehrere Wochen in einer Tabelle (E-325): die Wochen als Spalten wie im ATP, die Werte als Zeilen. Ein ATP-Name ist nirgends nötig. Test: `tests/core/goal-table.test.ts`, `tests/adapters/goals.test.ts`, `tests/e2e/goals.spec.ts`, `tests/e2e/pause.spec.ts`.

Kopfzeile **Abbrechen** · „Wochenziele“ · **Speichern** ([Formulare](README.md#formulare-e-249)). Darunter „Woche 51 bis 1“ mit Zeitraum und Pfeilen (so viele Wochen früher/später, wie dastehen). Am Handy stehen vier Wochen da, am PC (ab 1100 px) acht. Es beginnt mit der Woche des Tages in der Adresse. Sobald etwas geändert ist, steht vor den Pfeilen **„Schritt zurück“** (↶), das jede Änderung einzeln zurücknimmt, bis alles ist wie beim Öffnen; einmal − oder + [gedrückt halten](bibliothek.md) ist eine Änderung (E-340).

**Tabelle:**

- **Kopf je Woche:** „KW 51“, darunter der Mikrozyklus („Build“), bei einem frei geschriebenen Namen dieser, ohne Namen das Datum des Montags. Die laufende Woche hat einen blauen Rahmen wie heute im Kalender. Über den Wochen eines Mesozyklus liegt ein Band mit seinem Namen („Base 3“); heißt keine Woche so, fehlt die Zeile.
- **Zeilen:** Einheiten, Minuten, darunter „Bewegungsmuster“ mit den neun Mustern in fester Reihenfolge. Kein Ziel ist „–“. Ein Wdh-Ziel steht klein unter den Einheiten („200 Wdh“).
- **Stand unter jeder Zahl** (E-326): Ein kleiner Balken zeigt, was vom Ziel gemacht ist (gefüllt), was noch geplant ist (Rand) und was offen ist (grau), gezählt wie in der Woche. Er ändert sich mit dem Ziel sofort. Ohne Ziel und in pausierten Feldern gibt es keinen.
  - **Er endet beim Ziel:** Voll heißt erreicht. Was darüber liegt, und ob das Wdh-Ziel geschafft ist, zeigt die Woche.
  - **Einheiten und Muster:** ein Feld je Einheit. Hat ein Ziel der Zeile mehr als vier, ist der Balken in der ganzen Zeile durchgehend, sonst wären die Felder zu schmal.
  - **Minuten:** Der Balken steht aufrecht und ist so hoch wie das Ziel im Vergleich der Wochen, die dastehen. So sieht man, ob der Umfang steigt oder fällt. Auch ein kleiner Teil bleibt zu sehen, damit nur voll aussieht, was erreicht ist (B-334).
  - Vorleser hören den Stand mit der Zahl: „Squat, Woche 52: 2, 1 gemacht, 1 geplant“, dort auch über das Ziel hinaus.
- **Pausiert** (E-286, Regel in [profil.md](profil.md#pausieren-e-286)): In Wochen, an deren Sonntag das ganze Muster pausiert ist, steht statt der Zahl das Pause-Zeichen. Keine Eingabe ändert dort etwas; was eingetragen war, bleibt und gilt nach der Pause wieder.

**Auswählen, dann eingeben:** Was gewählt ist, liegt auf heller Fläche. Unten steht fest das Feld „Eingabe“ mit dem Namen und den Wochen, für die sie gilt. Ein zweiter Tipp nimmt die Wahl zurück. Zuerst ist die Zeile „Einheiten“ gewählt. Steht eine gewählte Woche nicht mehr da, weil man blättert oder das Fenster schmaler macht, fehlt auch ihre Eingabe, bis sie wieder dasteht (B-333).

| Antippen | gewählt ist |
|---|---|
| Name einer Zeile | dieser Wert in allen Wochen, die dastehen |
| „alle wählen“ neben „Bewegungsmuster“ | alle neun Muster in diesen Wochen |
| eine Zahl | dieser Wert in dieser Woche |
| Kopf einer Woche | die ganze Woche |
| Band eines Mesozyklus | Zeilen gelten nur für seine Wochen, bis man es wieder antippt oder blättert |

**Eingabe für Werte:** sechs Zahlen zum Antippen (Einheiten 1–6, Muster 0–5, Minuten 60 · 75 · 90 · 120 · 150 · 180), dazu − Zahl + (E-320): Einheiten 0–21, Minuten 0–1500 in Fünferschritten, Muster 0–14. Haben die gewählten Felder verschiedene Werte, steht dort „3–6“; − und + ändern dann jedes um einen Schritt, eine Zahl setzt alle gleich. 0 heißt kein Ziel und nimmt auch das Wdh-Ziel mit.

- **Ein Muster** hat dazu das **Wdh-Ziel** (1–5000, leer oder 0 = keins, verschiedene: „gemischt“). Ein Wdh-Ziel braucht mindestens eine Einheit; ohne sie wird es eine (B-331). **„Für alle Muster“** gibt allen neun Mustern Einheiten und Wdh-Ziel dieses Musters, je Woche.
- Ist ein gewähltes Muster in einer der Wochen pausiert, steht darunter **„pausiert bis 24. Jan ›“** bzw. „pausiert seit 28. Dez ›“; enden Push H und Push V verschieden, gilt der frühere Tag. Ist nur eine Richtung pausiert, bleibt das Ziel einstellbar, und es heißt „nur Push H, Push V ist pausiert ›“. Beides öffnet das Blatt [„Pausiert“](profil.md#pausieren-e-286) über der Tabelle, damit nichts Eingetragenes verloren geht.

**Eingabe für eine ganze Woche:**

- **ATP-Woche:** ihr Name, freiwillig (≤ 60, z. B. „Base 2 · W3 · Build“).
- **„Wie Woche 50“** übernimmt alle Ziele der Woche davor, **„Woche 50 minus 40 %“** dieselben für eine leichte Woche: Minuten auf fünf gerundet, Einheiten und Muster auf ganze, aber nie auf 0. Beide fehlen, wenn die Woche davor keine Ziele hat.
- **„Auf Woche 52 bis 1 übertragen“** gibt den Wochen rechts davon dieselben Ziele. **„Leeren“** nimmt alle Ziele der Woche weg. Beide nur, wenn sie Ziele hat.
- **„Mesozyklus anlegen“** öffnet das [Blatt](#mesozyklus-anlegen-e-310) ab dieser Woche.
- Kein Übertragen ändert einen Namen, sonst hieße W2 wieder W1.

**Hinweis** (Bronze) unter der Tabelle, wenn ein Ziel nicht aufgehen kann: „Woche 2 hat nur 4 Einheiten, aber 6× Lunge.“ Denn ein Workout zählt für ein Muster höchstens einmal. Die Zahl liegt auf derselben Farbe. Gespeichert werden darf es trotzdem.

**Speichern** schreibt alle geänderten Wochen auf einmal, alle oder keine, auch solche, von denen man weggeblättert hat. Unten steht „3 Wochen gespeichert“ mit [Rückgängig](README.md#rückgängig-e-225). Eine Woche ohne Ziele und ohne Namen hat keinen Eintrag mehr. Die Tabelle gibt es erst, wenn die gespeicherten Ziele geladen sind; bis dahin steht „…“, und „Speichern“ ist gesperrt. Lassen sie sich nicht laden, steht der Grund oben, und es bleibt dabei (B-200).

## Mesozyklus anlegen (E-310)

Ein Blatt, das allen Wochen eines Mesozyklus auf einmal ihren ATP-Namen gibt: „Base 3 · W2 · Build“ = Mesozyklus · Woche darin · Mikrozyklus. Zu öffnen im Monat und in den Wochenzielen. Es ändert **nur Namen**, eingetragene Ziele bleiben, und der Name zählt für keinen Vorschlag (E-220). Einen Makrozyklus gibt es nicht, denn er steht auch im ATP nicht im Namen.

1. **Name:** Base · Build · Peak · Transition · **Eigener Name** (Feld bis 30 Zeichen; leer bleibt „Benennen“ gesperrt). Vorausgewählt ist der Name des Mesozyklus davor, ohne einen „Base“.
2. **Nummer** 0–20, 0 = ohne. Vorgeschlagen wird die nächste dieses Namens vor dem Beginn (nach „Base 2“ kommt 3), sonst 1, bei Transition und eigenen Namen 0. Ein anderer Name oder Beginn rechnet neu, solange man sie nicht selbst einstellt.
3. **Wochen** 1–12, Standard 4.
4. **„Ab Woche 52“** mit Datum des Montags und Pfeilen. Im Monat beginnt es hinter der letzten benannten Woche, frühestens in dieser; aus den Wochenzielen in der gewählten Woche.
5. **Je Woche eine Zeile:** „KW 52“, „Base 3 · W1“ und rechts der Mikrozyklus. Antippen öffnet die Wahl der elf Mikrozyklen aus dem ATP mit ihrer Gruppe (Aufbau, Hohe Belastung, Entlastung, Sonderwoche). Vorgeschlagen sind Build und zuletzt Deload, bei Peak Peak und zuletzt Taper, bei Transition nur Transition; eine einzelne Woche ist nie die leichte. Selbst Gewähltes bleibt, bis man einen anderen Namen antippt. Hat die Woche schon einen anderen Namen, steht darunter „bisher Base 2 · W4 · Deload“.
6. **„4 Wochen benennen“** speichert alle oder keine und schließt das Blatt. Unten steht „4 Wochen benannt · Rückgängig“ ([E-225](README.md#rückgängig-e-225)), das die alten Namen zurückholt, auch in Wochenzielen, die gerade offen sind (B-306). In den Wochenzielen stehen die neuen Namen gleich da, anderes Ungespeichertes bleibt.

Tests: `tests/core/meso.test.ts`, `tests/adapters/goals.test.ts`, `tests/e2e/meso.spec.ts`.

## Regeln

- **Was zählt** (E-202, E-204): eine Übung für jedes ihrer Muster voll (Thruster = Squat und Push, KB Swing = nur Hinge). Eine Einheit ist ein Workout mit mindestens einer solchen Übung. Push H und Push V sind ein Push, Pull ebenso.
- **Warm-up und Cool-down zählen für kein Muster** (E-277): Dort macht man die Übungen leicht. Das gilt für Einheiten, Mengen, Wochenziele, Fortschritt, Nachbartage und Vorschläge, geplant wie gemacht, auch für schon Gemachtes. Entscheidend ist die Rolle des Moduls, nicht die Übung: Air Squats im Hauptteil zählen. Dauer und Minuten zählen weiter das ganze Workout; in die Belastung gehen diese Module mit ihrer eigenen RPE ein (E-280). Gibt es sonst kein Modul, zählt das Workout [gar nicht](#nur-warm-up-und-cool-down-e-338) (E-338). Test: `tests/core/easy-modules.test.ts`.
- **Gemachtes zählt nach dem Ergebnis** (B-131): AMRAP mit den eingetragenen Runden und den Wdh der angefangenen Runde (in der Reihenfolge der Übungen); For Time, EMOM und Intervalle ganz, nach Cap oder vorzeitigem Ende nur die abgeschlossenen Runden, auch nach übersprungener Pause; ein EMOM-Fenster mit „Runde fertig“ ist abgeschlossen (B-133). Module, die nicht mehr dran waren, zählen nicht. „Max“ bleibt geschätzt. Test: `pattern-count.test.ts`.
- **Einseitige Übungen zählen mit der Menge je Seite** (E-031, E-037, B-223), überall, wo Mengen je Muster stehen: 10/10 sind 10 Wdh, „7 abwechselnd“ sind 7, 30 s je Seite sind 30 s. Bei „Seite je Runde“ ergeben zwei Runden einmal beide Seiten, eine Runde zählt also halb. Für die Zeit zählen beide Seiten.
- **Mengen je Muster** (E-203): Wdh, Meter und Sekunden aus denselben Runden; die Wdh der angefangenen Runde sind nur Wdh, Meter und Zeit zählen aus vollen Runden. Eine Übung hat bei Push und Pull nur eine Richtung (E-268); hat sie aus älteren Daten beide, geht ihre Menge an H, damit die Summe stimmt.
- **Geplant** zählt bei den Mustern nur ab heute (E-203): Ein verpasster Plan deckt kein Ziel mehr, das Muster gilt wieder als offen, auch in „Passt in die Woche“ und im Editor.
- Gemacht und geplant nie in einer Zahl (P-16); „+geplant“ steht immer getrennt.
- Grün ist nur der Haken an einem erledigten Workout. Tagesleiste, Monat, Muster und Ziele bleiben Blau und Schwarz; „Ziel erreicht“ zeigt ein ✓ in Schriftfarbe (E-179).
- Alle Zahlen über `num()` (P-14), auch Tageszahlen und Zähler.

## Offen

Nichts. Was beschlossen, aber noch nicht gebaut ist, steht in [einer Liste](../grundlagen/17-mvp.md#beschlossen-aber-noch-nicht-gebaut-stufe-2).
