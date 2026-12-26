# 09 – Technik: Plattform, Sync und Anbindungen

_Status: Plattform und Hosting stehen und sind gebaut: **eine Web-App für Handy und PC [E-030]** auf GitHub Pages [E-029], Svelte 5 [E-079]. Aufbau, Stack und Tests: [16 Code-Leitlinien](16-code-leitlinien.md). Noch nicht gebaut sind Sync, Export und die Anbindungen (Reihenfolge: [17](17-mvp.md)). Frühere Überlegungen zu nativer App und Pulsgurt (E-015, E-019, E-020, E-024) sind ersetzt und stehen nur noch im [Entscheidungslog](../entscheidungen/README.md)._

## Plattform [E-030]

**Progressive Web App:** eine Codebasis für Android-Handy und Windows-PC, installierbar, ohne App Store. Die Fachlogik (Rechenregeln, Timer, Datenmodell) ist ein eigener Kern ohne Oberfläche; eine native Hülle bliebe dadurch möglich, falls der Browser einmal nicht reicht.

| Was die Web-App am Handy leisten muss | Lösung |
|---|---|
| Bildschirm bleibt an | Screen Wake Lock API |
| Timer-Genauigkeit | Laufzeit aus Zeitstempeln statt gezählter Ticks; nach der Rückkehr in den Vordergrund sofort richtig |
| Klänge | Web Audio. Die App bleibt im Training sichtbar; Ton bei gesperrtem Bildschirm ist kein Ziel [E-033] |
| Installierbar, Vollbild, offline | Manifest und Service Worker |
| Intervals.icu und Liftosaur aus dem Browser | noch offen: Erlauben ihre Schnittstellen Aufrufe aus dem Browser (CORS)? Sonst braucht es einen kleinen Vermittler [F-62] |

Die App verbindet **keinen Pulsgurt** [E-026]; Puls kommt über die Aktivität der Uhr in Intervals.icu.

## Hosting und Synchronisation über GitHub [E-029]

Tobis Vorgabe: Die Web-App läuft über **GitHub Pages**, und die Synchronisation zwischen Geräten läuft ebenfalls **über GitHub**.

**So soll der Sync funktionieren [Annahme, Schritt M3.3 in [17](17-mvp.md)]:**

```
Handy / PC (Browser)
   │  lädt die App von
   ▼
GitHub Pages (öffentlich: nur Code, keine Daten)
   │  liest/schreibt Daten per GitHub-REST-API (persönlicher Token, nur für das Daten-Repo)
   ▼
Privates Daten-Repo (z. B. „workout-builder-data“): JSON-Dateien für Bibliothek, Referenzwerte, Workouts, Protokoll
```

