# 07 – Anforderungen

_Status: Entwurf v0.4, Umfang laut E-009 und E-053. Priorisierung nach MoSCoW (**M**uss, **S**oll, **K**ann, **N**icht jetzt) beschreibt die langfristige Wichtigkeit; **welche Anforderungen ins MVP kommen, legt [17](17-mvp.md) fest** [E-086]. Alle Prioritäten sind [Annahme], bis Tobi sie bestätigt._

## Funktionale Anforderungen

### Generator

_Zurückgestellt (E-053), spätere Erweiterung. FA-05 (Dauer-Schätzung) und das Ersetzen aus FA-04 gehen im Editor auf (FA-95, FA-96)._

| ID | Anforderung | Prio |
|---|---|---|
| FA-01 | WOD aus Präferenzen erzeugen (Dauer, Format/Stimulus, Equipment, Ausschlüsse) | M |
| FA-02 | WOD aus ATP-Tagesvorgabe erzeugen | M |
| FA-03 | Begründung „Warum dieses WOD“ inkl. Stimulus und Pacing-Hinweis | M |
| FA-04 | Einzelne Elemente sperren, ersetzen, neu würfeln | M |
| FA-05 | Geschätzte Dauer anzeigen und beim Anpassen aktualisieren | M |
| FA-06 | Scaling-Varianten pro Übung (Rx / Scaled / Foundations / persönlich) | M |
| FA-07 | Lasten aus persönlichen 1RMs berechnen (% 1RM) | S |
| FA-08 | Ausgewogenheit über Woche/Block berücksichtigen (Historie) | S |
| FA-09 | Warm-up und Cool-down zum MC vorschlagen (Kraft wird nicht generiert, E-009) | K [F-09] |
| FA-10 | Lernen aus Ergebnissen/RPE (Dauer- und Lastschätzung anpassen) | K |
| FA-11 | Freitext-Eingabe von Wünschen (KI) | K |
| FA-12 | Partner-/Team-WODs | K |

### Workout-Editor und Workout-Bibliothek [E-053]

Konzept: [15](15-workout-editor-und-bibliothek.md).

