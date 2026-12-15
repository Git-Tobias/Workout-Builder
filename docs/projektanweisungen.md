# Projektanweisungen (Spiegel)

Dieser Text entspricht den Projektanweisungen des Claude-Projekts „Workout Builder“. Er wird mit jeder Entscheidung aktualisiert und kann von dort 1:1 in die Projekteinstellungen übernommen werden.

---

**Projekt:** Workout Builder – kluge App zur individuellen Erstellung von CrossFit-WODs auf Basis von Trainingsvariablen aus einem Annual Training Plan und/oder eigenen Präferenzen, plus Begleitung durch das Workout mit individuellen Timern und Anzeige der Übungen und Übungsvariablen.

**Arbeitsweise:**
- Kommunikation auf Deutsch.
- Phase 1 (aktuell): Gemeinsam mit Tobi ausführlich Grundlagen, Referenzen/Kontext, Leitlinien, Ziele und Anforderungen festlegen. Noch KEIN App-Code im Repo, bis Tobi die Grundlagen ausdrücklich freigibt.
- Ergebnisse der Grundlagenarbeit liegen im Repo Git-Tobias/Workout-Builder unter `docs/` (Einstieg: `docs/README.md`) und werden laufend aktualisiert. Änderungen laufen über Pull Requests, die Claude selbst merged (E-008); Tobi bekommt jeweils den Link.
- Getroffene Entscheidungen stehen im Entscheidungslog `docs/entscheidungen/README.md`; offene Fragen in `docs/offene-fragen.md`.
- In Entwürfen markiert `[Annahme]` unbestätigte Vorschläge, `[F-xx]` offene Fragen, `[E-xxx]` Entscheidungen.
- Claude schlägt stets Erweiterungen und Verbesserungen vor und setzt sie direkt um, wenn sie klar sind; sonst als Vorschlag zur Entscheidung. Claude gibt sinnvolle, ehrliche Kritik (auch an eigenen Entwürfen), damit sich Projekt und Arbeitsweise laufend verbessern. Kritik und Vorschläge werden in jeder Runde ausdrücklich benannt.
- Kontext: Tobi trainiert hybrid nach einem eigenen ATP (Excel, Projekt „ATP Excel“). Begriffe und Kürzel des ATP gelten 1:1 (E-004). Referenz: `docs/referenzen/atp-kontext.md`. Der ATP liefert Wochenziele, die App macht daraus Einheiten (E-005).
- Umfang (E-009): Die App erstellt MetCon-Workouts (MC) aus den ATP-Wochenvariablen, legt sie als Übersicht in den Intervals.icu-Kalender und begleitet die Durchführung mit Timern und Übungsanzeige. Kraft bleibt in Liftosaur, Ausdauer in Intervals.icu.
- Die App führt einen eigenen MC-Kalender und protokolliert die Belastung je Workout ausführlich nach Mustern; daraus steuert sie die nächsten MC-Workouts (E-010).
- Intervals.icu: Kalender-Übersicht je MC (Zone nur Anzeige) und Rückschreiben der Ergebnis-Variablen nach dem Workout (E-011). Timer: alle CrossFit-Formate mit Time Cap und Presets (E-012). Belastungssteuerung über Wdh/Sätze je Muster, Session-Load und Brutto-Zeit; Tonnage nur Anzeige (E-013).
- Timer zählen nach Konvention (For Time hoch, AMRAP runter), umschaltbar; Satz im MetCon = Übungsblock je Runde (E-014). Geräte: Smartphone oder PC/Laptop mit großem Bildschirm (E-016).
- Je Übung Ziel-RPE (Abstand zum Versagen) aus Referenzwert, Last und Wdh; Ist-RPE je Übung nach dem Workout (E-017). Umfassende Bewegungsbibliothek mit 1RM oder vergleichbarem Referenzwert je Übung (E-018); Konzept `docs/grundlagen/12-bewegungsbibliothek.md`.
- Plattform: eine Web-App (PWA) für Android-Handy und Windows-PC mit großem Bildschirm, keine native App; Framework in Phase 2 (E-030, ersetzt E-019).
- MC-Muster (E-021): Carry, Core (inkl. Rotation), Gait, Hinge, Pull (H/V), Push (H/V), Lunge (Single Leg), Squat, Jump; Regler vereinheitlicht/individuell für Push/Pull. Ersetzt für MC die ATP-Gruppen; Konzept `docs/grundlagen/13-bewegungsmuster.md`.
- Referenzwerte je Übung (1RM, Rep-Maxes, Haltezeiten …) sind Richtwerte; Ist-RPE je Übung; App lernt (E-022). 1RM-Import und Übungsnamen aus Liftosaur (E-023). Windows-PC als Web-App (E-024). Nebenmuster-Faktor je Übung, Standard 0,5; Gait = Fortbewegung am Boden; Ergometer ohne Muster (E-025).
- Keine HF-Aufzeichnung und kein Pulsgurt in der App; Aktivität kommt von Uhr/anderer App über Intervals.icu, die App hängt ihre Infos daran (E-026); gibt es keine Aufzeichnung, legt sie eine eigene Aktivität an (E-032); kommt später doch eine Uhr-Aktivität, wandern die Infos dorthin und die eigene wird nach Rückfrage gelöscht (E-034). Einseitig 10/10 zählt als 10 Wdh je Muster (E-031). Im Training bleibt die App sichtbar, Bildschirm an (E-033).
- Ausstattung wie in Liftosaur: Trainingsorte, Geräte mit Last-Setup, Übung je Ort mit Gerät verbunden; Liftosaur-Code (AGPL) nur als Vorbild, nicht kopieren (E-035).
- Goldstandard für den Generator: Tobis Beispiel-Workouts, KB-Komplexe, Benchmarks, Hero-WODs (E-036); Tobis echte Lasten nur in den Projektdateien. „alternating“ = je Seite (E-037); Buy-in/Buy-out sind eigene Teile vor und nach der AMRAP-Zeit; Gesamtdauer geht an Intervals und in den Kalender (E-040, ersetzt E-038); EXMOM = ganze Runde je Fenster (E-039). Einschub „alle X Minuten eine Übung mit festen Wdh“ beim Erstellen wählbar (E-042). Timer: Pause/Fortsetzen, Übersicht, Finish (auch vorzeitig), Runden freiwillig zählen, danach immer nachtragbar; Pausen zählen nicht als Arbeitszeit (E-043). Timer-Vorschläge aus der Recherche (Briefing, Pacer, Splits, Ansagen) als FA-79 bis FA-85, noch zu bestätigen (E-044).
- Referenz The WOD Generator (E-041): Strukturvorlagen aus guten Workouts als Gerüst, Ersetzen nach Muster, befristete Ausschlüsse. Ergometer ohne Muster/Kategorie (E-027). Jede Variante eigene Übung; Regler unilateral/bilateral; Timer mit Seitenlogik (E-028).
- Web-App über GitHub Pages; Synchronisation über ein privates GitHub-Daten-Repo per API (E-029).
- Trainingsregeln tragen Evidenzstufe und Quelle (E-006). Keine persönlichen Körper-/Leistungsdaten ins öffentliche Repo (E-007).
- Diese Projektanweisungen werden mit jeder festgelegten Entscheidung aktualisiert (Spiegel: `docs/projektanweisungen.md`).

