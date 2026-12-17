# Fehlerlog

Hier steht jeder **inhaltliche Fehler**, der in der App aufgefallen ist: bei Tobis Tests, im KI-Review oder bei einer eigenen Prüfung. Zu jedem Fehler gehört die **Ursache** und die **Lehre** daraus. Die Lehren sind als **Prüfregeln** (P-xx) gesammelt; sie gelten bei jedem PR, der die App berührt (Prüfstufe 3, [16 Code-Leitlinien](grundlagen/16-code-leitlinien.md#prüfungen-vor-jedem-merge-e-082)).

**So wird das Log geführt**
- Neuer Fehler → neue Zeile B-xxx: was passierte, warum, wie behoben (PR, Entscheidung), welche Prüfregel ihn künftig verhindert.
- Passt keine Prüfregel, kommt eine neue dazu. Eine Regel, die nichts mehr findet, bleibt trotzdem stehen.
- Jeder Fehler bekommt zuerst einen Test, der ihn zeigt (rot), dann die Behebung (grün).
- Reine Geschmacksfragen am Design gehören nicht hierher, sondern ins Entscheidungslog.

## Prüfregeln

| Nr | Regel | So wird geprüft |
|---|---|---|
| P-01 | **Jede Taste tut in jedem Zustand genau, was ihre Beschriftung sagt.** Ein Wort hat überall dieselbe Bedeutung („Weiter“ überspringt einen Abschnitt, „Fortsetzen“ hebt die Pause auf). | Tabelle Taste × Zustand durchgehen: Vorlauf, Arbeit, Pause im Ablauf, Übergang, EMOM-Restfenster, pausiert, letzter Abschnitt, letztes Modul. Für jede Zelle: Was steht da, was passiert? |
| P-02 | **Ein Ereignis = eine Bedeutung.** Nie ein bestehendes Ereignis für einen zweiten Zweck wiederverwenden, nur weil es im Normalfall gleich wirkt. | Bei jedem neuen Knopf fragen: Wirkt das Ereignis in *jedem* Abschnitt so, wie der Knopf es verspricht? |
| P-03 | **Grenzfälle der Menge:** ein Modul und mehrere, erste und letzte Runde, letzte Pause, leere Übungsliste, nur Zeit-Übungen, nur Wdh-Übungen. | Für jede neue Regel ein Test mit „genau einem“ und „dem letzten“. |
| P-04 | **Welche Runde?** Runde des Abschnitts (For Time, EMOM, Intervalle) und getippte Runde (AMRAP) sind verschieden. Dosis, Schema-Stufe, Seite und Haltezeit nehmen im AMRAP die getippte Runde. | Jede Stelle, die eine Runde braucht, nutzt dieselbe Regel; Test mit AMRAP + Schema. |
| P-05 | **Jede angezeigte Zeit sagt, was sie misst.** Vorlauf und Pause-Taste sind kein Training; Gesamt- und Brutto-Zeit beginnen mit dem ersten Modul. | Test: Vorlauf läuft, Zeit bleibt 0. |
| P-06 | **Vorzeitiges Ende ist sichtbar.** Was über „Modul beenden“ oder „Workout beenden“ endet, steht im Ergebnis als „vorzeitig beendet“, nie wie ein reguläres Ergebnis. | Endtest über das Menü prüft den Vermerk. |
| P-07 | **Grundregeln gegen Zufallsfolgen.** Keine Uhr unter 0, keine rückwärts laufende Zeit, kein „vorzeitig“ ohne Ende-Taste, kein laufender Timer ohne Abschnitt. | `tests/core/invariants.test.ts` spielt je Beispiel-Workout feste Zufallsfolgen aller Ereignisse durch. Neue Ereignisse dort aufnehmen. |
| P-08 | **Fachbegriffe richtig schreiben.** Schreibweisen aus dem CrossFit nur dort, wo sie stimmen (EXMOM nur für volle Minuten, sonst „Alle 1:30“). | Test je Formatbezeichnung mit krummen Werten. |
| P-09 | **Tests hängen nicht an Beispieldaten.** Feste Testdaten im Test, Beispiel-Workouts nur für Endtests und P-07. | Beim Ändern der Beispiele dürfen Unit-Tests nicht brechen. |
| P-10 | **Ein automatischer Schritt verträgt den Tipp aus Gewohnheit.** Was die App selbst erledigt (Runde abgeschlossen, nächste Übung), darf ein kurz danach folgender Tipp nicht doppelt auslösen. | Test: Auto-Schritt, dann Tipp innerhalb der Schonfrist. |
| P-11 | **Nichts unterbricht ein laufendes Workout**: kein Update, kein Neuladen, kein Verlust des Stands. | Endtest Neuladen + Fortsetzen; Update nur, wenn die App frei ist. |
| P-12 | **Alles passt auf den Bildschirm**: lange Namen, viele Übungen, kleine Handys. Text kürzt mit „…“, Listen scrollen in ihrer Karte. | Screenshot bei 360 px Breite und mit langem Namen vor dem Merge. |
| P-13 | **Zurück führt nie in ein erledigtes Formular oder auf eine gelöschte Seite.** Nach „Anlegen“ oder „Löschen“ wird die Seite in der Geschichte ersetzt, nicht neu angehängt. | Endtest: anlegen, dann Zurück → Liste. |
| P-14 | **Zahlen immer deutsch:** Dezimalkomma, Datum „17. Dez“. Jede Zahl im Text läuft über `num()`, `kg()` oder `shortDate()`, nie direkt als `${zahl}`. | Bei neuen Texten mit Zahlen nach `${` suchen; Test mit einem Wert wie 22,5. |
| P-15 | **Schätzungen rechnen in der Einheit der Messart.** Wdh, Meter, Cal und Sekunden haben je eigene Standard- und Rückfallwerte; nie ein Wert für alle. Das Tempo im Steckbrief gilt nur in seiner Standard-Messart. Mehrzahl und Anzeige kommen aus dem gerundeten Wert. | Test je Messart ohne Steckbrief; Screenshot der Schätzungen mit einem Beispiel. |
| P-16 | **Jede Zahl zählt genau eine Sache.** Gemacht und geplant, Einheiten und Wdh nie in einer Zahl mischen; das Wort daneben sagt, was gezählt ist. | Test mit einem gemachten, nicht geplanten Workout. |
| P-17 | **„Heute“ in der Anzeige kommt nur aus `currentDay`** (`src/app/today.svelte.ts`), nie aus einem einmal berechneten `todayIso()`. Beim Speichern zählt `todayIso()` im Moment des Speicherns. | Endtest `heute.spec.ts`: Uhr auf 23:59, zwei Minuten vor, neuer Tag steht da. |
| P-18 | **Nur Größen der Skala** (12·13·14·16·18·22·30·40, Timer 156/300, E-097). | `tests/app/type-scale.test.ts` liest alle `.svelte`- und `.css`-Dateien. |
| P-19 | **Kein Speicherfehler nur in der Konsole.** Jeder Fehler beim Speichern steht sichtbar dort, wo er entstand, und nichts geht halb gespeichert weiter. | Bei jedem `.catch` fragen: Wo sieht Tobi das? |
| P-20 | **Was man anlegen kann, kann man auch löschen**, und nichts Leeres bleibt liegen. | Endtest je Art: anlegen, verlassen, löschen. |

## Einträge

| Nr | Datum | Fehler | Ursache | Behebung | Regel |
|---|---|---|---|---|---|
| B-001 | 16.12.2026 | Unit-Tests brachen, als Beispiel-Workouts angepasst wurden. | Tests lasen Werte aus den Beispielen. | Feste Testdaten im Test (PR 80). | P-09 |
| B-002 | 17.12.2026 | Gesamtzeit „noch“ stimmte nicht. | Nur die folgenden Abschnitte gezählt, nicht der Rest des laufenden. | Rest des Abschnitts + alle folgenden (PR 77). | P-05 |
| B-003 | 17.12.2026 | Ein Update hätte mitten im Workout neu laden können. | Update-Abfrage kannte den Workout-Zustand nicht. | `setAppBusy` (PR 77). | P-11 |
| B-004 | 17.12.2026 | Lange Modul-Namen schoben die Kopfzeile auseinander. | Keine Kürzung. | „…“ in der Kopfzeile (PR 77). | P-12 |
| B-005 | 17.12.2026 | „Seite je Runde“ im AMRAP wechselte nicht. | Runde des Abschnitts statt getippter Runde. | Getippte Runde (PR 80). | P-04 |
| B-006 | 17.12.2026 | Ein Tipp kurz nach einer von selbst abgeschlossenen Runde übersprang eine ganze Runde. | Auto-Schritt und Tipp zählten beide. | 3 s Schonfrist (PR 80). | P-10 |
| B-007 | 17.12.2026 | Angetippte Übung im Zeit-Ablauf spielte den Endton statt der Vorbereitung. | Antippen sah aus wie ein Auto-Wechsel. | `jumpAt` (PR 80). | P-01 |
| B-008 | 17.12.2026 | Die laufende Zeile ließ sich erneut antippen und startete ihre Haltezeit neu. | Zeile nicht gesperrt. | Laufende Zeile gesperrt (PR 80). | P-01 |
| B-009 | 17.12.2026 | Beim Tabata lief keine Gesamtzeit (Tobi). | Regel „ab 2 Modulen“ dachte nur an Workouts, nicht an Abschnitte. | Gesamtzeit, sobald die große Uhr nur einen Abschnitt zeigt (E-129, PR 83). | P-03 |
| B-010 | 17.12.2026 | „Weiter“ in einer Pause beendete das Workout (Tobi). | „Weiter“ nutzte das Ereignis „Modul beenden“; bei einem Modul ist das das Ende. | Eigenes Ereignis `next` (E-131, PR 83). | P-01, P-02, P-07 |
| B-011 | 17.12.2026 | In der Pause (Pause-Taste) hieß der große Knopf „Weiter“ wie das Überspringen. | Zwei Bedeutungen für ein Wort. | „Fortsetzen“ (E-132). | P-01 |
| B-012 | 17.12.2026 | „Modul beenden“ stand auch im Vorlauf, im Übergang, im letzten Modul und im Pausen-Modul. | Menü kannte den Zustand nicht. | Nur mitten in einem Modul mit Folgemodul (E-131, E-132). | P-01, P-03 |
| B-013 | 17.12.2026 | Vorzeitig beendete Module sahen im Ergebnis regulär aus. | Vermerk berechnet, aber nicht angezeigt. | „vorzeitig beendet“ (E-132). | P-06 |
| B-014 | 17.12.2026 | Brutto- und Gesamtzeit zählten den 10-s-Vorlauf mit. | Zeit ab Start statt ab erstem Modul. | `workoutMs` (E-132). | P-05 |
| B-015 | 17.12.2026 | AMRAP mit Schema zeigte immer die erste Stufe, auch für Haltezeiten. | Runde des Abschnitts statt getippter Runde (wie B-005). | Getippte Runde für Dosis und Haltezeit (E-132). | P-04 |
| B-016 | 17.12.2026 | Fenster von 90 s hießen „E1.5MOM“. | Formel nur für volle Minuten gedacht. | „Alle 1:30 × 10“ (E-132). | P-08 |
| B-017 | 17.12.2026 | Pausen-Module standen im Ergebnis mit ihrer Zeit. | Jedes Modul bekam eine Ergebnis-Karte. | Pausen-Module ohne Karte (E-132). | P-03 |
| B-018 | 17.12.2026 | Nach „Übung anlegen“ führte Zurück wieder ins leere Formular (eigener Test, M2.2). | Der neue Steckbrief wurde an die Geschichte angehängt statt das Formular zu ersetzen. | `router.replace` nach Anlegen und Löschen (E-134). | P-13 |
| B-019 | 17.12.2026 | Lasten mit Komma standen im Timer als „22.5 kg“ (eigene Prüfung, M2.3b). | `kgLabel` setzte die Zahl direkt in den Text statt über `num()`. | `num()` in `kgLabel`, Test mit 22,5 (E-136). | P-14 |
| B-020 | 17.12.2026 | Eigene Workouts hätten sich nach einem Neuladen nicht fortsetzen lassen, und eine Änderung im Editor hätte ein laufendes Workout verändert (eigene Prüfung vor dem Merge, M2.4). | Der gespeicherte Stand kannte nur die Kennung des Workouts und suchte es unter den Beispielen. | Der Stand speichert das gestartete Workout mit; Endtest „eigenes Workout fortsetzen“ (E-137). | P-11 |
| B-021 | 17.12.2026 | Die Bilanz schätzte 200 m Lauf ohne Steckbrief auf über 11 min; „Finisher ≈ 1 Runden“ (eigene Prüfung am Briefing, M2.4b). | Ohne verknüpfte Übung galt ein Tempo von 3 je 10 s für jede Messart, auch für Meter und Cal; Beispiele waren im Briefing nicht mit der Bibliothek verknüpft; die Mehrzahl prüfte den ungerundeten Wert. | Rückfall-Tempo je Messart (Wdh 3, m 35, Cal 3), Briefing verknüpft Beispiele über den Namen, Mehrzahl aus dem gerundeten Wert; roter Test zuerst (E-138). | P-15 |
| B-022 | 17.12.2026 | Nach dem Beenden eines Workouts stand man wieder im Briefing statt auf „Start“ (Endtest, M2.4b). | Der Timer legt sich über die aktuelle Seite; die war das Briefing. | Beim Start ersetzt „Start“ das Briefing in der Geschichte (E-138). | P-13 |
| B-023 | 17.12.2026 | Eine Kopie aus dem Briefing landete nach „Speichern“ wieder im Briefing des Originals statt in der Liste (Endtest, M2.5a). | Seit Zeilen das Briefing öffnen, geht der Weg zur Kopie über das Briefing des Originals; Speichern geht eine Seite zurück. | „Anpassen“ ersetzt das Briefing des Originals durch den Editor der Kopie (E-141). | P-13 |
| B-024 | 17.12.2026 | Jackie stand mit „≈ 100 min“ in der Bibliothek, 1000 m Rudern allein ≈ 55 min (Bildschirmfoto, M2.5a). | Das Tempo im Steckbrief gilt in der Standard-Messart (Rudern: 3 Cal je 10 s), die Schätzung nahm es auch für Meter. | Tempo nur in der Standard-Messart, sonst der Rückfallwert der Messart; roter Test zuerst (E-141). | P-15 |
| B-025 | 17.12.2026 | Der Muster-Filter „Gait“ fand Murph und Helen nicht, „E2MOM Core auf Zeit“ hatte gar kein Muster (Durchsicht aller Schätzungen, M2.5a). | Die Muster kamen nur aus der Bilanz, und die zählt nur Wdh; Lauf, Plank und Carry fielen heraus. | Liste und Filter nehmen zusätzlich jedes Hauptmuster der Übungen, nach den Wdh-Mustern; roter Test zuerst (E-141). | P-15 |
| B-026 | 17.12.2026 | Der Wochenblock auf Heute zeigte „1 von 1 geplanten gemacht“, auch wenn das Workout gar nicht geplant war (Endtest, M2.5b). | Gemachte Workouts wurden zu den geplanten gezählt. | Der Block nennt beides getrennt: „1 gemacht · 2 geplant“, geplant heißt noch offen (E-142). | P-16 |
| B-027 | 17.12.2026 | „Danach“ bot für eine Kettlebell 24 kg „→ 26,5 kg“ an, als am Ort keine Ausstattung eingetragen war (Bildschirmprüfung, M3.2). | Ohne Ausstattung galt für alle Geräte der feste Schritt +2,5 kg aus E-070, der nur für ladbare Stangen stimmt. | Ohne Ausstattung gibt es den festen Schritt nur für die Langhantel; feste Gewichte (KB, DB, Wall Ball) bekommen dann kein Angebot. Test in `workout-review.test.ts`. | – |
| B-028 | 17.12.2026 | Blieb die App über Mitternacht offen, zeigten Heute, Kalender und Listen weiter den Vortag (Spezifikation Heute). | Jede Seite berechnete „heute“ einmal beim Öffnen. | Eine Quelle `currentDay`, springt um Mitternacht und beim Zurückkehren in die App; roter Endtest zuerst (E-148). | P-17 |
| B-029 | 17.12.2026 | Wochenname auf Heute und Workout-Name im Kalender mit 17 px, Zeichen „−/+“ mit 20 px (Spezifikation Heute). | Größen von Hand gesetzt, nichts prüfte die Skala. | 18 bzw. 22 px; Test über alle Stildateien (E-148). | P-18 |
| B-030 | 17.12.2026 | Schlug das Übernehmen von Gewicht oder 1RM nach dem Workout fehl, stand das nur in der Konsole, der Verlauf war trotzdem gespeichert (Spezifikation Danach). | Das Speichern lief nach dem Schließen von Danach im Hintergrund. | Danach speichert die Bibliothek zuerst und bleibt bei Fehler mit Meldung offen (E-148). | P-19 |
| B-031 | 17.12.2026 | Jedes „+ Neues Workout“ blieb als leerer Entwurf in der Liste, und eigene Workouts ließen sich gar nicht löschen (Spezifikation Bibliothek). | „+“ legt sofort an; Löschen war vorbereitet (Texte, `workouts.remove`), aber nie mit einer Taste verbunden. | Entwurf ohne Name und Übungen wird beim Verlassen gelöscht; „Workout löschen“ im Editor mit Rückfrage; roter Endtest zuerst (E-149). | P-13, P-20 |
| B-032 | 17.12.2026 | Schlug das Sichern beim Verlassen des Editors fehl, stand das nur in der Konsole (Spezifikation Bibliothek). | Die Seite war schon weg, es gab keinen Ort für die Meldung. | Gemeinsame Meldung oben auf jeder Seite (`notice`), mit × schließbar (E-149). | P-19 |
| B-033 | 17.12.2026 | Zähler „Workouts · 42“, „18 von 120 Übungen“, „Runden“ und „Cap“ im Modulkopf liefen an `num()` bzw. `de.ts` vorbei; das 1RM-Datum stand als „17.12.2026“ statt „17. Dez“ (Spezifikation Bibliothek). | Von Hand zusammengesetzt. | Über `num()`, `shortDate()` und Texte in `de.ts` (E-149). | P-14 |
| B-034 | 17.12.2026 | Ein ungültiges Wdh-Ziel („abc“, 0) blieb im Feld stehen, wurde aber still nicht übernommen; „Speichern“ speicherte den alten Wert (Spezifikation Kalender). | Ungültige Eingaben wurden nur verworfen, ohne Rückmeldung. | Hinweis unter dem Feld, Speichern wartet; roter Endtest zuerst. | P-01 |
| B-035 | 17.12.2026 | Raster-Zähler, „+geplant“ und Tageszahlen im Kalender liefen an `num()` vorbei, der Spaltenkopf „Muster“ stand im Code (Spezifikation Kalender). | Von Hand zusammengesetzt. | `num()`, neues `dayOfMonth()`, Text in `de.ts`. | P-14 |

**Bekannte Grenze (kein Fehler, notiert):** Ein AMRAP *nur aus Zeit-Übungen* mit Schema hält die Zeiten je Durchgang gleich (erste Stufe). Kommt mit dem Editor, falls so ein Workout gebaut wird.
