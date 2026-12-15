# 05 – WOD-Generierung

_Status: Entwurf v0.1 – beschreibt WAS der Generator tun soll, nicht WIE er implementiert wird._

## Eingaben

| Quelle | Beispiele |
|---|---|
| **ATP / Plan** | Phase, Blockziel, Volumen, Intensität, Zeitdomäne, feste Inhalte (siehe [04](04-annual-training-plan.md)) |
| **Präferenzen (dauerhaft)** | Lieblings- und ungeliebte Übungen, bevorzugte Formate, Standard-Dauer, Scaling-Stufe |
| **Tageskontext** | Verfügbare Zeit, Ort/Equipment-Profil, Tagesform (z. B. 1–5), Beschwerden, allein/Partner |
| **Athletenprofil** | Körpergewicht, 1RMs, Benchmark-Ergebnisse, Skill-Level je Übung (kann ich / mit Hilfe / noch nicht) |
| **Historie** | Was wurde in den letzten Tagen trainiert, Ergebnisse, RPE |
| **Bewegungsbibliothek** | Übungen mit Modalität, Muster, Ermüdungsachsen, Equipment, Standards, Scaling-Varianten, Zeit pro Wiederholung |

## Ablauf (Vorschlag)

1. **Ziel bestimmen:** Was soll das WOD bewirken? (Stimulus, Zeitdomäne, Energiesystem, Intensität) – aus Plan oder Präferenz.
2. **Format wählen:** passend zum Ziel (z. B. kurz + intensiv → For Time Couplet; lang + gleichmäßig → AMRAP 20 oder Chipper).
3. **Struktur festlegen:** Anzahl Übungen, Modalitäten-Mix (M/G/W), Bewegungsmuster.
4. **Übungen auswählen** unter Bedingungen (Constraints):
   - Equipment verfügbar, Skill-Level ausreichend, keine Ausschlüsse/Beschwerden.
   - Ausgewogenheit zur Historie (nicht zum dritten Mal in Folge Thruster).
   - Keine ungewollte Doppelbelastung auf einer Ermüdungsachse (Griff, Overhead, unterer Rücken, Impact).
   - Praktikable Übergänge (keine 3 Stationen quer durch die Box bei einem 4-Minuten-Sprint).
5. **Dosieren:** Reps, Distanzen, Lasten so wählen, dass die **geschätzte Dauer** im Zielfenster liegt. Grundlage: Zeit pro Wiederholung je Übung und Person (anfangs Standardwerte, später aus eigenen Ergebnissen).
6. **Scaling erzeugen:** Für jede Übung Rx/Scaled/Foundations bzw. persönliche Variante.
7. **Prüfen:** Plausibilität (Volumen nicht absurd, Last im sinnvollen Bereich), Sicherheitsregeln, Planvorgaben erfüllt.
8. **Erklären:** Kurzer Text „Warum dieses WOD“ plus Stimulus-Beschreibung und Pacing-Tipp.

## Beispiel-Regeln (zur Diskussion) [Annahme]

- Hohe Volumen an olympischen Lifts nur bei ausreichendem Skill-Level und nicht in stark ermüdetem Zustand.
- Max. eine griffintensive Hängeübung (Pull-up, T2B, Rope Climb) neben schwerem Hinge-Volumen – außer der Plan will genau das.
- Nach einem Tag mit viel Laufen/Springen am Folgetag Impact begrenzen.
- Lasten im Metcon so wählen, dass sie in Serien bewältigbar sind (z. B. Richtwert 30–60 % 1RM je nach Ziel und Reps).
- Time Cap ≈ 1,3–1,5 × geschätzte Zielzeit.
- Innerhalb einer Woche jede Modalität mindestens einmal, sofern der Plan nichts anderes vorgibt.

## Bearbeiten statt nur Akzeptieren

- **Sperren & neu würfeln:** einzelne Übungen oder das Format sperren, Rest neu generieren.
- **Ersetzen:** passende Alternativen für eine Übung (gleiches Muster, gleiche Wirkung) anbieten.
- **Feinjustieren:** Reps/Last/Dauer per Schieberegler; die geschätzte Dauer aktualisiert sich live.
- **Eigene Vorlagen:** Lieblings-WODs speichern und als Basis verwenden.

## Wo kann KI (Sprachmodell) helfen? [F-02]

| Einsatz | Nutzen | Risiko |
|---|---|---|
| Freitext-Wünsche verstehen („20 min, Schulter schonen“) | Bequeme Eingabe | Missverständnisse; braucht Bestätigung |
| Erklärungen, Stimulus, Coaching-Hinweise formulieren | Lebendiger, verständlicher | Inhaltliche Fehler möglich |
| WOD-Ideen kreativ variieren | Abwechslung | Unrealistische Dosierung, schwer testbar |
| ATP aus Dokument/Foto einlesen | Erleichtert Import | Fehlerhafte Erkennung |

**Vorschlag:** Kern des Generators **regelbasiert und testbar** (nachvollziehbar, offline, reproduzierbar). KI als optionale Schicht für Eingabe in Freitext, Erklärungen und Import – das Ergebnis läuft immer durch die gleichen Prüfregeln.

## Kritik und offene Punkte

- **Dauer-Schätzung ist der Knackpunkt.** Ohne realistische Zeit pro Wiederholung (personenabhängig!) liegen For-Time-WODs schnell daneben. Wir brauchen Startwerte und einen Mechanismus, der aus Ergebnissen lernt.
- **Bewegungsbibliothek ist Fleißarbeit**, aber das Fundament. Vorschlag: mit ca. 60–80 Kernübungen starten, sauber attribuiert, statt mit 300 halb gepflegten.
- **Goldstandard-Beispiele:** Tobi sollte 10–20 WODs liefern, die er/sie gut findet (und ein paar schlechte mit Begründung). Daran messen wir den Generator.
