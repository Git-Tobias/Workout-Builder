# Tab Heute

Adresse `#/heute` (Startseite der App). Tab-Seite mit Leiste. Quelle: E-096, E-142, E-144, E-217, Entwurf M-Heute.

## Aufbau (von oben)

1. **Titel** „Heute“, darunter der Tag ausgeschrieben („Donnerstag, 17. Dezember“).
2. **Weiter-Karte** „Workout läuft noch“ – nur wenn ein Workout unterbrochen wurde und noch nicht zu Ende ist; ist es fertig, aber noch nicht gespeichert, heißt sie „Noch nicht gespeichert“ (E-206, siehe unten).
3. **Karten für heute** – je Workout des Tages eine Karte, Reihenfolge wie `dayItems` (gemacht und geplant gemischt nach Plan/Verlauf):
   - Kopfzeile „GEMACHT“ oder „GEPLANT“ (Großbuchstaben),
   - Name (ohne Name „Ohne Namen“), darunter bis zu drei Muster („Hinge · Push · Squat“),
   - nur bei geplant: Taste **„Briefing und Start“**. Die geplante Karte ist eine **Akzent-Fläche** mit weißer Schrift und weißer Taste, damit das Nächste sofort auffällt (E-093, E-178); gemachte Karten sind weiß mit dem grünen Haken rechts (E-179).
4. **Karte „Was passt heute?“** (E-063, E-217), wenn heute nichts geplant und nichts gemacht ist:
   - je eine Zeile „Gestern: Squat 180 Wdh · Push 60 Wdh · Belastung 720“ und „Morgen: …“, wenn dort etwas gemacht oder geplant ist (Inhalt wie die [Nachbartage](kalender.md) in Planen),
   - Chips **Ort** (nur wenn es Orte gibt; dieselbe Wahl wie auf [Start](start.md)) und **Dauer** („Dauer ▾“, gewählt „bis 30 min ▾“),
   - **drei Vorschläge**, der passendste zuerst: Name, „≈ 16 min · Belastung ≈ 112“, darunter der Grund: „✓ Push, Hinge offen“, „Squat auch gestern“, „zuletzt vor 10 Tagen“; was nicht zutrifft, fehlt; bleibt nichts übrig, steht „noch nie gemacht“,
   - **„Weitere anzeigen“**, solange es mehr gibt: je Tipp bis zu drei dazu, die alten bleiben stehen,
   - **„Woche planen“** und **„Alle Workouts“**.
   Passt keines: „Kein Workout passt zu Ort und Dauer.“
5. **Wochenblock** (ganze Karte ist eine Taste): „Woche 51 · Base 2 · W3 · Build“ (ATP-Name nur, wenn in den Wochenzielen eingetragen), darunter „1 gemacht · 2 geplant“ bzw. „noch nichts geplant“.

## Bedienung

| Element | Wirkung |
|---|---|
| Weiter-Karte „Fortsetzen“ | öffnet den Timer genau am gespeicherten Stand |
| „Noch nicht gespeichert“ › **„Bewerten“** | öffnet [Danach](danach.md) mit dem Ergebnis und allem, was dort schon eingegeben war (E-206) |
| Weiter-Karte „Verwerfen“ | Rückfrage als Blatt: „Workout verwerfen?“ bzw. nach dem Ende „Ergebnis verwerfen?“ (E-209). Erst das löscht den gespeicherten Stand; nichts kommt in den Verlauf. Rote Schrift, weil etwas verloren geht (E-179) |
| „Briefing und Start“ | öffnet das Briefing des Plans (`#/start/<planId>`); nach dem Workout geht es zurück auf Heute (E-148) |
| „Woche planen“ | öffnet Planen für die aktuelle Woche, heute ausgewählt |
| Vorschlag | öffnet das Briefing dieses Workouts; Zurück führt auf Heute, die Liste ist so lang wie vorher |
| Chip „Dauer“ | Blatt „Wie lang höchstens?“: Ohne Grenze · 10 · 15 · 20 · 30 · 45 · 60 min. Gilt nur heute; am nächsten Tag und nach dem Neuladen gilt wieder die Dauer aus dem [Profil](profil.md) |
| „Alle Workouts“ | öffnet den Tab Start |
| Wochenblock | öffnet die Kalender-Woche (aktuelle Woche) |
| Karte „gemacht“ | öffnet die Ergebnis-Seite ([verlauf.md](verlauf.md), E-180) |

## Welches Workout passt (E-063, E-217)

Eine Regel für die Karte auf Heute, die Vorschläge in [Planen](kalender.md) und „Passt in die Woche“. Test: `tests/core/suggest.test.ts`.

**Zur Wahl** stehen gespeicherte eigene Workouts und der Katalog. Kein Vorschlag wird, was

- in derselben Woche schon gemacht oder noch geplant ist (ein verpasster Plan zählt nicht, E-203: Das Workout darf man nachholen),
- beim letzten Mal bei „Wieder machen?“ ein Nein bekam,
- länger dauert als gewählt (geschätzte Dauer),
- mit dem Equipment nicht machbar ist: am gewählten Ort; ohne Wahl am Ort des Workouts, sonst an irgendeinem Ort. Orte ohne Equipment zählen nur, wenn man sie selbst gewählt hat. Ohne Orte ist alles machbar.

**Reihenfolge:** Es entscheidet der erste Punkt, in dem sich zwei Workouts unterscheiden.

1. Es deckt ein offenes Muster der Woche ab.
2. Es wiederholt nicht das Hauptmuster von gestern oder morgen (je Workout dieser Tage das Muster mit der größten Menge).
3. Eigene vor dem Katalog.
4. Es deckt mehr offene Muster ab.
5. Bessere Sterne beim letzten Mal; ohne Sterne zählt es wie drei.
6. Es ist länger her oder noch nie gemacht.

Die Belastung steht dabei, sortiert aber nicht: Ob heute viel oder wenig richtig ist, entscheidet der Trainingsplan (E-214).

## Regeln

- **Gemacht schlägt geplant:** Ein Plan, der über das Briefing gestartet und gespeichert wurde, erscheint genau einmal, als „gemacht“ (B-026, P-16). Test: `calendar.test.ts` (dayItems), Endtest Kalender.
- **Wochenblock zählt getrennt:** „gemacht“ = gespeicherte Durchführungen der Woche, „geplant“ = noch offene Pläne. Nie eine Zahl für beides (P-16).
- **Weiter-Karte** erscheint nur, wenn der gespeicherte Stand zu einem vorhandenen Workout gehört und nach dem Nachrechnen noch läuft oder ein Ergebnis hat, auch wenn die Zeit erst bei geschlossener App abgelaufen ist (B-143); sonst wird er beim Öffnen der App still gelöscht. Sie bleibt, bis man speichert oder verwirft. Dieselbe Karte steht auch auf Start.
- Woche = ISO-Woche, Montag bis Sonntag (E-142).
- **Der Tag springt mit:** „heute“ kommt für die ganze App aus einer Quelle (`src/app/today.svelte.ts`). Bleibt die App über Mitternacht offen, wechseln Datum, Karten und Wochenblock um Mitternacht von selbst, spätestens beim Zurückkehren in die App (B-028, P-17). Endtest `heute.spec.ts`.
- Wochenname im Wochenblock 18 px (Skala E-097, Test `type-scale.test.ts`).

## Offen

Nichts.
