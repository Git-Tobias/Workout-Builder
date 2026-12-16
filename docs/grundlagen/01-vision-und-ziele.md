# 01 – Vision und Ziele

_Status: Entwurf v0.3 – alles mit [Annahme] ist noch nicht bestätigt._

> **Neu durch den ATP-Kontext:** Tobi trainiert **hybrid** (Ausdauer in sechs Sportarten plus Kraft und MetCon, 10–14 h/Woche). Der ATP liefert Wochenziele; der Workout Builder soll daraus konkrete Einheiten machen. **Entschieden [E-009]:** Der Workout Builder ist ein **MetCon-Builder**. Kraft bleibt in Liftosaur, Ausdauer in Intervals.icu.

> **Änderung [E-053]:** Vorerst baut Tobi seine Workouts **selbst** aus Modulen mit eigenen Timern und legt sie in einer Workout-Bibliothek ab; die App rechnet, prüft und begleitet ([15](15-workout-editor-und-bibliothek.md)). Automatisch erzeugte Workouts sind zurückgestellt. Vision, Stufenleiter und Ziele unten beziehen sich zum Teil noch auf den Generator.

## Vision (Arbeitsfassung)

> Mit dem Workout Builder baust du deine MetCons **selbst** – schnell, übersichtlich und mit allen Trainingsvariablen und der Gesamtbilanz im Blick – und wirst dann so durch das Training geführt, dass du nur noch trainieren musst. Deine Workouts sammelst du, bewertest sie und entwickelst sie weiter. [E-053, E-065]

Drei Kernversprechen:

1. **Bauen:** Ein intuitiver, klarer Editor aus Modulen mit eigenem Timer; Übungen aus deiner Auswahl nach Mustern; die App rechnet Muster-Bilanz, Dauer, Lasten und Ausstattung mit, du entscheidest.
2. **Durchführen:** Ein Begleiter, der Zeit, Runde, die Übung im Fokus mit Gewicht, Dosierung und Hinweisen groß und eindeutig zeigt.
3. **Sammeln und verbessern:** Workouts speichern, bewerten, anpassen und kopieren, um ähnliche zu entwerfen.

_Frühere Fassung (Generator, zurückgestellt durch E-053): „Der Workout Builder plant mit dir das richtige Workout für heute …“._

## Umfang und Datenfluss [E-009]

```
ATP (Excel)                     Workout Builder                     Intervals.icu              Training
Wochenvariablen MC     ┄┄►      MC-Workouts selbst bauen  ──►       Kalender-Übersicht   
(Minuten je Zone,               (Format, Übungen, Reps,             „MC · E2MOM · 10 Runden
 Format, MC-Gruppen,             Lasten, Timer-Ablauf)               · 10 Push-ups …“)
 Mikrozyklus-Typ)                       │
                                        └──────────────────────────────────────────────►  App: Timer + Übungsanzeige
```

- Seit E-053 erzeugt die App nicht aus den ATP-Variablen; der gestrichelte Pfeil steht für „ruht vorerst“ (Wochenziele gibt Tobi von Hand ein und sieht sie als Soll, E-083).
- **Quelle der Wahrheit für das Workout ist der Builder.** Der Eintrag in Intervals.icu ist eine abgeleitete, lesbare Übersicht.
- Die Uhr zeichnet die Einheit wie gewohnt auf und landet in Intervals.icu (HF, Dauer).

## Problem, das wir lösen [Annahme]

- Gute Programmierung ist aufwendig: Tobis ATP gibt je Woche Ziele vor (Minuten je Zone, MC-Belastungsgruppen, Sätze je Muster), aber keine Einheiten. Diese Übersetzung passiert heute von Hand, verteilt auf Intervals.icu und Liftosaur – für MetCon gibt es gar kein Werkzeug.
- Bestehende WOD-Generatoren würfeln Übungen meist nach Equipment und Dauer zusammen, ohne Periodisierung, ohne Balance über die Woche und ohne Bezug auf persönliche Leistungsdaten.
- Timer-Apps kennen das Workout nicht: Man stellt Intervalle von Hand ein und muss sich die Übungen und Gewichte selbst merken (oder auf ein Whiteboard schauen).

