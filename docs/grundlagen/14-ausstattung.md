# 14 – Ausstattung (Equipment) nach dem Vorbild von Liftosaur

_Status: Entwurf v0.3. Grundlage: Entscheidungen E-035 (Tobi, 15.12.2026), E-099 und E-101 (16.12.2026). Quelle: Open-Source-Code von Liftosaur ([github.com/astashov/liftosaur](https://github.com/astashov/liftosaur), Stand 13.12.2026, v. a. `src/types.ts` und `src/models/equipment*.ts`)._

## Ziel

Die App weiß je Trainingsort, **welche Geräte und welche Gewichte** vorhanden sind, und jede Übung ist mit dem Gerät verbunden, das sie nutzt. Damit kann die App beim Bauen (Editor, „Was passt heute?“, später auch ein Generator)

1. nur Übungen vorschlagen, deren Gerät am gewählten Ort vorhanden ist, und
2. eine Last (seit E-077 das Arbeitsgewicht der Übung, siehe [12](12-bewegungsbibliothek.md#arbeitsgewichte-je-übung-e-070-e-071)) auf ein **tatsächlich vorhandenes Gewicht** runden (z. B. 22 kg → KB 20 oder 24 kg). Das Ziel bleibt dabei erhalten und das gerundete Gewicht wird mit Begründung gekennzeichnet (E-162).

**Entschieden [E-035]:** Die Ausstattung wird wie in Liftosaur modelliert. Tobi trägt seine reale Ausstattung später in der App ein; eine feste Liste in diesen Dokumenten braucht es nicht (beantwortet F-13).

## So macht es Liftosaur (gelesen im Code)

| Baustein | In Liftosaur | Bedeutung |
|---|---|---|
| **Gym** | `IGym { id, name, equipment }`; mehrere Gyms, eins ist das aktuelle (`currentGymId`) | Trainingsort mit eigener Ausstattung |
| **Equipment** | Eingebaut: barbell, cable, dumbbell, smith, band, kettlebell, bodyweight, leverageMachine, medicineball, ezbar, trapbar; dazu eigene Geräte mit Namen | Geräteart |
| **Equipment-Setup** (je Gym) | Fünf Typen: `plates` (Stange + Scheiben mit Anzahl, Seiten), `fixed` (feste Gewichte als Liste oder Bereich von–bis–Schritt), `stack` (Kabelturm/Gewichtsblock), `electric` (min/max/Schritt), `bands` (Bänder mit Gewichtswert und Anzahl, kombinierbar) | Welche Lasten am Gerät möglich sind |
| **Gemeinsame Optionen** | Einheit kg/lb; Rundung „Abrunden“ oder „Aufrunden“ [E-155]; Körpergewicht am Gerät entfällt [E-156] | Wie gerundet wird |
| **Gerät** (Daten) | Name, Notiz, „ähnlich wie“ (`similarTo`), gelöscht-Markierung | eigene Geräte mit Namen, Ersatz-Hinweis |
| **Körpergewicht** | ein aktueller Wert in den Einstellungen (`currentBodyweight`, ohne Eintrag rechnet die Vorschau mit 80 kg), Verlauf als Messwerte | vorerst nur im Profil; nicht mehr am Equipment [E-156] |
| **Übung ↔ Gerät** | Übung = ID + Standard-Gerät; je Übung und **je Gym** ein gewähltes Gerät (`exerciseData[übung].equipment[gymId]`) | Dieselbe Übung kann je Ort ein anderes Gerät nutzen |
| Weitere Übungsdaten | 1RM, Rundung, `isUnilateral`, Volumen- und Muskel-Faktoren | Passt zu E-022, E-025, E-028 |

## Übernahme für den Workout Builder

| Baustein | Übernahme | Anpassung für MetCon |
|---|---|---|
| **Trainingsort** (= Gym) | ja: mehrere Orte (z. B. Studio, zu Hause, Reise), einer ist aktiv | Ort wird beim Erstellen gewählt (Tageskontext, [05](05-wod-generierung.md)) |
| **Geräteart** | ja, Namen wie in Liftosaur (E-023) | **ergänzt** um MetCon-Geräte, die Liftosaur nicht kennt (siehe unten) |
| **Gewichtsarten** [E-101] (heißen in der App seit E-166 „Gewichte: Keine · Einzeln · Scheiben je Seite · Scheiben an einer Stelle · Bänder“) | vier Arten, siehe [Gewichtsarten](#gewichtsarten-e-101); Liftosaurs `stack` (Kabelturm) und `electric` entfallen, weil im MetCon keine Maschinen genutzt werden | **Fest mit Anzahl je Gewicht** (Liftosaur speichert dort keine Anzahl, siehe Kritik); **Stapel** als eigene Art für einseitig beladene Geräte |
| **Rundung** | ja: „Abrunden“ (Standard für MC, lieber leichter) oder „Aufrunden“ (lieber schwerer) [E-155] | – |
| **Übung ↔ Gerät je Ort** | nein [E-168] | Die Automatik wählt je Ort (gleiches Equipment zuerst, genug Stück, dann „Nutzbar als“); keine Wahl je Übung und Ort |
| **Unterstützung / Körpergewicht** | nicht am Gerät [E-156] | **Zusatz im Eintrag**: Gewicht am Körper (Dip Belt, Weste, Rucksack) oder Hilfe durch Bänder, siehe Spezifikation Bibliothek „Zusatz“ |
| **Körpergewicht** | ja: Eingabe im Profil mit Datum, Verlauf bleibt; die App rechnet mit dem neuesten Wert [E-099] | Wert liegt nur im privaten Daten-Repo (E-007) |

### MetCon-Geräte ohne Last-Setup [Annahme]

Liftosaur ist auf Krafttraining ausgelegt. Für MetCons kommen Geräte dazu, die nur **vorhanden ja/nein** oder eine einfache Eigenschaft brauchen:

| Gerät | Eigenschaft |
|---|---|
| Rower, AirBike, SkiErg (Ergometer, E-027) | vorhanden, Anzahl |
| Klimmzugstange, Ringe, Rig | vorhanden |
| Box | Höhen (z. B. 50/60/75 cm) |
| Springseil | vorhanden (Single/Double Unders) |
| Wall Ball, Medizinball, Slam Ball, Sandbag | Gewichte mit Anzahl (Typ `fixed`) |
| GHD, Hantelbank, Wand für HSPU | vorhanden |
| Laufstrecke | vorhanden, Rundenlänge (für Gait, E-025) |

## Gewichtsarten [E-101]

Vier Arten reichen für alle Geräte im MetCon, auch für Weste, Rucksack und Loading Pin. Maschinen mit Gewichtsblock gibt es nicht.

| Art (Tobis Begriff) | Aufbau | Beispiele | Liftosaur-Vorbild |
|---|---|---|---|
| **Fest** (Fixed Weights) | feste Gewichte mit Anzahl, als Liste oder von–bis–Schritt | Kettlebell, Kurzhantel, Wall Ball, Medizinball, Slam Ball, Sandbag, feste Weste | `fixed` |
| **Scheiben** (Plates) | Grundgewicht (Stange) plus Scheiben **auf zwei Seiten**, Anzahl je Scheibe | Barbell (20/15 kg), Kurzhantelgriffe zum Beladen | `plates`, `sides: 2` |
| **Scheiben · 1 Seite** (Weight Stack, E-155; Code `stack`) | Grundgewicht plus Scheiben oder Einsätze **auf einer Seite** gestapelt | Loading Pin, Dip-Gürtel, verstellbare Weste mit Einsätzen, Rucksack (Rucking) mit Scheiben | `plates`, `sides: 1` |
| **Bänder** (Bands) | Bänder wie Liftosaur: je Band Farbe (Gelb · Orange · Rot · Schwarz · Lila · Grün · Blau · Grau), Name (Standard = Farbe), „zählt als“ kg und Anzahl; je Equipment einstellbar, ob Bänder kombiniert werden (Standard ja) [E-155]; addiert oder unterstützt | Widerstandsband, Hilfsband für Pull-ups | `bands` |

Jede Art hat dieselben Optionen: Rundung und Notiz.

**Verbesserungen über Liftosaur hinaus [E-101, von Claude festgelegt]:**

- **Zusatz-Equipment [E-156, E-157]:** Dip Belt, Weste und Rucksack (Gewicht dazu) sowie Bänder (Hilfe) wählt der Eintrag im Editor, aber nur, was im Steckbrief der Übung unter „Zusatz“ passt (Pull-up: Dip Belt, Weste, Band; Run: Weste, Rucksack), ohne Schalter am Gerät. Jedes eigene Equipment und Standard-Equipment mit Übungsart kann unter „Als Zusatz“ zusätzlich als Weste, Dip Belt, Rucksack, Band oder Carry (getragene Last) dienen (E-161, E-163, z. B. Plate Carrier als Weste, Sandbag als Carry). Gibt es am Ort mehrere einer Art, wählt der Eintrag eins; fehlt passender Zusatz, gilt nur Körpergewicht, das Ziel bleibt (E-163). „Je Ort“ im Steckbrief bietet nie Zusatz-Equipment an, nur was als Art der Übung nutzbar ist. Später denkbar: für ein ganzes Modul bzw. Workout (Murph mit Weste) und Gesamtlast für RPE und e1RM.
- **Scheiben des Ortes:** Scheiben trägt man **einmal je Ort** ein. Barbell, Loading Pin, Dip-Gürtel und Rucksack nutzen sie gemeinsam („Scheiben: aus dem Ort“), eigene Scheiben bleiben möglich. So prüft die App auch, ob die Scheiben reichen, wenn zwei Geräte gleichzeitig beladen sind. In Liftosaur hat jedes Gerät seine eigene Scheibenliste.
- **Leergewicht zählt:** Bei Scheiben (2 Seiten und 1 Seite) gehört das Grundgewicht (Stange, Pin, leere Weste, Rucksack) zur Last, so wie die Stange bei Liftosaur.

## So sieht es in der App aus [E-099]

Profil → **Orte und Ausstattung** (Entwurf im Design-Canvas):

1. **Orte:** Liste aller Orte mit Anzahl Geräte, einer ist aktiv; eigene Orte mit Namen anlegen, umbenennen, kopieren (z. B. „Box“ aus „Home Gym“), löschen. Alte Workouts behalten ihre Lasten.
2. **Ort:** Geräte gruppiert nach „mit Gewichten“ und „ohne Gewicht“; „+ Gerät“ bietet die eingebauten Geräte und „eigenes Gerät“ mit Namen an.
3. **Gerät:** Name, Gewichtsart (Fest · Scheiben · 2 Seiten · Scheiben · 1 Seite · Bänder), die Gewichte mit **Anzahl**, Rundung (Abrunden/Aufrunden), Notiz, „ähnlich wie“.
4. **Übung:** Welches Equipment die Übung an einem Ort nutzt, wählt immer die Automatik (E-168); fehlt es, zeigen Editor, Briefing und Ortsfilter „Am Ort fehlt“.

**Körpergewicht:** im Profil unter Training, mit Datum. Eintrag von Hand; ein Import (z. B. aus Intervals.icu) ist ein späterer Schritt [Annahme].

**Umgesetzt in M2.3b [E-136]:** Profil → Körpergewicht und Orte und Ausstattung wie oben (Orte, Ort, Gerät), alle vier Gewichtsarten, Scheiben des Ortes, Rundung (Körpergewicht und Tragbar am Gerät entfielen mit E-156). Im Steckbrief zeigt die Karte „Am Ort“ das Gerät am aktiven Ort; Arbeitsgewichte zeigen, worauf sie dort gerundet werden. Noch offen: Gerät je Übung und Ort wählen (vorerst das erste Gerät der passenden Art), „Ähnlich wie“, Notiz, Box-Höhen und Rundenlänge, Anteil je Übung, Anzahl-Prüfung bei mehreren Stationen (Editor M2.4).

**Neu aufgeteilt [E-151]:** Equipment ist ein Katalog (jedes Equipment einmal, mit Symbol, Art, Gewichtsart, Rechnen); Orte wählen daraus aus und tragen je Equipment ihre Gewichte bzw. Anzahl ein, dazu Bedingungen „nur eins gleichzeitig“. Die Scheiben eines Ortes sind das Equipment „Hantelscheiben“. Seiten und Regeln: [Spezifikation Profil](../spezifikation/profil.md).

## Wie die App die Ausstattung nutzt

_Seit E-053 gilt das für den Editor (Ausstattungs-Check, Bibliotheksfilter) und „Was passt heute?“; ein späterer Generator nutzt dieselben Regeln._

1. **Filter:** Mit dem Ort-Chip nur Übungen, deren Equipment am gewählten Ort vorhanden ist; einen aktiven Ort gibt es nicht [E-154].
2. **Last runden:** Arbeitsgewicht bzw. eingetragene Last → vorhandenes Gewicht nach Rundungsregel. Die Ziel-RPE wird danach **neu berechnet und angezeigt**, damit sichtbar ist, was die Rundung bewirkt (z. B. „24 kg · @8 statt @7“) [Annahme].
3. **Gleichzeitiger Bedarf:** In einem MC liegen mehrere Geräte zugleich bereit. Die App prüft, ob die **Anzahl** reicht (z. B. Double KB braucht 2 × 24 kg; KB Swing 24 kg und Goblet Squat 16 kg brauchen zwei verschiedene KBs) [Annahme].
4. **Wenig Umbau:** Bevorzugt Kombinationen, die mit demselben Gerät oder Gewicht auskommen (keine Scheibenwechsel mitten im Sprint) [Annahme, passt zu „praktikable Übergänge“ in 05].

## Import aus Liftosaur

E-023 übernimmt schon 1RM und Übungsnamen aus Liftosaur. Naheliegend ist, auch **Gyms und Equipment-Setups** zu übernehmen, damit Tobi seine Ausstattung nur einmal pflegt. Ob Liftosaurs Schnittstelle diese Daten liefert, wird in Phase 2 geprüft [F-64].

## Kritik und offene Punkte

- **Anzahl fehlt bei festen Gewichten:** Liftosaur speichert bei `fixed` nur, *welche* Gewichte es gibt, nicht *wie viele*. Für Krafttraining reicht das, für MetCons nicht (Double KB, mehrere Stationen). Deshalb das eigene Feld „Anzahl“.
- **Lizenz:** Liftosaur steht unter der **AGPL-3.0**. Wir übernehmen das **Datenmodell als Vorbild**, keinen Code. Würde Code kopiert, müsste die App ebenfalls unter AGPL stehen. Das Repo hat keine offene Lizenz [E-081], deshalb bleibt es beim Modell als Vorbild.
- **Eigene KB-Übungen:** Tobis eigene Liftosaur-Übungen (E-023) haben dort ein Standard-Gerät; beim Import sollte diese Zuordnung mitkommen.
