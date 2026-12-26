# 08 – Leitlinien

_Status: gültig. An diesen Prinzipien messen wir jede Entscheidung._

## Produktprinzipien

1. **Training zuerst.** Die App soll Zeit sparen, nicht kosten. Jeder zusätzliche Tipp braucht eine Begründung.
2. **Erklären statt bevormunden.** Jede Empfehlung ist begründet; die Person hat immer das letzte Wort.
3. **Plan schlägt Zufall, Sicherheit schlägt Plan.** Variation dient einem Ziel; Beschwerden und Tagesform gehen vor.
4. **Funktioniert auch ohne alles.** Ohne Wochenziele, ohne eigene Werte und ohne Internet lassen sich Workouts bauen und starten.
5. **Ehrliche Daten.** Geschätzte Werte (Dauer, Last) sind als Schätzung erkennbar.
6. **Klein anfangen, richtig machen.** Lieber wenige Formate und Übungen in hoher Qualität als viele halbfertige.

## Trainingsfachliche Leitlinien

- Mechanik → Konsistenz → Intensität.
- **Echte Werte statt Etiketten:** Die App fragt nach dem echten Gewicht und den echten Wdh, nicht nach „Rx“ oder „Scaled“ (E-213).
- Belastung wird über die Woche gesteuert, nicht nur pro Tag: Einheiten und Minuten, Muster, Session-Load ([11](11-belastung-und-kalender.md)).
- Keine medizinischen Aussagen. Hinweise bei Beschwerden: Übung ersetzen, im Zweifel Fachperson fragen.
- Fachliche Regeln werden dokumentiert (in [11](11-belastung-und-kalender.md), [12](12-bewegungsbibliothek.md), [13](13-bewegungsmuster.md); Generator-Regeln in [05](05-wod-generierung.md), zurückgestellt) und sind damit überprüfbar und änderbar.
- **Evidenz offenlegen** [E-006]: Jede Trainingsregel trägt eine Evidenzstufe (Stark / Moderat / Schwach / Praxis-Evidenz / Expertenmeinung) und, wo vorhanden, eine Quelle – wie im ATP-Konzept.
- **Eine Sprache mit dem ATP** [E-004]: Kürzel und Begriffe (Zonen, S/H/P/R/CT/MC, Muster, MC-Gruppen, Mikrozyklus-Typen) werden 1:1 übernommen, nie umbenannt, nur ergänzt. **Ausnahme:** Die MC-Muster legt die App neu fest (E-021); der ATP wird später angeglichen.

## Design-Leitlinien

Die App hat ein **eigenes, in sich schlüssiges Design** [E-046]. Verbindlich ist [18 Design-Grundlagen](18-design-grundlagen.md). Kurzfassung:

- **Zwei Modi:** Planen (ruhig, informationsreich) und Trainieren (reduziert, riesig, kontrastreich).
- Hell und dunkel sind gleichwertig, auch im Timer; Standard ist die Einstellung des Geräts [E-093, E-094, E-199].
- Jede Farbe hat eine feste Rolle und steht nie allein, immer mit Text oder Form [E-179].
- Hochformat und Querformat im Trainingsmodus.

## Entwicklungsleitlinien

> Ausführlich in **[16 Code-Leitlinien](16-code-leitlinien.md)**, inklusive Tobis Code-Leitlinien (KISS, DRY, YAGNI, SRP, Boy-Scout, Tests, Linter, Principal-Engineer-Regeln) und wie sie für die Web-App gelten [E-078].

- Spezifikation zuerst: erst die [Spezifikation](../spezifikation/README.md) ändern, dann Tests aus ihren Sätzen, dann den kleinsten Code (E-147).
- Jeder inhaltliche Fehler bekommt zuerst einen roten Test und eine Zeile im [Fehlerlog](../fehlerlog.md) (E-132).
- Fachregeln (Muster-Bilanz, Dauer, Lasten, e1RM, Timer) sind automatisiert getestet, auch mit zufällig gebauten Workouts und bekannten Benchmarks als Referenz (E-036, E-251).
- Kleine, nachvollziehbare Pull Requests mit deutscher Beschreibung.
- Fachlogik (Rechenregeln, Timer-Modell, Text-Parser) unabhängig von der Oberfläche, damit sie testbar und plattformunabhängig bleibt.
- Keine personenbezogenen Daten in Logs, Tests oder dem öffentlichen Repo.

## Zusammenarbeit (Tobi ↔ Claude)

- Deutsch, ausführlich wo es um Inhalte geht, knapp bei Berichten (E-153).
- Claude schlägt proaktiv Erweiterungen und Verbesserungen vor, setzt Klares direkt um und gibt ehrliche Kritik – auch an eigenen Entwürfen [E-003].
- Entscheidungen werden im [Entscheidungslog](../entscheidungen/README.md) festgehalten und in den Projektanweisungen nachgezogen [E-002].
- Seit 16.12.2026 läuft Phase 3 (Bauen): Claude baut, Tobi testet [E-120]. Phasenwechsel nur mit ausdrücklicher Freigabe [E-001].
