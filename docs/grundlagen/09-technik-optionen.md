# 09 – Technik-Optionen

_Status: Entwurf v0.2 – Plattform entschieden (**eine Web-App für Handy und PC [E-030]**, Hosting über GitHub Pages [E-029]). Framework und Bibliotheken werden in Phase 2 gewählt._

## Entscheidungskriterien

1. Auf welchen Geräten wird trainiert? [F-17, F-20]
2. Zuverlässigkeit von Timer, Audio und Wake Lock im Hintergrund.
3. Offline-Fähigkeit [F-21].
4. Aufwand für Entwicklung und Wartung (wer pflegt den Code langfristig?) [F-24].
5. Verteilung: nur für Tobi, für Athleten, im App Store? [F-01]
6. Integrationen: Intervals.icu, Liftosaur, Sportuhr/Brustgurt [F-23, F-31].

## Plattform-Optionen

| Option | Vorteile | Nachteile |
|---|---|---|
| **Progressive Web App (PWA)** | Eine Codebasis für alle Geräte, kein App Store nötig, schnell iterierbar, auch auf Tablet/TV im Browser | Audio und Timer im Hintergrund auf iOS eingeschränkt; begrenzter Zugriff auf Health/Watch |
| **Cross-Platform nativ (React Native/Expo, Flutter)** | Echte App, gute Hintergrund-/Audio-Kontrolle, Health-Integrationen möglich, eine Codebasis | Store-Prozesse, mehr Setup, Builds |
| **Nativ (Swift/Kotlin)** | Beste Integration (Apple Watch, Live Activities, Health) | Zwei Codebasen bzw. Festlegung auf eine Plattform |

**Entschieden [E-030]:** **Progressive Web App** – eine Codebasis für Android-Handy und Windows-PC. Fachlogik (Rechenregeln, Timer-Modell, Datenmodell) bleibt trotzdem ein eigener, oberflächenunabhängiger Kern, damit eine native Hülle später möglich bleibt, falls Phase 2 das erzwingt.

### Was die Web-App am Handy leisten muss [E-030]

| Punkt | Lösung im Browser | Risiko / in Phase 2 prüfen |
|---|---|---|
| Bildschirm bleibt an | Screen Wake Lock API (Chrome auf Android unterstützt sie) | gering |
| Timer-Genauigkeit | Laufzeit aus Zeitstempeln berechnen statt Ticks zu zählen; nach Rückkehr in den Vordergrund sofort korrekt | gering |
| Audio-Signale | Web Audio, im Vordergrund zuverlässig | **gering** seit E-033: Die App bleibt im Training offen und sichtbar; bei gesperrtem Bildschirm drosselt der Browser zwar, das ist aber kein Ziel |
| Installierbar, Vollbild, offline | PWA mit Manifest und Service Worker | gering |
| Intervals.icu/Liftosaur aus dem Browser | direkte API-Aufrufe | **hoch:** CORS ungeklärt [F-62]; Ausweg kleiner Vermittler |

Fällt der CORS-Punkt in Phase 2 durch, wird E-030 neu bewertet (z. B. native Hülle um dieselbe Web-App).

## Pulsgurt und Plattform [E-015, E-016] – überholt durch E-026

> **Stand nach E-026:** Die App verbindet **keinen Pulsgurt** mehr. Damit entfällt Bluetooth komplett – und mit ihm der Hauptgrund für eine native Android-App. Daraufhin hat Tobi entschieden: **eine Web-App für Handy und PC [E-030]**, ersetzt E-019. Der folgende Abschnitt bleibt zur Nachvollziehbarkeit stehen.

Gesetzt: Smartphone **und** Desktop/Laptop, Pulsgurt per Bluetooth. Der Knackpunkt ist Bluetooth:

| Umgebung | Bluetooth-Pulsgurt im Browser (Web Bluetooth) | Stand Dezember 2026 |
|---|---|---|
| Chrome / Edge auf Windows, macOS, Linux | ja | unterstützt |
| Chrome auf Android | ja | unterstützt |
| Safari (macOS, iPhone, iPad) | **nein** | nicht unterstützt (nur über Dritt-Apps als Umweg) |
| Firefox | **nein** | nicht unterstützt |