- **Pages ist öffentlich:** Auf dem kostenlosen Plan muss das Pages-Repo öffentlich sein (private Repos mit Pages brauchen GitHub Pro), und die Seite selbst ist immer öffentlich erreichbar – außer mit GitHub Enterprise Cloud ([GitHub Docs](https://docs.github.com/en/enterprise-cloud@latest/pages/getting-started-with-github-pages/about-privately-published-github-pages-sites)). Das ist okay, weil dort **nur Code** liegt (E-007).
- **Daten im privaten Repo:** Zugriff mit einem **fein granulierten Token**, der nur Lese-/Schreibrechte auf dieses eine Repo hat. Der Token wird auf jedem Gerät einmal eingegeben und lokal gespeichert.
- **Offline zuerst:** Die App arbeitet mit einer lokalen Kopie und synchronisiert, sobald Netz da ist.
- **Konflikte:** GitHub prüft beim Schreiben die Dateiversion. Vorschlag: **eine Datei je Workout/Protokolleintrag** statt einer großen Datei – dann gibt es kaum Konflikte, und jede Änderung ist im Verlauf nachvollziehbar.
- **Bonus:** Die Git-Historie ist automatisch ein Backup mit Versionsverlauf.

**Was alles im Daten-Repo liegt (Tobi, 15.12.2026: „alles“, damit jedes Gerät den aktuellen Stand hat):**

| Bereich | Inhalt | Ablage [Annahme] |
|---|---|---|
| Übungsbibliothek | Steckbriefe, eigene Übungen, Hinweise, 1RM, Arbeitsgewichte Heavy/Moderate/Light/Volume | eine Datei je Übung |
| Filterprofile | gespeicherte Filter | je eine Datei |
| Ausstattung | Orte, Equipment-Setups, Gewichte und Anzahl | eine Datei je Ort |
| Workouts | Workout-Bibliothek mit Modulen, Beschreibungen | eine Datei je Workout |
| Kalender und Durchführungen | geplante Workouts (Kopien), Ergebnisse, Bewertungen, Belastungsprotokoll | eine Datei je Durchführung |
| Einstellungen | Timer-Presets, Klänge, Anzeige | eine Datei; gerätespezifisches (z. B. Lautstärke) bleibt lokal |

Nicht ins Daten-Repo: der Token selbst und reine Gerätezustände.

**So läuft es im Alltag:**
1. Einmalig: privates Repo anlegen und einen fein granulierten Token erstellen, der nur auf dieses Repo lesen und schreiben darf. Die App führt mit einer Schritt-für-Schritt-Anleitung durch.
2. Je Gerät einmal: Seite öffnen, Token einfügen. Die App lädt alles herunter und speichert es lokal.
3. Danach: Jede Änderung wird sofort lokal gespeichert und nach wenigen Sekunden gebündelt in einem Commit hochgeladen. Beim Öffnen der App und beim Zurückwechseln in den Tab holt sie neue Stände vom anderen Gerät. Eine Anzeige zeigt „synchron“, „ausstehend“ oder „Fehler“.
4. Ohne Netz geht alles weiter; hochgeladen wird später.
5. Wurde dasselbe Objekt auf beiden Geräten geändert, bevor synchronisiert wurde, fragt die App, welche Fassung gilt (oder behält beide als Kopie). Nichts wird stillschweigend überschrieben.

**Ergänzungen [Annahme]:**
- **Dauerhafter Speicher:** Browser dürfen lokale Daten bei Speichermangel löschen. Die App fordert deshalb dauerhaften Speicher an (`navigator.storage.persist()`); das Daten-Repo bleibt trotzdem die eigentliche Sicherung.
- **Token-Ablauf:** Fein granulierte Token haben in der Regel ein Ablaufdatum. Die App zeigt rechtzeitig vorher einen Hinweis und erklärt, wie man den Token erneuert.
- **Datei zum Weitergeben [E-263] [später]:** ausgewählte Workouts und Übungen für jemand anderen. Als Sicherung ist sie nicht gedacht, das ist das Daten-Repo mit allen früheren Ständen.
- **Sichtbarkeit:** Die öffentliche Seite zeigt ohne Token nur eine leere App. Die Daten sind privat, aber nicht Ende-zu-Ende-verschlüsselt: GitHub (Microsoft) speichert sie wie jedes andere private Repo.

**Grenzen und Risiken:**
- Keine Echtzeit-Synchronisation (für einen Nutzer mit zwei Geräten unkritisch).
- Der Token liegt im Browser. Wer das Gerät hat, hat Zugriff auf das Daten-Repo – deshalb Token nur für dieses eine Repo.
- **Intervals.icu und Liftosaur direkt aus dem Browser:** Das klappt nur, wenn ihre Schnittstellen es erlauben (CORS). Sonst braucht es einen kleinen Vermittler, z. B. eine Serverless-Funktion. Vor der Anbindung als Erstes prüfen [F-62].

## Bestehende Werkzeuge in Tobis Umfeld [F-31]

| Werkzeug | Rolle heute | Schnittstelle | Mögliche Rolle für MetCon Buddy |
|---|---|---|---|
| **ATP (Excel)** | Jahres-/Wochenziele | – | Wochenziele trägt Tobi von Hand ein [E-119], siehe [04](04-annual-training-plan.md) |
| **Intervals.icu** | Ausdauer-Planung, Workouts, Analyse | MCP-Connector (Beta), REST-API | **Kalender-Übersicht der MC-Workouts (E-009)**; Quelle für Kontext (geplante/absolvierte Ausdauer, Wellness) |
| **Liftosaur** | Kraftprogramme, Gewichte, Tracking | REST-API mit Liftoscript (Premium vorhanden) | Kein Ziel (E-009); evtl. Quelle für aktuelle Lasten/1RMs und geplante schwere Tage [F-31] |
| Sportuhr + Brustgurt | Aufzeichnung, HF, HRV | über Intervals.icu | Herzfrequenz im MetCon, Tagesform (HRV) |

**Entschieden [E-009]:** Die App macht MetCon selbst (Editor und Timer) und schreibt später eine Übersicht in den Intervals.icu-Kalender. Kraft und Ausdauer bleiben in ihren Werkzeugen.

## KI-Anbindung (optional)

- Sprachmodell nur für optionale Funktionen (Freitext, Erklärungen, Import), nicht für den Kern.
- Benötigt Internet, API-Schlüssel und verursacht laufende Kosten – muss bewusst entschieden werden [F-02].
