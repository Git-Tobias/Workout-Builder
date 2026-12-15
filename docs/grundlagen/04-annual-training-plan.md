# 04 – Annual Training Plan (ATP)

_Status: Entwurf v0.1 – hängt stark davon ab, wie Tobis ATP aussieht [F-05, F-06]._

## Grundbegriffe der Periodisierung

| Ebene | Dauer | Inhalt |
|---|---|---|
| **Makrozyklus** | Jahr / Saison | Übergeordnete Ziele, Wettkämpfe, Phasen |
| **Phase** | Mehrere Wochen bis Monate | z. B. Allgemeine Vorbereitung, Spezifische Vorbereitung, Wettkampf, Übergang |
| **Mesozyklus / Block** | ca. 3–6 Wochen | Ein Schwerpunkt (z. B. Kraft, Kapazität, Skill), oft mit Deload am Ende |
| **Mikrozyklus** | Woche | Verteilung von Einheiten, Belastung und Erholung |
| **Einheit** | Ein Training | Konkrete Inhalte: Warm-up, Skill, Kraft, Metcon … |

Gängige Modelle (Auswahl):
- **Lineare Periodisierung:** Volumen sinkt, Intensität steigt über den Zyklus.
- **Blockperiodisierung:** Konzentrierte Blöcke mit wenigen Schwerpunkten nacheinander (Akkumulation → Transmutation → Realisation).
- **Wellenförmige/undulierende Periodisierung (DUP):** Variation von Volumen und Intensität innerhalb der Woche.
- **Konjugierte Methode:** Mehrere Qualitäten parallel mit rotierenden Schwerpunkten.

Für CrossFit typisch: Mischform, z. B. Kraftteil blockperiodisiert, Metcons variiert innerhalb vorgegebener Verteilungen. [Annahme]

## Welche Variablen kann ein ATP liefern? (Vorschlag)

| Variable | Beispielwerte | Wirkung auf den Generator |
|---|---|---|
| Phase/Blockziel | „Kraftaufbau“, „Kapazität“, „Wettkampfnähe“ | Gewichtung von Kraft- vs. Metcon-Anteil |
| Schwerpunkt-Qualitäten | Kraft, Ausdauer, Gymnastik-Skill, Oly-Technik | Auswahl von Skill-/Kraftteil und Übungen |
| Volumen | niedrig / mittel / hoch oder Zahlenwert (z. B. Wochen-Tonnage, Gesamtminuten) | Dauer, Reps, Anzahl Runden |
| Intensität | % 1RM-Bereich, RPE-Ziel | Lasten, Pace-Vorgaben |
| Frequenz | Einheiten pro Woche, Ruhetage | Verteilung im Wochenplan |
| Zeitdomänen-Verteilung | z. B. 40 % kurz, 40 % mittel, 20 % lang | Wahl der Zeitdomäne pro Tag |
| Modalitäten-Verteilung | z. B. M/G/W-Anteil | Auswahl der Übungen |
| Deload/Entlastung | ja/nein, Faktor | Reduktion von Volumen/Intensität |
| Tests/Benchmarks | Testwoche, Benchmark-WOD | Feste Einheiten im Plan |
| Wettkämpfe | Datum, Art | Taper, spezifische Vorbereitung |
| Schwächen-Fokus | z. B. „Handstand Push-ups“, „Laufen“ | Häufigere Einbindung |

## Konzeptionelles Modell (kein Code, nur zur Verständigung)

```
Trainingsplan (Jahr)
 └─ Phase (Name, Zeitraum, Ziel)
     └─ Block (Zeitraum, Schwerpunkte, Volumen-/Intensitätsvorgaben, Verteilungen)
         └─ Woche (Typ: Aufbau / Deload / Test / Wettkampf, Anzahl Einheiten)
             └─ Einheit (Datum, Vorgaben des Tages, optional fest vorgegebene Teile)
                 └─ Teil (Warm-up, Skill, Kraft, Metcon, Cool-down)
                     └─ Element (Übung + Variablen)
```

Wichtig: **Jede Ebene darf leer sein.** Fehlt eine Vorgabe, greifen Präferenzen bzw. sinnvolle Standardwerte. So funktioniert die App auch ganz ohne ATP.

## Vorrangregeln (Vorschlag) [Annahme]

1. Fest vorgegebene Inhalte im Plan (z. B. „Back Squat 5×5 @ 80 %“) werden 1:1 übernommen.
2. Tagesvorgaben (Ziel, Zeitdomäne) haben Vorrang vor Präferenzen.
3. Präferenzen gelten, solange sie dem Plan nicht widersprechen; bei Konflikt zeigt die App den Konflikt an und lässt die Person entscheiden.
4. Tageskontext (verfügbare Zeit, Equipment, Tagesform, Beschwerden) schlägt alles – Sicherheit geht vor.

## Kritik und offene Punkte

- Ohne Tobis echten ATP ist dieses Modell eine Vermutung. **Wichtigster nächster Schritt:** ein Beispiel (Datei, Foto, Tabelle) [F-05].
- Wenn der ATP heute in Excel lebt, ist ein **Import** wahrscheinlich wertvoller als ein eigener Plan-Editor – zumindest für die erste Version [F-08].
- Wir sollten klären, ob der ATP **Einheiten im Detail** vorgibt (dann ist die App eher „Ausführer“) oder nur **Rahmenvorgaben** (dann ist die App „Programmierer“). Das ändert den Charakter des Generators grundlegend [F-07].
