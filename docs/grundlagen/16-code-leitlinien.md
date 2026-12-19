# 16 – Code-Leitlinien

_Status: Entwurf v0.3 – Grundlagen fürs Programmieren [E-069], mit Tobis Code-Leitlinien [E-078] und den Prüfungen vor dem Merge [E-082]. Gilt ab Phase 3; bis zur Freigabe wird kein Code geschrieben (E-001). Alles ohne Entscheidungsverweis ist [Annahme]. Versionen: Stand npm am 15.12.2026._

## Wozu dieses Dokument

Es legt fest, **wie** der Code der App aussehen soll, bevor die erste Zeile entsteht: Technik, Aufbau, Datenmodell, Regeln, Tests, Qualität und Sicherheit. Maßstab ist das Leitbild (E-065): ein klarer Editor, ein zuverlässiger Timer, nichts geht verloren. Da Claude den Großteil des Codes schreiben wird, müssen die Regeln so klar sein, dass jede spätere Session sie ohne Rückfrage befolgen kann.

## Grundsätze

1. **Fachkern zuerst.** Alle Rechenregeln (Muster-Bilanz, Dauer, Session-Load, Lastrundung, Nuzzo, e1RM), die Timer-Logik und der Text-Parser liegen in einem **Kern ohne Oberfläche und ohne Browser**. Er ist vollständig getestet.
2. **Local-first und offline.** Die App arbeitet immer mit Daten auf dem Gerät und synchronisiert im Hintergrund (E-029). Ohne Netz funktioniert alles außer Sync und Integrationen.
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
| **Tests** | ja | siehe [Tests](#tests); zusätzlich **eigenschaftsbasierte Tests** (fast-check) für Parser und Rundung: zufällige Eingaben, feste Regeln wie „Text → Workout → Text bleibt gleich“. |
| **Linter/Formatter** | ja | **Biome** deckt Lint und Format ab (wie ESLint + Prettier in einem). **Eigene Prüfwerkzeuge** (siehe unten). |
| **Passende Sprache** | ja | **TypeScript überall:** Kern, Oberfläche, Tests, Build-Skripte und ein eventueller Vermittler für Intervals.icu (F-62, z. B. als Serverless-Funktion). Eine Sprache für alles ist hier das Beste; Python, Rust oder WebAssembly bringen für diese Datenmengen keinen Vorteil. |

**Eigene Prüfwerkzeuge (Vorschlag):**
- **Schichtenregel:** Der Kern darf nichts aus App, Adaptern oder dem Browser importieren (dependency-cruiser oder Biome-Regel).
- **Keine festen Texte in Komponenten:** Oberflächentexte nur aus `i18n/de.ts`.
- **Keine persönlichen Daten:** Testdaten und Beispiele dürfen nur Laststufen enthalten, keine echten kg-Werte aus Tobis Profil (E-007).
- **Kein `{@html}` und kein `innerHTML`** mit Daten (Schutz vor eingeschleustem Code).

### Effizienz und Performance

| Leitlinie | Übertragung |
|---|---|
| Algorithmische Komplexität | Gilt. Bibliothek, Filter und Live-Bilanz arbeiten über Maps/Sets und Indizes (O(n) statt O(n²)). Die Datenmengen sind klein (Hunderte Übungen, Tausende Durchführungen); wichtiger als Mikrooptimierung ist, dass **der Timer nie blockiert**: keine Aufgabe auf dem Hauptthread über 50 ms während des Trainings. |
| Streams statt alles laden | Gilt für Export/Import und Sync-Listen; sonst lädt die App nur, was die Ansicht braucht (Seitenweise, Indizes). |
| Ressourcen schließen | Im Browser: IndexedDB-Transaktionen kurz halten, **AbortController** für jeden Netzaufruf, Wake Lock und AudioContext freigeben, Event-Listener und Intervalle beim Verlassen einer Ansicht entfernen (sonst Speicherlecks im langen Training). |
| N+1 vermeiden | Gilt doppelt: IndexedDB mit Sammelabfragen (`bulkGet`), und **GitHub-Sync nicht als eine Anfrage je Datei**, sondern geänderte Dateien gebündelt in **einem Commit** (Git-Daten-API) und Änderungen über einen Vergleich der Baumstruktur holen. |
| Asynchron, nicht blockierend | Gilt; alle Netz- und Speicherzugriffe asynchron. |
| Wenige Abhängigkeiten | Gilt. „Standardbibliothek“ heißt hier: Web-Plattform (Intl, `crypto.randomUUID`, Web Crypto, `structuredClone`, Web Locks). Externe Pakete nur mit klarem Vorteil: **Dexie** (stabiles IndexedDB), **Zod** (strikte Schemas), Svelte, Vite. Jede neue Abhängigkeit braucht eine Begründung im PR. |

**Leistungsziele [E-105]** (in der CI gemessen, ein Verstoß ist ein Fehler):

| Ziel | Grenze |
|---|---|
| Start der App am Handy (aus dem Cache) | unter 1 s bis bedienbar |
| Timer-Abweichung über 60 min | unter 0,1 s (Zeit aus `performance.now()`, nie aus gezählten Ticks) |
| Reaktion auf Eingaben | sofort, unter 100 ms; Live-Bilanz rechnet nur Geändertes neu |
| Bundle | so klein wie möglich, Bibliothek und Editor erst bei Bedarf laden |

**Offen für Erweiterungen [E-105, E-116]:** klare Erweiterungspunkte statt Sonderfälle: Timer-Formate, Messarten, Gewichtsarten und Schemas sind je ein Eintrag in einer Tabelle mit festem Typ, ein neuer kommt ohne Umbau dazu. Das Datenformat trägt eine **Version mit automatischer Umstellung** (Migration), damit spätere Änderungen keine Daten verlieren. Nichts ist fest an Tobi gebunden (keine Namen, Orte oder Gewichte im Code, alles Einstellung), damit später andere die App nutzen könnten. Vorrat-Funktionen „für alle Fälle“ gibt es nicht (YAGNI).

**Zusammenarbeit [E-105]:** Claude baut und pflegt den Code, Tobi testet die App. Bei größeren Änderungen erklärt der PR in wenigen deutschen Sätzen, was sich ändert und warum.

### Sicherheit (Security by Design)

| Leitlinie | Übertragung |
|---|---|
| Zero Trust bei Eingaben | Gilt: Alles von außen wird mit **Zod**-Schemas geprüft – Sync-Daten aus dem Daten-Repo, Importe, Text-Eingabe (E-067), URL-Parameter, Antworten von GitHub, Intervals.icu und Liftosaur. |
| Injektionsschutz | Es gibt keine SQL-Datenbank. Gegenstück im Browser: **kein HTML aus Strings**, kein `eval`, strikte **Content Security Policy**. IndexedDB-Abfragen laufen über Schlüssel, nie über zusammengesetzte Texte. |
| Geheimnisse und Konfiguration | **Wichtig:** Alles, was in den Build einer statischen Web-App kommt, ist öffentlich. Deshalb gibt es **keine Geheimnisse im Build und keine Umgebungsvariablen mit Schlüsseln.** Der GitHub-Token wird zur Laufzeit eingegeben und nur lokal gespeichert. Falls Intervals.icu OAuth verlangt, dann mit PKCE ohne Client-Geheimnis. Beim Start prüft die App ihre Einstellungen (Fail-Fast) und zeigt fehlende klar an. |
| Kryptografie und Rechte | Keine eigenen Passwörter, keine eigene Kryptografie. Rechte setzt GitHub durch: Token nur mit Lese-/Schreibrecht auf das eine Daten-Repo (Least Privilege). Ehrlich: Den Token im Browser zu verschlüsseln bringt nichts, solange der Schlüssel daneben liegt; Schutz ist das gesperrte Gerät. Option „Token nicht dauerhaft speichern“ [Annahme]. |

### Robustheit und Fehlertoleranz

| Leitlinie | Übertragung |
|---|---|
| Strikte Typisierung | Gilt: `strict`, kein `any`, kein `as unknown as`; unklare Daten sind `unknown` und werden geprüft. |
| Explizite Fehlerbehandlung | Gilt: Kein leeres `catch`. Fehler gehen mit Kontext (ohne persönliche Daten) in ein **lokales Fehlerprotokoll**, das man bei Bedarf exportieren kann. **Im Training gilt: Ein Fehler in einer Anzeige darf den Timer nie stoppen** (Fehlergrenzen um Ansichten, Timer-Engine getrennt). |
| Edge Cases | Gilt: leere Module, 0 Runden, Division durch null (Session-Load bei 0 min, %1RM ohne 1RM), fehlende Ausstattung. **Zeit:** Zeitpunkte intern in **UTC**, aber der **Trainingstag** wird als lokales Datum mit Zeitzone gespeichert, sonst landet ein Workout um 23:30 auf Reisen am falschen Tag. **Zahlen:** Gewichte über eine zentrale Rundungsfunktion, damit 0,1 + 0,2 nie als Last erscheint. |
| Resilienz bei externen Systemen | Gilt: Timeouts, Wiederholung mit exponentiellem Backoff und Zufallsanteil. **Idempotenz:** GitHub schützt Schreibvorgänge über die Dateiversion (SHA); bei Intervals.icu sendet die App eine eigene eindeutige ID mit und prüft vor dem Anlegen, ob es den Eintrag schon gibt (passt zu E-034, keine Doppel-Aktivitäten). |
| Nebenläufigkeit | Im Browser real: **zwei offene Tabs** oder Handy und PC gleichzeitig. Lösung: unveränderliche Daten, IndexedDB-Transaktionen, **Web Locks** (nur ein Tab synchronisiert), Konflikterkennung über die Dateiversion beim Sync. |

### Architektur, Doku und Arbeitsweise

- **Trennung von Fachlogik, Datenzugriff und Oberfläche** und **reine Funktionen**: entspricht der [Architektur](#architektur) oben.
- **Kommentare nur fürs Warum**, auf Deutsch; Fachregeln verweisen auf ihre Entscheidung (E-xxx) und Quelle (E-006).
- **Vor jedem Code (in jedem PR):** kurze Analyse von Randfällen, Sicherheitsrisiken und Engpässen; vollständiger Code ohne Platzhalter; am Ende Annahmen und nötige Einstellungen. Das wird die **PR-Vorlage** des Repos.
- **Wegwerf-Versuche in Phase 2** (Timer am Handy, Sync, CORS) sind ausdrücklich keine Produktion. Sie liegen in einem eigenen Ordner bzw. Branch, werden klar so benannt und nie in `main` übernommen. So widersprechen sie nicht der Regel „nur produktionsreifer Code“.

### Ergänzungen (Vorschlag)

1. **Definition of Done** je PR: Tests grün, Typen und Lint sauber, Randfälle genannt, Doku und Entscheidungen nachgezogen, auf Handy- und PC-Größe geprüft, keine neue Abhängigkeit ohne Begründung.
2. **Barrierefreiheit** als feste Regel (Tastatur, Kontrast, Farbe nie allein, NFA-10).
3. **Daten sind heilig:** Migrationen nur vorwärts und getestet, vor jeder Migration automatische lokale Sicherung, Export jederzeit möglich (FA-53).
4. **Lieferkette absichern:** Lockfile, feste Node-Version, Dependabot, keine Pakete mit Installationsskripten ohne Prüfung.
5. **Prüfungen vor dem Merge:** drei Stufen, siehe [Prüfungen vor jedem Merge](#prüfungen-vor-jedem-merge-e-082) [E-082].
6. **Leistungsbudgets** als Test: Startgröße, Zeit bis bedienbar am Handy, keine langen Aufgaben im Timer.

## Technik-Stack (Vorschlag)

| Bereich | Vorschlag | Version (Dez. 2026) | Warum | Alternative |
|---|---|---|---|---|
| Sprache | **TypeScript**, `strict` | 6.0 (Ziel 7.0) [E-121] | Typen fangen Fehler im Fachkern früh; TS 7 ist der neue, deutlich schnellere Compiler, wird aber von `svelte-check` noch nicht unterstützt | – |
| Oberfläche | **Svelte 5** [E-079] | 5.61 | Wenig Code je Ansicht, sehr feine Reaktivität (gut für Timer und Live-Bilanz), kleine Bundles | **React 19** (19.3): größtes Ökosystem, mehr Beispiele |
| Build | **Vite** | 8.4 | Standard für beide Frameworks, schnell | – |
| PWA | **vite-plugin-pwa** | 2.0 | Manifest, Service Worker, Offline, Update-Hinweis | eigener Service Worker |
| Lokale Daten | **IndexedDB über Dexie** (ab Meilenstein 2; im Timer reicht `localStorage` [E-121]) | 4.4 | Bewährt, Abfragen und Indizes (Filter, Bibliothek), Migrationen | reines IndexedDB |
| Datenprüfung | **Zod** (Schemas, `zod/mini` für kleine Bundles; ab Meilenstein 2 [E-121]) | 4.6 | Prüft alles, was von außen kommt (Sync, Import, Text-Parser); in Tobis Leitlinien genannt | Valibot 1.6 |
| Unit-Tests | **Vitest** | 5.1 | Gleiche Konfiguration wie Vite, schnell | – |
| Ende-zu-Ende | **Playwright** | 1.66 | Editor und Timer im echten Browser, Handy- und PC-Größe | – |
| Lint + Format | **Biome** | 2.6 | Ein Werkzeug statt ESLint + Prettier, schnell | ESLint 10 + Prettier |
| Eigenschaftstests | **fast-check** (nur Entwicklung) | 4.11 | Parser und Rundung mit zufälligen Eingaben prüfen | – |
| Schichtenregel | **Biome-Regel** `noRestrictedGlobals` für `src/core` [E-121] | 2.6 | Verbietet im Kern Browser-Zugriffe (window, document, localStorage, performance) | dependency-cruiser 18.9, falls Importregeln nötig werden |
| CI | **GitHub Actions** | – | Prüft jeden PR, baut und veröffentlicht auf GitHub Pages | – |
| Sync | **GitHub REST API** (Contents) | – | Privates Daten-Repo, eine Datei je Objekt (E-029) | – |

**Entschieden: Svelte statt React [E-079]:** Die App besteht aus wenigen, aber sehr interaktiven Ansichten (Editor-Baum, Timer, Live-Bilanz). Svelte braucht dafür spürbar weniger Code und rendert nur, was sich ändert. Drag & Drop gibt es für beide (Svelte: `svelte-dnd-action`, React: `dnd-kit`). React wäre die sicherere Wahl, wenn später andere Menschen mitentwickeln. Für ein Projekt, das Claude schreibt und Tobi nutzt, überwiegt die Einfachheit.

## Architektur

```
┌──────────────────────────── App (Svelte) ────────────────────────────┐
│  Ansichten: Bibliothek · Editor · Timer · Kalender · Einstellungen   │
│  Zustand je Ansicht (Stores), keine Fachlogik in Komponenten         │
└───────────────┬───────────────────────────────────────┬──────────────┘
                │ ruft auf                              │ nutzt
┌───────────────▼──────────────┐        ┌───────────────▼──────────────┐
│ Kern (reines TypeScript)     │        │ Adapter (Browser, Netz)      │
│ · Datenmodell + Schemas (Zod)│◄───────│ · Speicher (Dexie)           │
│ · Rechenregeln               │ Ports  │ · Sync (GitHub-API)          │
│ · Timer-Engine               │        │ · Audio (Web Audio), Wake Lock│
│ · Text-Parser (E-067)        │        │ · Uhr (Zeitquelle)           │
│ · Validierung, Migrationen   │        │ · Intervals.icu, Liftosaur   │
└──────────────────────────────┘        └──────────────────────────────┘
```

- **Abhängigkeitsregel:** Der Kern importiert **nichts** aus App oder Adaptern, auch nicht aus dem Browser (`window`, `Date.now()`). Zeit, Speicher und Zufall kommen über Schnittstellen („Ports“) herein. Eine Lint-Regel prüft das automatisch.
- **Timer-Engine als Zustandsmaschine:** Aus den Modulen eines Workouts wird ein Ablaufplan aus Segmenten (Vorlauf, Arbeit, Pause, Übergang, Einschub). Die Engine bekommt Ereignisse (Start, Pause, Runde, Fokus weiter, Finish) und eine Zeitquelle und liefert den aktuellen Zustand: Uhr, Segment, Übung im Fokus, nächste Klänge. Die Oberfläche zeigt nur an.
- **Ereignisprotokoll im Timer:** Jede Durchführung speichert ihre Ereignisse mit Zeitstempel. Ergebnis, Splits und Pausenzeiten werden daraus berechnet, und nach einem Neuladen wird der Zustand daraus wiederhergestellt.

### Ordnerstruktur (Vorschlag)

```
src/
  core/            Fachkern, keine Browser-Abhängigkeit
    model/         Typen und Schemas (Übung, Workout, Modul, Durchführung …)
    rules/         Muster-Bilanz, Dauer, Session-Load, Rundung, Nuzzo, e1RM
    timer/         Ablaufplan, Zustandsmaschine, Klangereignisse
    parser/        Text ⇄ Workout (E-067)
    migrations/    Schema-Versionen
  adapters/        storage/, sync/, audio/, wakelock/, clock/, intervals/, liftosaur/
  app/             Svelte-Ansichten und Komponenten
  i18n/de.ts       alle Oberflächentexte
tests/
  core/            Unit-Tests je Regel
  golden/          Goldstandard-Workouts als Testfälle
  e2e/             Playwright (Handy- und PC-Größe)
```

## Datenmodell (Skizze)

Nur die Hauptobjekte und ihre Beziehungen; Felder im Detail folgen in Phase 2.

```
Übung (Steckbrief, E-047) ──┬── Muster (Haupt/Neben mit Faktor)
  │                         ├── Varianten Scaled/Rx/Rx+ (E-066)
  │                         ├── 4 Arbeitsgewichte Heavy/Moderate/Light/Volume (E-071, E-074) + Verlauf
  │                         └── Referenzwerte: 1RM, e1RM, xRM, Max-Wdh … mit Datum und Herkunft (E-022, E-075)
  │
Ort ── Geräte mit Last-Setup (E-035)       Meine Übungen = Markierung an der Übung (E-058)
  │
Workout (gespeichert, „Vorlage“) ── Module[] (Titel, Rolle, Timer, Runden, Wertung) ── Übungseinträge[]
  │                                                                     (Übung, Dosierung, Last/Bereich, Stufe, Notiz)
  ▼ Planen/Starten = Kopie (E-061)
Durchführung ── Ereignisprotokoll ── Ergebnis je Modul/Runde ── Bewertung (E-059) ── je Übung „zu leicht/passt/zu schwer“ (E-072)
  │
Kalendereintrag (Tag, Status, Intervals-Bezug)        Filterprofil (E-064)        Einstellungen (Timer, Klänge)
```

**Regeln fürs Modell:**
- **IDs:** zufällige, sortierbare IDs (z. B. ULID), nie fortlaufende Nummern; so entstehen auf Handy und PC offline keine Kollisionen.
- **Einheiten intern einheitlich:** Gewicht in kg, Strecke in m, Zeit in ms, Datum als ISO-Text. Umrechnung (lb, ft) nur in der Anzeige (NFA-09).
- **Schema-Version** in jedem gespeicherten Objekt; Änderungen nur mit Migration im Kern, die getestet ist.
- **Kopien statt Verweise für Geschichte:** Eine Durchführung enthält das Workout so, wie es gelaufen ist (E-061), inklusive der damaligen Lasten.
- **Daten von außen gelten als unsicher:** Alles aus Sync, Import oder Text wird beim Einlesen gegen das Schema geprüft.

## Regeln für den Code

**Sprache [E-080]:**
- Bezeichner im Code **englisch** (`Exercise`, `Module`, `WorkingWeight`), weil Bibliotheken und Beispiele englisch sind. Eine **Begriffstabelle** in der Doku ordnet jeden Fachbegriff genau einem Code-Namen zu (Modul → `Module`, Durchführung → `Session`, Arbeitsgewicht → `WorkingWeight`, Heavy/Moderate/Light/Volume bleiben wörtlich).
- **ATP-Kürzel bleiben wörtlich** (E-004): `MC`, `S`, `H`, `P`, `R`, `CT`, Zonen `Z3+4`.
- **Kommentare, Commit-Nachrichten und PR-Beschreibungen auf Deutsch** (CLAUDE.md).
- **Oberflächentexte** nur in `i18n/de.ts`, nie fest in Komponenten (NFA-08).

**Begriffstabelle Doku ↔ Code [E-080]** (wird beim ersten Code vervollständigt):

| Doku | Code |
|---|---|
| Übung | `Exercise` |
| Meine Übungen | `myExercise` (Markierung) |
| Workout (gespeichert) | `Workout` |
| Modul | `Module` |
| Übungseintrag im Modul | `Entry` |
| Durchführung im Verlauf · laufender Stand des Timers | `HistoryEntry` · `Session` |
| Arbeitsgewicht · Heavy/Moderate/Light/Volume | `WorkingWeight` · `heavy`/`moderate`/`light`/`volume` |
| Varianten Scaled/Rx/Rx+ | `scaled`/`rx`/`rxPlus` |
| Muster (Haupt/Neben) | `Pattern` (`primary`/`secondary`) |
| Ort · Geräteart (der Übung) · Gerät am Ort | `Location` · `Equipment` · `Gear` |
| Gewichtsart Fest/Scheiben · 2 Seiten/Scheiben · 1 Seite/Bänder · Scheiben des Ortes | `Load` mit `kind` `fixed`/`plates`/`stack`/`bands` · `Location.plates` |
| Körpergewicht | `Bodyweight` |
| Bilanz (Wdh je Muster und Bereich) · Bereitlegen | `balance` → `PatternTotal` · `needs` → `Need` |
| Briefing (= Skizze) | `BriefingPage` |
| Workout-Bibliothek · Herkunft · Startbestand | `LibraryWorkout` · `WorkoutSource` · `startWorkouts` |
| Geplantes Workout · Muster der Woche · Wochenziele | `PlannedWorkout` · `weekPatterns` → `PatternRow` · `WeekGoals` |
| Bewertung nach dem Workout · Übung zum Bewerten · Steigern/Senken · 1RM-Hinweis | `Review` · `RateItem` · `Offer` · `E1rmHint` |
| Filterprofil | `FilterProfile` |
| Wertung | `Scoring` |
| Bewertung | `Rating` |

**TypeScript:**
- `strict` an, kein `any`; unklare Daten sind `unknown` und werden geprüft.
- Timer-Arten, Rollen, Wertungen als **unterscheidbare Typen** (discriminated unions), damit der Compiler fehlende Fälle meldet.
- Kern-Funktionen sind **rein** (gleiche Eingabe → gleiche Ausgabe) und ändern ihre Eingaben nicht.
- Rundung und Gewichtsberechnung nur über die Kern-Funktionen, nie in Komponenten.

**Oberfläche:**
- Komponenten klein und ohne Fachlogik; sie rufen den Kern auf und zeigen an.
- Handy und PC aus denselben Komponenten, Anordnung per Layout (E-057).
- Barrierefreiheit von Anfang an: Bedienung per Tastatur, Farbe nie als einziges Signal (NFA-10).

**Fehler:**
- Kein stilles Verschlucken: Fehler werden angezeigt und lokal protokolliert (ohne persönliche Daten).
- Sync-Fehler blockieren nie das Training; die App arbeitet lokal weiter und versucht es später erneut.

## Tests

| Ebene | Was | Wie |
|---|---|---|
| Kern | jede Rechenregel (Nuzzo, e1RM, Rundung je Setup, Muster-Bilanz mit Faktoren, Dauer, Session-Load) | Vitest, Beispiele mit Quelle; Grenzfälle (6/7 Wdh, 12/13, 19/20) |
| Timer | jeder Timer-Typ, Pause, Einschub, Fokus, Klangereignisse, 60 min ohne Drift | Vitest mit **künstlicher Uhr** (die Zeit wird im Test vorgespult) |
| Parser | Text → Workout → Text ergibt dasselbe | Goldstandard-Workouts als Testfälle |
| **Goldstandard** | Tobis Beispiel-Workouts, KB-Komplexe, Benchmarks (E-036) | als Testdaten **nur mit Laststufen**, keine echten kg (E-007) |
| Migrationen | jede Schema-Version | alte Beispieldaten einlesen, Ergebnis prüfen |
| Ende-zu-Ende | Workout bauen (Handy und PC), starten, pausieren, beenden, bewerten, kopieren | Playwright, zwei Bildschirmgrößen |

Regel: **Fachliche Änderung → erst Test, dann Code.** Ein Fehler, der gefunden wird, bekommt zuerst einen Test, der ihn zeigt.

## Prüfungen vor jedem Merge [E-082]

Weil Claude seine PRs selbst merged (E-008), sind diese Prüfungen die eigentliche Absicherung. Sie gelten ab dem ersten Code (Phase 2 nur für Versuche, die in `main` sollen).

| Stufe | Was | Wer/Wie | Pflicht |
|---|---|---|---|
| 1. Automatisch | Typprüfung, Biome (Lint + Format), Schichtenregel, Unit-Tests, Build; Ende-zu-Ende vor jeder Veröffentlichung | GitHub Actions bei jedem PR, kostenlos. Lokal führt Claude nur die betroffenen Tests aus, bei Meilensteinen oder wenn nötig alle [E-153] | Ja: rot = kein Merge |
| 2. KI-Review | **Fehler-Review** über den Diff (Bugs, Randfälle, Verstöße gegen dieses Dokument und Tobis Leitlinien, unnötiger Code) | Codex als Prüfer nach `AGENTS.md` [E-150]; Claude liest die Befunde vor dem Merge und behebt bestätigte gesammelt in einer Runde [E-153]. Kein zusätzliches Review durch Claude, außer bei Meilensteinen oder wenn nötig | Ja, vor jedem Merge |
| 3. Fachlich | Passt der Code zu den Grundlagen? Prüfliste aus den Entscheidungen, z. B. Bereiche 1–6/7–12/13–19/20+ (E-071, E-126), Nuzzo-Tabelle (E-076), neues 1RM ändert keine Arbeitsgewichte (E-077), Pausen zählen nicht als Arbeitszeit (E-043), Durchführung = Kopie (E-061) | eigener Prüf-Agent mit Prüfliste im Repo; dazu **Tests mit festen Beispielwerten** je Regel | Ja, wenn der PR Fachlogik berührt |

**Regeln dazu:**
- Befunde aus Stufe 2 und 3 werden **erst geprüft, dann behoben**: Ein KI-Review übersieht Dinge und meldet auch Scheinprobleme. Was echt ist, wird behoben (mit Test, wenn es ein Fehler war); was nicht stimmt, wird im PR kurz begründet.
- Die PR-Beschreibung nennt, welche Stufen gelaufen sind und was gefunden wurde.
- **Die feste Grundlage bleiben Tests** für den Kern (Timer, 1RM/e1RM, Arbeitsgewichte, Rundung, Sync). Mehr Agenten ersetzen keine Tests.
- Die Prüfliste für Stufe 3 wird beim ersten Fach-PR aus dem Entscheidungslog erstellt und mit jeder neuen Entscheidung ergänzt.
- **Fehlerlog [E-132]:** Jeder inhaltliche Fehler kommt mit Ursache und Lehre ins [Fehlerlog](../fehlerlog.md). Dessen Prüfregeln P-xx gehören zu Stufe 3 bei jedem PR, der die App berührt.

## Qualität und Ablauf

- **Jeder PR** durchläuft die drei Prüfstufen oben [E-082, E-153].
- **Claude merged nur grüne PRs** (E-008), mit deutscher Beschreibung und Verweis auf die betroffenen Entscheidungen (E-xxx) und Anforderungen (FA-xxx).
- **Kleine PRs:** eine Funktion bzw. ein Thema je PR.
- **Veröffentlichung:** Merge auf `main` → GitHub Actions baut und veröffentlicht auf GitHub Pages. Die App zeigt „Neue Version verfügbar“ und lädt nie mitten im Training neu.
- **Größenbudget:** Startseite klein halten (Ziel unter 200 KB komprimiert), damit die App am Handy sofort startet.

## Sicherheit und Datenschutz

- **Token:** nur ein fein granulierter GitHub-Token mit Zugriff auf das eine private Daten-Repo (E-029). Er liegt lokal auf dem Gerät, nie im Code, nie in Logs.
- **Keine Tracker, keine Analyse-Dienste, keine Werbung.**
- **Content Security Policy:** Die App lädt nur eigenen Code und spricht nur mit GitHub, Intervals.icu und (einmalig) Liftosaur.
- **Abhängigkeiten:** wenige, mit verträglicher Lizenz (MIT, Apache, BSD). **Kein Code aus Liftosaur** (AGPL, E-035), nur das Modell als Vorbild. Automatische Update-Hinweise über Dependabot.
- **Lizenz des Repos [Entschieden E-081]:** Keine Lizenzdatei, alle Rechte bleiben bei Tobi. Das Repo bleibt öffentlich, damit GitHub Pages ohne Bezahlplan funktioniert; die Trainingsdaten liegen im privaten Daten-Repo (E-029). Folge für den Code: Fremdcode nur aus Abhängigkeiten mit verträglicher Lizenz (MIT, Apache, BSD) und mit deren Lizenzhinweis im Build; keine kopierten Code-Schnipsel unklarer Herkunft. Im README steht ein Satz „Alle Rechte vorbehalten“, damit die Lage klar ist.

## Phase 2: erst prüfen, dann bauen

Bevor die App entsteht, klären drei kleine Wegwerf-Versuche die größten Risiken (09):
1. **Timer am Handy:** 20 min AMRAP mit Wake Lock, Klängen und App-Wechsel.
2. **Sync über GitHub:** Workout speichern, auf zweitem Gerät laden, Konflikt erzeugen.
3. **Intervals.icu aus dem Browser:** Kalendereintrag schreiben (CORS, F-62). Fällt das durch, braucht es einen kleinen Vermittler.

## Kritik (ehrlich)

- **Svelte ist die weniger verbreitete Wahl** (E-079). Für ein Ein-Personen-Projekt ist das in Ordnung; sollte die App später ein Produkt mit mehreren Entwicklern werden (F-04), ist ein Wechsel aufwendig. Der Kern bleibt deshalb strikt framework-frei.
- **GitHub als Datenbank** ist ungewöhnlich. Für einen Nutzer mit zwei Geräten reicht es und kostet nichts; bei vielen kleinen Änderungen (Ereignisprotokoll) sollte nur das Endergebnis synchronisiert werden, nicht jedes Ereignis.
- **Wer pflegt den Code (F-24)?** Wenn Tobi den Code nicht selbst lesen will, müssen Tests und Doku umso besser sein, denn sie sind dann die einzige Kontrolle.
- **TypeScript 7** ist sehr neu, und `svelte-check` 4.8 unterstützt es noch nicht. Deshalb läuft das Projekt vorerst auf TS 6.0 [E-121]; der Wechsel auf 7 braucht keine Codeänderung.
