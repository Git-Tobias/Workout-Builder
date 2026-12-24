# 05 – WOD-Generierung

> **Zurückgestellt [E-053]:** Tobi baut seine Workouts vorerst selbst; es gibt keine Zufalls- oder automatisch erzeugten Workouts. Dieses Dokument bleibt als Grundlage für eine spätere Erweiterung. Was der Editor davon schon nutzt (Ersetzen nach Muster, Dauer-Schätzung, Lastrundung, Regeln als Hinweise, Dosierung je Übung), steht in [15](15-workout-editor-und-bibliothek.md).

_Status: Entwurf v0.2 – beschreibt WAS der Generator tun soll, nicht WIE er implementiert wird. Angepasst an den echten ATP ([04](04-annual-training-plan.md)). **Umfang: nur MetCon-Workouts (MC)** [E-009]._

## Eingaben

| Quelle | Beispiele |
|---|---|
| **ATP / Wochenziele** | Mikrozyklus-Typ, MetCon-Minuten je Zone (Z3+4/Z5), Format, MC-Belastungsgruppen, Kraftvorgaben (S/H/P/R/CT), Ausdauer je Sportart × Zone, Progression, Events (siehe [04](04-annual-training-plan.md)) |
| **Restbudget der Woche** | Was von den Wochenzielen schon erledigt/verplant ist („verplant \| offen“ wie im ATP) – die nächste Einheit füllt Lücken |
| **Präferenzen (dauerhaft)** | Lieblings- und ungeliebte Übungen, bevorzugte Formate, Standard-Dauer, Scaling-Stufe |
| **Tageskontext** | Verfügbare Zeit, Ort/Equipment-Profil, Tagesform (Monitoring aus dem ATP: Schlaf 1–5, Stress 1–3, Energiebilanz −2…+2), Beschwerden, allein/Partner, Morgen- oder Abendeinheit |
| **Sportartübergreifende Belastung** | Laufumfang, R-Kontakte, Ruck, harte Ausdauer-Einheiten der Woche (für Achillessehne, Hinge-Ermüdung usw.) |
| **Athletenprofil** | Körpergewicht, 1RMs, Benchmark-Ergebnisse, Skill-Level je Übung (kann ich / mit Hilfe / noch nicht) |
| **Historie / Belastungsprotokoll** | Belastung der letzten Tage und Wochen je Muster und CT-Region (keine Muskelgruppen, E-048); Ergebnisse, RPE, Session-Load (siehe [11](11-belastung-und-kalender.md), E-010) |
| **Referenzwerte je Übung** | 1RM/xRM, Max-Wdh unbroken, Max-Haltezeit, Pace – mit Datum und Quelle (siehe [12](12-bewegungsbibliothek.md), E-018) |
| **Beispiel-Workouts** | Goldstandard und Testfälle: Tobis Workouts, KB-Komplexe, Benchmarks, Heroes [E-036, [Beispiele](../referenzen/beispiel-workouts.md)] |
| **Bewegungsbibliothek** | Übungen mit Modalität, Muster, Ermüdungsachsen, Equipment, Standards, Scaling-Varianten, Zeit pro Wiederholung |

## Ablauf (Vorschlag)

1. **Ziel bestimmen:** Was soll das WOD bewirken? Aus dem ATP: Formatzeit, Format, offene MC-Muster der Woche ([13](13-bewegungsmuster.md); ATP-Gruppen über Zuordnungstabelle), Mikrozyklus-Typ; dazu die Kernkennzahlen aus dem Belastungsprotokoll (Wdh/Sätze je Muster, Session-Load, E-013). Die Zone (Z3+4/Z5) wird angezeigt, ist aber vorerst **keine vorrangige Planungsgröße** [E-011]. Ohne ATP: aus Präferenz (Stimulus, Zeitdomäne, Intensität).
2. **Format wählen:** passend zum Ziel (z. B. kurz + intensiv → For Time Couplet; lang + gleichmäßig → AMRAP 20 oder Chipper).
3. **Struktur festlegen:** Anzahl Übungen, Modalitäten-Mix (M/G/W), Bewegungsmuster. Ausgangspunkt sind **Strukturvorlagen** aus guten Workouts ([Beispiel-Workouts](../referenzen/beispiel-workouts.md)); der Generator füllt Übungen und Dosis. Lehre aus [The WOD Generator](../referenzen/thewodgenerator.md): Qualität kommt dort aus Kuratierung, nicht aus Zufall [Annahme, E-041].
4. **Übungen auswählen** unter Bedingungen (Constraints):
   - Equipment am gewählten Trainingsort verfügbar, auch in der nötigen Anzahl (z. B. 2 KBs für Double KB) [E-035, [14](14-ausstattung.md)]; Skill-Level ausreichend, keine Ausschlüsse/Beschwerden.
   - Ausgewogenheit zur Historie (nicht zum dritten Mal in Folge Thruster).
   - Keine ungewollte Doppelbelastung auf einer Ermüdungsachse (Griff, Overhead, unterer Rücken, Impact).
   - Praktikable Übergänge (keine 3 Stationen quer durch die Box bei einem 4-Minuten-Sprint).
