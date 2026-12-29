# Offene Fragen

_Fragen an Tobi. Beantwortete Fragen bleiben stehen und sind mit Antwort und Entscheidungsnummer markiert. Antworten gerne formlos im Chat._

**Noch offen (Stand 26.12.2026):**

- **F-62:** Dürfen Intervals.icu und Liftosaur direkt aus dem Browser aufgerufen werden? Prüft Claude vor der Anbindung.
- **F-105, F-106:** Aussehen der Übungsfigur, zurückgestellt bis Stufe 2.
- Ruht mit dem Generator (E-053): F-09, F-10 (Generator-Teil), F-15, F-34, F-35, F-56.

Alles andere ist beantwortet. Was beschlossen, aber noch nicht gebaut ist, steht in [17](grundlagen/17-mvp.md#beschlossen-aber-noch-nicht-gebaut-stufe-2).

## A – Vision und Rahmen

| Nr. | Frage | Warum wichtig | Status |
|---|---|---|---|
| **F-01** | **Für wen ist die App? Nur für dich, für dich als Coach mit Athleten, für eine Box/Gruppe oder später öffentlich (App Store)?** | Bestimmt Konten, Datenhaltung, Scaling, Rechtliches, Aufwand | beantwortet: für Tobi, aber offen für andere [E-116] |
| **F-02** | **Was heißt „klug“ für dich?** Welche Stufen aus [01](grundlagen/01-vision-und-ziele.md#was-klug-bedeuten-kann-f-02) sind Pflicht? Soll KI (Sprachmodell) eingesetzt werden? | Kern des Generators, Kosten, Offline | beantwortet: „klug“ ohne KI im MVP, KI später optional [E-115] |
| F-03 | Woran merkst du in 6 Monaten, dass die App ein Erfolg ist? | Erfolgskriterien, Priorisierung | beantwortet [E-104] |
| F-04 | Privates Projekt, Lernprojekt, Open Source oder späteres Produkt? | Lizenz, Repo-Sichtbarkeit, Qualitätsanspruch | teilweise beantwortet: privates Projekt, vorerst kein Open Source, Repo öffentlich ohne Lizenz [E-081] |
| F-26 | Was soll zuerst nutzbar sein: der Timer/Begleiter oder der Generator? Gibt es einen Wunschtermin (z. B. Start eines neuen Blocks, Open)? | Reihenfolge, MVP-Umfang | beantwortet: der Timer zuerst, dann Bibliothek und Editor (E-088, E-120) |

## B – Annual Training Plan

| Nr. | Frage | Warum wichtig | Status |
|---|---|---|---|
| **F-05** | **Hast du bereits einen ATP? In welcher Form (Excel/Google Sheets, PDF, Papier, App)? Kannst du ein Beispiel hochladen?** | Ohne echtes Beispiel ist das ATP-Modell geraten | beantwortet: Excel `ATP_2027.xlsx`, Kontext hochgeladen → [04](grundlagen/04-annual-training-plan.md) |
| F-06 | Welche Variablen stehen darin (Phase, Ziel, Volumen, Intensität, Schwerpunkte, Tests, Wettkämpfe …)? | Mapping ATP → Generator | beantwortet: siehe [ATP-Kontext](referenzen/atp-kontext.md) |
| **F-07** | **Wie detailliert ist der Plan: gibt er konkrete Einheiten vor (z. B. „Back Squat 5×5 @ 80 %“) oder nur Rahmen (z. B. „Kraftfokus, Metcon kurz“)? Wie viele Einheiten/Woche, wie ist eine Einheit aufgebaut?** | Entscheidet, ob die App eher „Ausführer“ oder „Programmierer“ ist | beantwortet: nur Wochenziele, keine Einheiten → App ist „Programmierer“ (E-005) |
| F-08 | Soll die App den ATP nur importieren/lesen oder auch erstellen und bearbeiten? Soll sie dir beim Erstellen eines ATP helfen? | Umfang Plan-Editor | beantwortet: ATP bleibt in Excel, Wochenziele von Hand [E-119] |

## C – WOD-Generierung

| Nr. | Frage | Warum wichtig | Status |
|---|---|---|---|
| **F-09** | **Was soll generiert werden: nur der Metcon oder die ganze Einheit (Warm-up, Skill, Kraft, Metcon, Cool-down)?** | Umfang des Generators | ruht: Generator zurückgestellt (E-053); wird erst wieder relevant, wenn der Generator zurückkommt |
| F-10 | Welche Präferenzen willst du einstellen können (Dauer, Format, Equipment, Übungen ein/aus, Schwerpunkt, Intensität, Partner)? | Eingabemaske | teilweise: Präferenzen wirken jetzt als Filter beim Bauen (E-058, E-244); Generator-Präferenzen ruhen (E-053) |
| F-11 | Wie umfangreich soll die Bewegungsbibliothek zum Start sein? Eigene Übungen ergänzen? | Aufwand, Qualität | beantwortet: umfassend, eigene Übungen ergänzbar (E-018); Startumfang siehe F-49 |
| **F-12** | **Soll die App Gewichte konkret vorschlagen (aus 1RM/Benchmarks)? Welche Daten über dich würdest du pflegen?** | Personalisierung (Stufe 3) | beantwortet: ja, über Referenzwerte je Übung und Ziel-RPE (E-017, E-018) |
| F-13 | Wo trainierst du (Box, Home Gym, unterwegs) und mit welchem Equipment? | Equipment-Profile | beantwortet: Ausstattung wie in Liftosaur, Tobi trägt sie in der App ein (E-035, [14](grundlagen/14-ausstattung.md)) |
| F-14 | Sollen Benchmark-WODs (Girls, Heroes, Open) als Vorlagen/Tests enthalten sein? | Bibliothek, Leistungsmessung | beantwortet: Girls und Heroes im Startbestand [E-118] |
| F-15 | Wie viel Kontrolle willst du: fertiger Vorschlag, Auswahl aus 3 Vorschlägen, Baukasten mit Sperren/Neu würfeln? | Bedienkonzept | ruht: Generator zurückgestellt (E-053); wird erst wieder relevant, wenn der Generator zurückkommt |
| F-28 | Kannst du 10–20 WODs nennen, die du richtig gut findest – und ein paar, die du schlecht findest, mit Begründung? | Goldstandard zum Testen des Generators | beantwortet: Tobis Workouts, KB-Komplexe, Benchmarks, Heroes (E-036); schlechte Beispiele noch offen |

## D – Begleitung im Training

| Nr. | Frage | Warum wichtig | Status |
|---|---|---|---|
| **F-16** | **Welche Timer-Formate brauchst du sicher, welche selten?** (For Time, AMRAP, EMOM/E2MOM, Tabata, freie Intervalle, Death By, Pausen-Timer für Kraft …) | Timer-Umfang | beantwortet: alle CrossFit-Formate mit Time Cap und Presets (E-012) |
| **F-17** | **Welches Gerät nutzt du im Training und wo liegt/steht es?** (Handy am Boden, Tablet, TV in der Box, Smartwatch) | Layout, Plattformwahl | beantwortet: Smartphone oder Desktop/Laptop mit großem Bildschirm (E-016) |
| F-18 | Audio: Signaltöne, Sprachansagen (Deutsch/Englisch), Musik parallel? Vibration? | Audio-Konzept | beantwortet: Klangschema (E-050, E-051), keine Ansagen [E-281, hebt E-113 auf] |
| F-19 | Willst du während des Workouts Runden tippen/Splits erfassen? Was willst du nach dem Workout festhalten? | Datenerfassung, Lernfähigkeit | teilweise: Runden freiwillig tippen, Splits (E-043); nach dem Workout Ergebnis je Modul, Session-RPE, Ist-RPE je Übung, Bewertung (E-059), zu leicht/passt/zu schwer je Übung (E-072), Notiz; Rückschreiben an Intervals (E-011). Umfang der Erfassung siehe F-95 |

## E – Technik und Daten

| Nr. | Frage | Warum wichtig | Status |
|---|---|---|---|
| **F-20** | **Welche Geräte/Betriebssysteme nutzt du (iPhone, Android, iPad, Mac/PC)?** | Plattformwahl | beantwortet: Android-Smartphone + Windows-PC (E-016, F-51); eine Web-App für beide (E-030, ersetzt E-019) |
| F-21 | Ist Offline-Nutzung in der Box Pflicht? | Architektur | beantwortet: ja, offline zuerst; Editor, Bibliothek und Timer laufen ohne Netz (E-029, NFA-01, [16](grundlagen/16-code-leitlinien.md)) |
| F-22 | Daten nur lokal oder Sync zwischen Geräten (Konto/Cloud)? | Architektur, Datenschutz | beantwortet: lokal auf jedem Gerät plus Sync über ein privates GitHub-Daten-Repo (E-029, Details in [09](grundlagen/09-technik-optionen.md#hosting-und-synchronisation-über-github-e-029)) |
| F-23 | Integrationen gewünscht? (Apple Health/Google Fit, Pulsgurt, Kalender, Strava, Export) | Plattformwahl | beantwortet: Intervals, Liftosaur, Export als Datei [E-117] |
| F-24 | Hast du Programmiererfahrung bzw. willst du den Code selbst verstehen/pflegen? Technische Vorlieben? | Technikwahl, Doku-Tiefe | beantwortet [E-105] |
| F-25 | Sprache der App: Deutsch, Englisch oder beides? Übungsnamen englisch lassen? | Oberfläche | beantwortet: Oberfläche deutsch, Übungsnamen englisch (E-086); Code englisch (E-080) |
| F-27 | Das Repo ist derzeit **öffentlich**. Soll es privat werden (z. B. bevor dein echter ATP hineinkommt)? | Datenschutz | beantwortet: bleibt öffentlich wegen GitHub Pages; persönliche Daten nur im privaten Daten-Repo bzw. in den Projektdateien [E-007, E-029, E-081] |

## F – Neu aus dem ATP-Kontext (Runde 2)

| Nr. | Frage | Warum wichtig | Status |
|---|---|---|---|
| **F-29** | **Umfang: Soll der Workout Builder nur MetCons erzeugen, oder auch Kraft- (S/H/P/R/CT) und Ausdauer-Einheiten bzw. kombinierte Einheiten aus den Wochenzielen?** | Bestimmt Charakter und Größe der App; Überschneidung mit Intervals.icu/Liftosaur | beantwortet: nur MetCon, Übersicht im Intervals.icu-Kalender (E-009) |
| **F-30** | **Wie kommen die Wochenziele in die App?** Excel direkt, eine definierte JSON-Austauschdatei aus dem ATP-Projekt, über Intervals.icu oder manuell? | Schnittstelle, Entkopplung | beantwortet: von Hand in der App (E-083); Austauschdatei aus dem ATP bleibt spätere Möglichkeit |
| F-31 | Rolle von Intervals.icu und Liftosaur: ersetzen, beliefern (Export) oder nur als Datenquelle (Ist-Werte, Lasten)? | Doppelarbeit vermeiden | beantwortet: Intervals.icu = Kalender und Rückschreiben (E-009, E-011); Liftosaur = Quelle für 1RM und Namen (E-023) |
| F-32 | Design-Tokens aus dem ATP-Projekt (Inter, Zonenfarben) übernehmen? Dunkle Variante für den Trainingsmodus? | Einheitlicher Look | beantwortet: nein, eigenes Design (E-046); siehe F-69 |
| F-33 | Welche Sportuhr nutzt du? Soll die App Workouts auf die Uhr bringen (z. B. über Intervals.icu) oder läuft der Timer nur auf Handy/Tablet? | Begleitung im Training, Plattformwahl | beantwortet: Garmin zeichnet auf, nichts auf die Uhr [E-114] |
| F-34 | Soll die App die ganze Woche verteilen (welche Einheit an welchem Tag, Doppeleinheiten) oder nur „die nächste Einheit“ auf Abruf erzeugen? | Wochenplaner vs. Tagesgenerator | ruht: Generator zurückgestellt (E-053); wird erst wieder relevant, wenn der Generator zurückkommt |
| F-35 | Soll der Workout Builder die offenen Punkte aus ATP-Abschnitt 10 übernehmen (Kombi-Einheiten als Baustein, Wochenzeit inkl. Kraft, Soll-Ist-Vergleich, Monitoring)? | Möglicher Mehrwert über das Excel hinaus | ruht: Generator zurückgestellt (E-053); wird erst wieder relevant, wenn der Generator zurückkommt |
| F-36 | Passt das vorgeschlagene Schema für den Intervals-Kalendereintrag (Titel „MC · E2MOM 20 · Z3+4“, Übungsliste mit Lasten, Gruppen, Stimulus, Brutto-Dauer)? Was soll unbedingt drinstehen, was nicht? | Einheitliche, lesbare Übersicht | beantwortet: Schema für Anzeige ok, Zone mit aufführen, zonenbasierte Planung nicht vorrangig (E-011) |
| F-37 | Soll eine Änderung, die du direkt in Intervals.icu machst (z. B. Workout auf anderen Tag schieben), in die App zurückfließen? | Synchronisationsrichtung | beantwortet: Verschieben und Löschen fließen zurück [E-106] |
| F-38 | Soll das Ergebnis (Zeit/Runden, RPE, Notiz) nach dem Workout an die aufgezeichnete Aktivität in Intervals.icu angehängt werden? | Vollständiger Trainingsverlauf an einem Ort | beantwortet: ja, notwendige Variablen zurückschreiben (E-011) |
| F-39 | Soll die MC-Belastung nach Mustern/Muskelgruppen zusammen mit den S/H-Sätzen aus Liftosaur angezeigt werden (getrennt markiert), oder strikt getrennt bleiben, wie im ATP? | Gesamtbild vs. Doppelzählung | beantwortet: strikt getrennt [E-107] |
| F-40 | Sollen Einheiten anderer Sportarten (aus Intervals.icu/Liftosaur) im App-Kalender als Kontext erscheinen? | Belastungssteuerung über Sportarten hinweg | beantwortet: als graue Zeile [E-108] |
| F-41 | Welche 3–5 Kennzahlen willst du im Belastungsüberblick auf einen Blick sehen (z. B. Session-Load, Reps je MC-Gruppe, Sprungkontakte, Zonenminuten, Tonnage)? | Übersicht statt Zahlenfriedhof | beantwortet: Wdh und Sätze je Muster, Session-Load, Brutto-Zeit; Tonnage nur Anzeige (E-013) |
| F-42 | Zählrichtung: Du hast „hochzählen für AMRAP, runterzählen für For Time“ geschrieben. Üblich ist es umgekehrt (For Time zählt hoch bis zum Cap, AMRAP zählt runter). Vorschlag: Standard nach Konvention, in jedem Timer umschaltbar. Passt das? | Standardverhalten der Timer | beantwortet: Konvention, umschaltbar (E-014) |
| F-43 | Wenn die Uhr ein MC nicht aufgezeichnet hat: Soll die App dann selbst eine (manuelle) Aktivität in Intervals.icu anlegen? | Vollständiger Verlauf in Intervals | überholt: App lädt keine eigene Aktivität hoch (E-026); siehe F-59; durch E-032 doch: ja, wenn keine Aufzeichnung existiert |
| F-44 | Passt die vorgeschlagene Definition „Satz im MetCon = zusammenhängender Arbeitsblock einer Übung je Runde/Intervall“ (siehe [11](grundlagen/11-belastung-und-kalender.md))? | Vergleichbare Satzzählung | beantwortet: ja (E-014) |
| **F-45** | **Ist dein Smartphone ein iPhone oder Android? Und welches Betriebssystem/welchen Browser nutzt du am PC/Laptop?** | Entscheidet, ob eine Web-App reicht oder für den Pulsgurt eine native App nötig ist (siehe [09](grundlagen/09-technik-optionen.md#plattform-e-030)) | beantwortet: Android zuerst, native App (E-019); überholt durch E-030 (eine Web-App) |
| F-46 | Welchen Pulsgurt hast du (Modell)? Soll er gleichzeitig mit Uhr und App verbunden sein? | Mehrfachverbindung ist modellabhängig | beantwortet (E-020), überholt: die App verbindet keinen Gurt (E-026) |
| F-47 | Wenn Uhr und App beide aufzeichnen: Soll die App ihre Daten (Ergebnis, Runden, ggf. HF) an die Uhr-Aktivität anhängen, statt eine zweite Aktivität hochzuladen? | Doppelte Aktivitäten vermeiden | beantwortet: ja (E-020); seit E-026 hängt die App ihre Infos immer an die Uhr-Aktivität |
| F-48 | Ist-RPE nach dem Workout: reicht ein Wert je Übung, oder willst du (optional) je Runde/Satz erfassen? | Aufwand vs. Genauigkeit | beantwortet: ein Wert je Übung (E-022) |
| F-49 | Startumfang der Bibliothek (Vorschlag 80–120 MC-Übungen) und: Sollen 1RM/xRM der Grundübungen aus Liftosaur übernommen werden, statt sie doppelt zu pflegen? | Pflegeaufwand | beantwortet: 1RM aus Liftosaur höchstens einmal übernehmen (E-023, E-073), Namen an Liftosaur ausrichten; Startumfang rund 100 Übungen (E-133), Tobi geht sie vor der ersten vollständigen Version mit Claude durch |
| F-50 | Ab wann gilt ein Referenzwert als veraltet (Vorschlag 12 Wochen), und soll die App dann einen Test vorschlagen? | Aktuelle Dosierung | beantwortet: 12 Wochen, Hinweis [E-109] |
| F-51 | Welches Betriebssystem hat dein PC/Laptop für den großen Bildschirm (Windows, macOS, Linux)? | Wahl des Frameworks für die Desktop-Ansicht | beantwortet: Windows; PC als Web-App (E-024) |
| F-52 | Muss der PC/Laptop selbst den Pulsgurt verbinden, oder reicht es, wenn das Handy den Gurt verbindet und die HF (und den Timer) an den großen Bildschirm spiegelt? | Vereinfacht die Desktop-Technik deutlich | beantwortet (E-024), überholt: kein Gurt in der App (E-026) |
| F-53 | Zählung bei mehreren Mustern: Hauptmuster 1, Nebenmuster 0,5 (wie ATP-Faktor)? Passen die Beispielzuordnungen in [13](grundlagen/13-bewegungsmuster.md) (z. B. Wall Ball = Squat 1 · Push V 0,5)? | Grundlage aller Muster-Zahlen | beantwortet: Faktor je Übung einstellbar, Standard 0,5 (E-025) |
| F-54 | Was gehört zu Gait: nur Fortbewegung über den Boden (Laufen, Gehen, Crawls, Handstand Walk)? Und bleiben Row/AirBike/Ski/Bike ohne Muster (wie im ATP)? | Abgrenzung Gait | beantwortet: Gait = Fortbewegung am Boden; Row/Bike/Ski ohne Muster (E-025) |
| F-55 | Soll Core intern noch unterteilt werden (Flexion / Rotation / Stabilität), wie Push/Pull mit Regler? | Feinheit der Core-Steuerung | beantwortet: nein [E-110] |
| F-56 | Soll der Push/Pull-Regler nur die Anzeige ändern oder auch die Steuerung des Generators (z. B. „Push V und Push H je mindestens 1× pro Woche“)? | Generator-Logik | ruht: Generator zurückgestellt (E-053); wird erst wieder relevant, wenn der Generator zurückkommt |
| F-57 | Passt die Empfehlung für Row, Bike, Ski: eigene Kategorie „Mono“ (Minuten/Kalorien/Meter, in der Session-Load), lokale Belastung nur über Muskelgruppen und CT-Regionen (siehe [13](grundlagen/13-bewegungsmuster.md#row-bike-und-ski-haben-kein-muster-e-025-e-027-f-57))? | Abgrenzung Ergometer | beantwortet: verworfen, Ergometer ohne Kategorie (E-027) |
| **F-58** | **Sync zwischen Handy und PC:** Kalender, Bibliothek, Referenzwerte und Protokoll müssen auf beiden Geräten gleich sein. Ist ein kleiner Cloud-Speicher mit Konto für dich in Ordnung (z. B. ein gehosteter Dienst), oder sollen die Daten nur bei dir liegen (z. B. eigener Rechner/NAS)? | Architektur, Datenschutz, Kosten | beantwortet: über GitHub – privates Daten-Repo, App über GitHub Pages (E-029) |
| F-59 | Wenn es zu einem Workout keine Aufzeichnung von Uhr/anderer App gibt: Soll die App dann eine einfache manuelle Aktivität (ohne Puls) in Intervals.icu anlegen, oder nichts tun? | Lückenloser Verlauf | beantwortet: eigene Aktivität anlegen (E-032) |
| F-60 | Wdh bei einseitigen Übungen: 10/10 als 10 Wdh (je Seite) oder 20 Wdh (Summe) für „Wdh je Muster“ zählen? (Satz = beide Seiten, wie im ATP) | Vergleichbare Muster-Zahlen | beantwortet: 10 Wdh je Seite (E-031) |
| **F-61** | **Plattform neu bewerten:** Ohne Pulsgurt entfällt der Hauptgrund für eine native Android-App. Bleibt es bei nativ (E-019) oder reicht eine Web-App für Handy und PC? | Aufwand, eine oder zwei Codebasen | beantwortet: eine Web-App für beides (E-030) |
| F-62 | (Technisch) Erlauben Intervals.icu und Liftosaur API-Zugriffe direkt aus dem Browser (CORS)? Falls nein: kleiner Vermittler (Serverless); eine native App ist seit E-030 nur noch letzter Ausweg. | Machbarkeit der reinen Pages-App | offen; Hinweis 24.12.2026: Laut [Intervals-Forum (2023)](https://forum.intervals.icu/t/solved-add-access-control-allow-origin-header/30152) fehlt CORS nur den internen Adressen ohne `/v1/`. Selbst testen, bevor gebaut wird |
| F-63 | Wenn nach dem Anlegen einer eigenen Aktivität (E-032) doch noch eine Uhr-Aktivität in Intervals.icu auftaucht: Soll die App die Infos dorthin verschieben und ihre eigene Aktivität löschen (nach Rückfrage)? | Keine Doppel-Aktivitäten, saubere Belastung in Intervals | beantwortet: ja, nach Rückfrage (E-034) |
| F-64 | (Technisch) Liefert die Liftosaur-Schnittstelle auch Gyms und Equipment-Setups, damit die Ausstattung nur einmal gepflegt wird? | Doppelte Pflege vermeiden | beantwortet (Recherche Claude): ja, die Liftosaur-API v1 hat Gyms und Equipment je Gym sowie `exercise-data` mit 1RM; Premium nötig |
| F-65 | „7x KB Snatch (Single Arm) alternating“: 7 Wdh gesamt (abwechselnd) oder 7 je Seite? | Dosierung und Zählung (E-031) | beantwortet: je Seite (E-037) |
| F-66 | AMRAP mit Buy-in/Buy-out: Laufen Buy-in (Tabata) und Buy-out außerhalb der AMRAP-Zeit, als eigene Segmente davor und danach? | Timer-Ablauf, Brutto-Zeit | beantwortet: zunächst innerhalb (E-038), dann revidiert: außerhalb, eigene Teile davor und danach (E-040) |
| F-67 | E3MOM mit 6 Übungen: Alle Übungen als eine Runde in jedem 3-min-Fenster, Rest ist Pause? Wie viele Runden bzw. welche Gesamtzeit? | Timer, Dosierung | beantwortet: ja, ganze Runde je Fenster, Rest Pause (E-039) |
| F-68 | AMRAP mit Buy-out innerhalb der Zeit (E-038): Wie wird gewertet, wenn das Buy-out bis zum Ende nicht fertig wird, und wann startet man es? | Vergleichbare Ergebnisse | entfällt: Buy-out liegt außerhalb der AMRAP-Zeit und wird immer fertig gemacht (E-040) |
| **F-69** | **Design-Grundlagen:** Welche Referenzen (Apps, Stile), Leitlinien und Fragen gelten für das Design (Trainingsansicht Handy/PC, Einstellungen, Kalender)? Von Tobi für später angekündigt. | Gestaltung aller Oberflächen, Integration der Timer-Einstellungen (E-045) | beantwortet: Doku 18 v1.0 (E-089 bis E-103, E-178) |
| F-70 | Muskel-Ebene im Übungs-Steckbrief: ATP-H-Muskelgruppen (12 Gruppen, wie im ATP) oder die feineren Liftosaur-Muskeln? | Protokoll, Import, Pflegeaufwand | beantwortet: weder noch, nur Musterkategorien (E-048) |
| F-71 | Welche App genau ist „Tabata Timer“ (Annahme: „Tabata Timer: Interval Timer“ von Eugene Sharafan, Android)? Was gefällt dir dort besonders, was fehlt dir? Sollen deine dort gespeicherten Timer importiert werden? | Vorlage für Timer und Klänge | beantwortet: ja, genau diese App; es fehlt nichts → Mindeststandard (E-052); Import der gespeicherten Timer optional, Phase 2 prüfen |

## G – Eigene Workouts, Module und Bibliothek [E-053]

| Nr. | Frage | Warum wichtig | Status |
|---|---|---|---|
| **F-72** | **Zirkel:** Was meinst du genau mit „AMRAPs in einem Zirkel“? Passt mein Verständnis (mehrere Module als Gruppe, X-mal wiederholt, Pause dazwischen) und reicht **eine Ebene** (keine Gruppe in der Gruppe)? Ein echtes Beispiel wäre ideal. | Aufbau von Editor, Timer und Auswertung | beantwortet: eine Ebene reicht; Wiederholung über Runden je Modul, mehrere Module untereinander (E-062) |
| F-73 | „Meine ausgewählten Übungen“: eine eigene Auswahl aus der großen Bibliothek (Meine Übungen), aus der der Editor zuerst anbietet? | Übungsauswahl im Editor | beantwortet: ja, eigene Auswahl passend zum Equipment, Workouts über Filter (z. B. Hinge + Push) (E-058); am 22.12.2026 entfernt (E-171), am 28.12.2026 mit Lesezeichen zurück (E-279) |
| **F-74** | **Bewertungssystem:** Passt der Vorschlag (je Durchführung: Sterne gesamt, Spaß, Stimulus getroffen, Ablauf, wieder machen?) oder hast du ein eigenes System im Kopf? | Bibliothek sortieren, Workouts verbessern | beantwortet: Vorschlag passt erstmal, später anpassbar (E-059) |
| F-75 | Rolle des ATP jetzt: Sollen die ATP-Wochenziele beim Bauen nur als Vergleich neben der Live-Bilanz stehen (Empfehlung), oder gar nicht? | Bezug zum ATP ohne Generator | beantwortet: erstmal nicht (E-060), später revidiert: Wochenziele von Hand als Soll (E-083) |
| F-76 | Geplantes Workout als Kopie der Vorlage; Änderungen für den Tag gehen nur auf Rückfrage in die Vorlage. Einverstanden? | Vergleichbarer Verlauf und Bewertungen | beantwortet: erstmal ja (E-061) |
| F-77 | „Was passt heute?“: Soll die App deine eigenen Vorlagen nach Ort, Zeit und offenen Mustern sortieren, oder auch das erstmal nicht? | Hilfe beim Auswählen ohne Zufall | beantwortet: ja (E-063); dazu frei kombinierbare Filter (E-064), ohne sie als Profil zu speichern (E-284) |
| F-78 | Übung im Fokus bei **selbstgesteuerten** Modulen (AMRAP, For Time, Runde im EXMOM-Fenster): Fokus freiwillig per Tippen weiterschalten (Vorschlag), ganze Runde ohne Fokus zeigen, oder automatisch nach geschätzter Zeit? | Anzeige im Timer (E-054) | beantwortet: ganze Runde sichtbar, Fokus freiwillig per Tippen (E-055) |

## H – Review und Vergleich mit anderen Apps [E-065]

Grundlage: [Vergleich und Review](referenzen/vergleich-workout-editoren.md).

| Nr. | Frage | Warum wichtig | Status |
|---|---|---|---|
| F-79 | Rx / Scaled je Übung im Editor: optionale leichtere Variante hinterlegen und im Timer umschalten? | Etabliert in CrossFit-Apps; bisher nur beim Generator | beantwortet: ja, leichtere und schwerere Variante, alles individuell einstellbar (E-066) |
| F-80 | Schnelleingabe als Text („AMRAP 20: 15x KB Swing w/ 32kg …“) von Kann auf Soll heben? | Am Handy oft schneller als Drag & Drop | beantwortet: ja (E-067) |
| F-81 | „Nächstes Mal“-Vorschlag nach Bewertung oder Bestergebnis (z. B. +4 kg, +1 Runde), nur als Vorschlag? | Workouts gezielt weiterentwickeln, ohne Generator | beantwortet: ja (E-068), Regeln in E-288 |
| F-82 | Programme/Wochenvorlagen (mehrere Workouts als Woche einplanen) – später oder gar nicht? | Planung über einzelne Tage hinaus | beantwortet: gar nicht [E-284, hebt E-111 auf] |
| **F-83** | **MVP-Schnitt:** Erste Version = Kernkreislauf aus deinem Leitbild (Editor mit Variablen und Gesamtbilanz, Timer mit Fokus, Speichern, Bewerten, Kopieren), alles andere in Ausbaustufen? Soll ich dazu ein eigenes Dokument entwerfen? | Ohne Schnitt wird die erste Version zu groß | beantwortet: ja, MVP-Dokument mit Kernkreislauf, Intervals danach (E-086, [17](grundlagen/17-mvp.md)) |
| F-84 | Grenzen der Arbeitsgewicht-Bereiche: 6 und 10 liegen in zwei Bereichen. Vorschlag 3–5 Schwer, 6–9 Mittel, 10+ Leicht. Passt das? | Eindeutige Zuordnung im Editor (E-070) | beantwortet: vier Bereiche 3–6, 7–12, 13–19, 20+ (E-071), Heavy seit E-126 1–6 |
| F-85 | Woran misst die App die „Bewertung einer Übung“ für die Steigerung: Ist-RPE je Übung gegen Ziel-RPE (Vorschlag: 2 darunter → steigern, 2 darüber → senken), ein eigenes „zu leicht / passt / zu schwer“ je Übung, oder beides? | Steigerungsangebot nach dem Workout (E-070) | beantwortet: je Übung per Regler/Auswahl zu leicht / passt / zu schwer, Details später (E-072) |
| F-86 | Startwerte der drei Arbeitsgewichte: aus Referenzwerten (1RM aus Liftosaur, Nuzzo-Tabelle) vorschlagen lassen oder selbst eintragen? | Aufwand beim Einrichten der Bibliothek | beantwortet: aus dem 1RM; Liftosaur-1RM höchstens einmal, eigene Bibliothek ist Herzstück (E-073) |
| F-87 | Namen der vier Arbeitsgewicht-Bereiche (Vorschlag: Schwer · Mittel · Leicht · Sehr leicht; Alternativen Heavy/Moderate/Light/Volume, nur Wdh-Bereich, Stufe 1–4) | Anzeige in Editor, Auswahl und Timer | beantwortet: Heavy · Moderate · Light · Volume (E-074) |
| F-88 | Rechner für das Estimated 1RM: Nuzzo-Tabelle mit Wdh + RIR wie im ATP (Empfehlung) oder Epley/Brzycki? | Einheitliche Rechenregeln (E-075) | beantwortet: Nuzzo-Tabelle (E-076) |
| F-89 | Nach dem Annehmen eines höheren e1RM: Soll die App die vier Arbeitsgewichte daraus neu vorschlagen (als eigener Schritt), oder bleiben sie unberührt? | Arbeitsgewichte nicht ungewollt ändern | beantwortet: nein, Arbeitsgewichte werden nicht aus dem 1RM berechnet (E-077) |

## I – Code-Leitlinien [E-069, E-078]

Grundlage: [16 Code-Leitlinien](grundlagen/16-code-leitlinien.md).

| Nr. | Frage | Warum wichtig | Status |
|---|---|---|---|
| **F-90** | **Oberfläche: Svelte 5 (Empfehlung: weniger Code, feine Reaktivität für Timer und Live-Bilanz) oder React 19 (größtes Ökosystem, leichter weiterzugeben)?** | Prägt den ganzen Code | beantwortet: Svelte (E-079) |
| F-91 | Bezeichner im Code englisch (`Exercise`, `Module`, `WorkingWeight`) mit Begriffstabelle zur Doku, Kommentare und PRs deutsch, ATP-Kürzel wörtlich – einverstanden? | Lesbarkeit, Konsistenz | beantwortet: ja (E-080) |
| F-92 | Lizenz des öffentlichen Codes (z. B. MIT, oder Repo privat und ohne Lizenz)? Hängt an F-04 und F-27. | Muss vor dem ersten Code feststehen | beantwortet: keine Lizenz, alle Rechte vorbehalten, Repo bleibt öffentlich [E-081] |

## J – Projekt-Review 16.12.2026

| Nr. | Frage | Warum wichtig | Status |
|---|---|---|---|
| **F-93** | **Woher kommt das „Soll“ je Muster?** „Was passt heute?“ (E-063), die Wochenbilanz (11) und der Kalender-Wochenkopf brauchen Ziele, um „offen“ zu berechnen. Die ATP-Wochenziele sind aber vorerst nicht in der App (E-060). Vorschlag: (a) im MVP ohne Soll, stattdessen „zuletzt gemacht vor X Tagen“ und „diese Woche schon X Wdh“ je Muster; (b) später eigene einfache Wochenziele je Muster in der App oder (c) ATP-Import. | Sonst rechnen drei Funktionen mit einem Wert, den es nicht gibt | beantwortet: ATP-Wochenziele von Hand als Soll, dazu „zuletzt vor X Tagen“ und Wochen-Wdh je Muster (E-083) |
| **F-94** | **Ziel-RPE neben Arbeitsgewichten:** Seit E-077 kommt die Last aus dem Arbeitsgewicht, nicht aus dem 1RM. 12 und FA-37 sehen aber noch „Ziel-RPE + Wdh → Last berechnen“ vor. Vorschlag: Die Last kommt immer aus dem Arbeitsgewicht; die Ziel-RPE ist eine Vorgabe bzw. Anzeige (aus Arbeitsgewicht, Wdh und 1RM geschätzt), sie berechnet keine Last. | Zwei Wege zur Last widersprechen sich | beantwortet: je Übung wählbar, Arbeitsgewicht oder Ziel-RPE mit Berechnung aus 1RM und Wdh-Bereich (E-084) |
| **F-95** | **Erfassung nach dem Workout verschlanken:** Geplant sind Ergebnis je Modul, Session-RPE, Ist-RPE je Übung (E-017), zu leicht/passt/zu schwer je Übung (E-072), fünf Bewertungskriterien (E-059), Max-Reps-Ist, Notiz und danach e1RM-Hinweise. Vorschlag: je Übung **ein** Regler (RIR bzw. RPE, beschriftet mit zu leicht/passt/zu schwer im Vergleich zum Ziel), daraus Steigerung und e1RM; von der Bewertung nur Sterne Pflicht, der Rest aufklappbar. Ziel: unter einer Minute. | Leitbild „schnell“ (E-065); doppelte Eingaben vermeiden | beantwortet: ja, ein Regler je Übung, nur Sterne Pflicht (E-085) |
| **F-96** | **Einheit der Wochenziele je Muster:** Der ATP zählt je MC-Gruppe die **Anzahl MetCon-Einheiten**, in denen sie Hauptübung ist; die App rechnet in **Wdh und Sätzen je Muster** (E-013). Vorschlag: je Woche MC-Einheiten und MC-Minuten (Z3+4, Z5) wie im ATP, je Muster **Einheiten** (wie im ATP) und optional ein **Wdh-Ziel**; die ATP-Gruppe Knee zählt als Squat (E-021). | Bestimmt Eingabemaske und „offen“-Berechnung | beantwortet: Einheiten je Muster wie im ATP, optional Wdh-Ziel (E-088) |

## K – Design [F-69]

| Nr. | Frage | Warum wichtig | Status |
|---|---|---|---|
| **F-97** | **Referenzen:** Welche Apps oder Webseiten gefallen dir optisch (Namen oder Screenshots), und welche gar nicht? Gern auch außerhalb von Sport. | Ausgangspunkt für die Stilrichtungen | beantwortet: Liftosaur als Hauptreferenz plus vier Behance-Projekte und ein Dribbble-Shot, ausgewertet in 18 (E-089) |
| **F-98** | **Stimmung / Stilrichtung:** A Kraftvoll (breite Titel, Akzent als volle Fläche, schmale riesige Zeit), B Ruhig (Werkzeug, Akzent sparsam, feine Linien) oder C Farbflächen (Lavendel-Grund, farbige Module, Timer auf Akzent-Fläche)? Mischen ist möglich. Entwürfe (Heute, Editor, Timer, Heute dunkel) im Design-Canvas, beschrieben in [18](grundlagen/18-design-grundlagen.md#stilrichtung-e-093). | Prägt Farben, Schrift, Formen | beantwortet: A als Grundlage, Editor wie B, Timer hell wie C, dunkel wie A (E-093) |
| **F-99** | **Hell/Dunkel:** Beim Planen hell oder dunkel nach Systemeinstellung, im Training immer dunkel (Vorschlag)? | Themes, Kontraste | beantwortet: helles und dunkles Design (E-089); Timer folgt dem gewählten Design (E-093) |
| **F-100** | **Farben:** Lieblings- oder Akzentfarbe? Farben, die gar nicht gehen? | Akzent und Signalfarben | beantwortet: Blau-Violett (E-090) |
| **F-101** | **Navigation:** Passen die vier Bereiche Heute · Workouts · Übungen · Kalender (plus Einstellungen)? | Aufbau der App | beantwortet: vier Bereiche plus erhöhter Mittelknopf wie bei Liftosaur (E-090), heißt „Start“ (E-096) |
| **F-102** | **Schrift:** Systemschrift (schnell, unauffällig) oder eine eigene Schrift mit Charakter? | Eigenständigkeit vs. Ladezeit | beantwortet: eigene Schrift mit Charakter, selbst ausgeliefert (E-089); Wahl in F-103 |
| **F-103** | **Schriftwahl:** Archivo (Empfehlung: Breiten-Achse für breite Titel und schmale hohe Timer-Ziffern), Sora oder Space Grotesk? Vergleich in [18](grundlagen/18-design-grundlagen.md#schrift-archivo-e-090) und im Design-Canvas. | Schrift aller Bildschirme | beantwortet: Archivo (E-090) |
| **F-104** | **Übungsbilder:** Gekaufte Bilder (Gymvisual, wie Liftosaur) oder eine eigene Figur als SVG im Spotify-HIIT-Stil, deren Posen je Übung als Daten im Steckbrief liegen (Vorschlag)? Vergleich in 18. | Steckbrief, Bibliothek, Fokus-Karte, Kosten, Lizenz | beantwortet: Standard ohne Bild, optional eigene Figur oder eigenes Bild (E-091, E-092) |
| **F-105** | **Hintergrund der Figur:** A bunt (Mint + Gelb wie Spotify HIIT), B Ton in Ton Blau-Violett (Vorschlag) oder C ruhig ohne Kreis? Dunkel für alle: Dunkelblau. Varianten im Design-Canvas. | Aussehen aller Übungsbilder | entfällt: keine Übungsbilder [E-259] |
| **F-106** | **Aussehen der Figur:** 1 neutral ohne Haare und Gesicht (Vorschlag), 2 mit Haaren, 3 mit Haaren und einstellbarem Hautton? | Aussehen aller Übungsbilder | entfällt: keine Übungsbilder [E-259] |
| **F-107** | **Zeitpunkt:** Da Bilder optional sind (E-092): Figur und eigenes Bild in Stufe 2, das MVP bleibt ohne Bilder (Vorschlag)? | MVP-Umfang [17](grundlagen/17-mvp.md) | beantwortet: Stufe 2 [E-112], seit E-259 gar keine Bilder |
| **F-108** | **Kalender:** Welche Ansicht(en)? 1 Wochenliste, 2 Muster-Raster, 3 Monat, 4 Planen (Vorschlag: 2 als Standard, 3 per Umschalter, Planen als Modus darin). Entwürfe im Design-Canvas, beschrieben in [18](grundlagen/18-design-grundlagen.md#stilrichtung-e-093). | Kalender, Wochenziele, „Was passt heute?“ | beantwortet: alle drei (Woche mit Muster-Raster als Standard, Monat, Planen), jede als Standard setzbar; Monat → Woche per Antippen, Woche → Planen (E-095) |
| **F-109** | **Navigation mit Bibliothek:** Workouts und Übungen werden ein Tab „Bibliothek“ mit Umschalter (Vorschlag). Was kommt auf den frei gewordenen Platz der Leiste: Profil (Einrichtung und Einstellungen, Vorschlag), Verlauf, oder bleiben es zwei Tabs? | Navigation, Seitenarten [18](grundlagen/18-design-grundlagen.md) | beantwortet: Bibliothek mit Umschalter Workouts \| Übungen und Profil-Tab für Einrichtung und Einstellungen (E-098) |

## L – Rückmeldungen 17.12.2026

| Nr. | Frage | Bezug | Status |
|---|---|---|---|
| **F-110** | **Bereiche ohne Arbeitsgewichte:** Gelten für Übungen ohne Arbeitsgewichte dieselben Grenzen (3–6 / 7–12 / 13–19 / 20+ Wdh) oder eigene, z. B. Volume erst ab 25? Vorschlag: dieselben Grenzen als Standard, je Übung verschiebbar. | [11](grundlagen/11-belastung-und-kalender.md#wdh-je-muster-sätze-je-bereich-e-125-e-322), E-125 | beantwortet: dieselben Grenzen, je Übung verschiebbar; Heavy jetzt 1–6 (E-126) |

## M – Spezifikation 17.12.2026

| Nr. | Frage | Bezug | Status |
|---|---|---|---|
| **F-111** | **Verlauf ansehen:** Wo sieht man gespeicherte Ergebnisse, Bewertung und Notiz wieder? Vorschlag: Tipp auf ein gemachtes Workout (Heute, Kalender) öffnet den Eintrag; im Steckbrief einer Übung „Verlauf“ mit Gewicht und Ist-RPE je Mal. | [verlauf.md](spezifikation/verlauf.md), [bibliothek.md](spezifikation/bibliothek.md) | beantwortet: Ergebnis-Seite, Verlauf im Workout und im Kalender (E-180), Verlauf je Übung im Steckbrief (E-181) |
| F-112 | **Geplantes Workout für einen Tag anpassen:** Heute geht nur Umplanen. E-061 sieht vor: Kopie anpassen, danach Rückfrage, ob die Vorlage mitgeändert wird. Ins MVP? | [start.md](spezifikation/start.md), E-061 | beantwortet: ja, gebaut mit E-183 |

## N – „Nächstes Mal“ weiterentwickeln 28.12.2026

Tobi: „Ich finde die Funktion klasse, wenn Workouts mitwachsen oder sich verkleinern können“, mit der Bitte um Kritik, Verbesserungen und Erweiterungen. Geprüft mit allen Testworkouts und jeder RPE (E-288, B-277). Alles hier sind Vorschläge von Claude; Tobi hat am selben Tag alle bis auf F-118 angenommen (E-293).

| Nr. | Frage | Bezug | Status |
|---|---|---|---|
| F-113 | **Schritt passend zur RPE:** Heute ist der Schritt gleich groß, egal ob es eine oder drei Stufen zu leicht war. Vorschlag: rund 4 % Gewicht je RPE-Stufe Abstand (Helms u. a. 2018), mindestens das nächste vorhandene; Wdh ein Zehntel, ab drei Stufen ein Fünftel. Front Squat 5 × 75 kg, Ziel 8, gefühlt 5: 82,5 statt 77,5 kg. Winzige Schritte (Sled 60 → 61,25 kg) fallen weg. Bei Metern und Sekunden steht die kleinere Änderung links. Weniger schlägt die App erst ab RPE 8 vor: Heute senkt sie Bench Press schon bei RPE 6, wenn das Ziel aus dem 1RM 5 ist. Ändert E-072 („das nächste vorhandene Gewicht“). | [danach.md](spezifikation/danach.md#nächstes-mal-e-288), E-072, E-288 | beantwortet: ja, gebaut mit E-294; beim Gewicht prüft zusätzlich die Nuzzo-Tabelle |
| F-114 | **Entwicklung eines Workouts:** Im Verlauf eines Workouts steht, wann was gewachsen ist („28. Dez: KB Swing 10 → 11 Wdh, 4 → 5 Runden“), mit „Auf diesen Stand zurück“. Direkt nach dem Speichern sagt ein Bescheid, was geändert wurde, auch in künftigen Plänen, mit „Rückgängig“. Heute ändert sich das Workout ohne Spur, und „Bestes“ beginnt neu. | [verlauf.md](spezifikation/verlauf.md), E-180, E-288 | beantwortet: ja, gebaut mit E-297 |
| F-115 | **Heute leichter oder schwerer:** Im Briefing ein Tipp für das ganze Workout, nur für diesen Tag: weniger Wdh, eine Runde weniger oder das nächste leichtere Gewicht, mit der neuen Dauer. Das Original bleibt. War man bei einem Workout mehrere Wochen nicht dran, schlägt die App „leichter“ selbst vor (nach langer Pause empfehlen NSCA und CSCCa in der ersten Woche deutlich weniger Umfang). | [start.md](spezifikation/start.md), E-183, E-214, E-286 | beantwortet: ja, gebaut mit E-298; der Hinweis zählt jedes Workout, nicht nur dieses |
| F-116 | **Zweimal bestätigt:** Eine RPE ist eine Momentaufnahme. War es schon beim letzten Mal zu leicht oder zu schwer, steht das am Vorschlag („zum 2. Mal zu leicht“). | [danach.md](spezifikation/danach.md#nächstes-mal-e-288) | beantwortet: ja, gebaut mit E-295 |
| F-117 | **Was noch nicht mitwächst:** Schemas (21-15-9 → 24-18-12), Tempo statt Strecke bei Run, Row und SkiErg (4:30 → 4:25 je km; heute werden aus 1000 m 1.100 m, das passt nicht zu Hyrox und Benchmarks). | [danach.md](spezifikation/danach.md#offen) | beantwortet: ja, gebaut mit E-296 |
| F-118 | **Feste Workouts mitwachsen lassen:** Cindy und Murph behalten ihre Wdh. Wer mehr will, könnte beim Vorschlag eine eigene Kopie anlegen. | E-288, E-273 | beantwortet: nein, eine Kopie geht schon (E-293) |