| ID | Anforderung | Prio |
|---|---|---|
| FA-93 | Workout aus **Modulen** bauen: Modul = Rolle (Warm-up, Buy-in, Hauptteil, Buy-out, Cool-down, Pause) + eigener Timer aus dem Katalog + Übungen mit Dosierung; Module verschieben, duplizieren, löschen | M |
| FA-94 | **Runden je Modul** mit optionaler Pause zwischen den Runden; mehrere Module mit eigenem Titel untereinander, von oben nach unten abgespielt; Ergebnis je Modul und Runde; nur eine Verschachtelungsebene (keine Gruppe um Module) | M [E-062] |
| FA-95 | Übungen nach Muster aus **Meine Übungen** wählen (ganze Bibliothek per Umschalter); Ersetzen nach gleichem Muster, am Ort machbar; Mehrfachfilter nach Mustern (z. B. Hinge + Push), Filter bleibt stehen | M [E-058] |
| FA-96 | **Live-Bilanz** im Editor: Wdh/Sätze je Muster, Dauer und Brutto-Zeit, geschätzter Session-Load, Ausstattungs-Check je Ort, Lastrundung, Hinweise aus Trainingsregeln (nie blockierend), Abgleich mit dem Belastungsprotokoll der Woche (ATP-Wochenziele vorerst nicht) | M [E-060] |
| FA-97 | **Workout-Bibliothek:** Vorlagen mit Name, Beschreibung, Tags, Status (Entwurf/bereit/Archiv), Favorit; berechnetes Profil (Dauer, Muster, Equipment, machbare Orte); Suche, Filter, Sortierung | M |
| FA-98 | Verlauf je Vorlage: Durchführungen, Ergebnisse, Bestergebnis, Bewertungen, Notizen | M |
| FA-99 | Vorlage an einem Tag **planen** (App-Kalender + Intervals.icu) oder **sofort starten**; geplantes Workout ist eine Kopie, Änderungen nur auf Wunsch zurück in die Vorlage | M [E-061] |
| FA-100 | **Bewertung je Durchführung** (Schnellbewertung nach dem Workout: Sterne Pflicht, weitere Kriterien aufklappbar) und Zusammenfassung an der Vorlage; Kriterien später anpassbar | M [E-059, E-085] |
| FA-101 | Beschreibungen auf drei Ebenen: Vorlage (Ziel, Pacing, Scaling), Modul, Durchführung (Notiz); dazu Hinweise je Übung (E-049) | M |
| FA-102 | Modul-Bibliothek: einzelne Module speichern und in andere Workouts einfügen (als Kopie) | S |
| FA-103 | Vorlagen duplizieren und als Variante kennzeichnen | S |
| FA-104 | Startbestand: Tobis Beispiel-Workouts, KB-Komplexe, Benchmarks, Heroes als Vorlagen | S |
| FA-105 | „Was passt heute?“: gespeicherte Workouts nach Ort, Zeit, offenen Mustern und Bewertung sortieren, nicht machbare ausgrauen (kein Zufall, nichts Neues) | S [E-063] |
| FA-106 | **Schnelleingabe als Text** in Tobis Schreibweise („AMRAP 20: 15x KB Swing w/ 32kg …“) einfügen oder tippen, App baut Module und Übungen mit Vorschau zur Korrektur; Export als Text | S [E-067] |
| FA-107 | **Übung im Fokus** bei zeitgesteuerten Modulen: aktuelle Übung wechselt automatisch mit dem Intervall, Fokus-Karte mit allen vorhandenen Variablen (Dosierung/Ziel, Last und Gerät, Ziel-RPE, Seite, Hinweise, Stand); in der Pause Vorschau der nächsten Übung; Zuordnung Intervall → Übung reihum/blockweise/eigene Reihenfolge | M [E-054] |
| FA-108 | Dosierung als **Wiederholungsbereich** (z. B. 8–12 Wdh) zusätzlich zu festen Werten (E-049) | S [E-054] |
| FA-109 | In selbstgesteuerten Modulen (AMRAP, For Time, EXMOM-Runde) Fokus per Tippen/Taste freiwillig zur nächsten Übung weiterschalten bzw. jede Übung direkt antippen; ganze Runde bleibt sichtbar, lange Listen scrollen; nach einer selbst gewählten Zeit-Übung geht es von selbst weiter (nächste Übung bzw. Runde) | M [E-055, E-127] |
| FA-110 | Editor als **Baum von oben nach unten**: Module (Kopf mit Rolle, Timer, Runden/Zeit/Cap in einer Zeile, einklappbar) und darunter verschachtelt die Übungen; Felder je nach Timer-Art | M [E-056] |
| FA-111 | **Bibliothek neben dem Workout** mit Filtern (Muster, Meine Übungen, Favoriten, Equipment am Ort, unilateral, Suche); Übungen per **Drag & Drop** (PC) oder **Antippen/Auswahl** (Handy) ins aktive Modul; Übungen und Module am Griff umsortieren, auch zwischen Modulen | M [E-056] |
| FA-112 | Module aus der Modul-Bibliothek und Vorlagen aus der Workout-Bibliothek als Startpunkt hineinziehen | S [E-056] |
| FA-113 | Vorbelegung neu eingefügter Übungen (Standard-Dosierung aus dem Steckbrief oder letzte Werte; Last auf Ausstattung gerundet) | S [E-056] |
| FA-114 | Rückgängig/Wiederholen; automatisches Speichern als Entwurf; Speichern als Vorlage | M [E-056] |
| FA-115 | Speichern auch unvollständig (Entwurf); vor dem Start Vollständigkeits-Check mit Sprung zu fehlenden Werten | M [E-056] |
| FA-116 | Editor auf **Handy und PC gleichwertig**: alle Funktionen auf beiden Geräten, Anordnung und Bedienung passen sich an | M [E-057] |
| FA-117 | **Meine Übungen zusammenstellen:** Vorschläge aus der großen Bibliothek, die mit der eingetragenen Ausstattung machbar sind; bei neuem Equipment neu mögliche Übungen zeigen | S [E-058] |
| FA-118 | **Filter frei kombinieren und als Filterprofile speichern** (Name; Muster, Ort/Equipment, Dauer/Zeitfenster, Timer-Art, Bewertung, Tags …); wirken auf Übungen und gespeicherte Workouts, jedes Feld dort, wo es Sinn ergibt; verwalten (umbenennen, duplizieren, löschen, Standard wählen) | M [E-064] |
| FA-119 | Neues Workout aus einem Filterprofil starten: Bibliothek vorgefiltert, Profilwerte als Zielwerte in der Live-Bilanz | S [E-064] |
| FA-120 | **Wertungsart je Modul** mit Standard nach Timer (AMRAP Runden+Wdh, For Time Zeit/Wdh beim Cap, EMOM geschafft je Runde, Intervalle Wdh je Intervall, Last, keine Wertung); Ergebnis, Bestergebnis und Verlauf je Modul | M [Annahme, Vergleich] |
| FA-121 | **Varianten Scaled / Rx / Rx+ je Übung** (leichter und schwerer): Last, Wdh/Zeit, Höhe/Distanz, Ersatzübung, Hinweis – alles individuell einstellbar; Standards im Steckbrief, je Workout änderbar, im Timer umschaltbar; Stufe je Übung im Ergebnis, Bestergebnisse je Stufe | M [E-066] |
| FA-122 | **„Nächstes Mal“-Vorschlag** nach Bewertung oder Bestergebnis (z. B. +4 kg, +1 Runde); nur Vorschlag, Tobi entscheidet; Details folgen | S [E-068] |
| FA-123 | **Programme/Wochenvorlagen:** mehrere gespeicherte Workouts als Woche zusammenfassen und gemeinsam einplanen | K [F-82] |
| FA-124 | **Vier Arbeitsgewichte je Übung mit Gewicht** (Heavy 1–6, Moderate 7–12, Light 13–19, Volume 20+ Wdh), mit Verlauf; im Editor automatisch passend zur Wdh-Zahl gewählt, direkt auswählbar, je Workout überschreibbar; Startwerte aus dem 1RM vorschlagen | M [E-070, E-071, E-073, E-074] |
| FA-125 | **Steigern nach dem Workout:** je Übung ein Regler (Ist-RPE, beschriftet „zu leicht / passt / zu schwer“ im Vergleich zur Ziel-RPE, E-085); bei „zu leicht“ Steigerung, bei „zu schwer“ Senkung anbieten; Schritt +2,5 kg (Rundung der Übung) bei Scheiben bzw. nächsthöheres vorhandenes Gewicht bei festen Gewichten; optional Doppelprogression; Details später | M [E-070, E-072] |
| FA-126 | Jedes Arbeitsgewicht je Bereich und Übung in der Bibliothek **direkt einstellbar**; **1RM je Übung selbst eingeben** | M [E-075] |
| FA-127 | **e1RM-Prüfung nach jedem Workout:** je benutzter Übung einmal aus Sätzen in Heavy/Moderate (1–12 Wdh, bei 1–2 Wdh mit Ist-RPE, E-126) das Estimated 1RM mit der Nuzzo-Tabelle (Wdh + RIR) berechnen; ist es höher, Hinweis mit „annehmen / ablehnen“; nur nach oben; Herkunft „aus Workout gelernt“; Arbeitsgewichte bleiben unberührt; Übungen mit „1RM nicht sinnvoll“ ausgenommen | M [E-075, E-076, E-077] |
| FA-128 | **ATP-Wochenziele von Hand** je Woche eingeben: Planname/Mikrozyklus (optional), MC-Einheiten, MC-Minuten, Einheiten je Muster wie im ATP, optional Wdh-Ziel je Muster (E-088); „Vorwoche kopieren“; Soll für Gesamtbilanz, Wochenbilanz, Kalender und „Was passt heute?“ | M [E-083] |
| FA-129 | Je Muster „zuletzt gemacht vor X Tagen“ und Wdh dieser Woche anzeigen (Editor, Bibliothek, Wochenbilanz) | M [E-083] |
| FA-130 | **Lastmodus je Übung im Workout:** Arbeitsgewicht des passenden Bereichs (Standard) oder Ziel-RPE → Gewicht aus 1RM, Wdh-Bereich und Ziel-RPE (Nuzzo), nur wenn ein 1RM vorhanden ist; auf Ausstattung runden; Arbeitsgewichte bleiben unverändert | M [E-084] |

