# 16 – Code-Leitlinien

_Status: gilt seit Phase 3 (E-120) für jeden PR: Grundlagen fürs Programmieren [E-069], Tobis Code-Leitlinien [E-078], Prüfungen vor dem Merge [E-082]. Was ohne Entscheidungsverweis steht, ist [Annahme]. Die genauen Versionen stehen in `package.json`. **[später]** = gilt, sobald Sync, Export oder die Anbindungen gebaut werden ([Liste](17-mvp.md#beschlossen-aber-noch-nicht-gebaut-stufe-2))._

## Wozu dieses Dokument

Es legt fest, **wie** der Code der App aussieht: Technik, Aufbau, Datenmodell, Regeln, Tests, Qualität und Sicherheit. Maßstab ist das Leitbild (E-065): ein klarer Editor, ein zuverlässiger Timer, nichts geht verloren. Da Claude den Code schreibt, müssen die Regeln so klar sein, dass jede spätere Session sie ohne Rückfrage befolgen kann.

## Grundsätze

1. **Fachkern zuerst.** Alle Rechenregeln (Muster-Bilanz, Dauer, Session-Load, Lastrundung, Nuzzo, e1RM), die Timer-Logik und der Text-Parser liegen in einem **Kern ohne Oberfläche und ohne Browser**. Er ist vollständig getestet.
2. **Local-first und offline.** Die App arbeitet immer mit Daten auf dem Gerät und braucht nach dem ersten Öffnen kein Netz. Der Sync läuft später im Hintergrund daneben (E-029) **[später]**.
3. **Nichts geht verloren.** Jede Eingabe im Editor und jedes Ereignis im Timer wird sofort lokal gespeichert (FA-85, FA-114). Absturz oder neu geladene Seite setzen genau dort fort.
4. **Zeit aus Zeitstempeln.** Der Timer zählt nie Ticks, sondern rechnet aus Start- und Pausenzeitpunkten (NFA-02).
5. **Einfach vor clever.** Wenige Abhängigkeiten, keine Architektur „für später“. Neue Bibliotheken nur mit Begründung im PR.
6. **Geschichte ist unveränderlich.** Durchführungen speichern eine Kopie des Workouts samt Lasten (E-061); spätere Änderungen an Übungen oder Arbeitsgewichten ändern alte Daten nie.
7. **Keine persönlichen Daten im öffentlichen Repo** (E-007), auch nicht in Tests, Beispielen oder Logs.

## Tobis Code-Leitlinien und wie sie hier gelten [E-078]

Tobi hat seine Leitlinien vorgegeben: **KISS, DRY, YAGNI, Single Responsibility, Boy-Scout-Regel, automatisierte Tests, Linter und Formatter**, die passende Sprache je Ziel und die Rolle eines **Principal Software Engineers**, der nur produktionsreifen, effizienten, sicheren und fehlertoleranten Code ohne Platzhalter schreibt (Effizienz, Security by Design, Robustheit, Architektur, Arbeitsweise vor der Code-Ausgabe). **Sie gelten vollständig.** Einige Punkte sind für Server-Software formuliert; für unsere App (Browser, kein eigener Server) gelten sie in dieser Übertragung:

### Grundprinzipien

| Leitlinie | Gilt | Übertragung und Ergänzung |
|---|---|---|
| **KISS** | ja | Einfachste Lösung, die die Anforderung erfüllt. Keine Muster „für später“. |
| **DRY** | ja, mit Augenmaß | **Dreierregel:** Erst beim dritten Vorkommen auslagern. Zu frühe Abstraktion verstößt gegen KISS. Fachliche Regeln (Rundung, Nuzzo, Muster-Zählung) gibt es aber immer **genau einmal** im Kern. |
| **YAGNI** | ja | Nur was eine Anforderung (FA-xxx) oder Entscheidung (E-xxx) verlangt. Erweiterbarkeit kommt aus klarem Aufbau, nicht aus Vorratscode. |
| **SRP** | ja | Statt Klassen meist Funktionen und Module: jede Datei, jede Funktion, jede Komponente eine Aufgabe. |
| **Boy-Scout** | ja | Kleine Aufräumarbeiten im selben PR; größere Umbauten als **eigener PR**, damit jeder PR ein Thema behält. |
| **Tests** | ja | siehe [Tests](#tests); zusätzlich **Zufallstests** mit festem Startwert: zufällige Workouts und Eingaben, feste Regeln wie „Text → Workout → Text bleibt gleich“ (`tests/core/random-workouts.test.ts`, `invariants.test.ts`). |
| **Linter/Formatter** | ja | **Biome** deckt Lint und Format ab (wie ESLint + Prettier in einem). **Eigene Prüfwerkzeuge** (siehe unten). |
| **Passende Sprache** | ja | **TypeScript überall:** Kern, Oberfläche, Tests, Build-Skripte und ein eventueller Vermittler für Intervals.icu (F-62, z. B. als Serverless-Funktion). Eine Sprache für alles ist hier das Beste; Python, Rust oder WebAssembly bringen für diese Datenmengen keinen Vorteil. |

**Eigene Prüfungen:**
- **Schichtenregel:** Der Kern darf nichts aus App, Adaptern oder dem Browser nutzen. Browser-Zugriffe meldet Biome, falsche Importe sowie Uhr und Zufall im Kern meldet `tests/app/layers.test.ts`.
- **Keine festen Texte in Komponenten:** Oberflächentexte nur aus `i18n/de.ts`, ersetzte Wörter kommen nicht zurück (`tests/app/terms.test.ts`).
- **Keine persönlichen Daten:** Testdaten und Beispiele dürfen nur Laststufen enthalten, keine echten kg-Werte aus Tobis Profil (E-007). Die Testdaten im Profil nutzen ausgedachte, runde Werte (E-241).
- **Kein `{@html}`, `innerHTML` oder `eval`** (Schutz vor eingeschleustem Code; `tests/app/layers.test.ts`).
- **Doku stimmt mit sich überein:** Links, Anker, Nummern (E-, F-, B-, P-, FA-) und genannte Dateien gibt es wirklich (`tests/app/docs.test.ts`).

### Effizienz und Performance

| Leitlinie | Übertragung |
|---|---|
| Algorithmische Komplexität | Gilt. Bibliothek, Filter und Live-Bilanz arbeiten über Maps/Sets und Indizes (O(n) statt O(n²)). Die Datenmengen sind klein (Hunderte Übungen, Tausende Durchführungen); wichtiger als Mikrooptimierung ist, dass **der Timer nie blockiert**: keine Aufgabe auf dem Hauptthread über 50 ms während des Trainings. Alle Rechnungen für Listen, Kalender und Vorschläge laufen in `tests/core/scale.test.ts` mit 3.000 Workouts und 3.000 Trainings [E-256]. |
| Streams statt alles laden | Für Export und Sync **[später]**. Sonst liegen die Listen (Übungen, Workouts, Verlauf) im Speicher: Es sind höchstens einige Tausend kleine Einträge, und so ist jede Ansicht sofort da. |
| Ressourcen schließen | Im Browser: IndexedDB-Transaktionen kurz halten, **AbortController** für Listener und Netzaufrufe, Wake Lock und AudioContext freigeben, Event-Listener und Intervalle beim Verlassen einer Ansicht entfernen (sonst Speicherlecks im langen Training). |
| N+1 vermeiden | IndexedDB mit Sammelabfragen, in Schleifen Maps (`byId`) statt `find`. Was mehrere Seiten aus allen Workouts oder Trainings rechnen, steht in `src/app/counted.svelte.ts` und wird je Stück einmal gerechnet [E-256]. Beim Sync **[später]** keine Anfrage je Datei, sondern geänderte Dateien gebündelt in **einem Commit** (Git-Daten-API) und Änderungen über einen Vergleich der Baumstruktur. |
| Asynchron, nicht blockierend | Gilt; alle Netz- und Speicherzugriffe asynchron. |
| Wenige Abhängigkeiten | Gilt. „Standardbibliothek“ heißt hier: Web-Plattform (Intl, Web Crypto, `structuredClone`, `<dialog>`, Web Locks). Externe Pakete nur mit klarem Vorteil: **Dexie** (stabiles IndexedDB), Svelte, Vite. Jede neue Abhängigkeit braucht eine Begründung im PR. |

**Leistungsziele [E-105]** (in der CI gemessen, ein Verstoß ist ein Fehler):

| Ziel | Grenze |
|---|---|
| Start der App am Handy (aus dem Cache) | unter 1 s bis bedienbar [E-335] |
| Tabwechsel | unter 300 ms, bis die Seite steht [E-335] |
| Timer-Abweichung über 60 min | unter 0,1 s (Zeit aus `performance.now()`, nie aus gezählten Ticks) |
| Reaktion auf Eingaben | sofort, unter 100 ms; Live-Bilanz rechnet nur Geändertes neu [E-335] |
| Bundle | unter 310 kB komprimierter Code, geprüft in jeder CI (E-207, E-315); ab 305 kB Tobi Bescheid geben und zuerst kürzen, was ohne Verlust geht. Aufteilen je Ansicht lohnt erst, wenn der Start am Handy über 1 s dauert |

**Offen für Erweiterungen [E-105, E-116]:** klare Erweiterungspunkte statt Sonderfälle: Timer-Formate, Einheiten, Arten von Gewichten, Schemas, Equipment, Filter und Symbole sind je ein Eintrag in einer Tabelle mit festem Typ; fehlt irgendwo ein Fall, meldet es der Compiler. Das Datenformat trägt eine **Version mit automatischer Umstellung** (Migration), damit spätere Änderungen keine Daten verlieren. Nichts ist fest an Tobi gebunden (keine Namen, Orte oder Gewichte im Code, alles Einstellung), damit später andere die App nutzen könnten. Vorrat-Funktionen „für alle Fälle“ gibt es nicht (YAGNI).

**Zusammenarbeit [E-105]:** Claude baut und pflegt den Code, Tobi testet die App. Bei größeren Änderungen erklärt der PR in wenigen deutschen Sätzen, was sich ändert und warum.

### Sicherheit (Security by Design)

| Leitlinie | Übertragung |
|---|---|
| Zero Trust bei Eingaben | Gilt: Alles von außen wird geprüft: jede Zeile aus der lokalen Datenbank und der laufende Timer-Stand (strikte Schemas, `core/schema.ts`), Text-Eingabe (E-067) und Adressen. Sync-Daten, Importe und Antworten von GitHub, Intervals.icu und Liftosaur **[später]** genauso. |
| Injektionsschutz | Es gibt keine SQL-Datenbank. Gegenstück im Browser: **kein HTML aus Strings**, kein `eval`, strikte **Content Security Policy**. IndexedDB-Abfragen laufen über Schlüssel, nie über zusammengesetzte Texte. |
| Geheimnisse und Konfiguration | **Wichtig:** Alles, was in den Build einer statischen Web-App kommt, ist öffentlich. Deshalb gibt es **keine Geheimnisse im Build und keine Umgebungsvariablen mit Schlüsseln.** Heute hat die App keine. Der GitHub-Token **[später]** wird zur Laufzeit eingegeben und nur lokal gespeichert; verlangt Intervals.icu OAuth, dann mit PKCE ohne Client-Geheimnis. |
| Kryptografie und Rechte | Keine eigenen Passwörter, keine eigene Kryptografie. Beim Sync **[später]** setzt GitHub die Rechte durch: Token nur mit Lese-/Schreibrecht auf das eine Daten-Repo (Least Privilege). Ehrlich: Den Token im Browser zu verschlüsseln bringt nichts, solange der Schlüssel daneben liegt; Schutz ist das gesperrte Gerät. Option „Token nicht dauerhaft speichern“ [Annahme]. |

### Robustheit und Fehlertoleranz

| Leitlinie | Übertragung |
|---|---|
| Strikte Typisierung | Gilt: `strict`, kein `any`, kein `as unknown as`; unklare Daten sind `unknown` und werden geprüft. |
| Explizite Fehlerbehandlung | Gilt: Kein leeres `catch`. Jeder Fehler steht sichtbar dort, wo er entstand (P-19), ein unerwarteter oben auf der Seite; ein gespeichertes Fehlerprotokoll gibt es nicht (YAGNI). Die letzten fünf seit dem Öffnen stehen im [Fehlerbericht](../spezifikation/profil.md#fehlerbericht-e-331) zum Kopieren; Meldungen entstehen deshalb über `problem` (`src/app/problems.ts`), nicht über `failure`. **Im Training gilt: Ein Fehler in einer Anzeige darf den Timer nie stoppen.** Um die Ansichten liegt deshalb eine Fehlergrenze (`svelte:boundary` in `App.svelte`, B-208), die Timer-Engine rechnet getrennt davon aus Zeitstempeln. |
| Edge Cases | Gilt: leere Module, 0 Runden, Division durch null (Session-Load bei 0 min, %1RM ohne 1RM), fehlende Ausstattung. **Zeit:** Zeitpunkte intern in **UTC**, aber der **Trainingstag** wird als lokales Datum mit Zeitzone gespeichert, sonst landet ein Workout um 23:30 auf Reisen am falschen Tag. **Zahlen:** Gewichte über eine zentrale Rundungsfunktion, damit 0,1 + 0,2 nie als Last erscheint. |
| Resilienz bei externen Systemen | **[später]**, heute spricht die App mit keinem: Timeouts, Wiederholung mit exponentiellem Backoff und Zufallsanteil. **Idempotenz:** GitHub schützt Schreibvorgänge über die Dateiversion (SHA); bei Intervals.icu sendet die App eine eigene eindeutige ID mit und prüft vor dem Anlegen, ob es den Eintrag schon gibt (passt zu E-034, keine Doppel-Aktivitäten). |
| Nebenläufigkeit | Im Browser real: **zwei offene Tabs** oder Handy und PC gleichzeitig. Zwei Tabs: unveränderliche Daten, IndexedDB-Transaktionen, jede Liste folgt der Datenbank (`LiveStore`). Zwei Geräte **[später]**: **Web Locks** (nur ein Tab synchronisiert), Konflikte über die Dateiversion. |

### Architektur, Doku und Arbeitsweise

- **Trennung von Fachlogik, Datenzugriff und Oberfläche** und **reine Funktionen**: entspricht der [Architektur](#architektur) unten.
- **Kommentare nur fürs Warum**, auf Deutsch; Fachregeln verweisen auf ihre Entscheidung (E-xxx) und Quelle (E-006).
- **Vor jedem Code (in jedem PR):** kurze Analyse von Randfällen, Sicherheitsrisiken und Engpässen, dazu die Prüfung der Stelle nach [E-330](#prüfen-wo-gearbeitet-wird-e-330); vollständiger Code ohne Platzhalter; am Ende Annahmen und nötige Einstellungen. So ist die **PR-Vorlage** des Repos aufgebaut.

### Ergänzungen

1. **Definition of Done** je PR: Tests grün, Typen und Lint sauber, Randfälle genannt, Doku und Entscheidungen nachgezogen, auf Handy- und PC-Größe geprüft, keine neue Abhängigkeit ohne Begründung.
2. **Barrierefreiheit** als feste Regel (Tastatur, Kontrast, Farbe nie allein, NFA-10); ein Endtest prüft sie auf jeder Seite [E-248].
3. **Daten sind heilig:** Migrationen nur vorwärts und getestet. Sie laufen in einer Transaktion: Scheitert eine, bleibt der alte Stand vollständig stehen. Der Sync (FA-65) fehlt noch; bis dahin gibt es keine zweite Kopie der Daten.
4. **Lieferkette absichern:** Lockfile, feste Node-Version, Dependabot, keine Pakete mit Installationsskripten ohne Prüfung.
5. **Prüfungen vor dem Merge:** drei Stufen, siehe [Prüfungen vor jedem Merge](#prüfungen-vor-jedem-merge-e-082) [E-082].
6. **Leistungsbudgets:** In jeder CI geprüft: Startgröße (E-207) und Zeiten (E-335). `tests/e2e/speed.spec.ts` misst mit 200 eigenen Workouts und 1.000 Trainings über drei Jahre, der Rechner vierfach gebremst wie ein einfaches Handy, der beste von vier Versuchen; die Zahlen stehen im Protokoll der CI. Der laufende Timer braucht 3 % der gebremsten Rechenzeit [E-256, E-299].

## Technik-Stack

| Bereich | Gewählt | Version (Dez. 2026) | Warum | Alternative |
|---|---|---|---|---|
| Sprache | **TypeScript**, `strict` | 6.0 (Ziel 7.0) [E-121] | Typen fangen Fehler im Fachkern früh; TS 7 ist der neue, deutlich schnellere Compiler, wird aber von `svelte-check` noch nicht unterstützt | – |
| Oberfläche | **Svelte 5** [E-079] | 5.63 | Wenig Code je Ansicht, sehr feine Reaktivität (gut für Timer und Live-Bilanz), kleine Bundles | **React 19** (19.3): größtes Ökosystem, mehr Beispiele |
| Build | **Vite** | 8.4 | Standard für beide Frameworks, schnell | – |
| PWA | **vite-plugin-pwa** | 2.0 | Manifest, Service Worker, Offline, Update-Hinweis | eigener Service Worker |
| Lokale Daten | **IndexedDB über Dexie** (der laufende Timer sichert in `localStorage` [E-121]) | 4.4 | Bewährt, Abfragen und Indizes (Filter, Bibliothek), Migrationen | reines IndexedDB |
| Datenprüfung | **Eigener Baustein** `core/schema.ts`, geschrieben wie `zod/mini` [E-299] | – | Prüft alles, was von außen kommt; dreimal so schnell bei langem Verlauf und 7 kB kleiner. Die Tests vergleichen ihn mit **Zod** (nur Entwicklung) | Zod 4.6 (bis E-299), Valibot 1.6 |
| Unit-Tests | **Vitest** | 5.1 | Gleiche Konfiguration wie Vite, schnell | – |
| Ende-zu-Ende | **Playwright** | 1.63 | Editor und Timer im echten Browser, Handy- und PC-Größe. Die Version folgt der in Claudes Umgebung, damit Bilder hier und in der CI aus demselben Browser kommen [E-334] | – |
| Barrierefreiheit | **axe-core** (nur in den Endtests) [E-248] | 4.14 | Prüft Kontrast, Namen und Überschriften auf jeder Seite, statt sie von Hand zu suchen | – |
| Lint + Format | **Biome** | 2.6 | Ein Werkzeug statt ESLint + Prettier, schnell | ESLint 10 + Prettier |
| Schichtenregel | **Biome-Regel** `noRestrictedGlobals` für `src/core` [E-121] und ein eigener Test | 2.6 | Biome verbietet im Kern Browser-Zugriffe (z. B. window, fetch, setTimeout), der Test falsche Importe, Uhr und Zufall | dependency-cruiser |
| Node (nur zum Bauen) | **Node** LTS | 26 [E-247] | Aktuelle Langzeit-Fassung, gepflegt bis April 2029; `.nvmrc` nennt sie, die CI nutzt sie | – |
| CI | **GitHub Actions** | – | Prüft jeden PR und `main`; auf `main` geht danach genau der geprüfte Build auf GitHub Pages [E-247] | – |
| Sync | **GitHub REST API** (Contents) | – | Privates Daten-Repo, eine Datei je Objekt (E-029) | – |

**Entschieden: Svelte statt React [E-079]:** Die App besteht aus wenigen, aber sehr interaktiven Ansichten (Editor-Baum, Timer, Live-Bilanz). Svelte braucht dafür spürbar weniger Code und rendert nur, was sich ändert. Drag & Drop gibt es für beide (Svelte: `svelte-dnd-action`, React: `dnd-kit`). React wäre die sicherere Wahl, wenn später andere Menschen mitentwickeln. Für ein Projekt, das Claude schreibt und Tobi nutzt, überwiegt die Einfachheit.

## Architektur

```
┌──────────────────────────── App (Svelte) ────────────────────────────┐
│  Heute · Bibliothek · Start · Kalender · Profil · Editor · Timer     │
│  Datenlisten (Stores) und Seiten, keine Fachlogik in Komponenten     │
└───────────────┬───────────────────────────────────────┬──────────────┘
                │ ruft auf                              │ nutzt
┌───────────────▼──────────────┐        ┌───────────────▼──────────────┐
│ Kern (reines TypeScript)     │        │ Adapter (Browser, Netz)      │
│ · Datenmodell + Schemas      │◄───────│ · Datenbank (Dexie)          │
│ · Rechenregeln               │ Ports  │ · Töne, Vibration, Wake Lock │
│ · Timer-Engine               │        │ · Uhr (Zeitquelle)           │
│ · Text-Parser (E-067)        │        │ · PWA: offline, Updates      │
│ · Umstellung alter Daten     │        │ · [später] Sync, Intervals   │
└──────────────────────────────┘        └──────────────────────────────┘
```

- **Abhängigkeitsregel:** Der Kern importiert **nichts** aus App oder Adaptern, auch nicht aus dem Browser (`window`, `Date.now()`). Zeit, Speicher und Zufall kommen über Schnittstellen („Ports“) oder als Wert herein. Lint-Regel und Test prüfen das automatisch.
- **Timer-Engine als Zustandsmaschine:** Aus den Modulen eines Workouts wird ein Ablaufplan aus Segmenten (Vorlauf, Arbeit, Pause, Übergang). Die Engine bekommt Ereignisse (Start, Pause, Runde, Fokus weiter, Finish) und eine Zeitquelle und liefert den aktuellen Zustand: Uhr, Segment, Übung im Fokus, nächste Klänge. Die Oberfläche zeigt nur an.
- **Ereignisprotokoll im Timer:** Das laufende Workout speichert jedes Ereignis mit Zeitstempel. Uhr, Runden und Ergebnis werden daraus berechnet, und nach einem Neuladen steht der Timer dort, wo er wäre. In den Verlauf kommt nur das Ergebnis, nicht das Protokoll.

### Ordnerstruktur

```
src/
  core/            Fachkern, keine Browser-Abhängigkeit
    timer/         Modell, Ablaufplan, Zustandsmaschine
    library/       Übungen: Steckbrief, Startübungen, Suche, Filter, Tags, Umstellung alter Stände
    equipment/     Orte, Equipment, mögliche Lasten, Zusatz, Umstellung alter Stände
    workout/       Workout bauen, prüfen, Text ⇄ Workout, Bilanz, Bewertung, Verlauf
    calendar/      Woche, Ziele, Fortschritt, Umfang, Vorschläge
    rules/         Bereiche, Nuzzo, Tempo
  adapters/        Datenbank (mit Migrationen), Uhr, Töne, Wake Lock, PWA, laufende Sitzung
  app/             Svelte-Seiten und Stores; `ui/` Bausteine, `editor/`, `test-data/`
  i18n/de.ts       alle Oberflächentexte
tests/
  core/ adapters/ app/   Vitest
  e2e/                   Playwright (Handy- und PC-Größe)
```

## Datenmodell

Die Hauptobjekte und ihre Beziehungen; alle Felder stehen in den Schemas im Kern (`src/core/**`). In Klammern der Name im Code.

```
Übung (Exercise) ── ein oder mehrere Muster (E-204), Body Focus, Einheiten mit Tempo, Equipment, Hinweis
  └── 1RM mit Datum (oneRm), Arbeitsgewichte (weights) Heavy/Moderate/Light/Volume, bei Körpergewicht als Gesamtlast

Ort (Location) ── Equipment (Gear) mit Gewichten, Scheiben-Sätze, Bedingungen „nur eins gleichzeitig“

Workout (StoredWorkout) ── Module (Module): Rolle, Titel, Timer, Schema, Übergang
  │                          └── Einträge (Entry): Übung, Menge, Last, Seiten, Ziel, Notiz
  ▼ Planen = Kopie (E-061)
Geplantes Workout (PlannedWorkout): Tag, Kopie samt Ort
  ▼ Starten = Kopie
laufendes Workout (Session): Kopie, Ereignisse mit Zeitstempel ── in localStorage, übersteht einen Absturz
  ▼ Speichern in „Danach“
Verlauf (HistoryEntry): Kopie, Tag, Brutto-Zeit, Ergebnis je Modul, Bewertung (Review) mit RPE, Gewicht, Wdh je Übung

Gespeichertes Modul (SavedModule) ── ein Modul, eingesetzt als Kopie (E-285)

Wochenziele (WeekGoals) je Woche · Körpergewicht (Bodyweight) je Tag · Einstellungen (Settings)
```

Später dazu kommt der Bezug zu Intervals.icu (E-011).

**Regeln fürs Modell:**
- **IDs:** zufällig und nach Zeit sortierbar (`adapters/ids.ts`), nie fortlaufend; so entstehen auf Handy und PC offline keine Kollisionen.
- **Einheiten intern einheitlich:** Gewicht in kg, Strecke in m, Zeit in ms, Datum als ISO-Text. Andere Einheiten rechnet nur das Lesen von Text um (lb, ft, Meilen, E-246).
- **Versionen:** Jedes gespeicherte Objekt trägt seine Version (`v`); die Datenbank hat eine eigene und stellt alte Stände beim Öffnen um (`adapters/db.ts`). Jede Umstellung ist getestet und bleibt für immer im Code, weil ein Gerät lange nicht geöffnet worden sein kann.
- **Kopien statt Verweise für Geschichte:** Eine Durchführung enthält das Workout so, wie es gelaufen ist (E-061), inklusive der damaligen Lasten.
- **Gelesenes gilt als unsicher:** Jede Zeile wird beim Lesen gegen das Schema geprüft. Was nicht passt, bleibt gespeichert, wird ausgelassen und oben auf der Seite gemeldet (B-158).

## Regeln für den Code

**Sprache [E-080]:**
- Bezeichner im Code **englisch** (`Exercise`, `Module`, `Entry`), weil Bibliotheken und Beispiele englisch sind. Die **Begriffstabelle** unten ordnet jeden Fachbegriff genau einem Code-Namen zu.
- **ATP-Kürzel bleiben wörtlich** (E-004): `MC`, `S`, `H`, `P`, `R`, `CT`, Zonen `Z3+4`.
- **Kommentare, Commit-Nachrichten und PR-Beschreibungen auf Deutsch** (CLAUDE.md).
- **Oberflächentexte** nur in `i18n/de.ts`, nie fest in Komponenten (NFA-08).

**Begriffstabelle Doku ↔ Code [E-080]**:

| Doku | Code |
|---|---|
| Übung | `Exercise` |
| Workout · gespeichert | `Workout` · `StoredWorkout` |
| Modul | `Module` |
| Übungseintrag im Modul | `Entry` |
| Durchführung im Verlauf · laufender Stand des Timers | `HistoryEntry` · `Session` |
| 1RM · Arbeitsgewicht · Bereich | `oneRm` · `weights` (bei Körpergewicht `bwTotals`) · `Range` `heavy`/`moderate`/`light`/`volume` |
| Muster (eins oder mehrere) | `Pattern` (`patterns`) |
| Ort · Equipment, das eine Übung braucht · Equipment am Ort | `Location` · `Equipment` · `Gear` |
| Gewichte Keine/Einzeln/Scheiben je Seite/Scheiben an einer Stelle/Bänder · Scheiben-Satz | `Load` mit `kind` `none`/`fixed`/`plates`/`stack`/`bands` · `PlateSet` |
| Zusatz | `ExtraType` |
| Körpergewicht | `Bodyweight` |
| Bilanz (Menge je Muster) · ihre Sätze je Bereich · Bereitlegen | `balance` → `PatternTotal` · `plannedSets` · `needs` → `Need` |
| Briefing | `BriefingPage` |
| Workout-Bibliothek · Herkunft · Startbestand | `LibraryWorkout` · `WorkoutSource` · `startWorkouts` |
| Geplantes Workout · Fortschritt je Muster · Wochenziele | `PlannedWorkout` · `patternProgress` → `PatternProgress` · `WeekGoals` |
| Belastung · Vorschlag | `loadOf` · `suggestWeek` |
| Bewertung nach dem Workout · Übung zum Bewerten · Steigern/Senken · 1RM-Hinweis | `Review` · `RateItem` · `Offer` · `E1rmHint` |

**TypeScript:**
- `strict` an, kein `any`; unklare Daten sind `unknown` und werden geprüft.
- Timer-Formate, Mengen und Lasten als **unterscheidbare Typen** (discriminated unions), damit der Compiler fehlende Fälle meldet.
- Kern-Funktionen sind **rein** (gleiche Eingabe → gleiche Ausgabe) und ändern ihre Eingaben nicht.
- Rundung und Gewichtsberechnung nur über die Kern-Funktionen, nie in Komponenten.

**Oberfläche:**
- Komponenten klein und ohne Fachlogik; sie rufen den Kern auf und zeigen an.
- Handy und PC aus denselben Komponenten, Anordnung per Layout (E-057).
- Barrierefreiheit von Anfang an: Bedienung per Tastatur, Farbe nie als einziges Signal (NFA-10).

**Fehler:**
- Kein stilles Verschlucken: Fehler werden angezeigt (P-19); in der Konsole stehen sie ohne persönliche Daten.
- Sync-Fehler **[später]** blockieren nie das Training; die App arbeitet lokal weiter und versucht es erneut.

## Tests

| Ebene | Was | Wie |
|---|---|---|
| Kern | jede Rechenregel (Nuzzo, e1RM, Rundung je Setup, Muster-Bilanz, Dauer, Session-Load) | Vitest, Beispiele mit Quelle; Grenzfälle (6/7 Wdh, 12/13, 19/20) |
| Timer | jeder Timer-Typ, Pause, Fokus, Klangereignisse, 60 min ohne Drift | Vitest mit **künstlicher Uhr** (die Zeit wird im Test vorgespult) |
| Parser | Text → Workout → Text ergibt dasselbe | Goldstandard-Workouts als Testfälle |
| **Goldstandard** | Tobis Beispiel-Workouts, KB-Komplexe, Benchmarks (E-036) | als Testdaten **nur mit Laststufen**, keine echten kg (E-007) |
| Zufall | speichern, „Als Text“, Ort wechseln, ganzes Workout durchspielen | 400 zufällige Workouts je Lauf, mit `RANDOM_WORKOUTS=20000` gründlicher |
| Migrationen | jede Schema-Version | alte Beispieldaten einlesen, Ergebnis prüfen |
| Ende-zu-Ende | Workout bauen (Handy und PC), starten, pausieren, beenden, bewerten, kopieren | Playwright, zwei Bildschirmgrößen |
| Jede Seite | lesbar, benannt, gegliedert, nie zu breit; hell und dunkel, Handy und PC [E-248] | Playwright mit axe und den Testdaten; eine neue Seite kommt in die Liste in `places.ts` |
| Aussehen | 17 Seiten, drei Blätter, Timer und Danach sehen aus wie zuletzt freigegeben [E-334] | Playwright vergleicht Bilder (`looks.spec.ts`), siehe [Bildvergleich](#bildvergleich-e-334) |
| Tempo | Öffnen, Tabwechsel und Eingaben nach drei Jahren Training [E-335] | Playwright mit gebremstem Rechner (`speed.spec.ts`) |
| Jede Timer-Taste | Beschriftung und Wirkung in jedem Zustand (P-01) | Playwright spielt ein Workout mit jedem Timer durch (`timer-keys.spec.ts`) |
| Jedes Eingabefeld | liegt samt Blatt über der offenen Tastatur am Handy [E-272] | Playwright tippt in jedes Feld der Seiten und Blätter (`keyboard.spec.ts`) |

Regel: **Fachliche Änderung → erst Test, dann Code.** Ein Fehler, der gefunden wird, bekommt zuerst einen Test, der ihn zeigt.

### Bildvergleich [E-334]

`tests/e2e/looks.spec.ts` macht mit den Testdaten Bilder (Handy hell und dunkel, PC hell) und vergleicht sie mit den freigegebenen unter `tests/e2e/looks/`. So fällt auf, wenn eine Änderung nebenbei etwas anderes verschiebt oder umfärbt.

- **Unerwartet rot:** Das ist ein Fehler, die Änderung wird korrigiert, nicht das Bild.
- **Absichtlich geändert:** `npm run build`, dann `npx playwright test looks --update-snapshots`. Claude sieht jedes geänderte Bild an, und der PR nennt, welche Seiten jetzt anders aussehen. Bilder ändern sich nur zusammen mit der Änderung, die sie erklärt.
- **Neue Seite:** in `places.ts` eintragen und in `looks.spec.ts` aufnehmen, wenn sie zu den wichtigen gehört.
- Wird es in der CI rot, liegen Soll, Ist und Unterschied als Datei „test-results“ am Lauf.
- **Überall dasselbe Bild:** `tests/e2e/fonts.conf` gibt allen Endtests dieselbe Ersatzschrift und Kantenglättung, und Playwright hat dieselbe Version wie in Claudes Umgebung, also denselben Browser. Findet Playwright dort keinen Browser mehr, ist die Umgebung neuer: Version in `package.json` angleichen und die Bilder in einem eigenen PR neu erzeugen.
- Uhr und Bewegungen stehen still, die Zeile mit der Version ist abgedeckt.

## Prüfen, wo gearbeitet wird [E-330]

Bei jeder Arbeit am Code (Fehler, Erweiterung, Umbau) prüft Claude die Stelle, an der es arbeitet: das Neue und das, was dort schon steht und damit zusammenhängt. Beide Fragen gehören immer dazu.

**1. Ist der Code sicher, fehlerfrei und robust?**
- **Sicher:** Alles von außen ist geprüft, nichts Persönliches und kein Geheimnis im Code ([Sicherheit](#sicherheit-security-by-design)).
- **Fehlerfrei:** Er tut in jedem Zustand, was die Spezifikation sagt, und ein Test zeigt es.
- **Robust:** Leere, fehlende, sehr große und alte Daten, doppeltes Tippen, Abbruch und Neuladen gehen gut aus; kein Fehler bleibt still ([Robustheit](#robustheit-und-fehlertoleranz)).

**2. Ist der Inhalt gut?** Kritisch, auch bei eigenen Entwürfen und bei Wünschen von Tobi:
- **Sinn:** Hilft es beim Bauen, Trainieren oder Auswerten? Was fehlt, was ist überflüssig?
- **Benutzerfreundlichkeit:** Versteht man es ohne Erklärung, mit wenigen Tipps, am Handy mitten im Training?
- **Logik:** Stimmen Zahlen, Wörter und Reihenfolge, auch fachlich und im Vergleich mit den anderen Seiten?

**Was mit einem Fund geschieht:**

| Fund | Folge |
|---|---|
| Fehler, klein | im selben PR beheben: erst roter Test, dann Behebung, Zeile im [Fehlerlog](../fehlerlog.md) |
| Fehler, größer oder an anderer Stelle | gleich danach in einem eigenen PR |
| Inhalt eindeutig besser zu machen | direkt umsetzen, Spezifikation zuerst (E-003, E-147) |
| Inhalt fraglich oder Geschmackssache | Tobi mit einem Vorschlag nennen, nicht still ändern |

Geprüft wird nur der Bereich, an dem gearbeitet wird, nicht jedes Mal die ganze App (E-153). Der PR nennt in einer Zeile, was geprüft und gefunden wurde, auch „nichts gefunden“.

## Prüfungen vor jedem Merge [E-082]

Weil Claude seine PRs selbst merged (E-008), sind diese Prüfungen die eigentliche Absicherung. Sie gelten für jeden PR, der Code ändert.

| Stufe | Was | Wer/Wie | Pflicht |
|---|---|---|---|
| 1. Automatisch | Typprüfung, Biome (Lint + Format), Schichtenregel, Links und Nummern der Doku, Unit-Tests, Build, Ende-zu-Ende | GitHub Actions bei jedem PR, kostenlos. Lokal führt Claude nur die betroffenen Tests aus, bei Meilensteinen oder wenn nötig alle [E-153] | Ja: rot = kein Merge |
| 2. KI-Review | **Fehler-Review** über den Diff (Bugs, Randfälle, Verstöße gegen dieses Dokument und Tobis Leitlinien, unnötiger Code) | Codex als Prüfer nach `AGENTS.md` [E-150], alle Befunde in einer Runde; für große PRs gibt es einen [Prompt](../codex-prompt.md) [E-337]; Claude liest die Befunde vor dem Merge und behebt bestätigte gesammelt in einer Runde [E-153]. Kein zusätzliches Review durch Claude, außer bei Meilensteinen oder wenn nötig | Ja, vor jedem Merge |
| 3. Fachlich | Passt der Code zu den Grundlagen? Prüfliste aus den Entscheidungen, z. B. Bereiche 1–6/7–12/13–19/20+ (E-071, E-126), Nuzzo-Tabelle (E-076), neues 1RM ändert keine Arbeitsgewichte (E-077), Pausen zählen nicht als Arbeitszeit (E-043), Durchführung = Kopie (E-061) | Claude mit der Spezifikation, dem Entscheidungslog und den Prüfregeln im [Fehlerlog](../fehlerlog.md); dazu **Tests mit festen Beispielwerten** je Regel | Ja, wenn der PR Fachlogik berührt |

**Regeln dazu:**
- Befunde aus Stufe 2 und 3 werden **erst geprüft, dann behoben**: Ein KI-Review übersieht Dinge und meldet auch Scheinprobleme. Was echt ist, wird behoben (mit Test, wenn es ein Fehler war); was nicht stimmt, wird im PR kurz begründet.
- Die PR-Beschreibung nennt, welche Stufen gelaufen sind und was gefunden wurde.
- **Die feste Grundlage bleiben Tests** für den Kern (Timer, 1RM/e1RM, Arbeitsgewichte, Rundung, Sync). Mehr Agenten ersetzen keine Tests.
- **Fehlerlog [E-132]:** Jeder inhaltliche Fehler kommt mit Ursache und Lehre ins [Fehlerlog](../fehlerlog.md). Dessen Prüfregeln P-xx gehören zu Stufe 3 bei jedem PR, der die App berührt.

**Danach am echten Handy [E-332]:** Ton, Vibration, Bildschirm, Tastatur und Finger kann kein Test ganz nachstellen. Nach größeren Runden und vor jedem Meilenstein geht Tobi den [Handy-Test](../handy-test.md) durch, erst nach der Veröffentlichung, damit nichts darauf wartet.

## Qualität und Ablauf

- **Jeder PR** durchläuft die drei Prüfstufen oben [E-082, E-153].
- **Claude merged nur grüne PRs** (E-008), mit deutscher Beschreibung und Verweis auf die betroffenen Entscheidungen (E-xxx) und Anforderungen (FA-xxx).
- **Kleine PRs:** eine Funktion bzw. ein Thema je PR.
- **Veröffentlichung [E-247]:** Merge auf `main` → GitHub Actions baut, prüft noch einmal alles und veröffentlicht genau diesen Build auf GitHub Pages, rund fünf Minuten nach dem Merge. Ist ein Test rot, bleibt die alte Fassung online. Die App holt die neue Version selbst und lädt nie mitten im Training oder bei offenem Formular neu (B-159).
- **Größenbudget:** unter 310 kB komprimierter Code (E-315), damit die App am Handy sofort startet (`tests/e2e/build.spec.ts`).

## Sicherheit und Datenschutz

- **Token [später]:** nur ein fein granulierter GitHub-Token mit Zugriff auf das eine private Daten-Repo (E-029). Er liegt lokal auf dem Gerät, nie im Code, nie in Logs.
- **Keine Tracker, keine Analyse-Dienste, keine Werbung.**
- **Content Security Policy:** Die App lädt nur eigenen Code und spricht nur mit sich selbst (Plugin in `vite.config.ts`, E-207). Als Rahmen erlaubt ist allein `www.youtube-nocookie.com`, geladen erst nach dem Antippen eines Videos; gespeichert wird nur die geprüfte Kennung, nie eine Adresse (E-305). Kommen Sync, Intervals.icu oder Liftosaur dazu, wird genau diese Adresse dort freigegeben.
- **Abhängigkeiten:** wenige, mit verträglicher Lizenz (MIT, Apache, BSD). **Kein Code aus Liftosaur** (AGPL, E-035), nur das Modell als Vorbild. Automatische Update-Hinweise über Dependabot; neue Hauptversionen von TypeScript und den Node-Typen bleiben ausgenommen, solange `svelte-check` und `.nvmrc` sie nicht mitmachen. Hängt ein Bauwerkzeug an einer Version mit Sicherheitsmeldung, hebt `overrides` in `package.json` sie an (zurzeit `glob` unter `workbox-build`); der Eintrag entfällt, sobald das Werkzeug selbst nachzieht. `build.spec.ts` prüft, dass die App danach noch ohne Netz öffnet: Ein unpassendes `minimatch` leert die Offline-Liste, und der Build warnt nur.
- **Lizenz des Repos [Entschieden E-081]:** Keine Lizenzdatei, alle Rechte bleiben bei Tobi. Das Repo bleibt öffentlich, damit GitHub Pages ohne Bezahlplan funktioniert; die Trainingsdaten liegen nur auf dem Gerät, später im privaten Daten-Repo (E-029). Folge für den Code: Fremdcode nur aus Abhängigkeiten mit verträglicher Lizenz (MIT, Apache, BSD) und mit deren Lizenzhinweis im Build; keine kopierten Code-Schnipsel unklarer Herkunft. Im README steht ein Satz „Alle Rechte vorbehalten“, damit die Lage klar ist.

## Kritik (ehrlich)

- **Svelte ist die weniger verbreitete Wahl** (E-079). Für ein Ein-Personen-Projekt ist das in Ordnung; sollte die App später ein Produkt mit mehreren Entwicklern werden (F-04), ist ein Wechsel aufwendig. Der Kern bleibt deshalb strikt framework-frei.
- **GitHub als Datenbank** ist ungewöhnlich. Für einen Nutzer mit zwei Geräten reicht es und kostet nichts; bei vielen kleinen Änderungen (Ereignisprotokoll) sollte nur das Endergebnis synchronisiert werden, nicht jedes Ereignis.
- **TypeScript 7** ist sehr neu, und `svelte-check` 4.8 unterstützt es noch nicht. Deshalb läuft das Projekt vorerst auf TS 6.0 [E-121]; der Wechsel auf 7 braucht keine Codeänderung.
