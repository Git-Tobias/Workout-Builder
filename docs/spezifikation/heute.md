# Tab Heute

Adresse `#/heute` (Startseite der App). Tab-Seite mit Leiste. Quelle: E-096, E-142, E-144, Entwurf M-Heute.

## Aufbau (von oben)

1. **Titel** „Heute“, darunter der Tag ausgeschrieben („Donnerstag, 17. Dezember“).
2. **Weiter-Karte** „Workout läuft noch“ – nur wenn ein Workout unterbrochen wurde und noch nicht zu Ende ist (siehe unten).
3. **Karten für heute** – je Workout des Tages eine Karte, Reihenfolge wie `dayItems` (gemacht und geplant gemischt nach Plan/Verlauf):
   - Kopfzeile „GEMACHT“ oder „GEPLANT“ (Akzentfarbe, Großbuchstaben),
   - Name (ohne Name „Ohne Namen“), darunter bis zu drei Muster („Hinge · Push · Squat“),
   - nur bei geplant: Taste **„Briefing und Start“**.
4. **Leer-Karte**, wenn heute nichts geplant und nichts gemacht ist: „Heute ist nichts geplant.“ mit **„Woche planen“** und **„Workout wählen“**.
5. **Wochenblock** (ganze Karte ist eine Taste): „Woche 51 · Base 2 · W3 · Build“ (ATP-Name nur, wenn in den Wochenzielen eingetragen), darunter „1 gemacht · 2 geplant“ bzw. „noch nichts geplant“.

## Bedienung

| Element | Wirkung |
|---|---|
| Weiter-Karte „Fortsetzen“ | öffnet den Timer genau am gespeicherten Stand |
| Weiter-Karte „Verwerfen“ | löscht den gespeicherten Stand; nichts kommt in den Verlauf |
| „Briefing und Start“ | öffnet das Briefing des Plans (`#/start/<planId>`) |
| „Woche planen“ | öffnet Planen für die aktuelle Woche, heute ausgewählt |
| „Workout wählen“ | öffnet den Tab Start |
| Wochenblock | öffnet die Kalender-Woche (aktuelle Woche) |
| Karte „gemacht“ | tut nichts [F-111] |

## Regeln

- **Gemacht schlägt geplant:** Ein Plan, der über das Briefing gestartet und gespeichert wurde, erscheint genau einmal, als „gemacht“ (B-026, P-16). Test: `calendar.test.ts` (dayItems), Endtest Kalender.
- **Wochenblock zählt getrennt:** „gemacht“ = gespeicherte Durchführungen der Woche, „geplant“ = noch offene Pläne. Nie eine Zahl für beides (P-16).
- **Weiter-Karte** erscheint nur, wenn der gespeicherte Stand zu einem vorhandenen Workout gehört und nach dem Nachrechnen noch nicht fertig ist; sonst wird er beim Öffnen der App still gelöscht. Dieselbe Karte steht auch auf Start.
- Woche = ISO-Woche, Montag bis Sonntag (E-142).

## Abweichungen (Code ≠ Spezifikation, offen)

- **Mitternacht:** „heute“ wird nur beim Öffnen der Seite bestimmt. Bleibt die App über Mitternacht offen, zeigt Heute den Vortag, bis man die Seite wechselt. Soll: Der Tag wird beim Zurückkehren in die App und beim Seitenwechsel neu bestimmt. → wird als Fehler behoben.
- **Schriftgröße:** Der Wochenname im Wochenblock hat 17 px und Gewicht 750; die Skala erlaubt nur 12·13·14·16·18·22·30·40 (E-097). Soll: 18 px.

## Offen

- [F-111] Was zeigt ein Tipp auf ein gemachtes Workout (Ergebnis, Bewertung, Notiz)? Dafür fehlt noch eine Verlauf-Ansicht.
- [Annahme] Nach dem Workout führt Danach dorthin zurück, wo gestartet wurde (heute immer Tab Start, siehe [start.md](start.md#abweichungen-code--spezifikation-offen)).
