# Referenz: The WOD Generator

_Recherche vom 15.12.2026, auf Tobis Wunsch [E-041]. Der eigene Generator ist seitdem zurückgestellt [E-053]; Vergleiche mit ihm gelten für später, was gebaut ist, steht in den [Anforderungen](../grundlagen/07-anforderungen.md). Quellen: [Website](https://www.thewodgenerator.com/), [FAQ](https://www.thewodgenerator.com/faqs/), [Timer](https://www.thewodgenerator.com/timers/), [KB-Guide](https://www.thewodgenerator.com/resources/complete-guide-kettlebell-wods/), [Equipment-Guide](https://www.thewodgenerator.com/resources/how-to-create-a-wod-based-on-the-equipment-you-have-available/), [App Store](https://apps.apple.com/us/app/the-wod-generator-workout/id964854703), [Google Play](https://play.google.com/store/apps/details?id=com.henhub.wod). Alle Angaben laut diesen Seiten, Stand Dezember 2026; die App selbst wurde nicht getestet._

## Was es ist

- Seit 2012 online, ein Einzelentwickler. Web (kostenlos, ohne Konto) sowie iOS- und Android-App. Android: über 100.000 Downloads, 4,8 Sterne; iOS 4,9 Sterne.
- **Kern: eine kuratierte Datenbank mit über 15.000 Workouts in über 20 Kategorien** (Bodyweight, Kettlebell, EMOM, AMRAP, Hybrid/Hyrox, Partner, Travel, Benchmark, Hero, Open …). „Generieren“ heißt laut App-Store-Text: **ein zufälliges Workout aus dieser Bibliothek ziehen**, gefiltert nach Kategorie und Ausstattung. Es ist kein Generator, der Workouts aus Regeln neu zusammensetzt.
- Preise (iOS, USD): Pro 3,49–3,99 $/Monat, 14,99–24,99 $/Jahr, Lifetime 74,99 $; „Give Back“ gratis für alle, die es sich nicht leisten können.

## Funktionen

| Bereich | Kostenlos | Pro |
|---|---|---|
| **Auswahl** | Kategorie wählen, nach Ausstattung filtern (bis zum einzelnen Gerät), Bewegungen ausschließen, die gerade nicht passen | Filter für Skills und bestimmte Bewegungen; „nur dieses Equipment“ |
| **Anpassen** | Jede Bewegung skalieren oder austauschen (leichtere/schwerere Variante) | eigene Workouts und Kategorien |
| **Ausgewogenheit** | – | **Smart WODs:** zielen auf die Bewegungsmuster, die man diese Woche am wenigsten trainiert hat |
| **Warm-up / Recovery** | Warm-ups | Warm-up passend zum generierten Workout; Recovery-Einheiten (Dehnen, Faszienrolle) passend zum Training |
| **Timer** | AMRAP, EMOM/E2MOM, Tabata, Intervall, For Time (mit optionalem Cap); Vollbild, Piepton vor jedem Wechsel, Bildschirm bleibt an; Einstellungen als teilbarer Link; **Gym-Timer** mit Tabs für den Fernseher an der Wand | Rundenzähler, gespeicherte Timer, eigener Timer |
| **Protokoll** | Ergebnis und Datum je Workout | Verlauf mit Notizen, frühere Ergebnisse, Bestwerte, Analyse |
| **Bewegungen** | Definition je Bewegung und Abkürzung, Video wo vorhanden, fehlertolerante Suche | – |
| **Sonstiges** | %RM-Rechner, Gewichtsumrechner, kg/lb, ft/m, Hell/Dunkel, keine Werbung, 6+ Sprachen in der App | „Focus Movements“ (Grease the Groove) mit Zielen und Erinnerungen |

**Nutzerstimmen (Store):** gelobt werden „ein Knopf, ein Workout“, einfaches Austauschen und Skalieren, Equipment-Filter. Gewünscht wird: **Austauschen nach Bewegungsmuster** (z. B. alle „Vertical Push“-Übungen anbieten) und **eigene Bewegungen** ergänzen.

## Vergleich mit MetCon Buddy

| Thema | The WOD Generator | MetCon Buddy | Folge für uns |
|---|---|---|---|
| Entstehung des Workouts | Zufall aus kuratierter Bibliothek | Regelbasiert aus ATP-Wochenzielen und Belastungsprotokoll (05) | **Lernen:** Qualität kommt dort aus der Kuratierung. Wir sollten Strukturvorlagen aus den [Beispiel-Workouts](beispiel-workouts.md) als Gerüst nutzen und nur Übungen und Dosis berechnen [Annahme] |
| Ausgewogenheit | Smart WODs nach am wenigsten trainierten Mustern der Woche (Pro) | Wdh/Sätze je Muster, Session-Load, Brutto-Zeit gegen ATP-Ziele (E-013) | bestätigt unseren Ansatz; wir gehen weiter (Soll aus ATP statt nur „was fehlt“) |
| Ausstattung | Filter bis zum einzelnen Gerät | Orte, Geräte, Gewichte mit Anzahl, Lasten runden (E-035) | wir sind genauer (Gewicht und Anzahl) |
| Lasten | %RM-Rechner als Werkzeug | Ziel-RPE je Übung aus Referenzwerten (E-017, E-022) | Alleinstellungsmerkmal |
| Austauschen | Variante leichter/schwerer, Auswahl per Hand | Ersetzen nach gleichem Muster (05) | **übernehmen und stärken:** Vorschläge nach Muster, genau der Wunsch aus den Nutzerstimmen |
| Ausschlüsse | „Adapt to your body“: Bewegungen weglassen | Athletenprofil mit Beschwerden/Ausschlüssen (FA-33) | **ergänzen:** Ausschluss **befristet** (mit Enddatum, z. B. Schulter 2 Wochen) [FA-74] |
| Warm-up | passend zum Workout generiert (Pro) | Warm-up als Segment, Vorschlag ist „Kann“ (FA-09) | Prüfen, ob FA-09 wichtiger wird, weil die Brutto-Zeit ohnehin Warm-up enthält [F-09] |
| Timer | alle gängigen; Gym-Timer für TV; Link mit Einstellungen | Timer-Katalog E-012, Verschachtelung/Buy-in E-040, Seitenlogik E-028, PC-Layout | **übernehmen:** Timer-Einstellungen als Link speichern/teilen [FA-75, Kann]; Piepton vor **jedem** Wechsel ist bei uns schon Ziel |
| Bewegungsbibliothek | Definition + Video + fehlertolerante Suche | Bibliothek mit Attributen (12), FA-35 | **übernehmen:** Videolink und fehlertolerante Suche in FA-35 |
| Protokoll | Ergebnis, Notizen, Bestwerte | MC-Kalender, Belastungsprotokoll Soll/Ist, Ist-RPE, Intervals | wir sind tiefer; Bestwerte bei Benchmarks bleiben FA-52 |
| Integration | keine erkennbar | Intervals.icu, Liftosaur | Alleinstellungsmerkmal |
| Recovery, Focus Movements | Pro | nicht im Umfang (E-009) | bewusst nicht übernehmen |

## Kritik

- **Stärke dort, Schwäche bei uns:** 15.000 kuratierte Workouts sind ein riesiger Qualitätsvorsprung. Ein Regel-Generator, der bei null startet, erzeugt anfangs eher hölzerne Workouts. Deshalb die Empfehlung: zuerst Vorlagen aus guten Workouts, dann Regeln.
- **Schwäche dort, Stärke bei uns:** Zufall kennt weder Wochenziele noch Lasten noch Ermüdung. Genau hier liegt der Nutzen von MetCon Buddy für Tobi.
- Die Website beschreibt keine Generierungsregeln (auch der Equipment-Guide ist nur eine Beispielsammlung). Konkrete Regeln lassen sich daraus nicht übernehmen.
