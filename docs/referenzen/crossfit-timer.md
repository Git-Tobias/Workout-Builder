# Referenz: CrossFit-Timer im Vergleich

_Recherche vom 15.12.2026, auf Tobis Wunsch. Tobi hat alle Vorschläge eingeplant [E-045]; was davon gebaut ist, steht in der Spalte „Stand“ der [Anforderungen](../grundlagen/07-anforderungen.md). Quellen: Store- und Testseiten, Stand Dezember 2026; die Apps selbst wurden nicht getestet._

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

## Sounds in anderen Timer-Apps

Auf Tobis Wunsch ergänzt (E-051). Quellen: Store-Seiten, Stand Dezember 2026.

| App | Was beim Klang auffällt | Quelle |
|---|---|---|
| **Boxing Timer Pro** | eigene Klänge für **Vorbereitung, Runde, Warnung und Pause**; eigener **Startklang für die letzte Runde**; 9 echte Glocken/Klänge; 3-2-1-Pieps in der Pause und „Klopfen“ 10 s vor dem Gong (laut Bewertung); Vibration; Musik läuft weiter | [App Store](https://apps.apple.com/us/app/boxing-timer-pro-round-timer/id423335220) |
| **RoundCue** | Glocken, Pieps, Hupen, Countdown-Klänge; **eigene Klänge je Runde**; eigene Klänge aufnehmen/importieren; Klang an beliebiger Stelle einer Runde | [App Store](https://apps.apple.com/app/id1478137874) |
| **Sports Timer** (Android) | Klang am Ende jedes Arbeits- und Pausenblocks; 12 Klänge oder eigene MP3; **Wecker-Lautstärke**, damit der Ton auch im Lautlos-Modus hörbar ist; Musik pausiert kurz für den Piep | [Google Play](https://play.google.com/store/apps/details?id=com.timer.tmr) |
| **SmartWOD** | motivierende Ton- und Sprachsignale; Musik wird leiser; Ton wahlweise über Fernseher oder Handy | [App Store](https://apps.apple.com/us/app/smartwod-timer-wod-clock/id1248966041) |
| **Seconds Pro** | Sprachansage des Intervall-Namens und Vorwarnung; Pieps und Glocken optional; Musik je Intervall | [App Store](https://apps.apple.com/us/app/seconds-pro-interval-timer-for-hiit-tabata/id363978811) |
| **GymNext Flex Timer** | lauter Buzzer (85–95 dB), Runden-Vorwarnung, Musik wird am Rundenende leiser | [Test](https://www.garagegymreviews.com/gymnext-flex-timer-review) |

**Lehren:** Die guten Timer trennen klar zwischen Vorbereitung, Start, Warnung, Ende und letzter Runde; Kampfsport-Timer haben das am weitesten entwickelt. Schwächen anderer Apps: nur ein Klang für alles (Sports Timer), Klänge im Lautlos-Modus nicht hörbar. Unser Klangschema steht in [06](../grundlagen/06-workout-begleitung.md#klangschema-jedes-ereignis-klingt-anders-e-051).

## Tobis Timer: Tabata Timer

Tobi nutzt die App **„Tabata Timer: Interval Timer“** von Eugene Sharafan für Android (E-052, von Tobi bestätigt; ihm fehlt dort bisher nichts → **Mindeststandard** für unseren Timer) (über 5 Mio. Installationen, 4,9 Sterne bei rund 225.000 Bewertungen, seit 2016). Quellen: [AppBrain](https://www.appbrain.com/app/tabata-timer-interval-timer/com.evgeniysharafan.tabatatimer), [App Store (iOS-Version)](https://apps.apple.com/us/app/id1255964203).

| Funktion im Tabata Timer | Bei uns | Vorschlag |
|---|---|---|
| Jedes Intervall einzeln einstellbar, beliebige Folgen; Workouts nacheinander als Sequenz | Segmente, Buy-in/Buy-out, Einschübe (06) | abgedeckt |
| Start mit einem Tipp (klassisches Tabata) | Presets (E-012) | abgedeckt |
| **Über 50 Klänge, eigene Klänge**; Klang je Intervallart, für Halbzeit, letzte Sekunden, Restzeit und **alle N Sekunden** | Klangschema (E-051), Takt-Signal (FA-85) | **übernehmen:** eigene Klänge importieren (FA-91) |
| **Sprachassistent liest Intervall- und Satzbeschreibungen vor** | Ansagen (FA-82), Hinweise je Übung (E-049) | **übernehmen:** Hinweis und Workout-Notiz optional vorlesen (FA-91) |
| **Wiederholungs-Modus mit Tempo, Metronom 1–300 BPM** | – | **neu:** optionaler **Takt je Wdh** (z. B. Swings im Rhythmus), Tempo aus „Zeit je Wdh“ im Steckbrief (FA-92) |
| Bilder und animierte GIFs je Intervall | Videolink im Steckbrief (FA-35) | optional Bild/GIF der Übung in der Trainingsansicht (FA-92) |
| **Bis zu 25 Tasten, frei wählbar, welche auf dem Timer-Bildschirm erscheinen** | Bedienung E-043, Einstellbarkeit E-045 | **übernehmen:** sichtbare Tasten im Timer wählbar (FA-91) |
| Große Ziffern, eigene Farben, zwei Zeitformate (nur Sekunden oder h:m:s) | Anzeige (06), Design später (F-69) | Zeitformat als Einstellung (FA-91) |
| Verknüpfungen auf dem Startbildschirm | PWA (E-030) | **übernehmen:** App-Verknüpfungen, z. B. „Heutiges MC starten“ (FA-92) |
| Teilen und Sichern (eigenes Dateiformat .tabata) | Teilen als Link (FA-75), Sync über GitHub (E-029) | prüfen, ob Tobis gespeicherte Tabata-Timer importiert werden können [F-71] |
| Läuft im Hintergrund, Fortschritt in der Benachrichtigung, Wear OS | Bildschirm bleibt an (E-033) | nicht übernehmen (Web-App, E-030) |
| 3-s-Countdown vor Pause und Satzende (laut Bewertungen beliebt) | 3-2-1-Piep (E-050) | abgedeckt |