### Plan (ATP)

_Die Erzeugung aus Wochenzielen ruht (E-053). Wochenziele kommen von Hand in die App (E-083, FA-128) statt per Import; FA-20, FA-24 und FA-29 ruhen damit, FA-25 gilt für die von Hand eingegebenen Ziele. MVP-Umfang: [17](17-mvp.md)._
| ID | Anforderung | Prio |
|---|---|---|
| FA-20 | ATP importieren (Format abhängig von F-05) | M |
| FA-21 | Heutige Planvorgabe anzeigen | M |
| FA-22 | ATP in der App anlegen/bearbeiten | S [F-08] |
| FA-23 | Wochenübersicht mit geplanten und absolvierten Einheiten | S |
| FA-24 | Wochenziele aus dem ATP lesen (Format siehe F-30): Mikrozyklus-Typ, MetCon-Minuten je Zone, Format, MC-Gruppen, Kraftvorgaben | M |
| FA-25 | „Verplant \| offen“ je Wochenziel anzeigen (wie im ATP) und die nächste Einheit gezielt auf offene Ziele ausrichten | M |
| FA-26 | Sportartübergreifende Belastung berücksichtigen (Laufumfang, R-Kontakte, Ruck → Achillessehne; Hinge vor Kreuzheben/Ruck) | S |
| FA-27 | Lasten aus %1RM und RPE nach den ATP-Rechenregeln (Nuzzo-Tabelle, RIR = 10 − RPE) | S |
| FA-28 | MC-Workout als geplanten Eintrag im Intervals.icu-Kalender anlegen und aktualisieren (Titel, Kurzbeschreibung, Dauer, Zone) | M [E-009] |
| FA-29 | Wochenplanung der MC-Workouts: alle MC-Einheiten einer Woche aus den ATP-Wochenvariablen erzeugen und Tagen zuordnen | S [F-34] |
| FA-60 | Nach dem Workout notwendige Variablen an Intervals.icu zurückschreiben (Brutto-Dauer, Session-RPE, Session-Load, Ergebnis, Rx/Scaled, Notiz) | M [E-011] |
| FA-61 | Export nach Liftosaur | N (E-009) |

