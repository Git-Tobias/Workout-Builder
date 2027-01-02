# Verlauf: gemachte Workouts ansehen

Quelle: E-180 (Tobi 22.12.2026: „eine Mischung aus A und B“), E-181, E-141, E-145. Vier Stellen zeigen denselben Eintrag: die **Ergebnis-Seite**, der Abschnitt **„Verlauf“** im Workout, der im Steckbrief einer Übung und die Liste **„Verlauf“** im Kalender. Gezeigt wird immer der gespeicherte Stand von damals (Schnappschuss), auch wenn das Workout oder die Übungen sich seither geändert haben.

## Das Ergebnis in einer Zeile

Steht rechts in jeder Zeile und groß auf der Ergebnis-Seite. Test: `history.test.ts`.

- Es zählt der **Hauptteil**, bei mehreren der erste, damit sich die Male vergleichen lassen; ohne Hauptteil das längste Modul (ohne Pausen, Warm-up und Cool-down, E-277), bei Nachgetragenem nach der geschätzten Dauer (B-169).
- AMRAP (auch in der Restzeit): „6 Runden + 5“ (Runden + Wdh der angefangenen Runde; ohne Wdh „6 Runden“, „1 Runde“).
- For Time: Zeit des Moduls „6:42“; „Cap erreicht“ bzw. „beendet nach 4:10“, wenn es nicht fertig wurde.
- Alles andere (EMOM, Intervalle): „Brutto 12:25“, weil die Zeit dort feststeht. Ebenso ein Workout nur aus Warm-up und Cool-down (E-338).
- **Nachgetragen** (E-215): „Brutto 45:00“, denn Zeiten je Modul kennt die App nicht. Nur ein AMRAP, dessen Runden, und ein For Time, dessen Zeit man selbst eingetragen hat (E-257), zeigen sie und können „Bestes“ werden; ein geschätztes nie.

