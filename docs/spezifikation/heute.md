# Tab Heute

Adresse `#/heute` (Startseite der App). Tab-Seite mit Leiste. Quelle: E-096, E-142, E-144, E-217, E-218, E-282, E-286, E-339, Entwurf M-Heute.

## Aufbau (von oben)

1. **Titel** „Heute“, darunter der Tag ausgeschrieben („Donnerstag, 17. Dezember“). Ist heute nichts geplant und nichts gemacht, steht dahinter **„nichts geplant“** („Donnerstag, 17. Dezember · nichts geplant“, E-282): So wirken die Vorschläge darunter nicht wie ein Plan.
2. **Weiter-Karte** „Workout läuft noch“ – nur wenn ein Workout unterbrochen wurde und noch nicht zu Ende ist; ist es fertig, aber noch nicht gespeichert, heißt sie „Noch nicht gespeichert“ (E-206, siehe unten).
   **Karte zu Pausen** (E-286), wenn es etwas zu sagen gibt:
   - Ist eine [Pause](profil.md#pausieren-e-286) abgelaufen: „Push V ist wieder aktiv.“, bei mehreren „Push V und KB Swing sind wieder aktiv.“, mit **„OK“**. Eine Übung, deren Muster noch pausiert ist, kommt erst dazu, wenn auch das wieder aktiv ist (B-258).
   - Läuft eine ohne Enddatum seit vier Wochen: „Push V noch pausieren?“, darunter „Pausiert seit 28. Dez, ohne Enddatum.“, mit **„Aktivieren“** (mit [Rückgängig](README.md#rückgängig-e-225)) und **„Weiter pausieren“**. Gefragt wird je Pause einmal, bei mehreren nacheinander.
   Die Karte bleibt, bis man antwortet. Wer selbst aktiviert, bekommt keinen Bescheid.
3. **Karten für heute** – je Workout des Tages eine Karte, Reihenfolge wie `dayItems` (gemacht und geplant gemischt nach Plan/Verlauf):
   - Kopfzeile „GEMACHT“ oder „GEPLANT“ (Großbuchstaben),
   - Name (ohne Name „Ohne Namen“), darunter [bis zu drei Muster](README.md#muster-eines-workouts-e-327) („Hinge · Push · Squat“, bei mehr „Hinge · Push · Squat +2“, E-327), bei einem Workout [nur aus Warm-up und Cool-down](kalender.md#nur-warm-up-und-cool-down-e-338) „zählt nicht mit“ (E-338),
   - nur bei geplant: Taste **„Briefing und Start“**. Die geplante Karte ist eine **Akzent-Fläche** mit weißer Schrift und weißer Taste, damit das Nächste sofort auffällt (E-093, E-178); antippbar ist die ganze Karte, nicht nur die Taste (E-239); gemachte Karten sind weiß mit dem grünen Haken rechts (E-179).
4. **Karte „Was passt heute?“** (E-063, E-217, E-218), wenn heute nichts geplant und nichts gemacht ist. Ein Workout [nur aus Warm-up und Cool-down](kalender.md#nur-warm-up-und-cool-down-e-338) ändert daran nichts, die Karte steht dann darunter (E-339). Ist etwas anderes gemacht und nichts mehr geplant, steht hier stattdessen die Taste **„Noch ein Workout?“**; erst sie öffnet die Karte (E-339). Steht noch etwas geplant aus, kommt zuerst das: weder Karte noch Taste. Inhalt:
   - je eine Zeile „Gestern: Squat 180 Wdh · Push 60 Wdh · Belastung 720“ und „Morgen: …“, wenn dort etwas gemacht oder geplant ist (Inhalt wie die [Nachbartage](kalender.md) in Planen),
   - Chips **Ort** (nur wenn es Orte gibt; dieselbe Wahl wie auf [Start](start.md)) und **Dauer** („Dauer ▾“, gewählt „bis 30 min ▾“),
   - **drei Vorschläge**, der passendste zuerst: Name, „≈ 16 min · Belastung ≈ 112“, darunter der [Grund](#gründe),
   - **„Weitere anzeigen“**, solange es mehr gibt: je Tipp bis zu drei dazu, die alten bleiben stehen,
   - **„Woche planen“** und **„Alle Workouts“**.
   Passt keines: „Kein Workout passt zu Ort und Dauer.“; ist etwas pausiert, „Kein Workout passt zu Ort, Dauer und dem, was pausiert ist.“
5. **Wochenblock** (ganze Karte ist eine Taste): „Woche 51 · Base 2 · W3 · Build“ (ATP-Name nur, wenn in den Wochenzielen eingetragen), darunter „1 gemacht · 2 geplant“ bzw. „noch nichts geplant“. Verpasstes steht getrennt dahinter: „3 gemacht · 3 geplant · 1 verpasst“ (B-184). Workouts nur aus Warm-up und Cool-down fehlen darin; gibt es in der Woche sonst keines, steht dort „noch nichts, was zählt“ (E-338).

## Bedienung

| Element | Wirkung |
|---|---|
| Weiter-Karte „Fortsetzen“ | öffnet den Timer genau am gespeicherten Stand |
| „Noch nicht gespeichert“ › **„Bewerten“** | öffnet [Danach](danach.md) mit dem Ergebnis und allem, was dort schon eingegeben war (E-206) |
| Weiter-Karte „Verwerfen“ | Rückfrage als Blatt: „Workout verwerfen?“ bzw. nach dem Ende „Ergebnis verwerfen?“ (E-209). Erst das löscht den gespeicherten Stand; nichts kommt in den Verlauf. Rote Schrift, weil etwas verloren geht (E-179) |
| „Briefing und Start“ und die ganze Karte „geplant“ | öffnet das Briefing des Plans (`#/start/<planId>`); nach dem Workout geht es zurück auf Heute (E-148) |
| „Noch ein Workout?“ | öffnet an ihrer Stelle die Karte „Was passt heute?“. Sie bleibt offen, auch nach einem Blick ins Briefing, bis ein weiteres Workout gemacht ist oder der Tag wechselt (E-339) |
| „Woche planen“ | öffnet Planen für die aktuelle Woche, heute ausgewählt |
| Vorschlag | öffnet das Briefing dieses Workouts; Zurück führt auf Heute, die Liste ist so lang wie vorher |
| Chip „Dauer“ | Blatt „Wie lang höchstens?“: Ohne Grenze · 10 · 15 · 20 · 30 · 45 · 60 min. Gilt nur heute; am nächsten Tag und nach dem Neuladen gilt wieder die Dauer aus dem [Profil](profil.md) |
| „Alle Workouts“ | öffnet den Tab Start |
| Wochenblock | öffnet die Kalender-Woche (aktuelle Woche) |
| Karte „gemacht“ | öffnet die Ergebnis-Seite ([verlauf.md](verlauf.md), E-180) |

## Welches Workout passt (E-063, E-217, E-218)

Eine Regel für die Karte auf Heute, die Vorschläge in [Planen](kalender.md) und „Passt in die Woche“. Gesucht wird nicht das beste Workout für einen Tag, sondern **die beste Woche**: Die App wählt alle Vorschläge der Woche zusammen aus. Warum so, mit Studien und Grenzen: [Doku 11](../grundlagen/11-belastung-und-kalender.md#vorschläge-für-heute-und-die-woche-e-218). Code: `core/calendar/fit.ts` (Punkte), `suggest.ts` (Auswahl). Tests: `tests/core/fit.test.ts`, `suggest.test.ts`, `suggest-rules.test.ts`.

**Zur Wahl** stehen gespeicherte eigene Workouts und der Katalog. Kein Vorschlag wird, was

- in derselben Woche schon gemacht oder noch geplant ist (ein verpasster Plan zählt nicht, E-203: Das Workout darf man nachholen),
- beim letzten Mal bei „Wieder machen?“ ein Nein bekam,
- länger dauert als gewählt (geschätzte Dauer),
- keine Übung enthält (nur ein Timer),
- eine [pausierte](profil.md#pausieren-e-286) Übung enthält, auch im Warm-up oder als Einschub (E-286). In der laufenden Woche zählt, was heute pausiert ist, in einer späteren, was an ihrem Montag noch pausiert ist: So bekommt eine Pause, die mitten in der Woche endet, den Rest der Woche erst vorgeschlagen, wenn sie vorbei ist,
- mit dem Equipment nicht machbar ist: am gewählten Ort; ohne Wahl am Ort des Workouts, sonst an irgendeinem Ort. Orte ohne Equipment zählen nur, wenn man sie selbst gewählt hat. Ohne Orte ist alles machbar.

**Punkte:** Die Woche mit den meisten Punkten gewinnt. Ein Punkt ist eine fehlende Einheit eines Musters mit genug Arbeit. Gemachtes und Geplantes zählt überall mit.

| Teil | Regel | Punkte |
|---|---|---|
| **Fehlende Muster** | Je Muster bis zum Soll der Woche; ohne Musterziele ist das Soll jedes Muster einmal. Ein Muster, das [die Woche über pausiert ist](profil.md#pausieren-e-286), hat kein Soll. 0,4 gibt es, sobald das Muster dabei ist, den Rest für die Arbeitszeit bis 3 min (≈ 60 bis 90 Wdh). Mit Wdh-Ziel zählen statt der Arbeitszeit die Wdh der Woche | bis +1 je Einheit |
| **Lange nicht dran** | Muster, das diese Woche noch fehlt, Push und Pull je Richtung: voll ab 14 Tagen Pause oder wenn noch nie gemacht, vorher anteilig | bis +0,3 je Muster |
| **Erholung je Muster** | Dasselbe Muster an zwei Tagen hintereinander (oder am selben Tag); mit einem Tag dazwischen rund ein Drittel. Anteilig, wenn in einem der Workouts weniger als 3 min Arbeit steckt | −0,5 bzw. −0,175 je Muster |
| **Erholung insgesamt** | Zwei Tage hintereinander zusammen über zwei üblichen Einheiten (Schnitt der Belastung der letzten zehn, ab drei) | −0,5 je Einheit darüber |
| **Umfang der Woche** | Mehr als 10 % neben dem Soll. Soll ist das Minuten-Ziel, sonst die übliche Belastung je Einheit, höchstens 15 % über dem [eigenen Schnitt](kalender.md#umfang-und-belastung-e-013-e-208). Verpasstes holt eine Einheit höchstens bis zum Anderthalbfachen nach | −1 je Einheit daneben |
| **Sprünge** | Mehr als 10 % über dem Meisten aus einem Workout der letzten 30 Tage, in der Dauer oder der Arbeitszeit eines Musters. Mindestens gelten 20 min und 4 min als gewohnt, auch ohne Verlauf | bis −1,5, ab dem 2,1-Fachen voll |
| **Zeitbereiche** | Kurz (unter 10 min), mittel (bis 20), lang (über 20), gezählt über die Vorwoche und diese: Der erste zählt ganz, jeder weitere halb so viel wie der davor | +0,5 für den ersten |
| **Andere Übungen** | Dieselben Übungen in weniger als sieben Tagen, je näher und je mehr davon; ohne Warm-up und Cool-down (E-277) | bis −0,2 |
| **Nicht zu früh wieder** | Dasselbe Workout in weniger als 21 Tagen (E-219), je kürzer her | bis −0,4 |
| **Vorlieben** | Sterne beim letzten Mal, ohne Sterne zählt es wie drei; eigene Workouts | ±0,1 je Stern; +0,2 |

- **Unbekanntes:** Ohne Gesamt-RPE rechnet die App hier mit 7. Ein Muster ohne bekannte Menge (freies Training) zählt als genug Arbeit. Gibt es weder Minuten-Ziel noch drei bewertete Workouts, zählt der Umfang nicht.
- **Heute** ist der erste Tag; dazu denkt sich die App die weiteren Tage, die Planen vorschlagen würde, genauso verteilt (B-173). Jedes Workout steht so weit oben, wie die beste Woche wert ist, die mit ihm heute noch möglich ist. Ort und Dauer von Heute gelten nur für heute, für die anderen Tage die Dauer aus dem Profil.

### Feste Regeln (E-220)

Sie gelten immer, auch nach jeder Änderung. `tests/core/suggest-rules.test.ts` prüft jede an zufälligen Kalendern mit allem, was die App kennt.

| Nr | Regel |
|---|---|
| R-01 | Nur vorhandene Workouts, höchstens so lang wie gewählt und mit dem Equipment machbar. |
| R-02 | Nichts, was diese Woche schon gemacht oder geplant ist, nichts mit „Wieder machen?“ Nein, nichts ohne Übungen (die in Warm-up und Cool-down reichen nicht, E-277), keines zweimal. |
| R-03 | In Planen gibt es Vorschläge nur an freien Tagen ab heute, die im Profil gewählt sind. |
| R-04 | Das Ziel der Einheiten wird ganz verplant, außer Tage oder Workouts reichen nicht. |
| R-05 | Ohne dieses Ziel gibt es so viele Vorschläge, bis Muster, Wdh und Minuten der Woche erreicht sind oder mehr Tage nichts davon voranbringen ([Planen](kalender.md)). |
| R-06 | Jeder Grund unter einem Vorschlag stimmt, und keiner fehlt. |
| R-07 | Gleiche Daten, gleiche Vorschläge: In welcher Reihenfolge etwas eingetragen wurde, ist egal. |
| R-08 | Es zählen Wochentag und Abstand in Tagen, nie das Datum: Jahreswechsel, Schalttag und Zeitumstellung ändern nichts. |
| R-09 | Nie zählen: Name der ATP-Woche (auch nicht Deload oder Taper), Name des Workouts, Gewichte (auch nicht, ob es leichter oder schwerer war als geplant), Spaß, Stimulus, Ablauf, Notiz. |
| R-10 | Nach „Einplanen“ bleiben die anderen Tage stehen, bei einem Ziel der Einheiten und bei „Freie Tage“. Ist alles eingeplant, kommt nichts mehr dazu. |
| R-11 | Für einen Tag steht jedes erlaubte Workout genau einmal in der Liste. |
| R-12 | Bei gleicher Auswahl steht auf Heute vorn, was Planen für den ersten Tag vorschlägt. |
| R-13 | Nichts mit einer Übung, die heute bzw. am Montag einer späteren Woche pausiert ist, und kein pausiertes Muster als offen (E-286). |
| R-14 | Ein Workout nur aus Warm-up und Cool-down ändert an keinem Vorschlag etwas, egal ob gemacht oder geplant und an welchem Tag (E-339). Baut man es später aus, kennt die App nur noch seine eigenen Sterne und sein letztes Mal. |

**Kommt etwas dazu** (Timer, Einheit, Muster, Ziel, Einstellung, neue Quelle wie Intervals.icu) oder ändern sich Punkte:

1. Hier zuerst: Zählt es, bekommt es eine Zeile in der Punktetabelle, sonst steht es in R-09.
2. In den Zufalls-Kalendern ergänzen (`tests/core/random-week.ts`, Workouts in `random-workout.ts`); neue Felder meldet die Typprüfung.
3. „So wählt die App aus“ im [Profil](profil.md) nachziehen.
4. Einmal gründlich prüfen: `RANDOM_WEEKS=1500 npx vitest run tests/core/suggest-rules.test.ts --testTimeout 200000`. Der Güte-Test in `suggest.test.ts` trainiert dazu ein halbes Jahr nach den Vorschlägen; wird er rot, macht die Änderung sie schlechter.

## Gründe

Unter jedem Vorschlag steht, was davon zutrifft, in dieser Reihenfolge:

- „✓ Push, Hinge offen“: Diese Muster fehlen diese Woche noch.
- „✓ Push: 70 Wdh fehlen“: Die Einheiten reichen, das Wdh-Ziel noch nicht.
- „Squat auch heute“, „auch gestern“ bzw. „auch morgen“ (in Planen „auch an diesem Tag“, „am Tag davor“, „am Tag danach“): in beiden Workouts mit nennenswerter Arbeit. „Heute“ gibt es nur, wenn an dem Tag schon etwas gemacht oder geplant ist (E-339).
- „ungewohnt viel Squat“ bzw. „ungewohnt lang“: ab dem 1,5-Fachen der letzten 30 Tage.
- „zuletzt vor 10 Tagen“; trifft gar nichts zu, „noch nie gemacht“.

## Regeln

- **Gemacht schlägt geplant:** Ein Plan, der über das Briefing gestartet und gespeichert wurde, erscheint genau einmal, als „gemacht“ (B-026, P-16). Test: `calendar.test.ts` (dayItems), Endtest Kalender.
- **Wochenblock zählt getrennt:** „gemacht“ = gespeicherte Durchführungen der Woche, „geplant“ = noch offene Pläne ab heute, „verpasst“ = offene Pläne vor heute (B-184), wie in der Kalender-Woche. Nie eine Zahl für beides (P-16).
- **Weiter-Karte** erscheint nur, wenn der gespeicherte Stand sein Workout kennt (auch wenn es inzwischen gelöscht ist, damit kein Ergebnis verloren geht) und nach dem Nachrechnen noch läuft oder ein Ergebnis hat, auch wenn die Zeit erst bei geschlossener App abgelaufen ist (B-143); sonst wird er beim Öffnen der App still gelöscht. Sie bleibt, bis man speichert oder verwirft. Dieselbe Karte steht auch auf Start.
- Woche = ISO-Woche, Montag bis Sonntag (E-142).
- **Der Tag springt mit:** „heute“ kommt für die ganze App aus einer Quelle (`src/app/today.svelte.ts`). Bleibt die App über Mitternacht offen, wechseln Datum, Karten und Wochenblock um Mitternacht von selbst, spätestens beim Zurückkehren in die App (B-028, P-17). Endtest `heute.spec.ts`.
- Wochenname im Wochenblock 18 px (Skala E-097, Test `type-scale.test.ts`).

## Offen

Nichts.