Quellen: [caniuse Web Bluetooth](https://caniuse.com/web-bluetooth), [Implementierungsstatus der Spezifikation](https://raw.githubusercontent.com/whatwg/bluetooth/main/implementation-status.md).

~~**Entschieden [E-019]:** Zuerst **Android**, und zwar als **native App** (nicht nur Web-App) – für Effizienz und Leistungsfähigkeit.~~ Ersetzt durch E-030 (eine Web-App). Großer Bildschirm am PC/Laptop bleibt Pflicht (E-016).

**Festgelegt [E-024]:**
- **Android-Smartphone:** native App; verbindet den **Pulsgurt per Bluetooth**, zeichnet HF auf.
- **Windows-PC/Laptop (großer Bildschirm):** **Web-App**, **ohne Pulsgurt**. HF kommt dann von der Uhr; die App-Daten werden an die Uhr-Aktivität in Intervals.icu angehängt (E-020), die HF ist so mit dabei.
- Damit entfällt Bluetooth am PC – die schwierigste Stelle ist weg.

**Neue Folge: Daten müssen zwischen Handy und PC synchron sein** (Kalender, Bibliothek, Referenzwerte, Protokoll). Das braucht eine Synchronisation bzw. einen kleinen Server/Cloud-Speicher [F-58].

### Kandidaten (Stand E-024) – überholt durch E-030

Diese Liste galt für „Android nativ + Web“. Seit E-030 zählen nur noch Web-Ansätze (siehe [Framework-Kandidaten für die Web-App](#framework-kandidaten-für-die-web-app-e-030)).

| Ansatz | Android nativ | Desktop / großer Bildschirm | Pulsgurt (BLE) | Bemerkung |
|---|---|---|---|---|
| **Kotlin Multiplatform + Compose Multiplatform** | ja (Kotlin, offizieller Android-Weg) | Desktop-App (JVM) oder Web | Android sehr gut; Desktop-BLE schwächer | Gemeinsame Fachlogik in Kotlin |
| **Flutter** | ja (kompiliert nativ) | Windows/macOS/Linux und Web | Android gut; Desktop je nach Plugin | Eine Codebasis für alle Oberflächen |
| **Android nativ (Kotlin) + Web-App für den PC** | ja | Browser (Chrome/Edge mit Web Bluetooth) | Android sehr gut; PC über Web Bluetooth | Zwei Oberflächen, Fachlogik teilen ist aufwendiger |
| React Native | ja | Desktop eingeschränkt | Android gut | Für Desktop weniger passend |

### Framework-Kandidaten für die Web-App [E-030]

Entschieden: Svelte 5 (E-079), siehe [16](16-code-leitlinien.md). Rahmen: statische Seite für GitHub Pages (kein eigener Server), TypeScript für die Fachlogik, PWA-fähig, Tests für Rechenregeln und Timer.

| Ansatz | Stärken | Schwächen |
|---|---|---|
| **Svelte/SvelteKit (statischer Export)** | wenig Code, schnell, gut für Timer-Oberflächen | kleineres Ökosystem |
| **React (z. B. mit Vite)** | größtes Ökosystem, viele Beispiele | mehr Code für dieselbe Oberfläche |
| **Vue (mit Vite)** | einsteigerfreundlich, gute Doku | – |
| Flutter Web | eine Sprache, falls später doch nativ | schwere Seiten, schwächer im Browser |

Entscheidend: wer den Code langfristig pflegt [F-24] und wie gut sich Rechenregeln und Timer ohne Oberfläche testen lassen (NFA-07). Favorit nach heutigem Stand: **Svelte oder React mit Vite, TypeScript-Kern** [Annahme]. Ausführlicher Stack-Vorschlag mit Versionen: [16 Code-Leitlinien](16-code-leitlinien.md#technik-stack-vorschlag) (**entschieden: Svelte 5, E-079**).

Weitere Punkte:
- **Tobis Gurte [E-020]:** Hauptsächlich **Garmin HRM-Pro Plus**, zusätzlich **Polar H10**.
  - HRM-Pro Plus: sendet über ANT+ und Bluetooth gleichzeitig. Typischer Aufbau: **Uhr per ANT+, App per Bluetooth**. Nutzer berichten vereinzelt von Aussetzern bei Parallelbetrieb ([Garmin-Forum](https://forums.garmin.com/sports-fitness/running-multisport/f/accessories-sensors/421443/issue-with-hrm-pro-plus-connected-simultaneously-to-garmin-edge-530-ant-and-garmin-connect-app-bluetooth)) – im Test prüfen.
  - Polar H10: standardmäßig eine Bluetooth-Verbindung; mit der Einstellung „2 Bluetooth-Geräte“ (Polar Flow/Beat) zwei gleichzeitig ([Polar Support](https://support.polar.com/en/support/can_i_pair_h10_with_several_devices)).
  - Beide nutzen das Standard-Herzfrequenzprofil (BLE Heart Rate Service) – die App braucht keine herstellerspezifische Anbindung.
- Timer im Hintergrund und Bildschirm-an (Wake Lock) sind am PC unkritisch, am Smartphone im Browser eingeschränkter als nativ.

## Hosting und Synchronisation über GitHub [E-029]

Tobis Vorgabe: Die Web-App läuft über **GitHub Pages**, und die Synchronisation zwischen Geräten läuft ebenfalls **über GitHub**.

**So kann es funktionieren [Annahme, in Phase 2 mit einem Prototyp prüfen]:**

```
Handy / PC (Browser oder App)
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
| Meine Übungen, Filterprofile | eigene Auswahl, gespeicherte Filter | je eine Datei |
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
- **Zweite Sicherung:** Export aller Daten als eine Datei (und Import) in den Einstellungen, unabhängig von GitHub.
- **Sichtbarkeit:** Die öffentliche Seite zeigt ohne Token nur eine leere App. Die Daten sind privat, aber nicht Ende-zu-Ende-verschlüsselt: GitHub (Microsoft) speichert sie wie jedes andere private Repo.

**Grenzen und Risiken:**
- Keine Echtzeit-Synchronisation (für einen Nutzer mit zwei Geräten unkritisch).
- Der Token liegt im Browser bzw. in der App. Wer das Gerät hat, hat Zugriff auf das Daten-Repo – deshalb Token nur für dieses eine Repo.
- **Intervals.icu und Liftosaur direkt aus dem Browser:** Eine reine Pages-App ruft deren APIs direkt aus dem Browser auf. Das klappt nur, wenn diese APIs das erlauben (CORS). Ist das nicht der Fall, braucht es einen kleinen Vermittler (z. B. eine Serverless-Funktion); eine native App ist seit E-030 nur noch der letzte Ausweg. **Das ist das größte technische Risiko dieses Ansatzes und muss in Phase 2 als Erstes geprüft werden** [F-62].

## Bestehende Werkzeuge in Tobis Umfeld [F-31]

| Werkzeug | Rolle heute | Schnittstelle | Mögliche Rolle für den Workout Builder |
|---|---|---|---|
| **ATP (Excel)** | Jahres-/Wochenziele | Datei; Tokens als JSON | Quelle der Wochenziele (über Austauschformat, siehe [04](04-annual-training-plan.md)) |
| **Intervals.icu** | Ausdauer-Planung, Workouts, Analyse | MCP-Connector (Beta), REST-API | **Kalender-Übersicht der MC-Workouts (E-009)**; Quelle für Kontext (geplante/absolvierte Ausdauer, Wellness) |
| **Liftosaur** | Kraftprogramme, Gewichte, Tracking | REST-API mit Liftoscript (Premium vorhanden) | Kein Ziel (E-009); evtl. Quelle für aktuelle Lasten/1RMs und geplante schwere Tage [F-31] |
| Sportuhr + Brustgurt | Aufzeichnung, HF, HRV | über Intervals.icu | Herzfrequenz im MetCon, Tagesform (HRV) |

**Entschieden [E-009]:** Der Builder macht MetCon (seit E-053: Editor + Timer, Generator zurückgestellt) selbst und schreibt eine Übersicht in den Intervals.icu-Kalender. Kraft und Ausdauer bleiben in ihren Werkzeugen.

## Daten

- **Local-first:** Daten liegen auf dem Gerät; optionaler Sync später.
- Bewegungsbibliothek und Regeln als **versionierte Daten** (z. B. strukturierte Dateien im Repo), damit sie ohne Code-Änderung gepflegt werden können.
- Export/Import (JSON/CSV) von Anfang an mitdenken.

## KI-Anbindung (optional)

- Sprachmodell nur für optionale Funktionen (Freitext, Erklärungen, Import), nicht für den Kern.
- Benötigt Internet, API-Schlüssel und verursacht laufende Kosten – muss bewusst entschieden werden [F-02].

## Kritik

- „Web vs. nativ“ ist zugunsten der Web-App entschieden (E-030). Audio bei gesperrtem Handy-Bildschirm ist seit E-033 kein Ziel mehr (App bleibt sichtbar). Ein kurzer Timer-Test am Handy (20 min AMRAP mit Wake Lock, Tonsignalen, einmal App-Wechsel) bleibt trotzdem ein sinnvoller erster Schritt in Phase 2; das größere Risiko ist jetzt CORS [F-62].
- Das Repo ist derzeit **öffentlich**. Das bleibt so (GitHub Pages), ohne Lizenz [E-081]. Für Code ist das unkritisch; persönliche Trainingsdaten und der echte ATP kommen nie hinein (E-007), sondern ins private Daten-Repo (E-029).
