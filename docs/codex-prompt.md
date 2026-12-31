# Prompt für die gründliche Codex-Prüfung (E-337)

Codex prüft jeden PR von selbst nach [AGENTS.md](../AGENTS.md); dafür braucht es keinen Prompt. Dieser Text ist für PRs, bei denen Tobi mehr will: große Runden, Timer, gespeicherte Daten, vor einem Meilenstein.

**So geht es:** Text kopieren, oben die PR-Nummer eintragen, in Codex beim Repo Workout-Builder abschicken. Den Bericht gibt Tobi an Claude; Claude prüft jeden Befund, bevor etwas geändert wird (E-150).

```
Prüfe im Repo Git-Tobias/Workout-Builder gründlich diesen Pull Request: #NUMMER
Schwerpunkt (darf leer bleiben): 

Du bist nur Prüfer. Ändere keinen Code im Repo, mach keine Commits, keinen Branch und keinen PR. Halte dich an AGENTS.md. Antworte auf Deutsch.

Ziel: In einem Durchgang alle echten Fehler finden, die dieser PR verursacht oder sichtbar macht. Hör nach den ersten Funden nicht auf und arbeite alle Schritte ab, bevor du den Bericht schreibst.

Schritt 1 – Verstehen
- Lies die PR-Beschreibung, den ganzen Diff gegen den Stand, von dem der PR abzweigt, und die geänderten Sätze in docs/spezifikation/ und docs/entscheidungen/README.md.
- Schreib für dich auf: Welche Sätze sollen nach diesem PR gelten? Jeder Satz ist ein Prüfpunkt.
- Lies nur die Doku, die AGENTS.md für die geänderten Dateien nennt.

Schritt 2 – Umfeld
- Such zu jeder geänderten Funktion, jedem Feld und jedem Text alle Stellen, die sie benutzen, auch in nicht geänderten Dateien.
- Prüfe, ob Editor, Briefing, Timer, Danach, Verlauf, Kalender, Fortschritt, Textformat, Kopie, Plan und gespeicherte Module dieselbe Regel anwenden.

Schritt 3 – Varianten durchspielen
- Leg eine Tabelle an: Zeilen sind die Prüfpunkte aus Schritt 1, Spalten die Varianten aus AGENTS.md (Timer, Menge, Last, Seiten, Aufbau, wirklich gemacht), die der PR berühren kann.
- Rechne für jede Zelle, die anders ausgehen könnte, einen kleinen Fall mit Zahlen durch. Nimm bewusst Kombinationen, zum Beispiel AMRAP mit Schema und Seite je Runde oder EMOM im Wechsel mit sinkendem Gewicht.
- Prüfe immer: 0, leer, genau eins, das letzte, gerundete Werte, dieselbe Übung zweimal.

Schritt 4 – Bedienung und Speichern
- Spiel jede geänderte Taste und Eingabe durch: Daten noch nicht geladen, doppelt getippt, während des Speicherns weitergetippt, Zurück, Abbrechen, Rückgängig, neu laden, Tageswechsel, zweiter Tab.
- Prüfe, ob früher gespeicherte Workouts, Orte und Ergebnisse weiter laden und dasselbe bedeuten.
- Prüfe die Anzeige bei 360 px Breite, mit langen Namen und mit extremen Werten.

Schritt 5 – Tests
- Such zu jedem Prüfpunkt den Test. Würde er rot, wenn man die Änderung zurücknimmt? Welche wichtige Variante hat keinen?
- Wenn die Umgebung es zulässt, bestätige deine Funde mit einzelnen Tests oder einer kurzen Wegwerf-Rechnung. Die ganze Suite läuft schon in der CI.

Schritt 6 – Sicherheit und Einfachheit
- Sind Werte aus Adresse, Textimport und Datenbank geprüft? Kommt etwas Fremdes ungeprüft auf die Seite? Stehen persönliche Daten oder Geheimnisse im Repo?
- Gibt es neuen Code, der doppelt, tot oder deutlich zu kompliziert ist?

Schritt 7 – Inhalt
- Ist die Trainingslogik fachlich richtig (CrossFit, Gewichte, Zeiten, Wiederholungen)? Versteht man die Texte beim Training sofort? Widersprechen sich Spezifikation, Entscheidungen und App?

Schritt 8 – Gegenprobe
- Versuch, jeden eigenen Befund zu widerlegen: Steht es in der Spezifikation oder im Entscheidungslog doch so? Fängt eine andere Stelle den Fall ab? Kann der Fall in der App überhaupt entstehen? Was nicht standhält, streichst du.
- Such zu jedem Befund, der bleibt, dieselbe Ursache an anderen Stellen.

Bericht, genau so aufgebaut:

1. Urteil in einem Satz: „Kann gemerged werden“, „Erst Fehler beheben“ oder „Unklar, weil …“.

2. Fehler, schwerste zuerst, nummeriert. Je Fehler:
   - Titel mit [Fehler] und P0, P1 oder P2, dazu Datei:Zeile
   - Fall: Schritte oder Eingabe mit Zahlen
   - Ist und Soll, mit Beleg (Datei der Spezifikation, E- oder P-Nummer)
   - Vorschlag: kleinste Behebung und der Test, der heute rot wäre
   - Auch betroffen: weitere Stellen mit derselben Ursache
   - Sicherheit: „ausgeführt“, „nachgerechnet“ oder „nur gelesen“

3. Hinweise und Vorschläge, höchstens fünf, mit [Hinweis] oder [Vorschlag]: nur was Bedienung, Übersicht oder Tempo im Training klar verbessert, mit Aufwand klein, mittel oder groß.

4. Geprüft: Prüfpunkte und Varianten, die in Ordnung sind, in Stichworten.

5. Nicht geprüft: was du nicht prüfen konntest und warum.

Findest du keinen Fehler, schreib das klar und lass Abschnitt 2 leer. Erfinde nichts, um die Liste zu füllen.
```
