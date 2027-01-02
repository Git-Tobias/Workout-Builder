# Begriffe der Oberfläche

Ein Ding hat in der ganzen App **genau ein Wort**, und jedes Wort meint **genau ein Ding** (E-166, Prüfregel P-21). Das Wort sagt ohne Erklärung, was es ist: Alltagssprache oder etablierter Trainingsbegriff, kein Hilfswort wie „Art“ oder „Typ“. Übungs- und Equipment-Namen bleiben englisch (E-154), alles andere deutsch. Neue Begriffe kommen zuerst hierher, dann in `src/i18n/de.ts`.

Gleiches gilt für den **Aufbau**: Gleiches steht überall an derselben Stelle und in derselben Reihenfolge, zuerst was etwas ist, dann womit es wiegt, dann was damit möglich ist (E-164).

## Equipment und Orte

| Wort | Meint | Statt |
|---|---|---|
| **Ort** | wo man trainiert, mit eigenem Equipment (Home Gym, Box) | – |
| **Equipment** | ein Ding an einem Ort (Kettlebell im Home Gym) und das, was eine Übung braucht (Kettlebell bei KB Swing). **Standard-Equipment** liefert die App, **eigenes Equipment** legt man an | Gerät, Ausstattung, Art, Übungsart |
| **Weiteres Equipment** | zweites Equipment einer Übung, ohne Gewicht (Plyo Box beim DB Step-up), auch bei Körpergewicht (Barbell beim Bar Facing Burpee) | – |
| **Anzahl gleichzeitig** | wie viele Stück eine Übung zugleich braucht (2 bei Double KB) | Anzahl (allein) |
| **Anzahl Stück** | wie viele Stück es am Ort gibt (Equipment ohne Gewichte, mit Scheiben) | – |
| **Gewichte** | womit ein Equipment wiegt: **Keine · Einzeln · Scheiben je Seite · Scheiben an einer Stelle · Bänder** | Gewichtsart, Mit Gewichten, Fest, Stapel |
| **Hantelscheiben**, **Scheiben-Satz** | Scheiben eines Ortes, die alles Equipment mit Scheiben teilt („50 mm“) | Plates |
| **Leergewicht** | Gewicht ohne Scheiben (Stange, Loading Pin, Weste) | Eigengewicht |
| **Mögliche Last** | leichteste Last, kleinster Schritt, schwerste Last und die **Rundung** | Was geht, Rechnen |
| **Nutzbar als** | für welches Equipment, das Übungen brauchen, dieses Equipment einspringt (Sandbag nutzbar als Kettlebell) | Passt zu |
| **Freie Gewichte · Körpergewicht · Ausdauer · Eigenes** | Gruppen in den Listen des Equipments | Gewichte (als Gruppe) |
| **Zusatz** | Gewicht oder Hilfe bei Körpergewichtsübungen: Dip Belt, Weight Vest, Backpack, Carry, Resistance Band. **Als Zusatz** = Equipment dient als solcher | Zusatzgerät |
| **Equipment am Ort** | Anzeige im Steckbrief: je Ort ✓ oder ✕ mit dem, was fehlt | Je Ort, Equipment je Ort |
| **Bedingung** „Nur eins gleichzeitig“ | Equipment eines Ortes, das sich nicht zugleich nutzen lässt | – |
| **Am Ort fehlt** | Hinweis, was für das Workout am Ort fehlt; sperrt nichts | – |
| **Hier nicht machbar** | Workouts, die am gewählten Ort nicht gehen, mit Grund | – |
| **Bereitlegen** | was vor dem Start hingelegt wird | – |

## Übungen

