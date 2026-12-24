# Tab Heute

Adresse `#/heute` (Startseite der App). Tab-Seite mit Leiste. Quelle: E-096, E-142, E-144, Entwurf M-Heute.

## Aufbau (von oben)

1. **Titel** „Heute“, darunter der Tag ausgeschrieben („Donnerstag, 17. Dezember“).
2. **Weiter-Karte** „Workout läuft noch“ – nur wenn ein Workout unterbrochen wurde und noch nicht zu Ende ist; ist es fertig, aber noch nicht gespeichert, heißt sie „Noch nicht gespeichert“ (E-206, siehe unten).
3. **Karten für heute** – je Workout des Tages eine Karte, Reihenfolge wie `dayItems` (gemacht und geplant gemischt nach Plan/Verlauf):
   - Kopfzeile „GEMACHT“ oder „GEPLANT“ (Großbuchstaben),
   - Name (ohne Name „Ohne Namen“), darunter bis zu drei Muster („Hinge · Push · Squat“),
   - nur bei geplant: Taste **„Briefing und Start“**. Die geplante Karte ist eine **Akzent-Fläche** mit weißer Schrift und weißer Taste, damit das Nächste sofort auffällt (E-093, E-178); gemachte Karten sind weiß mit dem grünen Haken rechts (E-179).
4. **Leer-Karte**, wenn heute nichts geplant und nichts gemacht ist: „Heute ist nichts geplant.“ mit **„Woche planen“** und **„Workout wählen“**.
5. **Wochenblock** (ganze Karte ist eine Taste): „Woche 51 · Base 2 · W3 · Build“ (ATP-Name nur, wenn in den Wochenzielen eingetragen), darunter „1 gemacht · 2 geplant“ bzw. „noch nichts geplant“.

## Bedienung

| Element | Wirkung |
|---|---|
| Weiter-Karte „Fortsetzen“ | öffnet den Timer genau am gespeicherten Stand |
| „Noch nicht gespeichert“ › **„Bewerten“** | öffnet [Danach](danach.md) mit dem Ergebnis und allem, was dort schon eingegeben war (E-206) |
| Weiter-Karte „Verwerfen“ | Rückfrage als Blatt: „Workout verwerfen?“ bzw. nach dem Ende „Ergebnis verwerfen?“ (E-209). Erst das löscht den gespeicherten Stand; nichts kommt in den Verlauf. Rote Schrift, weil etwas verloren geht (E-179) |
| „Briefing und Start“ | öffnet das Briefing des Plans (`#/start/<planId>`); nach dem Workout geht es zurück auf Heute (E-148) |
| „Woche planen“ | öffnet Planen für die aktuelle Woche, heute ausgewählt |
| „Workout wählen“ | öffnet den Tab Start |
| Wochenblock | öffnet die Kalender-Woche (aktuelle Woche) |
| Karte „gemacht“ | öffnet die Ergebnis-Seite ([verlauf.md](verlauf.md), E-180) |

## Regeln

- **Gemacht schlägt geplant:** Ein Plan, der über das Briefing gestartet und gespeichert wurde, erscheint genau einmal, als „gemacht“ (B-026, P-16). Test: `calendar.test.ts` (dayItems), Endtest Kalender.
- **Wochenblock zählt getrennt:** „gemacht“ = gespeicherte Durchführungen der Woche, „geplant“ = noch offene Pläne. Nie eine Zahl für beides (P-16).
- **Weiter-Karte** erscheint nur, wenn der gespeicherte Stand zu einem vorhandenen Workout gehört und nach dem Nachrechnen noch läuft oder ein Ergebnis hat, auch wenn die Zeit erst bei geschlossener App abgelaufen ist (B-143); sonst wird er beim Öffnen der App still gelöscht. Sie bleibt, bis man speichert oder verwirft. Dieselbe Karte steht auch auf Start.
- Woche = ISO-Woche, Montag bis Sonntag (E-142).
- **Der Tag springt mit:** „heute“ kommt für die ganze App aus einer Quelle (`src/app/today.svelte.ts`). Bleibt die App über Mitternacht offen, wechseln Datum, Karten und Wochenblock um Mitternacht von selbst, spätestens beim Zurückkehren in die App (B-028, P-17). Endtest `heute.spec.ts`.
- Wochenname im Wochenblock 18 px (Skala E-097, Test `type-scale.test.ts`).

## Offen

Nichts.