5. **Dosieren:** Je Übung eine **Ziel-RPE** festlegen bzw. aus Referenzwert, Last und Wdh berechnen (siehe [12](12-bewegungsbibliothek.md), E-017). Lasten auf vorhandene Gewichte runden und die Ziel-RPE danach neu anzeigen [E-035]. Reps, Distanzen, Lasten so wählen, dass die **geschätzte Dauer** im Zielfenster liegt. Grundlage: Zeit pro Wiederholung je Übung und Person (anfangs Standardwerte, später aus eigenen Ergebnissen).
6. **Scaling erzeugen:** Für jede Übung Rx/Scaled/Foundations bzw. persönliche Variante.
7. **Prüfen:** Plausibilität (Volumen nicht absurd, Last im sinnvollen Bereich), Sicherheitsregeln, Planvorgaben erfüllt.
8. **Ausgeben:** (a) vollständiges Workout für die App (Timer-Ablauf, Übungen, Variablen), (b) Kurzfassung für den Intervals.icu-Kalender (siehe [06](06-workout-begleitung.md#übersicht-im-intervalsicu-kalender-e-009)).
9. **Erklären:** Kurzer Text „Warum dieses WOD“ plus Stimulus-Beschreibung und Pacing-Tipp.

## Beispiel-Regeln (zur Diskussion) [Annahme]

Jede Regel bekommt künftig eine **Evidenzstufe** wie im ATP (Stark / Moderat / Schwach / Praxis-Evidenz / Expertenmeinung) und eine Quelle, damit sie überprüfbar bleibt [E-006].

Aus dem ATP übernommen:
- Jump-lastige MetCons zählen zur Wochenbelastung der Achillessehne (mit Run, Ruck, R, CT) – nicht zusätzlich steigern, wenn der Laufumfang deutlich steigt. _(Praxis-Evidenz)_
- Hinge-lastige MetCons (viele Swings) nicht direkt vor schwerem Kreuzheben oder einem langen Ruck. _(Praxis-Evidenz)_
- „Tabata“ im MetCon ist nur das Zeitschema 20/10; die Original-Intensität wird mit Körpergewichtsübungen meist nicht erreicht – entsprechend ehrlich beschreiben. _(Tabata et al. 1996)_
- Deload-Woche: MetCon-Volumen −30–50 %, Intensität weitgehend halten. _(Expertenmeinung, Bell et al. 2023)_

Allgemein:
- Hohe Volumen an olympischen Lifts nur bei ausreichendem Skill-Level und nicht in stark ermüdetem Zustand.
- Max. eine griffintensive Hängeübung (Pull-up, T2B, Rope Climb) neben schwerem Hinge-Volumen – außer der Plan will genau das.
- Nach einem Tag mit viel Laufen/Springen am Folgetag Impact begrenzen.
- Lasten im Metcon so wählen, dass sie in Serien bewältigbar sind (z. B. Richtwert 30–60 % 1RM je nach Ziel und Reps).
- Time Cap ≈ 1,3–1,5 × geschätzte Zielzeit.
- Innerhalb einer Woche jede Modalität mindestens einmal, sofern der Plan nichts anderes vorgibt.

## Bearbeiten statt nur Akzeptieren

- **Sperren & neu würfeln:** einzelne Übungen oder das Format sperren, Rest neu generieren.
- **Ersetzen:** passende Alternativen für eine Übung anbieten, **sortiert nach gleichem Muster** (z. B. alle Push-V-Übungen, die am Ort vorhanden sind) und gleicher Wirkung; Last und Ziel-RPE werden neu berechnet. Genau das wünschen sich Nutzer von The WOD Generator [E-041].
- **Feinjustieren:** Reps/Last/Dauer per Schieberegler; die geschätzte Dauer aktualisiert sich live.
- **Je Übung [E-049]:** Dosierungsart wählen (Wdh, Sekunden, Kalorien/Meter oder **Max Reps**) und eine **Notiz nur für dieses Workout** eintragen.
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