| Wort | Meint | Statt |
|---|---|---|
| **Einheiten und Tempo** | womit eine Übung im Editor gezählt wird (Wdh, Kalorien, Meter) und wie schnell sie geht; Zeit geht immer | Tempi, Messarten |
| **Tempo** | wie schnell eine Übung geht: **Wdh/10 s · cal/min · cal/h · m/10 s · min/500 m · min/1000 m · min/km** | Pace, Split, „je 10 s“ |
| **Im Editor vorgewählt** | Einheit, mit der neue Einträge starten | Standard |
| **Pausenanteil** | wie viel der Zeit man in For Time und AMRAP verschnauft; damit schätzt die App Dauer und Runden (E-266) | Ausruhanteil, Pause (allein) |
| **Einseitig** | Seiten einzeln; der Ablauf (Nacheinander · Abwechselnd · Seite je Runde) wird im Editor gewählt | Seitenablauf |
| **Geschafft**, **Anpassen** | die Menge und die Last je Übung, die es nach dem Workout wirklich war (E-213), und die Taste, um beides zu korrigieren (E-205). „Anpassen“ heißt auch die Taste, die ein geplantes Workout für seinen Tag ändert (E-183); beide ändern nur dieses eine Mal | – |
| **Ausführung** | Blatt einer Übung mit Video, Beschreibung, Bewegungsstandard und Hinweis (E-305) | Anleitung |
| **Bewegungsstandard** | was für eine gültige Wiederholung zählt, Punkt für Punkt | – |
| **Hinweis** | dauerhafter Satz zur Ausführung; steht im Timer bei der Übung im Fokus (E-049) | Cue |
| **Notiz** | eigener Satz für ein einziges Workout: im Editor zu einer Übung (E-049), in „Danach“ zum gemachten Workout | Kommentar |
| **Bewegungsmuster** | Squat, Lunge, Hinge, Push, Pull, Core, Carry, Gait, Jump; so in Überschriften. Kurz **Muster**, wo es eng ist und in Sätzen (E-193). Eine Übung kann mehrere haben, alle gleichwertig (E-204) | Hauptmuster, Nebenmuster, Faktor (E-204) |
| **Richtung** | bei Push und Pull: **Horizontal** oder **Vertikal**, im Filter ausgeschrieben, sonst kurz H und V („Push H“) (E-268, E-283) | – |
| **Figur** | Körper von vorn und hinten im Fortschritt, gefärbt nach Belastung (E-291). **Region** heißt ein Teil davon (Waden); sie folgt aus den Mustern | Körperkarte, Muskelgruppe |
| **Tags** | Merkmale zum Filtern: Bewegungsmuster, Body Focus, Kategorie, Equipment | – |
| **Filter** | die Taste und das Blatt mit allem, wonach man Übungen oder Workouts eingrenzt (E-244) | – |
| **No Equipment** | Übung oder ganzes Workout, für das man nichts braucht; Laufen zählt dazu (E-244). Enger als **Bodyweight** | – |
| **Body Focus** | Upper · Lower · Full · Core; mehrere je Übung, der wichtigste heißt **Hauptfokus** (E-193) | – |
| **Bodyweight · Kettlebell · Dumbbell · Barbell · Ball · Odd Object · Erg** | Equipment-Tags, grobe Gruppen; das genaue Equipment heißt weiter Rower, Sandbag … | – |
| **Kategorie** einer Übung: **Warm-up · Mobility · Skill · Explosiv · Grip**, im Filter auch **Ohne Sprünge** | wofür eine Übung gut ist (E-278, E-304). Nicht die **Rolle** Warm-up eines Moduls: Nur die entscheidet, was zählt | – |
| **Kategorie** eines Workouts: **Hybrid · Ausdauer · Power · Strength · Bodyweight** | was für ein Workout es als Ganzes ist (E-244): Laufen oder Ergometer mit anderen Übungen · nur Laufen oder Ergometer · nur schwere Gewichte mit wenigen Wdh · dasselbe noch schwerer und mit Pause, für Maximalkraft (E-318) · nur Übungen ohne eigenes Gewicht | – |
| **Favoriten** | Übungen mit **Lesezeichen**, stehen in jeder Übungsliste oben (E-279, E-308). Etwas anderes als eine **eigene Übung**, die man selbst angelegt hat | Meine Übungen, vorgemerkt |
| **Sammlung** | Gruppe von Workouts; bei Übungen nur „Favoriten“ (E-279). Fest: Eigene, Beispiele, KB-Komplexe, The Girls, Heroes (E-244). **Eigene Sammlung:** selbst angelegt, jedes Workout kann in mehrere (E-273) | Herkunft, Ordner, Tag, Favorit |
| **Standardinhalte** | was die App mitbringt: Standardübungen und mitgelieferte Sammlungen (E-274) | Startbestand (nur in der Doku) |

