# 12 – Bewegungsbibliothek, Referenzwerte und Ziel-RPE

_Status: gültig. Hier steht das **Warum** und die Rechenregeln; was Steckbrief und Bearbeiten genau zeigen, steht in der [Spezifikation Bibliothek](../spezifikation/bibliothek.md). **[später]** = beschlossen, noch nicht gebaut ([Liste](17-mvp.md#beschlossen-aber-noch-nicht-gebaut-stufe-2))._

## Ziel

1. Eine **umfassende Bibliothek** der Übungen, die in MetCons vorkommen, so beschrieben, dass Editor, Timer und Belastungsprotokoll damit rechnen können.
2. Zu jeder Übung **eigene Werte** (1RM, Arbeitsgewichte, Tempo), damit Lasten und Mengen zur Person passen.
3. Je Übung im Workout eine **Ziel-RPE**, die nach dem Workout mit der echten verglichen wird.

## Übungs-Steckbrief [E-047]

Jede Übung hat einen **Steckbrief**. Alle Werte sind anpassbar; eine geänderte Startübung lässt sich als Ganzes zurücksetzen [E-172]. Claude befüllt die Startübungen, Tobi prüft [E-048].

| Feld | Beispiel KB Swing | Wofür |
|---|---|---|
| **Name** wie in Liftosaur (E-023), weitere Namen | KB Swing · „Russian KB Swing“ | Anzeige, Suche, „Als Text“ |
| **Bewegungsmuster**, eins oder mehrere, alle gleichwertig (E-021, E-204); keine Muskelgruppen (E-048) | Hinge | Bilanz, Wochenziele, Vorschläge |
| **Body Focus** (E-169, E-193) | Lower, dazu Core | Filter |
| **Kategorie**, keine oder mehrere (E-278, E-304) | Explosiv, Grip | Filter |
| **Equipment** und Anzahl gleichzeitig, weiteres Equipment | Kettlebell, 1 (Double KB: 2) | Gewichte am Ort, Bereitlegen, „machbar“ ([14](14-ausstattung.md)) |
| **Einseitig** (E-028) | nein | Seitenablauf im Editor und Timer |
| **Einheiten und Tempo** (E-160, E-169) | Wdh/10 s | womit der Editor zählt, geschätzte Dauer |
| **Arbeitsgewichte** Heavy · Moderate · Light · Volume (E-070, E-074) | vier Gewichte | Last im Editor |
| **1RM** mit Datum (E-075) | eigener Wert | Startwerte, „Nach RPE“, 1RM-Hinweis |
| **Zusatz** und **Körperanteil** bei Körpergewicht (E-157) | – | Zusatzgewicht oder Hilfe, Gesamtlast |
| **Beschreibung, Bewegungsstandard, YouTube-Video** (E-305) | „Unten: Hüfte tiefer als die Knie“ | Blatt „Ausführung“ in Steckbrief und Briefing |
| **Hinweis**, dauerhaft (E-049) | „Hüfte explosiv strecken“ | klein im Timer |

**[später] oder verworfen:** CT-Regionen, Bodenkontakte (FA-63) · Bild (gestrichen, E-259) · Rx-Last, übliche Menge und Wdh-Bereich je Übung · Übergangszeit · verknüpfte leichtere und schwerere Übungen (E-066) · Vererbung zwischen Varianten (gestrichen, E-259). Nichts davon fehlt dem Kreislauf; jedes Feld mehr ist Pflege je Übung.

**Was eine Übung bekommt, folgt nur aus ihrem Equipment**, ohne Ausnahme für einzelne Übungen [E-125, E-159, E-174]:

| Equipment | Werte |
|---|---|
| mit Gewicht (Kettlebell, Dumbbell, Barbell, Wall Ball, Sandbag …) | vier Arbeitsgewichte, Tempo je Bereich |
| Körpergewicht (auch Pull-up Bar, Box, Seil, Laufen) | Standard ist BW; die Bereiche sind Gesamtlasten mit schwererem Zusatz („BW + 20 kg“) oder Hilfe („BW − 25 kg“). Ändert sich das Körpergewicht, passt die App den Zusatz an [E-158] |
| Ergometer (Rower, Airbike, SkiErg, BikeErg) | nur Tempo je Einheit |

**Double und einarmig [E-127, E-028]:** Jede Variante ist eine eigene Übung mit eigenen Gewichten, z. B. „Single Arm KB Swing“ und „Double KB Front Squat“. Das Equipment ist bei beiden „Kettlebell“, bei Double mit Anzahl 2; das Gewicht gilt je Stück („2 × 16 kg“).

**Gemachte Workouts bleiben, wie sie waren:** Jedes speichert Muster, Lasten und Mengen mit. Spätere Änderungen am Steckbrief ändern den Verlauf nie (P-25).

## Referenzwerte

**Festgelegt [E-022]:** Referenzwerte sind Richtwerte; im Workout muss man sie nicht exakt treffen. Gebaut ist das **1RM** mit Datum und dem Hinweis „älter als 12 Wochen“ (E-109, E-258). Dazu bei Körpergewicht die **Max-Wdh** am Stück [E-267]: Daraus zeigt der Editor die RPE der gewählten Wdh ausgeruht (12 am Stück: 10 Wdh sind RPE 8), und wer bei „Max“ mehr schafft, bekommt den neuen Wert angeboten. Haltezeit und Pace kommen nicht, sie ließen sich in der App schlecht messen [E-259].

### 1RM eingeben und Estimated 1RM nach jedem Workout prüfen [E-075]

- Das **1RM** lässt sich für jede Übung mit Wdh **selbst eingeben**; wo man keins will, bleibt es leer. Bei Körpergewicht ist es die Gesamtlast aus Körpergewicht × Körperanteil ± Zusatz (E-175).
- Nach **jedem Workout** prüft die App einmal je Übung mit 1RM, ob sich aus Sätzen mit **1 bis 12 Wdh** ein **höheres** geschätztes 1RM (e1RM) ergibt. Dann erscheint ein Hinweis zum **Annehmen oder Ablehnen**. Nichts ändert sich von selbst.
- **Rechnung [E-076]:** dieselbe wie im ATP, die **Nuzzo-Tabelle** mit **Wdh + RIR** (RIR = 10 − RPE). Wer 8 Wdh mit noch 3 in Reserve macht, hätte etwa 11 geschafft. Bei 1 bis 2 Wdh zählt die echte RPE, denn ein Single mit Reserve ist kein 1RM (E-126).
- **Welcher Satz zählt [E-145]:** die **kleinste** Wdh-Zahl, weil ein RPE-Wert für die ganze Übung gilt; auf 2,5 kg abgerundet. Ohne RPE gilt RIR 0, also vorsichtig.
- **Nur nach oben:** Ein schlechter Tag ändert nichts; senken kann man von Hand.
- **Arbeitsgewichte bleiben unberührt [E-077]:** Sie ändern sich nur im Steckbrief oder über das Steigerungsangebot.

**Ehrlich:** Unter Vorermüdung fällt das e1RM eher zu niedrig aus. Der Hinweis kommt deshalb selten, und wenn, ist er recht sicher. Bei Ballistik (KB Swing, Wall Ball) ist ein 1RM kaum aussagekräftig; dort trägt man keins ein, und es kommt kein Hinweis.

## Arbeitsgewichte je Übung [E-070, E-071]

| Bereich [E-074, E-126] | Wdh je Satz bzw. Runde | Startwert aus 1RM [Annahme] |
|---|---|---|
| **Heavy** | 1–6 | ≈ 5RM mit etwas Reserve |
| **Moderate** | 7–12 | ≈ 10RM mit Reserve |
| **Light** | 13–19 | ≈ 15RM mit Reserve |
| **Volume** | 20+ | ≈ 20–25RM, grob geschätzt |

- **Im Editor** wählt die App den Bereich zu den Wdh (8 → Moderate). Man kann jeden Bereich wählen oder ein Gewicht eintragen. Aus dem Bereich gewählt, folgt das Gewicht dem Steckbrief; eingetragen bleibt es fest [E-189].
- **Startwerte [E-073]:** Aus dem 1RM schlägt die App alle vier vor. Für hohe Wdh ist das unsicher (Nuzzo-Daten werden über etwa 15 Wdh dünn); die ersten Workouts rücken sie zurecht.
- **Steigern nach dem Workout [E-072, E-085, E-145, E-288, E-294]:** Die echte RPE je Übung (≤5, 6–10) wird mit der Ziel-RPE verglichen. Ab einer ganzen Stufe Abstand heißt es „zu leicht“ oder „zu schwer“ (bei selbst gewählter Ziel-RPE ab zwei Stufen, E-212; „zu schwer“ bei gerechneter erst ab RPE 8), und die App schlägt ein **vorhandenes Gewicht** am Ort vor: höchstens rund 4 % weiter je Stufe, mindestens das nächste. Ist auch der Sprung dahin zu groß für die Ziel-RPE, kommen erst mehr Wdh bis ans Ende des Bereichs ([Nächstes Mal](../spezifikation/danach.md#nächstes-mal-e-288)). Ohne Ort gilt ±2,5 kg nur bei der Langhantel (B-027). Bei Körpergewicht geht es von viel Hilfe über BW bis zu viel Zusatz (E-177). Übernommen wird nur, was Tobi antippt.
- **Je Übung, nicht je Ort:** Fehlt das Gewicht am Ort, rundet die App und zeigt es („24 kg ↓25“, E-162).

**Ehrlich:** Im MetCon ist man vorermüdet; „Moderate“ für 8 Wdh ist in späten Runden härter als im frischen Satz. Deshalb steigert die App nur auf Bestätigung.

## Tempo je Übung und Arbeitsgewicht [E-099]

**Festgelegt [E-099, E-100, E-160]:** Jede Übung hat je Einheit ein **Tempo**: Wdh je 10 Sekunden (Schritt 0,5), cal/min, min/500 m … Übungen mit Tabelle haben es zusätzlich je Bereich (Heavy ist langsamer als Light). Gemeint ist **zügiges Arbeiten ohne Pause**.

| Wofür | Beispiel |
|---|---|
| Dauer und Runden schätzen | AMRAP 20 mit 15 KB Swings, 10 Push-ups, 10 Goblet Squats |
| Wdh bei Max und in Intervallen schätzen | Tabata 8 × 20 s |
| Prüfen, ob ein EMOM-Fenster reicht | Arbeit ≈ 45 s, bleiben ≈ 15 s Pause |

- **Startwerte [E-251]:** je Übung ein Wert für „Light“; Heavy × 0,8, Moderate × 0,9, Volume × 1,05 [Annahme]. Wer langsamer oder schneller ist, stellt sein Tempo im Steckbrief ein.
- **Pausenanteil:** In AMRAP und For Time braucht man Atempausen und wird müde. Die App rechnet dort mit **40 %** der Zeit [Annahme], bis sie den eigenen Wert kennt. Er gilt nur für Übungen mit Wdh, Tragen und Schieben. Laufen, Rudern, Rad und SkiErg haben keinen: Ihr Tempo ist schon das einer ganzen Strecke [E-243].
- **Lernen [E-099, E-266]:** Aus jedem Ergebnis bei For Time und AMRAP rechnet die App zurück, wie viel der Zeit Pause war. Es zählt nur das Endergebnis (Zeit oder Runden), das man nach dem Workout korrigieren kann, nie das Mittippen im Timer. Genommen wird der mittlere Wert der letzten zehn, erst ab drei; er steht im [Profil](../spezifikation/profil.md#pausenanteil-e-099-e-266), dort geht auch ein eigener Wert. Was der Anteil auffängt, ist mehr als Pause: Wer mit seinem Tempo im Steckbrief zu schnell liegt, bekommt einen höheren Anteil, und die Schätzung stimmt trotzdem.
- **Ehrlich:** Ein Tempo-Wert für alle Lagen ist eine Vereinfachung. Den 10-Sekunden-Test (E-100) gibt es deshalb nicht [E-287]: Eine Wdh mehr oder weniger macht dort schon 25 bis 30 % aus.

### Eichung der Start-Tempi [E-251]

**Je Übung:** Vorlage sind gemessene Zeiten je Wdh ([Cycle Speed von Zoar Fitness](https://zoarfitness.com/post/cycle-speed/)), gewählt zwischen „hybrid“ (mehrere Runden zügig) und „sustainable“ (langsam, aber ohne Pause): Thruster 1,8 bis 2,4 s, Wall Ball 1,8 bis 2,8 s, Deadlift 1,8 bis 2,8 s, Box Jump 2,5 bis 3,1 s, Bar Facing Burpee 3,4 bis 4,0 s, Double Under 0,56 bis 0,62 s. Übungen ohne Messwert richten sich nach der ähnlichsten [Annahme].

**Gegenprobe:** Mit diesen Tempi und 40 % Pausenanteil schätzt die App die Klassiker auf etwa 10 % so, wie geübte Athleten sie schaffen ([WODprep, „intermediate“](https://wodprep.com/blog/crossfit-benchmark-workouts-girls-best-times/)):

| Workout | bis E-251 | jetzt | üblich |
|---|---|---|---|
| Fran | 8:20 | 5:33 | 6–7 min |
| Helen | 14:03 | 11:07 | 11–14 min |
| Karen | 13:53 | 9:16 | 8–11 min |
| Annie | 12:30 | 10:47 | 8–10 min |
| Jackie | 12:10 | 9:06 | 7–10 min |
| Nancy | 17:51 | 14:44 | 13–16 min |
| Angie | 28:42 | 20:38 | 21–25 min |
| Barbara | 59:27 | 46:55 | 40–49 min |
| Cindy | 10,0 | 14,2 | 13–17 Runden |
| Mary | 5,8 | 9,4 | 9–12 Runden |

Eine Studie mit Selbstangaben kommt auf ähnliche Werte (Fran Ø 4:10 bei Männern, 5:31 bei Frauen; [Mangine u. a. 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC6102159/)).

**Ergometer:** Kalorien und Strecke gehören zusammen, denn das Gerät rechnet beides aus derselben Leistung: Watt = 2,8 ÷ (s je m)³ ([Concept2](https://www.concept2.com/training/watts-calculator)), cal/h = Watt × 4 × 0,8604 + 300 ([row-360](https://row-360.com/tools/erg-watts)); am BikeErg entspricht dieselbe Zahl 1000 statt 500 m ([Concept2](https://www.concept2.com/blog/benefits-of-cycling-the-bikeerg-for-rowers)). Row 15 cal/min = 2:05 min/500 m, SkiErg 12 cal/min = 2:20 min/500 m, BikeErg 15 cal/min = 2:05 min/1000 m. Das Airbike hat keine veröffentlichte Formel; dort bleiben 18 cal/min und 3:02 min/1000 m [Annahme].

## Ziel-RPE je Übung [E-017]

**Planung [E-211]:** Jede Übung im Workout kann eine **Ziel-RPE** von 6 bis 10 bekommen. Sie gibt nur die ungefähre Richtung der Anstrengung an, denn zum Ende eines intensiven Workouts achtet man kaum noch auf genaue RIR. Auf Zeit bestimmt sie das Tempo, bei Max das Ende.

- **Gewicht „Nach RPE“ [E-084, E-211]:** Aus 1RM, Wdh und Ziel-RPE rechnet die App das Gewicht (Deadlift 8 Wdh @7 → etwa 75 % 1RM). Standard bleibt das Arbeitsgewicht.
- **Ohne gewählte Ziel-RPE** rechnet „Danach“ sie als Vergleichswert aus 1RM, bewegter Last und typischen Wdh, sonst gilt 7 [E-145].
- **Nach dem Workout** gibt es **einen Wert je Übung** [E-022, E-085]: Er steuert das Steigerungsangebot und den 1RM-Hinweis.

**Ehrlich:** Die Nuzzo-Tabelle gilt für **einzelne, ausgeruhte Sätze**. Im MetCon liegt die echte RIR meist niedriger. Die App sagt das dazu; einen Abzug für mehrere Runden gibt es nicht, weil er nur geschätzt wäre [E-211].

## Startumfang und Pflege [E-133]

- **Startübungen** stehen als Datendatei in `src/core/library/start-exercises.ts` und in der App in der lokalen Datenbank. Neue kommen bei einem Update dazu, eigene Änderungen bleiben.
- **Eigene Übungen** lassen sich jederzeit anlegen, direkt aus Editor und Text heraus.
- **Namen wie in Liftosaur [E-023]:** etablierte englische Bezeichnungen, dazu weitere Namen für Suche und Text.
- **[später]** 1RM einmal aus Liftosaur übernehmen (E-023, E-073), auch wenn eine Übung dort anders heißt [E-259]. Danach pflegt die App ihre Werte selbst.

## Kritik und offene Punkte

- **Die Startübungen hat noch niemand außer Claude ganz geprüft.** Tobi will sie vor der ersten vollständigen Version gemeinsam durchgehen. Bis dahin sind Muster, Tempi und Zusatz Vorschläge.
- **Nur Muster, keine Muskeln [E-048]:** Das hält Steckbrief und Protokoll schlank. Preis: „Schultern diese Woche stark belastet“ sieht man nur indirekt über Push V.
- **Eigene Werte sind persönlich** und liegen nur auf dem Gerät, nie im öffentlichen Repo (E-007).