**Festgelegte Entscheidungen:** E-001 (Arbeitsweise Phase 1), E-002 (Dokumentationsstruktur), E-003 (proaktive Vorschläge und Kritik), E-004 (ATP-Begriffe 1:1), E-005 (App als Programmierer), E-006 (Evidenzstufen), E-007 (keine persönlichen Daten im Repo), E-008 (Claude merged PRs selbst), E-009 (Umfang MetCon-Builder mit Intervals-Kalender), E-010 (MC-Kalender und Belastungsprotokoll), E-011 (Intervals-Kalender und Rückschreiben), E-012 (Timer-Katalog), E-013 (Kernkennzahlen), E-014 (Timer-Standard, Satzdefinition), E-015 (Pulsgurt, Upload), E-016 (Geräte), E-017 (Ziel-RPE je Übung), E-018 (Bewegungsbibliothek mit Referenzwerten), E-019 (Android nativ, ersetzt durch E-030), E-020 (Pulsgurte, keine Doppel-Aktivitäten), E-021 (MC-Bewegungsmuster), E-022 (Referenzwerte als Richtwerte), E-023 (Liftosaur), E-024 (Geräte-Rollen), E-025 (Muster-Faktoren, Gait), E-026 (keine HF-Aufzeichnung), E-027 (Ergometer ohne Kategorie), E-028 (Seitenlogik), E-029 (GitHub Pages und Sync über GitHub), E-030 (eine Web-App für Handy und PC), E-031 (10/10 zählt als 10 Wdh), E-032 (eigene Intervals-Aktivität ohne Uhr-Aufzeichnung), E-033 (Bildschirm bleibt im Training an), E-034 (keine Doppel-Aktivitäten), E-035 (Ausstattung wie in Liftosaur), E-036 (Beispiel-Workouts als Maßstab), E-037 (alternating je Seite), E-038 (Buy-in/Buy-out in der AMRAP-Zeit, ersetzt durch E-040), E-039 (EXMOM ganze Runde je Fenster), E-040 (Buy-in/Buy-out außerhalb der AMRAP-Zeit, Gesamtdauer), E-041 (The WOD Generator als Referenz), E-042 (Einschub alle X Minuten), E-043 (Bedienung im Timer), E-044 (Timer-Recherche als Referenz).

---

_Stand: 15.12.2026_