## Last

| Wort | Meint | Statt |
|---|---|---|
| **Last** | was bewegt wird, mit Gerät gerundet („24 kg“, „BW + 10 kg“) | – |
| **Arbeitsgewicht** | Last je Bereich einer Übung (Heavy · Moderate · Light · Volume) | – |
| **Satz mit Gewicht** | eine Übung mit Gewicht oder schwererem Zusatz in einer Runde; im Fortschritt je **Bereich** gezählt (E-321) | Arbeitssatz, Block |
| **BW** | Körpergewicht in einer Last („BW − 25 kg“); ausgeschrieben **Körpergewicht** in Titeln und im Profil | – |
| **Ziel** | eingegebene Last vor dem Runden („24 kg ↓25“) | – |
| **Ziel-RPE** | wie anstrengend eine Übung am Ende ungefähr sein soll, 6 moderat bis 10 maximal; bei Max kurz „bis RPE 8“ (E-211) | Ziel-RIR |
| **Max-Wdh** | wie viele Wdh einer Übung am Stück gehen, nur mit Körpergewicht (E-267). „Max“ allein ist die Dosis: so viele wie möglich | Max Reps, Bestwert |
| **Nach RPE** | Gewicht aus 1RM, Wdh und Ziel-RPE statt aus einem Arbeitsgewicht (E-211) | Lastmodus |

## Planen

| Wort | Meint | Statt |
|---|---|---|
| **Einheiten**, **Minuten** | Wochenziele: wie viele Workouts und wie viele Minuten in der Woche; je Bewegungsmuster, in wie vielen Workouts es vorkommt. Hat nichts mit den Einheiten einer Übung (Wdh, Kalorien, Meter) zu tun, die immer „Einheiten und Tempo“ heißen oder in den Details der Übung stehen | MC-Einheiten, MC-Minuten, MC (E-193) |
| **Belastung** | Gesamt-RPE × Brutto-Minuten eines Workouts, je Woche zusammengezählt (E-208). Warm-up und Cool-down zählen darin mit ihrer eigenen RPE (E-280). „≈“ davor = geschätzt für ein geplantes Workout (E-214). Je Muster ist es die Belastung aller Workouts mit diesem Muster | Session-Load, Load |
| **Schnitt** | Mittel der letzten vier abgeschlossenen Wochen, dein eigener Vergleich (E-214) | Durchschnitt, Ø, Basis, Chronic Load |
| **Vorschlag** | ein vorhandenes Workout, das am besten in die Woche passt; die App erfindet keines und plant nichts von selbst (E-217, E-218) | Empfehlung, Tipp |
| **Original** | das Workout in der Bibliothek, von dem eine geplante Kopie stammt | Vorlage (heißen nur fertige Schemata wie „1 bis 10“) |
| **Anpassen** | ein Workout im Editor ändern; bei einem geplanten nur für diesen Tag | – |
| **Workout kopieren** | macht daraus ein zweites, unabhängiges eigenes Workout, um ein ähnliches zu bauen (E-252). Module und Übungen im Editor werden **dupliziert** | – |
| **Gespeichertes Modul** | ein Modul mit Namen, das man bei „+ Modul“ in jedes Workout einsetzt, immer als Kopie (E-285) | Vorlage, Baustein, Modul-Bibliothek |
| **ATP-Woche** | der Name einer Woche wie im ATP: „Base 2 · W3 · Build“ | Wochenname |
| **Mesozyklus**, **Mikrozyklus** | Block aus mehreren Wochen („Base 2“) und die Art einer Woche darin („Build“, „Deload“), Wörter aus dem ATP (E-004, E-310) | Phase, Block, Wochentyp |
| **Umplanen** | einen Plan auf einen anderen Tag legen oder entfernen | – |