## Was „klug“ bedeuten kann [F-02]

Vorschlag einer Stufenleiter, damit wir gezielt entscheiden können, wie weit wir gehen:

| Stufe | Bedeutung | Beispiel |
|---|---|---|
| 1 – Regelbasiert | Fachregeln der Programmierung sind eingebaut | Keine zwei griffintensiven Übungen nach schweren Deadlifts; Zeitdomäne passt zum Tagesziel |
| 2 – Planbewusst | Kennt den ATP und die bisherige Woche/den Block | Nach zwei Tagen Langzeit-Ausdauer wird ein kurzes, schweres WOD vorgeschlagen |
| 3 – Personalisiert | Nutzt persönliche Daten (1RM, Benchmark-Zeiten, Pace pro Übung) | Gewichte in % vom 1RM, Wiederholungszahlen so gewählt, dass das Ziel-Zeitfenster realistisch ist |
| 4 – Lernend | Passt sich an Ergebnisse und Feedback (RPE, Zeit) an | „AMRAP war zu leicht“ → nächste Schätzung wird korrigiert |
| 5 – Dialogfähig (KI) | Freitext-Wünsche und Erklärungen in natürlicher Sprache | „Heute 20 Minuten, Schulter schonen, Partner-WOD“ |

**[Annahme]** Ziel für die erste Version: Stufen 1–3 sicher, Stufe 4 vorbereitet (Daten werden erfasst), Stufe 5 als spätere Erweiterung.

## Ziele [Annahme, F-03]

**Produktziele**
- Z1: In unter 1 Minute vom Öffnen der App zu einem passenden WOD für heute.
- Z2: Das vorgeschlagene WOD wird ohne oder mit wenigen Änderungen übernommen (Messgröße: Anteil übernommener Vorschläge).
- Z3: Während des Workouts sind keine Blicke aufs Whiteboard oder Rechnen im Kopf nötig.
- Z4: Über einen Block hinweg sind Modalitäten, Zeitdomänen und Bewegungsmuster ausgewogen bzw. so verteilt, wie der ATP es vorgibt.
- Z5: Jede Empfehlung ist erklärbar („Warum dieses WOD?“).

**Persönliche/Projektziele** (bitte ergänzen) [F-04]
- z. B. eigenes Training verbessern, für Athleten coachen, Lernprojekt, späteres Produkt.

## Nicht-Ziele (vorerst) [Annahme]

- Kein soziales Netzwerk / keine Leaderboards in der ersten Version.
- Keine Box-Verwaltung (Mitglieder, Kursbuchung, Abrechnung).
- Keine Ernährungsplanung.
- Keine medizinische Beratung; Verletzungen werden nur als „Übung meiden/ersetzen“ berücksichtigt.

## Erfolgskriterien – Vorschlag zum Bestätigen [F-03]

- Tobi nutzt die App über einen kompletten Mesozyklus (4–6 Wochen) für jedes Training.
- Mindestens 80 % der generierten WODs werden ohne größere Änderung trainiert.
- Der Timer läuft über 60 Minuten ohne spürbare Abweichung und ohne dass das Display ausgeht.

## Kritik und Risiken (ehrlich)

- **Größtes Risiko ist die Qualität der Generierung.** Ein WOD-Generator, der „technisch korrekt“, aber langweilig oder unrealistisch dosiert ist, wird nicht genutzt. Deshalb brauchen wir früh echte Beispiele von Tobi (gute und schlechte WODs) als Prüfmaßstab.
- **Zwei Produkte in einem:** Generator und Timer sind unabhängig wertvoll. Wenn wir beides gleichzeitig perfekt machen wollen, dauert die erste nutzbare Version lange. Vorschlag: den Timer/Begleiter so bauen, dass er auch manuell eingegebene WODs abspielt – dann ist er ab Tag 1 nützlich, auch wenn der Generator noch reift.
- **ATP-Abhängigkeit:** Wenn die App nur mit vollständigem ATP gut funktioniert, ist der Einstieg schwer. Der Generator muss auch ohne ATP (nur Präferenzen) gute Ergebnisse liefern.