### Bibliothek und Profil
| ID | Anforderung | Prio |
|---|---|---|
| FA-30 | Umfassende Bewegungsbibliothek mit Attributen nach [12](12-bewegungsbibliothek.md) (MC-Muster nach [13](13-bewegungsmuster.md), CT-Regionen, Sprungkontakte, Messart, Equipment, Standards, Scaling, Zeit je Wdh) | M [E-018] |
| FA-87 | Übungs-Steckbrief nach [12](12-bewegungsbibliothek.md#übungs-steckbrief-e-047): Haupt-/Nebenmuster mit Faktor (keine Muskeln, E-048), Standard-Rundung, wählbares Equipment je Ort, Referenzwerte, Dosierungs-Standards; jedes Feld anpassbar, zurücksetzbar, Varianten erben von der Basisübung; Claude befüllt, Tobi prüft | M [E-047, E-048] |
| FA-88 | Dauerhafter Hinweis je Übung (Steckbrief), im Workout klein angezeigt; zusätzlich Notiz je Übung nur für ein Workout | M [E-049] |
| FA-89 | Dosierung je Übung im Workout wählbar: Wdh, Sekunden (auch je Seite), Kalorien/Meter oder Max Reps; bei Max Reps Soll schätzen, Ist nach dem Workout eintragen | M [E-049] |
| FA-90 | Klangschema: eigener, unterscheidbarer Klang je Ereignis (Start/Ende Workout, Start/Ende Runde, letzte Runde, Warnung, Seitenwechsel, Einschub, Übergang, Time Cap); Klangpakete; je Ereignis Klang, Lautstärke, an/aus, Vorhören; nie zwei Klänge gleichzeitig | M [E-051] |
| FA-91 | Aus Tobis Tabata Timer: eigene Klänge importieren; Hinweis und Workout-Notiz optional vorlesen; sichtbare Tasten im Timer wählbar; Zeitformat (nur Sekunden oder h:m:s) | M [E-052] |
| FA-92 | Optional: Takt je Wdh (Metronom aus „Zeit je Wdh“); Bild/GIF der Übung in der Trainingsansicht; App-Verknüpfungen auf dem Startbildschirm (z. B. „Heutiges MC starten“) | S [E-052] |
| FA-31 | Eigene Übungen ergänzen | S |
| FA-32 | Trainingsorte mit eigener Ausstattung (z. B. Studio, zu Hause, Reise); Geräte mit Last-Setup (Scheiben, feste Gewichte mit Anzahl, Block, Bänder) und MetCon-Geräte (Ergometer, Box, Rig …) nach [14](14-ausstattung.md) | M [E-035] |
| FA-70 | Jede Übung je Trainingsort mit einem Gerät verbinden; Bibliothek und Editor filtern nach vorhandener Ausstattung und rundet Lasten auf vorhandene Gewichte (Ziel-RPE danach neu anzeigen) | M [E-035] |
| FA-71 | Ausstattung (Gyms, Equipment) aus Liftosaur übernehmen, falls die Schnittstelle das hergibt | K [F-64] |
| FA-33 | Athletenprofil: Körpergewicht, Skill-Level, Beschwerden/Ausschlüsse | M |
| FA-72 | Buy-in und Buy-out als eigene Segmente vor und nach dem Hauptteil (z. B. Tabata-Buy-in → AMRAP → Buy-out For Time); AMRAP-Zeit nur für die Runden; Gesamtzeit läuft mit | M [E-040] |
| FA-76 | Einschub „alle X Minuten“ (X einstellbar): feste Übung mit festen Wdh, Hauptuhr läuft weiter, Vorwarnung, Rückkehr an die unterbrochene Stelle, Wdh zählen ins Protokoll | M [E-042] |
| FA-73 | Gesamte Workout-Dauer und Formatzeit (z. B. AMRAP-Zeit) im App-Kalender anzeigen und an Intervals.icu schreiben; nach dem Workout Runden + Wdh bzw. Zeit und Notizen eintragen | M [E-040] |
| FA-66 | Unilateral/bilateral-Regler je Übung; Seitenlogik im Timer (nacheinander, abwechselnd, eine Seite, Wechsel je Runde; Wdh oder Zeit je Seite; Seitenansage) | M [E-028] |
| FA-64 | Nebenmuster-Faktor je Übung einstellbar, Standardwert 0,5 in den Einstellungen | M [E-025] |
| FA-65 | Synchronisation zwischen den Geräten über ein privates GitHub-Daten-Repo (Kalender, Bibliothek, Referenzwerte, Protokoll), offline zuerst | M [E-029] |
| FA-67 | Web-App über GitHub Pages bereitstellen | M [E-029] |
| FA-68 | Eine Web-App für Handy und PC: am Android-Handy installierbar (PWA, Startbildschirm, Vollbild), am PC im Browser; Layout passt sich dem Gerät an | M [E-030] |
| FA-62 | MC-Muster Carry, Core, Gait, Hinge, Pull (H/V), Push (H/V), Lunge, Squat, Jump; Regler „vereinheitlicht / individuell“ für Push und Pull in Auswertung und Steuerung; Zuordnung ATP-Gruppen → MC-Muster | M [E-021] |
| FA-63 | Gemeinsame Kennzahl „Bodenkontakte“ (Jump + Gait) für Achillessehne/Wade | S [E-021] |
| FA-36 | Mehrere Referenzwerte je Übung eintragen (1RM, Rep-Maxes, Max-Wdh, Haltezeiten, Pace …) mit Typ, Datum, Quelle; bei der Ziel-RPE alle vorhandenen Werte als Richtwerte anzeigen | M [E-018, E-022] |
| FA-37 | Ziel-RPE je Übung: aus Referenzwert, Last und Wdh berechnen (Anzeige) oder vorgeben und die Last daraus berechnen (siehe FA-130) | M [E-017, E-084] |
| FA-38 | Ist-RPE je Übung nach dem Workout erfassen, als **ein Regler** zusammen mit „zu leicht / passt / zu schwer“ (FA-125); Soll/Ist-Vergleich im Protokoll | M [E-017, E-085] |
| FA-39 | Referenzwerte aus Workouts lernen; 1RM aus Liftosaur **höchstens einmal** zum Start importieren; Übungsnamen an Liftosaur ausrichten (inkl. eigener Übungen); danach pflegt die App ihre Bibliothek selbst | M [E-022, E-023, E-073] |
| FA-34 | Benchmark-WODs als Vorlagen und Tests (deckt sich mit FA-104) | S [F-14] |
| FA-35 | Kurze Bewegungsbeschreibung/Standard; Videolink je Übung; fehlertolerante Suche in der Bibliothek | S [E-041] |
| FA-74 | Übungen oder Muster **befristet** ausschließen (z. B. „keine Overhead-Übungen bis 31.12.“), danach automatisch wieder frei | S [E-041] |
| FA-86 | Alle Timer-Variablen einstellbar (Vorlauf, Signale, Ansagen, Übergänge, Takt, Zählrichtung, Farben, Lautstärke …): Standards in den Einstellungen, Anpassung je Workout; gut ins Design integriert, ohne die Trainingsansicht zu überladen | M [E-045] |
| FA-75 | Timer-Einstellungen als Vorlage speichern und als Link teilen | K [E-041] |

### Begleitung
| ID | Anforderung | Prio |
|---|---|---|
| FA-40 | Alle CrossFit-Timer laut Timer-Katalog (For Time/RFT/Chipper, AMRAP, EMOM/EXMOM, EXOY, Tabata, Intervalle, Death By, Ladder, Pause, eigene Sequenz), jeweils mit Time Cap, umschaltbarer Zählrichtung und Presets | M [E-012] |
| FA-41 | Anzeige von aktueller/nächster Übung mit Variablen, Runde, Zeit | M |
| FA-42 | Vorlauf-Countdown, Audio-Signale, Wake Lock (Bildschirm bleibt im Training an, Handy und PC); 3-2-1-Piep vor jedem zeitgesteuerten Runden-/Intervallstart | M [E-033, E-050] |
| FA-43 | Runden freiwillig per Tippen (Handy) bzw. Klick/Taste (PC) hochzählen, inkl. Splits und Rückgängig | M [E-043] |
| FA-77 | Timer pausieren und fortsetzen; jederzeit Übersicht über alle Übungen und die Reihenfolge; Workout regulär oder vorzeitig beenden (Finish) | M [E-043] |
| FA-78 | Nach dem Finish Runden + Wdh bzw. Zeit immer nachtragen oder korrigieren können (vorausgefüllt aus den Tipps) | M [E-043] |
| FA-44 | Kombinierte Abschnitte (Kraft + Metcon in einer Session) | S |
| FA-45 | Sprachansagen (siehe FA-82) | S [E-044] |
| FA-79 | Briefing vor dem Start: ganzes Workout, Stimulus, Pacing-Tipp, geschätzte Dauer, Equipment und Gewichte zum Bereitlegen | M [E-044, E-045] |
| FA-80 | Pacer: Soll-Rundenzeit aus der Dauer-Schätzung bzw. dem Bestergebnis, Anzeige vor/hinter Plan, hochgerechnete AMRAP-Runden | S [E-044, E-045] |
| FA-81 | Splits-Auswertung nach dem Workout (Zeit je Runde, schnellste/langsamste Runde, Abfall, Soll/Ist) | S [E-044, E-045] |
| FA-82 | Ansagen: nächste Übung mit Wdh und Last; Halbzeit, noch 5 min, letzte Minute, letzte Runde | S [E-044, E-045] |
| FA-83 | Übergänge: Tabata-Pause nach letzter Runde wahlweise streichen; Übergangs-Countdown zwischen Teilen einstellbar | S [E-044, E-045] |
| FA-84 | Automatisch speichern, auch Zwischenstände während des Workouts; nichts geht durch Zurück oder App-Wechsel verloren | M [E-044, E-045] |
| FA-85 | Später: Takt-Signal alle X s; Handy als Fernbedienung für den PC-Bildschirm; Notiz mitten im Workout | K [E-044, E-045] |
| FA-46 | Selbst gebaute Workouts abspielen (seit E-053 der Normalfall, siehe FA-93 ff.) | M |
| FA-47 | Layout für großen Bildschirm (Desktop/Laptop, Querformat, aus 3–5 m lesbar, Tastaturbedienung) | M [E-016] |
| FA-48 | ~~Pulsgurt per Bluetooth~~ – entfällt (E-026) | – |
| FA-49 | Infos zum Workout (Übungen, Wdh, Lasten, Ergebnis, Session-RPE/-Load, Ist-RPE je Übung, Muster-Zahlen, Notiz) an die per Uhr/anderer App aufgezeichnete Intervals.icu-Aktivität anhängen; passende Aktivität vorschlagen | M [E-026] |
| FA-69 | Gibt es keine Aufzeichnung, das Workout als eigene Intervals.icu-Aktivität anlegen (ohne Puls, mit allen Infos); taucht später eine Uhr-Aktivität auf, Infos dorthin verschieben und eigene nach Rückfrage löschen | M [E-032, E-034] |

### Ergebnisse und Auswertung
| ID | Anforderung | Prio |
|---|---|---|
| FA-50 | Ergebnis speichern (Zeit, Runden+Reps, Last, Rx/Scaled, RPE, Notiz) | M |
| FA-54 | Eigener MC-Kalender (Tag/Woche/Monat) mit Status geplant/durchgeführt/ausgelassen/verschoben und ATP-Wochenkopf | M [E-010] |
| FA-55 | Belastungsprotokoll je Workout automatisch aus Soll und Ist; Kernkennzahlen Wdh und Sätze je Muster, Session-Load (RPE × min), Brutto-Zeit (E-013); zusätzlich je CT-Region inkl. Sprungkontakten (keine Muskelgruppen, E-048); Tonnage nur Anzeige | M [E-010, E-013] |
| FA-56 | Belastungsüberblick: Wochenbilanz Soll/verplant/durchgeführt/offen, Verläufe, Heatmap Muster/CT-Regionen | M [E-010, E-048] |
| FA-57 | Belastungsprotokoll beim Bauen und Auswählen anzeigen (gemacht/offen je Muster); automatische Steuerung durch den Generator zurückgestellt (siehe [11](11-belastung-und-kalender.md)) | M [E-010, E-053] |
| FA-58 | Kontext-Einträge anderer Sportarten (Intervals.icu/Liftosaur) im Kalender anzeigen | S [F-40] |
| FA-51 | Verlauf und Statistik (Zonen, Formate, Volumen) – siehe FA-56 | S |
| FA-52 | Fortschritt bei Benchmarks und 1RMs | S |
| FA-53 | Export (z. B. CSV/JSON) | S |

## Nicht-funktionale Anforderungen

| ID | Anforderung | Prio |
|---|---|---|
| NFA-01 | **Offline:** Editor, Bibliothek und Timer funktionieren ohne Internet | M [F-21] |
| NFA-02 | **Timer-Genauigkeit:** Abweichung < 0,1 s über 60 min; läuft bei Bildschirmsperre/Hintergrund korrekt weiter (im Browser: Zeit aus Zeitstempeln berechnen, nicht aus gezählten Ticks; Bildschirm per Wake Lock anlassen) | M [E-030] |
| NFA-03 | **Lesbarkeit:** Kernwerte aus 3 m lesbar; hoher Kontrast; dunkles Design | M |
| NFA-04 | **Bedienbarkeit im Training:** Tipp-Ziele ≥ 1/4 Bildschirm für Hauptaktionen | M |
| NFA-05 | **Geschwindigkeit:** Live-Bilanz im Editor aktualisiert sich ohne spürbare Verzögerung; Bibliothek filtert sofort | M [E-053] |
| NFA-06 | **Datenschutz:** Daten primär lokal; Gesundheitsdaten (Beschwerden, Gewicht) nur mit Zustimmung und DSGVO-konform, falls Cloud | M |
| NFA-07 | **Nachvollziehbarkeit:** Berechnungen (Muster-Zahlen, Dauer, Lasten, Session-Load) reproduzierbar und testbar; für einen späteren Generator zusätzlich gleiche Eingabe + Seed → gleiches WOD | M |
| NFA-08 | **Sprache:** Deutsche Oberfläche, Übungsnamen englisch (CrossFit-üblich); vorbereitet für weitere Sprachen | M [E-086] |
| NFA-09 | **Einheiten:** kg/lb, m/ft umschaltbar | S |
| NFA-10 | **Barrierefreiheit:** Farbe nie einziges Signal; Screenreader-Grundunterstützung | S |
| NFA-11 | **Akku:** 60 min Timer ohne übermäßigen Verbrauch | S |
| NFA-12 | **Erweiterbarkeit:** Neue Formate und Übungen ohne Umbau der Kernlogik | M |
| NFA-13 | **Begriffstreue:** Kürzel und Begriffe des ATP 1:1 (E-004); Pace und Dauer als getrennte Typen | M |
| NFA-14 | **Evidenz:** Trainingsregeln tragen Evidenzstufe und Quelle (E-006) | M |