## Hilfe

| Wort | Meint | Statt |
|---|---|---|
| **Erklärung** | das Blatt hinter einem Fragezeichen: was ein Wort oder eine Zahl bedeutet (E-269) | Info, Hilfe, Tooltip |

## Verlauf

| Wort | Meint | Statt |
|---|---|---|
| **Verlauf** | alle gemachten Workouts (Kalender) oder alle Male eines Workouts (im Workout und beim Ergebnis) oder einer Übung (im Steckbrief) | Historie, Log |
| **Ergebnis** | was ein gemachtes Workout gebracht hat: Runden + Wdh oder Zeit je Modul | Score |
| **Bestes** | das beste vergleichbare Mal eines Workouts | PR, Rekord |
| **Nachtragen**, **nachgetragen** | ein Training, das nicht über den Timer lief, von Hand in den Verlauf legen (E-215) | Loggen, Manuell |
| **Freies Training** | nachgetragenes Training ohne Workout aus der Bibliothek, z. B. ein Hyrox-Workout: Name, Minuten, Gesamt-RPE, Bewegungsmuster; zählt wie jedes Workout in der Woche (E-215, E-216) | Sonstiges, Aktivität |
| **Brutto** | Zeit vom ersten Modul bis zum Ende, mit Pausen aus dem Plan, ohne die Pause-Taste | – |

## Profil

| Wort | Meint | Statt |
|---|---|---|
| **Darstellung** | helle oder dunkle Farben: System (wie am Handy oder PC eingestellt) · Hell · Dunkel | Design, Theme, Modus |
| **Farben** | das Farbpaar des Timers für Arbeit und Pause: Blau · Grün und Rot (E-341) | Design, Theme, Farbschema |
| **Klänge** | alle Töne des Timers und ihre Lautstärke: Aus · Leise · Normal · Laut | Timer-Klänge, Audio, Sound, Signale |
| **Endspurt** | Klopfen, wenn 10 Sekunden Arbeit übrig sind | Signal, Warnung, Vorwarnung |
| **Vibration** | das Handy vibriert im Timer: beim Tippen kurz, bei Start, Wechsel und Ende deutlicher (E-224) | Haptik, Vibrieren |
| **Vorlauf** | Sekunden zwischen „Starten“ und dem ersten Modul | Vorbereitung, Countdown (heißt nur der Übergang zwischen Modulen) |
| **Vorbereitung** | Sekunden vor jeder Übung auf Zeit, um die Position einzunehmen | Vorlauf |
| **Pausieren**, **Pausiert**, **Aktivieren** | eine Übung oder ein Muster eine Zeit lang nicht vorschlagen, und das beenden (E-286). Im Timer heißt „pausiert“ dagegen: Die Uhr steht | ausschließen, sperren, deaktivieren, Pause (allein) |
| **Verpasst** | geplant, der Tag ist vorbei, nicht gemacht; zählt nicht mehr als geplant (E-203, B-184) | überfällig, offen |
| **Fehlerbericht** | Text zum Kopieren mit Version, Browser und den letzten Fehlern, für die Suche nach der Ursache (E-331) | Protokoll, Log, Diagnose |
| **Version** | der Stand der App: Nummer und Tag ihrer letzten Änderung (E-331) | Build, Release |
| **Testdaten** | Workouts, Pläne, Verlauf, Ziele und Orte zum Ausprobieren, im Profil auf einen Schlag geladen und wieder entfernt (E-241) | Demo, Beispieldaten (**Beispiele** sind die mitgelieferten Workouts) |

Wörter, die in der Oberfläche nicht vorkommen dürfen, prüft `tests/app/terms.test.ts`.
