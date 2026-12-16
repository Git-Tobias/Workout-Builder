# 08 – Leitlinien

_Status: Entwurf v0.1 – Prinzipien, an denen wir später jede Entscheidung messen._

## Produktprinzipien

1. **Training zuerst.** Die App soll Zeit sparen, nicht kosten. Jeder zusätzliche Tipp braucht eine Begründung.
2. **Erklären statt bevormunden.** Jede Empfehlung ist begründet; die Person hat immer das letzte Wort.
3. **Plan schlägt Zufall, Sicherheit schlägt Plan.** Variation dient einem Ziel; Beschwerden und Tagesform gehen vor.
4. **Funktioniert auch ohne alles.** Ohne ATP, ohne Profil, ohne Internet gibt es trotzdem ein gutes WOD und einen funktionierenden Timer.
5. **Ehrliche Daten.** Geschätzte Werte (Dauer, Last) sind als Schätzung erkennbar.
6. **Klein anfangen, richtig machen.** Lieber wenige Formate und Übungen in hoher Qualität als viele halbfertige.

## Trainingsfachliche Leitlinien

- Mechanik → Konsistenz → Intensität.
- Jedes WOD hat einen klar formulierten **Stimulus** und **Scaling** für unterschiedliche Leistungsstände.
- Belastung wird über die Woche gesteuert, nicht nur pro Tag (Ermüdungsachsen, Impact, Volumen).
- Keine medizinischen Aussagen. Hinweise bei Beschwerden: Übung ersetzen, im Zweifel Fachperson fragen.
- Fachliche Regeln werden dokumentiert (in [11](11-belastung-und-kalender.md), [12](12-bewegungsbibliothek.md), [13](13-bewegungsmuster.md); Generator-Regeln in [05](05-wod-generierung.md), zurückgestellt) und sind damit überprüfbar und änderbar.
- **Evidenz offenlegen** [E-006]: Jede Trainingsregel trägt eine Evidenzstufe (Stark / Moderat / Schwach / Praxis-Evidenz / Expertenmeinung) und, wo vorhanden, eine Quelle – wie im ATP-Konzept.
- **Eine Sprache mit dem ATP** [E-004]: Kürzel und Begriffe (Zonen, S/H/P/R/CT/MC, Muster, MC-Gruppen, Mikrozyklus-Typen) werden 1:1 übernommen, nie umbenannt, nur ergänzt. **Ausnahme:** Die MC-Muster legt die App neu fest (E-021); der ATP wird später angeglichen.

## Design-Leitlinien [Annahme]

**Entschieden [E-046]:** Die App bekommt ein **eigenes, individuelles und in sich schlüssiges Design**. Das Design-System des ATP-Projekts wird nicht übernommen (früherer Vorschlag verworfen). Grundlagen und Referenzen dafür folgen in einem eigenen Schritt [F-69]. Die folgenden Punkte sind erste Annahmen, die dort überprüft werden.

- **Zwei Modi:** Planen (ruhig, informationsreich) und Trainieren (reduziert, riesig, kontrastreich).
- Dunkles Design als Standard im Trainingsmodus.
- Konsistente Farbsprache für Arbeit/Pause/Countdown, immer kombiniert mit Text oder Form.
- Hochformat und Querformat im Trainingsmodus.

## Entwicklungsleitlinien (gelten ab Phase 3)

> Ausführlich in **[16 Code-Leitlinien](16-code-leitlinien.md)**, inklusive Tobis Code-Leitlinien (KISS, DRY, YAGNI, SRP, Boy-Scout, Tests, Linter, Principal-Engineer-Regeln) und wie sie für die Web-App gelten [E-078].


- Dokumentation zuerst: Fachliche Änderung → erst Doku/Entscheidung, dann Code.
- Fachregeln (Muster-Bilanz, Dauer, Lasten, e1RM, Timer) sind automatisiert getestet, inklusive Tobis „Goldstandard-Workouts“ als Referenzfälle (E-036).
- Kleine, nachvollziehbare Pull Requests mit deutscher Beschreibung.
- Fachlogik (Rechenregeln, Timer-Modell, Text-Parser) unabhängig von der Oberfläche, damit sie testbar und plattformunabhängig bleibt.
- Keine personenbezogenen Daten in Logs, Tests oder dem öffentlichen Repo.

## Zusammenarbeit (Tobi ↔ Claude)

- Deutsch, ausführlich wo es um Inhalte geht, knapp bei Status.
- Claude schlägt proaktiv Erweiterungen und Verbesserungen vor, setzt Klares direkt um und gibt ehrliche Kritik – auch an eigenen Entwürfen [E-003].
- Entscheidungen werden im [Entscheidungslog](../entscheidungen/README.md) festgehalten und in den Projektanweisungen nachgezogen [E-002].
- Phasenwechsel nur mit ausdrücklicher Freigabe [E-001].
