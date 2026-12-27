# 14 – Ausstattung (Equipment) nach dem Vorbild von Liftosaur

_Status: gültig [E-035, E-101, E-154, E-166, E-168]. Seiten und Regeln der App: [Spezifikation Profil](../spezifikation/profil.md). Quelle: Open-Source-Code von Liftosaur ([github.com/astashov/liftosaur](https://github.com/astashov/liftosaur), Stand 13.12.2026, unter `src` v. a. `types.ts` und `models/equipment*.ts`)._

## Ziel

Die App weiß je Trainingsort, **welche Geräte und welche Gewichte** vorhanden sind, und jede Übung ist mit dem Gerät verbunden, das sie nutzt. Damit kann die App

1. zeigen, was an einem Ort machbar ist (Filter, Vorschläge, „Am Ort fehlt“), und
2. eine Last (das Arbeitsgewicht der Übung, siehe [12](12-bewegungsbibliothek.md#arbeitsgewichte-je-übung-e-070-e-071)) auf ein **tatsächlich vorhandenes Gewicht** runden (z. B. 22 kg → KB 20 oder 24 kg). Das Ziel bleibt dabei erhalten und das gerundete Gewicht wird mit Begründung gekennzeichnet (E-162).

**Jede Übung funktioniert immer**, mit oder ohne Equipment, mit oder ohne Ort [E-154]. Orte schränken nie ein, sie liefern nur Gewichte zum Runden und Bereitlegen.

**Entschieden [E-035]:** Die Ausstattung ist wie in Liftosaur modelliert. Seine echte trägt Tobi in der App ein.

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

## Übernahme für MetCon Buddy

| Baustein | Übernahme | Anpassung für MetCon |
|---|---|---|
| **Trainingsort** (= Gym) | ja: mehrere Orte (z. B. Studio, zu Hause, Reise); jedes Workout hat seinen Ort, einen aktiven gibt es nicht [E-154] | Den Ort wählt man im Editor; neue Workouts beginnen ohne Ort (E-271) |
| **Geräteart** | ja, Namen wie in Liftosaur (E-023) | **ergänzt** um MetCon-Geräte, die Liftosaur nicht kennt (siehe unten) |
| **Gewichtsarten** [E-101, E-166]: in der App „Gewichte: Keine · Einzeln · Scheiben je Seite · Scheiben an einer Stelle · Bänder“ | vier Arten, siehe [Gewichtsarten](#gewichtsarten-e-101); Liftosaurs `stack` (Kabelturm) und `electric` entfallen, weil im MetCon keine Maschinen genutzt werden | **Fest mit Anzahl je Gewicht** (Liftosaur speichert dort keine Anzahl, siehe Kritik); **Scheiben an einer Stelle** als eigene Art |
| **Rundung** | ja: „Abrunden“ (Standard für MC, lieber leichter) oder „Aufrunden“ (lieber schwerer) [E-155] | – |
| **Übung ↔ Gerät je Ort** | nein [E-168] | Die Automatik wählt je Ort (gleiches Equipment zuerst, genug Stück, dann „Nutzbar als“); keine Wahl je Übung und Ort |
| **Unterstützung / Körpergewicht** | nicht am Gerät [E-156] | **Zusatz im Eintrag**: Gewicht am Körper (Dip Belt, Weste, Rucksack) oder Hilfe durch Bänder, siehe Spezifikation Bibliothek „Zusatz“ |
| **Körpergewicht** | ja: Eingabe im Profil mit Datum, Verlauf bleibt; die App rechnet mit dem neuesten Wert [E-099] | Wert liegt nur auf dem Gerät, nie im öffentlichen Repo (E-007) |

### Equipment ohne Gewichte

Liftosaur ist auf Krafttraining ausgelegt. Für MetCons kommt Equipment dazu, bei dem nur zählt, ob es da ist und wie viele Stück: Rower, Airbike, SkiErg, BikeErg, Pull-up Bar, Rings, Dip Bar, Plyo Box, Bench, Squat Rack, GHD, Climbing Rope, Jump Rope, Laufstrecke. Höhe der Box oder Länge einer Laufrunde fragt die App nicht ab.

## Gewichtsarten [E-101]

Vier Arten reichen für alles im MetCon, auch für Weste, Rucksack und Loading Pin. Maschinen mit Gewichtsblock gibt es nicht.

| Art in der App [E-166] | Aufbau | Beispiele | Liftosaur-Vorbild |
|---|---|---|---|
| **Einzeln** (Code `fixed`) | feste Gewichte mit Anzahl, einzeln oder von–bis–Schritt | Kettlebell, Kurzhantel, Wall Ball, Medizinball, Slam Ball, Sandbag, feste Weste | `fixed` |
| **Scheiben je Seite** (Code `plates`) | Leergewicht (Stange) plus Scheiben **auf zwei Seiten**, Anzahl je Scheibe | Barbell (20/15 kg), Kurzhantelgriffe zum Beladen | `plates`, `sides: 2` |
| **Scheiben an einer Stelle** (Code `stack`) | Leergewicht plus Scheiben oder Einsätze **auf einer Seite** | Loading Pin, Dip-Gürtel, verstellbare Weste mit Einsätzen, Rucksack (Rucking) mit Scheiben | `plates`, `sides: 1` |
| **Bänder** (Code `bands`) | wie Liftosaur: je Band Farbe (Gelb · Orange · Rot · Schwarz · Lila · Grün · Blau · Grau), Name (Standard = Farbe), „zählt als“ kg und Anzahl; je Equipment einstellbar, ob Bänder kombiniert werden (Standard ja) [E-155]; addiert oder unterstützt | Widerstandsband, Hilfsband für Pull-ups | `bands` |

Jede Art hat dieselbe Rundung (Abrunden oder Aufrunden, E-155).

**Verbesserungen über Liftosaur hinaus [E-101, von Claude festgelegt]:**

- **Zusatz-Equipment [E-156, E-157]:** Dip Belt, Weste und Rucksack (Gewicht dazu) sowie Bänder (Hilfe) wählt der Eintrag im Editor, aber nur, was im Steckbrief der Übung unter „Zusatz“ passt (Pull-up: Dip Belt, Weste, Band; Run: Weste, Rucksack), ohne Schalter am Gerät. Anderes Equipment kann unter „Als Zusatz“ dasselbe leisten (E-161, E-163, z. B. Plate Carrier als Weste, Sandbag als Carry). Gibt es am Ort mehrere einer Art, wählt der Eintrag eins; fehlt passender Zusatz, gilt nur Körpergewicht, das Ziel bleibt (E-163). Idee: Zusatz für ein ganzes Workout (Murph mit Weste).
- **Scheiben des Ortes:** Scheiben trägt man **einmal je Ort** als Scheiben-Satz ein (E-154). Barbell, Loading Pin, Dip Belt und Rucksack nutzen sie gemeinsam, eigene Scheiben bleiben möglich. So prüft die App auch, ob die Scheiben reichen, wenn zwei Geräte gleichzeitig beladen sind. In Liftosaur hat jedes Gerät seine eigene Scheibenliste.
- **Leergewicht zählt:** Bei Scheiben gehört das Leergewicht (Stange, Pin, leere Weste, Rucksack) zur Last, so wie die Stange bei Liftosaur.

## Wie die App die Ausstattung nutzt

1. **Orte und Equipment** liegen im Profil. Jeder Ort hat sein eigenes Equipment, eigene Scheiben-Sätze und Bedingungen „nur eins gleichzeitig“ [E-151, E-154]. Einen aktiven Ort gibt es nicht: Jedes Workout hat seinen.
2. **Filter:** Mit einem Ort im Blatt „Filter“ nur, was dort machbar ist. **No Equipment** zeigt, was ganz ohne geht, z. B. auf Reisen [E-244].
3. **Last runden:** Arbeitsgewicht oder eingetragene Last → vorhandenes Gewicht nach der Rundungsregel. Was die Rundung bewirkt, zeigt der Pfeil mit dem Ziel („24 kg ↓25“) [E-162].
4. **Genug Stück:** Eine Übung ist nur machbar, wenn die Anzahl reicht (Double KB braucht zweimal dasselbe Gewicht) [E-166].
5. **Automatik statt Wahl:** Welches Equipment eine Übung an einem Ort nutzt, wählt immer die App [E-168].

**Körpergewicht** steht im Profil mit Datum, von Hand eingetragen.

## Import aus Liftosaur

E-023 übernimmt schon 1RM und Übungsnamen aus Liftosaur. Naheliegend ist, auch **Gyms und Equipment-Setups** zu übernehmen, damit Tobi seine Ausstattung nur einmal pflegt. Die Schnittstelle liefert sie (F-64). **[später]**, nach dem Sync ([Liste](17-mvp.md#beschlossen-aber-noch-nicht-gebaut-stufe-2)).

## Kritik und offene Punkte

- **Anzahl fehlt bei festen Gewichten:** Liftosaur speichert bei `fixed` nur, *welche* Gewichte es gibt, nicht *wie viele*. Für Krafttraining reicht das, für MetCons nicht (Double KB, mehrere Stationen). Deshalb das eigene Feld „Anzahl“.
- **Lizenz:** Liftosaur steht unter der **AGPL-3.0**. Wir übernehmen das **Datenmodell als Vorbild**, keinen Code. Würde Code kopiert, müsste die App ebenfalls unter AGPL stehen. Das Repo hat keine offene Lizenz [E-081], deshalb bleibt es beim Modell als Vorbild.
- **Eigene KB-Übungen:** Tobis eigene Liftosaur-Übungen (E-023) haben dort ein Standard-Gerät; beim Import sollte diese Zuordnung mitkommen.
