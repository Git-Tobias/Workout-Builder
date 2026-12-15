# Entscheidungslog

Jede Festlegung bekommt eine Nummer. Entscheidungen werden nicht gelöscht; wird eine geändert, bekommt sie einen neuen Eintrag, der die alte ersetzt („ersetzt E-xxx“).

| Nr. | Datum | Entscheidung | Begründung / Quelle | Status |
|---|---|---|---|---|
| E-001 | 15.12.2026 | **Arbeitsweise Phase 1:** Erst ausführlich Grundlagen festlegen, kein App-Code bis zur ausdrücklichen Freigabe durch Tobi. Kommunikation auf Deutsch. | Vorgabe von Tobi im Projekt-Thread | gültig |
| E-002 | 15.12.2026 | **Dokumentation im Repo:** Grundlagen liegen in `docs/`, Projektanweisungen werden in `docs/projektanweisungen.md` gespiegelt und laufend aktualisiert. | Vorgabe von Tobi („Projektanweisungen und alle Dateien stets aktualisieren“) | gültig |
| E-003 | 15.12.2026 | **Proaktive Zusammenarbeit:** Claude schlägt stets Erweiterungen und Verbesserungen vor und setzt sie direkt um, wenn sie klar sind (sonst als Vorschlag zur Entscheidung). Claude gibt sinnvolle, ehrliche Kritik – an Ideen, Anforderungen und an eigenen Entwürfen –, damit Projekt und Arbeitsweise sich laufend verbessern. | Vorgabe von Tobi im Projekt-Chat | gültig |
| E-004 | 15.12.2026 | **Eine Sprache mit dem ATP:** Begriffe und Kürzel des ATP (Zonen, Sportarten, S/H/P/R/CT/MC, Muster, Muskelgruppen, CT-Regionen, MC-Gruppen, Mikrozyklus-Typen, Eingabeformate) gelten in der App 1:1. Sie werden nie umbenannt, nur ergänzt. | ATP-Kontext von Tobi („Die App sollte sie gleich verwenden“) | gültig |
| E-005 | 15.12.2026 | **App als „Programmierer“:** Der ATP liefert Wochenziele, keine Einheiten. Der Workout Builder macht daraus konkrete Einheiten. Er funktioniert auch ohne ATP (nur Präferenzen). | ATP-Kontext von Tobi; beantwortet F-07 | gültig |
| E-006 | 15.12.2026 | **Evidenzstufen:** Trainingsregeln in Doku und App tragen eine Evidenzstufe (Stark / Moderat / Schwach / Praxis-Evidenz / Expertenmeinung) und, wo vorhanden, eine Quelle. | Übernahme der Arbeitsweise aus dem ATP-Konzept (Vorschlag Claude, gemäß E-003 direkt umgesetzt; Widerspruch jederzeit möglich) | gültig |
| E-007 | 15.12.2026 | **Keine persönlichen Daten im öffentlichen Repo:** Körper- und Leistungswerte bleiben in den Projektdateien, solange das Repo öffentlich ist. | Datenschutz (Vorschlag Claude, gemäß E-003 direkt umgesetzt) | gültig |
| E-008 | 15.12.2026 | **Claude merged selbst:** Claude öffnet Pull Requests in Git-Tobias/Workout-Builder und merged sie selbst, sobald sie fertig sind. Tobi bekommt zu jedem PR den Link und kann jederzeit nachträglich prüfen oder zurückdrehen lassen. Gilt bis auf Widerruf. | Tobis Wahl auf der Entscheidungskarte im Projekt-Thread | gültig |
| E-009 | 15.12.2026 | **Umfang: MetCon-Builder.** Der Workout Builder erstellt **MetCon-Workouts (MC)** aus den Wochenvariablen des ATP und begleitet ihre Durchführung mit Timern und Übungsanzeige. Kraft (S/H/P/R/CT) bleibt in Liftosaur, Ausdauer in Intervals.icu. **Intervals.icu** zeigt jedes MC-Workout als grobe Übersicht im Kalender (z. B. „MC · E2MOM · 10 Runden“ + Übungsliste); durchgeführt wird es in der App. Beantwortet F-29. | Tobi im Projekt-Chat (Schaubild „gut“, Beschreibung des gewünschten Ablaufs) | gültig |
| E-010 | 15.12.2026 | **MC-Kalender und Belastungsprotokoll:** Alle MC-Workouts werden in der App in einem eigenen Kalender festgehalten. Ihre Belastung wird ausführlich nach Mustern protokolliert (MC-Gruppen, Bewegungsmuster, Muskelgruppen, CT-Regionen), im Überblick angezeigt und zur Steuerung der nächsten MC-Workouts genutzt. Konzept: `docs/grundlagen/11-belastung-und-kalender.md`. | Tobi im Projekt-Chat | gültig |
| E-011 | 15.12.2026 | **Intervals.icu-Kalender und Rückschreiben:** Das Kalender-Schema (Titel mit Format, Formatzeit und Zone; Übungsliste mit Lasten; Gruppen; Brutto-Dauer) gilt für die Anzeige. Die Zone ist nur Anzeige; zonenbasierte Planung in der App hat vorerst keinen Vorrang. Nach dem Workout schreibt die App die notwendigen Variablen an Intervals.icu zurück (u. a. Brutto-Dauer, Session-RPE, Session-Load, Ergebnis). Die Brutto-Zeit ergibt sich aus dem Workout (Netto- und Bruttozeiten werden dort festgelegt). Beantwortet F-36, F-38. | Tobi im Projekt-Chat | gültig |
| E-012 | 15.12.2026 | **Timer-Katalog:** Alle gängigen CrossFit-Timer-Formate, jeweils mit Time Cap und gebräuchlichen Vorschlägen; Tabata und Intervalle mit ähnlichen Einstellungen, aber eigenen Presets. Siehe `06-workout-begleitung.md`. Beantwortet F-16. | Tobi im Projekt-Chat | gültig |
| E-013 | 15.12.2026 | **Kernkennzahlen der Belastungssteuerung:** Wdh und Sätze je Muster, Session-Load (Session-RPE × Minuten), Brutto-Zeit. Tonnage wird nur angezeigt, nicht zur Steuerung genutzt. Beantwortet F-41. | Tobi im Projekt-Chat | gültig |

## Vorlage für neue Einträge

```
| E-0xx | TT.MM.JJJJ | **Kurztitel:** Was genau gilt ab jetzt. | Warum, wer, welche Frage (F-xx) damit beantwortet ist | gültig |
```
