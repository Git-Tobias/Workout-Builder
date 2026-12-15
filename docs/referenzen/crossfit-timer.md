# Referenz: CrossFit-Timer im Vergleich

_Status: v0.1, 15.12.2026, auf Tobis Wunsch recherchiert. Vorschläge sind [Annahme], bis Tobi sie bestätigt. Quellen: Store- und Testseiten, Stand Dezember 2026; die Apps selbst wurden nicht getestet._

## Angeschaute Timer

| Timer | Art | Auffällige Funktionen | Quelle |
|---|---|---|---|
| **SmartWOD Timer** | App (iOS/Android), 4,9 Sterne bei 54.000 Bewertungen | AMRAP/EMOM/For Time/Tabata + **MIX** (eigene Abläufe); Rundenzähler; Querformat mit großen Zahlen; **Erinnerungen mitten im Workout**; **Signal alle x Sekunden** bei For Time; Tabata-Option „Pause nach letzter Runde behalten“; Sprach- und Tonsignale, Musik wird leiser statt gestoppt; Chromecast auf den Fernseher (lange Workouts blättern seitenweise); Vorlagen mit einem Tipp; **Workout als Link teilen**; Log mit Kalender, Notizen, CSV-Export; Videomodus mit eingeblendeter Uhr; Apple Watch | [App Store](https://apps.apple.com/us/app/smartwod-timer-wod-clock/id1248966041) |
| **Seconds Pro** | App (iOS), Einmalkauf | Timer aus Vorlagen (HIIT, Tabata, Zirkel) oder frei; **verkettete Timer** (Warm-up → Hauptteil → Cool-down); **Sprachansage des Intervall-Namens** und Vorwarnung vor dem nächsten; Musik je Timer oder Intervall; Farbe je Intervall; **Sperr-Taste gegen versehentliche Pause**; Stoppuhr markiert **schnellste und langsamste Runde**; Teilen | [App Store](https://apps.apple.com/us/app/seconds-pro-interval-timer-for-hiit-tabata/id363978811) |
| **GymNext Flex Timer** | Wand-Uhr (LED) mit App-Steuerung | Modi Standard, Runden, Intervall, Tabata, EMOM, Laps, Arbeit-zu-Pause-Verhältnis, Mehrteilig; **mehrere Handys steuern dieselbe Uhr**; einstellbarer Vorlauf (10 s), **Runden-Vorwarnung**, 3-s-Übergang zwischen Runden; Musik wird am Rundenende leiser | [Garage Gym Reviews](https://www.garagegymreviews.com/gymnext-flex-timer-review) |
| **The WOD Generator – Timer** | Web + App | AMRAP/EMOM/E2MOM/Tabata/Intervall/For Time; Vollbild, Piepton vor jedem Wechsel, Bildschirm bleibt an; Einstellungen als Link; **Gym-Timer mit Tabs** für den Fernseher | [Website](https://www.thewodgenerator.com/timers/), siehe [Referenz](thewodgenerator.md) |

Weitere Apps (nur Store-Überblick): [TimerWOD](https://play.google.com/store/apps/details?id=com.timerwod), [WodTimer](https://apps.apple.com/app/id6753883713), [Simple WOD Timer](https://apps.apple.com/us/app/simple-wod-timer/id6745722774), [Intervals Pro](https://apps.apple.com/us/app/interval-timer-intervals-pro/id957586938).

## Was wir schon abdecken

Alle gängigen Formate mit Time Cap und Vorschlägen (E-012), Zählrichtung (E-014), Vorlauf-Countdown, eigene Abläufe aus Teilen (06), Buy-in/Buy-out (E-040), Einschub „alle X min“ (E-042), Seitenlogik (E-028), Bildschirm an (E-033), Pause/Übersicht/Finish/Rundenzähler (E-043), Musik leiser statt stopp (06), großer Bildschirm am PC (E-016), Timer als Link (FA-75), Log und Kalender (11).

## Vorschläge für unseren Timer

Sortiert nach Nutzen für Tobi. Die ersten drei kann nur unser Timer, weil er das generierte Workout kennt.

| # | Vorschlag | Vorbild | Nutzen | Prio-Vorschlag |
|---|---|---|---|---|
| 1 | **Pace-Anzeige („Pacer“):** Der Generator kennt die geschätzte Zeit je Runde. Der Timer zeigt Soll-Rundenzeit und ob man **vor oder hinter Plan** liegt (z. B. „+0:12“), bei AMRAP auch die hochgerechnete Rundenzahl | keiner (eigene Idee) | Hilft beim Pacing, prüft die Dauer-Schätzung des Generators | **S** |
| 2 | **Briefing vor dem Start:** ganzes Workout wie am Whiteboard, mit Stimulus, Pacing-Tipp, geschätzter Dauer und benötigtem Equipment (inkl. KB-Gewichten) zum Bereitlegen | Whiteboard in der Box | Alles bereitlegen, Ziel kennen | **M** |
| 3 | **Splits-Auswertung nach dem Workout:** Zeit je Runde als Balken, schnellste und langsamste Runde, Abfall über die Zeit; Vergleich mit Soll | Seconds Pro (beste/schlechteste Runde) | Lernen für Generator und Pacing; nutzt die freiwilligen Rundentipps | **S** |
| 4 | **Sprachansage der nächsten Übung** mit Wdh und Last in den letzten Sekunden der Pause bzw. beim Wechsel („Nächste: 10 KB Thruster, 2 × 16“) | Seconds Pro | Kein Blick aufs Display nötig | **S** (bisher K, FA-45) |
| 5 | **Zeitansagen:** „Halbzeit“, „noch 5 min“, „letzte Minute“, „letzte Runde“ (bei RFT/EXMOM) | SmartWOD, Flex Timer (Runden-Vorwarnung) | Orientierung ohne hinzusehen | **S** |
| 6 | **Takt-Signal alle X s/min** (z. B. Minuten-Piep bei For Time/AMRAP) als Pacing-Hilfe | SmartWOD („Signal every x seconds“) | Gleichmäßiges Tempo | K |
| 7 | **Tabata-Option:** Pause nach der letzten Runde behalten oder streichen (wichtig für das Tabata-Buy-in vor dem AMRAP) | SmartWOD | Saubere Übergänge | **S** |
| 8 | **Übergang zwischen Teilen** als eigener kurzer Countdown (z. B. 10 s vom Buy-in zum AMRAP), einstellbar | Flex Timer (3-s-Übergang) | Zeit zum Gerätewechsel ohne Zeitverlust im AMRAP | **S** |
| 9 | **Handy als Fernbedienung für den PC-Bildschirm:** PC zeigt groß, Handy tippt Runden | Flex Timer (mehrere Handys steuern eine Uhr) | Bequem am großen Bildschirm | K (braucht Echtzeit-Verbindung zwischen Geräten; technisch in Phase 2 prüfen) |
| 10 | **Notiz mitten im Workout** per Sprach- oder Kurz-Eingabe (z. B. „Grip weg in Runde 4“) | SmartWOD (Log mit Notizen) | Notizen dort, wo sie entstehen | K |

### Bewusst nicht übernehmen

- **Videomodus mit eingeblendeter Uhr** (SmartWOD Premium+): hübsch, aber nicht unser Ziel.
- **Uhr-App (Garmin/Apple Watch):** Mit der Web-App (E-030) nicht möglich; die Aufzeichnung läuft ohnehin über die Uhr (E-026).
- **Werbung, Abo-Stufen:** nicht relevant für eine persönliche App.

## Kritik aus den Bewertungen (was andere falsch machen)

- **Daten gehen verloren:** Bei SmartWOD verschwand ein manuell eingetragenes Ergebnis, wenn man vor dem Speichern zurückging. → Bei uns **automatisch speichern**, auch Zwischenstände während des Workouts [Annahme].
- **Funktionen verschwinden nach Updates** (Splits bei SmartWOD). → Splits sind bei uns Kern der Auswertung, nicht Beiwerk.
- **Fortschritt geht beim App-Wechsel verloren** (Wunsch bei Seconds Pro). → Bei uns gelöst über Zeitstempel und Wake Lock (E-030, E-033).