**Bestes Ergebnis:** Unter mindestens zwei vergleichbaren Malen das mit den meisten Runden + Wdh bzw. der kürzesten Zeit; bei Gleichstand alle. **Vergleichbar** sind Male desselben Workouts mit gleichem Timer, gleichem Schema, gleichen Übungen, Wdh und Seiten, gleichem Abstand eines Einschubs (E-264) und gleicher Last im Vergleich zum Plan (wie geplant, leichter oder schwerer, E-213; war etwas leichter und etwas schwerer, zählt es als leichter; als [„Heute leichter“ oder „Heute schwerer“](start.md#heute-leichter-oder-schwerer-e-298) gestartet zählt ebenso, zusammen mit dem echten Gewicht, E-298); bei einem AMRAP in der Restzeit gilt das auch für das Modul davor, dessen Cap er teilt. Andere geplante Lasten und eine andere Vorbereitung vor Übungen auf Zeit (E-200) verhindern den Vergleich nicht [Annahme], sonst gäbe es beim Steigern nie einen. Ein nicht fertiges For Time ist nie das beste, ebenso kein Mal, bei dem Runden oder Wdh fehlen (E-205). Das beste Mal trägt im Verlauf des Workouts „Bestes“ (nicht in der Kalender-Liste, dort steht nichts zum Vergleichen daneben), auf der Ergebnis-Seite steht „Bestes Ergebnis bisher“.

## Zeile

Links Wochentag und Tag, daneben Name und [Muster](README.md#muster-eines-workouts-e-327), bei einem Workout [nur aus Warm-up und Cool-down](kalender.md#nur-warm-up-und-cool-down-e-338) „zählt nicht mit“ (Kalender-Liste) bzw. Datum (Verlauf eines Workouts), rechts das Ergebnis, darunter die Sterne (für Vorleser „4 von 5“). Ohne Bewertung keine Sterne. Antippen öffnet die Ergebnis-Seite.

## Ergebnis-Seite (`#/kalender/ergebnis/<id>`, Unterseite mit Leiste)

Öffnet sich mit einem Tipp auf ein gemachtes Workout (Heute, Kalender-Tag, Kalender-Woche, jede Verlauf-Zeile).

1. Zurück · **„Bearbeiten“**.
2. Name, darunter „Di 22. Dez 2026 · Home Gym“ (Ort nur, wenn es ihn noch gibt); Nachgetragenes zeigt dahinter „nachgetragen“ (E-215), ein Workout nur aus Warm-up und Cool-down „zählt nicht mit“ mit [Fragezeichen](README.md#fragezeichen-e-269) (E-339); Gesamt-RPE und Belastung fehlen dort (E-338). Ältere Einträge, bei denen „Scaled“ oder „Rx+“ gewählt war, zeigen dahinter „leichter als geplant“ bzw. „schwerer als geplant“ (E-213).
3. **Ergebnis:** groß das Ergebnis des Hauptteils mit Kopfzeile „Hauptteil · AMRAP 12:00“; darunter je weiterem Modul (ohne Pausen) eine Zeile mit Ergebnis bzw. Zeit. Bei mehreren Runden/Stufen die [Rundenzeiten](danach.md#rundenzeiten-e-289) mit Balken und Auswertung. Je Modul, was geschafft ist, wie in [Danach](danach.md): „45 Front Squat“, „74 Push-up statt 80“ (E-205), „45 Front Squat · 50 kg statt 60 kg“ (E-213). „Bestes Ergebnis bisher“, wenn es so ist. Bei Nachgetragenem stehen die Module ohne Zeiten, geschätzte Runden als „≈ 9 Runden“; bei freiem Training stehen hier nur die Bewegungsmuster.
4. Kennzahlen: **Brutto** und, wenn eingetragen, **Gesamt-RPE** und **Belastung** (E-208, [Rechnung](kalender.md#umfang-und-belastung-e-013-e-208)).
5. **Bewertung:** Sterne; die eigene RPE von Warm-up und Cool-down, wenn eingetragen, mit dem Kopf des Moduls („Warm-up · AMRAP 10:00“, „RPE 4“, E-280); je bewerteter Übung Name, „Heavy · 60 kg“, „RPE 8“ und das Urteil von damals (passt, zu leicht, zu schwer; fehlt bei Einträgen von vor E-180, weil das Ziel damals nicht gespeichert wurde); Spaß, Stimulus, Ablauf, „Wieder machen?“, soweit eingetragen; Notiz. Ohne Bewertung „Noch nicht bewertet.“
6. **Verlauf** dieses Workouts (siehe unten), das geöffnete Mal ist hervorgehoben und nicht antippbar. Fehlt bei freiem Training.
7. **„Seitdem geändert“** (E-297), nur bei eigenen Workouts, die heute anders sind als an diesem Tag: was sich geändert hat („KB Swing 10 → 11 Wdh · 4 → 5 Runden“), und **„Auf diesen Stand zurück“**. Ein Tipp stellt Mengen, Ziel-Tempo, Runden, Schema und von Hand eingetragene Gewichte von damals wieder her, im Workout und in künftigen Plänen, die noch gleich sind. Unten steht 8 Sekunden lang „Zurück auf dem Stand vom 12. Dez“ mit [Rückgängig](README.md#rückgängig-e-225). Arbeitsgewichte bleiben, denn sie gelten in allen Workouts; hat sich nur ein Arbeitsgewicht geändert, fehlt die Karte. Ebenso, wenn sich der Aufbau geändert hat: Dann gibt es kein einfaches Zurück, eine alte Übung käme sonst an die falsche Stelle. War es an dem Tag [„Heute leichter“ oder „Heute schwerer“](start.md#heute-leichter-oder-schwerer-e-298), heißt die Karte **„Das Workout sonst“** („6 → 5 Runden“) und die Taste **„So übernehmen“**, unten steht danach „Übernommen vom 12. Dez“; Übungen mit Arbeitsgewicht behalten es (E-298).
8. **„Nochmal machen“** → Briefing des heutigen Workouts; fehlt, wenn es das Workout nicht mehr gibt.

Gibt es den Eintrag nicht (mehr): „Diesen Eintrag gibt es nicht mehr.“

## Bearbeiten (`#/kalender/ergebnis/<id>/bearbeiten`, Vollbild ohne Leiste)

Kopfzeile **Abbrechen** · Name des Workouts · **Speichern** ([Formulare](README.md#formulare-e-249)). Dieselben Felder wie in [Danach](danach.md): Runden, + Wdh und Anpassen je Übung samt Gewicht, Sterne, Gesamt-RPE, RPE für Warm-up und Cool-down (E-280), RPE je Übung, Mehr bewerten. Zur Wahl stehen die Übungen von damals, auch wenn sie heute nicht mehr in der Bibliothek sind. Speichern ohne Sterne geht nicht („Zum Speichern erst Sterne vergeben.“). Bei Nachgetragenem stehen stattdessen oben Minuten und Gesamt-RPE (Pflicht), bei freiem Training auch Name und Bewegungsmuster; die Sterne sind freiwillig (E-215). Hier gibt es **keine** Angebote zu Gewicht oder 1RM: Die gehören zum Tag des Workouts. Scheitert das Speichern, bleibt die Seite offen mit Meldung.

Trägt man bei einem älteren Eintrag mit „leichter als geplant“ das echte Gewicht ein, ersetzt es diese Angabe.

Unten **„Aus dem Verlauf löschen“** mit Rückfrage; danach zurück auf die Seite vor der Ergebnis-Seite. War es ein geplantes Workout, gilt der Plan danach wieder als offen, sofern es ihn noch gibt.

## Verlauf im Workout (Briefing, ganz unten)

Karte **„Verlauf“** mit „3× gemacht, zuletzt vor 7 Tagen“ und den letzten fünf Malen, neueste zuerst; mehr über **„Alle 12 zeigen“**. Noch nie gemacht: keine Karte. Auch bei Beispielen und bei geplanten Workouts (sie behalten die Kennung des Originals). Eine Kopie beginnt ohne Verlauf.

**Entwicklung** (E-297): So sieht man, wie ein Workout wächst oder kleiner wird. Test: `changes.test.ts`.

- **Je Mal** steht unter dem Datum, was gegenüber dem Mal davor anders war: „KB Swing 10 → 11 Wdh · 4 → 5 Runden“. Verglichen wird, was geplant war, nicht was man geschafft hat. Beim ersten Mal und ohne Unterschied steht nichts da.
- **Oben in der Karte** im Briefing, wenn das Workout jetzt anders ist als beim letzten Mal: „Seit dem letzten Mal: KB Swing 11 → 12 Wdh“.
- Genannt werden Wdh, cal, m, s, Gewicht, Ziel-Tempo, Runden, Schema und die Zeit eines AMRAP („20 → 16 min“), egal ob über „Nächstes Mal“ oder im Editor geändert. Bei einer Übung steht alles zusammen: „KB Swing 12 → 8 Wdh, 24 → 28 kg“. Alles andere, etwa eine Übung mehr, ein anderer Timer, ein anderes Cap, eine andere Pause zwischen Modulen oder ein anderer Ablauf der Seiten, heißt kurz „Aufbau geändert“ (B-296). Beim Gewicht zählt das Ziel, nicht was der Ort daraus gerundet hat; Namen, Notizen und die Ziel-RPE zählen nicht.

## Verlauf einer Übung (Steckbrief, ganz unten, E-181)

Dieselbe Karte **„Verlauf“** wie im Workout: „3× gemacht, zuletzt vor 7 Tagen“, die letzten fünf Male, neueste zuerst, mehr über **„Alle 12 zeigen“**. Noch nie gemacht: keine Karte. Test: `exercise-history.test.ts`.

- **Ein Mal** ist ein gemachtes Workout mit dieser Übung. Kam ihr Modul nicht mehr dran, weil das Workout vorher beendet wurde, zählt es nicht.
- **Links** Datum, darunter der Name des Workouts; bei älteren Einträgen dahinter „leichter als geplant“ oder „schwerer als geplant“, denn dort kann die Last eine andere gewesen sein (E-213).
- **Rechts** die Last, die es wirklich war (E-213) („60 kg“, „2 × 16 kg“, „BW + 10 kg“), darunter Bereich und Ist-RPE („Heavy · RPE 8“), soweit vorhanden. Mehrere Lasten in einem Workout stehen untereinander, gleiche nur einmal.
- **Ohne Last** steht rechts nichts (Air Squat, Row), bewertet nur „RPE 8“ (E-211, E-288). Gibt es im Verlauf auch Male mit Zusatz, steht dort „BW“, damit man vergleichen kann.
- Antippen öffnet die Ergebnis-Seite; dort stehen auch Urteil und Notiz.

## Verlauf im Kalender (`#/kalender/<tag>/verlauf`, Tab-Seite)

Vierter Reiter neben Woche, Monat und Fortschritt. Titel „Verlauf“, darunter „23 Workouts gemacht“. Alle gemachten Workouts, neueste zuerst, je Monat eine Karte mit Überschrift „Dezember · 6“ (Vorjahre mit Jahr: „Dezember 2025 · 6“). Zuerst sechs Monate mit Einträgen, mehr über **„Ältere zeigen“**. Leer: „Noch nichts gemacht.“

**Beim Scrollen** steht unter dem kleinen Titel statt der Anzahl der Monat, der gerade oben ist (E-346, [README](README.md#beim-scrollen-e-346)).

**Suche** (E-302): Unter dem Umschalter steht das Suchfeld „Workout, Übung oder Notiz“, sobald es etwas Gemachtes gibt. Ist es aus dem Bild, klappt eine [Lupe im Kopf](bibliothek.md#suche-im-kopf-e-347) es auf (E-347). Test: `history-search.test.ts`, `history.spec.ts`.

- **Gefunden wird** ein Mal, wenn jedes Suchwort im Namen des Workouts, in einem Modultitel, in einer Übung oder in der Notiz steht. Schreibweise und Reihenfolge zählen nicht, wie in der [Bibliothek](bibliothek.md#suche-und-filter-e-244) („pullup“ findet Pull-up, „hspu“ den Handstand Push-up).
- **Übungen** findet man unter ihrem Namen von damals und dem von heute. Es zählt jede Übung des Workouts, auch wenn man vorher beendet hat.
- **Mit Suche** steht darunter „3 von 23 Workouts“ und **„Zurücksetzen“**. Die Liste zeigt nur die Treffer, je Monat mit ihrer Zahl. Ohne Treffer: „Kein Workout passt. Anders suchen.“ mit „Suche zurücksetzen“.
- **Zurück** aus einem Ergebnis zeigt dieselbe Suche. Wer den Verlauf neu öffnet, sieht wieder alles.
