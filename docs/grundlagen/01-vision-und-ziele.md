# 01 – Vision und Ziele

_Status: gültig. Umfang: E-009 und E-053, Erfolgskriterien: E-104. Was die App genau tut, steht in der [Spezifikation](../spezifikation/README.md), was noch fehlt, in [17](17-mvp.md)._

## Vision

> Mit MetCon Buddy baust du deine MetCons **selbst** – schnell, übersichtlich und mit allen Trainingsvariablen und der Gesamtbilanz im Blick – und wirst dann so durch das Training geführt, dass du nur noch trainieren musst. Deine Workouts sammelst du, bewertest sie und entwickelst sie weiter. [E-053, E-065]

Drei Kernversprechen:

1. **Bauen:** Ein klarer Editor aus Modulen mit eigenem Timer; Übungen aus deiner Bibliothek nach Mustern; die App rechnet Muster-Bilanz, Dauer, Lasten und Equipment mit, du entscheidest.
2. **Durchführen:** Ein Begleiter, der Zeit, Runde und die Übung im Fokus mit Gewicht, Menge und Hinweisen groß und eindeutig zeigt.
3. **Sammeln und verbessern:** Workouts speichern, bewerten, anpassen und kopieren, um ähnliche zu entwerfen.

Tobi trainiert **hybrid** (Ausdauer, Kraft und MetCon). MetCon Buddy ist der Teil für MetCon: Kraft bleibt in Liftosaur, Ausdauer in Intervals.icu [E-009].

## Umfang und Datenfluss [E-009, E-119]

```
ATP (Excel)                 MetCon Buddy                            Intervals.icu
Wochenziele MC   von Hand   Wochenziele  ──►  Workouts bauen,       Übersicht im Kalender
(Einheiten,    ┄┄┄┄┄┄┄┄┄►   und Muster        einplanen, starten,  ┄┄►  „MC · E2MOM · 10 Runden …“
 Minuten, Muster)               ▲             bewerten                  [später]
                                │                  │
                                └── Soll und Ist ◄─┘
```

- **Der ATP bleibt in Excel.** Die Wochenziele gibt Tobi von Hand ein und sieht sie überall als Soll (E-083, E-119).
- **Quelle der Wahrheit für ein Workout ist die App.** Der Eintrag in Intervals.icu wird später eine abgeleitete, lesbare Übersicht.
- Die Uhr zeichnet die Einheit wie gewohnt auf (Puls, Dauer); die App verbindet keinen Pulsgurt (E-026).

## Problem, das wir lösen

- Gute MetCons zu planen ist aufwendig: Der ATP gibt je Woche Ziele vor (Minuten, Einheiten je Muster), aber keine Einheiten.
- Workout-Generatoren würfeln Übungen meist nach Equipment und Dauer zusammen, ohne Balance über die Woche und ohne Bezug auf die eigenen Gewichte.
- Timer-Apps kennen das Workout nicht: Man stellt Intervalle von Hand ein und muss sich Übungen und Gewichte selbst merken.

## Was „klug“ bedeuten kann [F-02]

Entschieden: „klug“ heißt **Rechenregeln, kein Sprachmodell**; KI ist später eine Option [E-115].

| Stufe | Bedeutung | Stand |
|---|---|---|
| 1 – Regelbasiert | Fachregeln sind eingebaut | ✓ Mengen, Dauer, Lasten auf vorhandene Gewichte, Hinweise beim Planen ([11](11-belastung-und-kalender.md)) |
| 2 – Planbewusst | Kennt Wochenziele und bisherige Wochen | ✓ Muster-Bilanz gegen das Soll, „Was passt heute?“ (E-217, E-218) |
| 3 – Personalisiert | Nutzt eigene Werte | ✓ 1RM, Arbeitsgewichte und Tempo je Übung ([12](12-bewegungsbibliothek.md)) |
| 4 – Lernend | Passt sich an Ergebnisse an | teils: Vorschläge zu Wdh, Gewicht, Tempo, Runden und Schema [E-288, E-296] und 1RM-Hinweis nach dem Workout; Pausenanteil **[später]** |
| 5 – Dialogfähig (KI) | Wünsche in natürlicher Sprache | später, optional |

## Erfolgskriterien [E-104]

Tobis Maßstab nach sechs Monaten:

1. Alle MetCons laufen über die App; Tabata-App und Zettel sind ersetzt.
2. Die Wochen werden nach Muster-Zielen gesteuert und die Ziele erreicht.
3. Ein neues Workout ist am Handy in unter fünf Minuten gebaut.

Dazu die Prüfsteine aus [17](17-mvp.md): Erfassung nach dem Workout unter einer Minute, kein Datenverlust, Timer über 60 Minuten ohne spürbare Abweichung und mit Bildschirm an.

## Nicht-Ziele

- Kein soziales Netzwerk, keine Ranglisten.
- Keine Konten und kein Server (E-116), keine Verwaltung einer Box.
- Keine Ernährungsplanung.
- Keine medizinische Beratung.

## Kritik und Risiken (ehrlich)

- **Kein zweites Gerät ohne Sync.** Bis der Sync kommt, hat jedes Gerät seine eigenen Daten, und es gibt keine Sicherung außerhalb des Browsers. Das ist von Tobi so entschieden, bleibt aber das größte Risiko für die gesammelten Workouts.
- **Schätzungen tragen viel.** Dauer, Belastung und Vorschläge beruhen auf Tempo-Werten je Übung und einem festen Pausenanteil. Die Start-Tempi sind an echten Ergebnissen geeicht (E-251), persönlich werden sie erst durch eigene Werte.
- **Doppelte Pflege der Wochenziele** in ATP und App. Bewusst so (E-119); die Tabelle für mehrere Wochen (E-325) hält den Aufwand klein.
