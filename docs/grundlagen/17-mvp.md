# 17 – MVP: die erste nutzbare Version

_Status: v0.3 – von Tobi bestätigt [E-086, E-088, E-104]: Umfang, Meilensteine und Erfolgskriterien gelten. Gebaut wird seit E-120; Meilenstein 1 (Timer) und 2 (Bibliothek und Editor) stehen, von Meilenstein 3 fehlen Sync (M3.3) und Export (M3.4). Was die App genau tut, steht in der [Spezifikation](../spezifikation/README.md)._

## Was „MVP“ heißt

**MVP = Minimum Viable Product**, die kleinste Version der App, die Tobi **wirklich im Training nutzen** kann und die schon den ganzen Kernkreislauf abdeckt. Alles andere kommt danach in Ausbaustufen. Ziel: früh echte Erfahrung sammeln, statt monatelang an 100 Funktionen zu bauen, von denen einige sich im Alltag als unwichtig herausstellen.

Ein MVP ist **kein Prototyp**: Was drin ist, ist fertig, getestet und zuverlässig (E-078, E-082). Es fehlen nur Funktionen, nicht Qualität.

## Maßstab: der Kernkreislauf aus dem Leitbild [E-065, E-086]

```
 Bibliothek          Editor               Timer                 Danach               Bibliothek
 (Übungen,     ──►   Workout aus     ──►  starten, geführt ──►  Ergebnis,       ──►  speichern,
 Gewichte,           Modulen bauen,       werden (Fokus,         ein Regler je        kopieren,
 Ausstattung)        Gesamtbilanz         Klänge, Runden)        Übung, Sterne        nächstes Mal
      ▲                                                                                   │
      └───────────────────── Steigern / e1RM-Hinweis ◄────────────────────────────────────┘
```

Alles, was diesen Kreis schließt, gehört ins MVP. Was ihn nur bequemer oder reicher macht, kommt in Stufe 2.

## Erfolgskriterien [E-104]

Tobis Maßstab für die App nach 6 Monaten:

1. **Alle MetCons laufen über die App**; die Tabata-App und Zettel sind ersetzt.
2. **Die Wochen werden nach Muster-Zielen gesteuert** und die Ziele erreicht.
3. **Ein neues Workout ist am Handy in unter 5 Minuten gebaut**, z. B. E3MOM oder AMRAP mit Buy-in/Buy-out.

Dazu als Prüfsteine für das MVP: Erfassung nach dem Workout **unter einer Minute** (E-085), **kein Datenverlust** (kein Absturz, Neuladen oder Gerätewechsel verliert etwas), Handy und PC zeigen denselben Stand (E-029).

## Umfang

### Im MVP (Stufe 1)

| Bereich | Was | Anforderungen |
|---|---|---|
| **Bibliothek** | Startbibliothek mit den Übungen aus Tobis Beispiel-Workouts plus gängigen MC-Übungen, Steckbrief mit Pflichtfeldern (Name englisch, ein oder mehrere Bewegungsmuster, Messart, Gerät, uni-/bilateral, Tempo je Arbeitsgewicht-Bereich als Standardwert [E-099]), dauerhafter Hinweis; eigene Übungen anlegen | FA-30 (Pflichtfelder), FA-31, FA-64, FA-66, FA-87 (Teil), FA-88 |
| **Gewichte** | 1RM je Übung eingeben; **vier Arbeitsgewichte** Heavy/Moderate/Light/Volume direkt einstellbar; einmalige Startwerte aus dem 1RM | FA-124, FA-126 |
| **Ausstattung** | Eigene Orte mit vorhandenen Gewichten und Anzahl (KB, DB, Scheiben, feste Gewichte), das Equipment am Ort wählt die Automatik [E-168]; Lasten auf Vorhandenes runden; Körpergewicht im Profil, Zusatz und Hilfe im Steckbrief und Editor [E-156 bis E-158] | FA-32, FA-70 (ohne Anzahl-Prüfung) |
| **Wochenziele** | ATP-Wochenziele je Woche **von Hand** eingeben: Einheiten und Minuten [E-193], Einheiten je Muster, optional Wdh-Ziel (E-088); Vorwoche kopieren; je Muster „zuletzt vor X Tagen“ und Wdh dieser Woche | FA-128, FA-129 [E-083] |
| **Editor** | Module untereinander (Rolle, Timer, Runden, Rundenpause, Titel, **Wiederholungsschema** wie 21-15-9 mit Faktor je Übung, Übergang inkl. Restzeit-AMRAP [E-102]), Übungen darin (auch dieselbe mehrfach) mit Dosierung (Wdh, Sekunden, Cal/m, Max Reps, Bereich), **Last aus Arbeitsgewicht oder Ziel-RPE** (E-084), Seite, Notiz; Bibliothek daneben mit Muster-Filter und Suche; Drag & Drop (PC) und Antippen (Handy); Rückgängig, Autosave, Vollständigkeits-Check | FA-93, FA-94, FA-95, FA-108, FA-110, FA-111, FA-114, FA-115, FA-116, FA-89, FA-130 |
| **Gesamtbilanz** | Wdh und Sätze je Muster gegen das Wochen-Soll, Dauer und Brutto-Zeit, geschätzter Session-Load, Lastrundung | FA-96 (ohne Regel-Hinweise) |
| **Workout-Bibliothek** | Startbestand: Tobis Workouts, KB-Komplexe, Girls und Heroes [E-118]; speichern, kopieren, Name, Beschreibung, Tags; Liste mit Suche und Muster-Filter; Verlauf je Workout mit Ergebnissen und Bestergebnis | FA-97, FA-98, FA-101, FA-103 |
| **Planen** | Workout auf einen Tag legen (Kopie, E-061), einfacher Kalender (Woche/Liste), sofort starten | FA-99 (ohne Intervals), FA-54 (einfach) |
| **Timer** | For Time, AMRAP, EMOM/EXMOM, Tabata/Intervalle, Pause; Buy-in/Buy-out als eigene Module; Time Cap; Zählrichtung; Vorlauf, 3-2-1-Piep, eigener Klang je Ereignis (festes Klangschema), Wake Lock; Pause/Fortsetzen, Übersicht, Finish; Runden tippen; **Fokus-Karte**; Seitenlogik; Briefing; Autosave mit Fortsetzen nach Absturz | FA-40 (Teil), FA-41, FA-42, FA-43, FA-72, FA-77, FA-78, FA-79, FA-84, FA-107, FA-109, FA-120 |
| **Danach** | Ergebnis je Modul (vorausgefüllt), Session-RPE, **RPE-Wahl je Übung** (≤5 bis 10), Sterne (Pflicht), weitere Bewertung aufklappbar, Notiz; Steigern/Senken anbieten; e1RM-Hinweis | FA-50, FA-100, FA-125, FA-127, FA-38 [E-085] |
| **Daten** | lokal zuerst, Sync über das private GitHub-Daten-Repo, Export als Datei | FA-65, FA-67, FA-68, FA-53 |
| **Qualität** | offline, Timer-Genauigkeit, Lesbarkeit aus 3 m, große Tipp-Ziele, schnelle Live-Bilanz, deutsche Oberfläche | NFA-01 bis NFA-05, NFA-07, NFA-08 |

**Tabata Timer als Mindeststandard (E-052):** Die Kernfunktionen (Arbeits-/Pausenzeiten, Runden, Zyklen, Vorlauf, Klänge, Bildschirm an) sind im MVP. Eigene Klänge importieren und Vorlesen folgen in Stufe 2 [Annahme]. Bis dahin bleibt Tobis Tabata Timer als Rückfall.

### Stufe 2 (direkt danach)

| Bereich | Was | Anforderungen |
|---|---|---|
| Intervals.icu | Kalendereintrag, Rückschreiben, eigene Aktivität ohne Uhr; Verschieben und Löschen aus Intervals übernehmen [E-106]; andere Einheiten als graue Zeile im Kalender [E-108] | FA-28, FA-49, FA-60, FA-69, FA-73 |
| Schneller bauen | Text-Schnelleingabe, Modul-Bibliothek, Varianten Scaled/Rx/Rx+, Einschub „alle X min“ | FA-102, FA-106, FA-112, FA-121, FA-76 |
| Finden | „Was passt heute?“ ✓ (E-217, E-218), Filterprofile, Ausstattungs-Check mit Anzahl | FA-105, FA-118, FA-119 |
| Timer | Death By, Ladder, Chipper-Details, eigene Sequenz; Klänge anpassen und importieren; Ansagen (deutsch mit Fachbegriffen, abschaltbar [E-113]), Pacer, Splits, Übergänge | FA-40 (Rest), FA-45, FA-80 bis FA-83, FA-90, FA-91 |
| Auswertung | Belastungsüberblick mit Verläufen und Heatmap, CT-Regionen, Bodenkontakte | FA-55, FA-56, FA-63 |
| Lernen | „Nächstes Mal“-Vorschlag, Referenzwerte aus Workouts, Hinweis „1RM älter als 12 Wochen“ [E-109] | FA-122, FA-39 (Teil) |
| Import | Liftosaur-1RM einmalig, Orte und Geräte aus Liftosaur übernehmen (Schnittstelle liefert sie, F-64) | FA-39 (Teil) |
| Planen | Wochenvorlagen: Woche speichern und wieder einplanen [E-111] | F-82 |
| Übungsbilder | eigene Figur und eigenes Bild je Übung [E-112]; Aussehen der Figur dann entscheiden (F-105, F-106) | 19 |

### Später oder nie

Generator (E-053), KI als Option (z. B. Whiteboard-Foto lesen, nur mit eigenem Schlüssel [E-115]), Athletenprofil mit Beschwerden (FA-33), kg/lb-Umschaltung (NFA-09), Takt und Fernbedienung (FA-85, FA-92).

**Bewusst nicht:** ATP-Import oder ATP-Editor (Wochenziele immer von Hand, E-119), Kraft-Verlauf aus Liftosaur (E-107), Workouts auf die Uhr (E-114), Strava oder Health (E-117), Konten und Server (E-116).

## Reihenfolge beim Bauen [E-088]

Drei Meilensteine, jeder für sich nutzbar:

1. **Timer zuerst:** Ein Workout als fest eingegebene Module abspielen, mit Fokus-Karte, Klängen und Autosave. Damit testet Tobi das wichtigste Risiko (Timer am Handy) im echten Training.
2. **Bibliothek und Editor:** Übungen, Arbeitsgewichte, Ausstattung, Wochenziele, Editor mit Gesamtbilanz, Workout-Bibliothek, Planen.
3. **Danach und Sync:** Erfassung, Steigern, e1RM, GitHub-Sync, Export.

Danach ist der Kreislauf geschlossen, und das MVP ist fertig.

### Meilenstein 2 in Schritten [E-133]

Jeder Schritt ist ein eigener PR, danach sofort auf Pages zum Testen. Gebaut wird nach den gewählten Entwürfen (Canvas „Design-Entwürfe“ und „Entwürfe 2“).

| Schritt | Inhalt | Fertig, wenn |
|---|---|---|
| **M2.1 Grundgerüst und Übungsliste** | Navigation Heute · Bibliothek · Start · Kalender · Profil (E-098), Adressen je Seite (Zurück-Taste am Handy), lokale Datenbank (Dexie) mit Prüfung beim Einlesen (Zod), Startbibliothek mit Pflichtfeldern, Liste „Übungen“ mit Suche und Muster-Filter | Bibliothek öffnet, sucht und filtert; Daten bleiben nach Neuladen |
| M2.2 Steckbrief | Steckbrief ansehen und bearbeiten, eigene Übung anlegen | jede Pflichtangabe änderbar, Zurücksetzen auf Standard |
| M2.3a Gewichte | 1RM, vier Arbeitsgewichte, Startwerte aus dem 1RM, Tempo je Bereich (E-135) | im Steckbrief einstellbar |
| M2.3b Ausstattung | Orte mit Geräten und Gewichten, Körpergewicht im Profil, Runden auf Vorhandenes (E-136) | Lasten im Editor kommen aus Arbeitsgewicht und Ort |
| M2.4a Editor | Module mit Format, Runden, Schema, Übergang; Einträge mit Dosis, Last, Seite; Bibliothek als Blatt; Rückgängig, Autosave, Vollständigkeits-Check; Dauer und Wdh je Muster; Starten im Timer (E-137) | ein AMRAP mit Buy-out am Handy gebaut und gestartet |
| M2.4b Editor | b1 ✓ Briefing = Skizze, Bilanz je Muster und Bereich, Bereitlegen (E-138); b2 ✓ Ziehen am PC und dreispaltige PC-Ansicht mit Tastatur (E-139); b3 ✓ Text-Schnelleingabe und Workout als Text (E-140); Bilanz gegen Wochenziele ✓ (E-144) | ein E3MOM oder AMRAP mit Buy-in am Handy in unter 5 min gebaut und gestartet |
| M2.5 Workout-Bibliothek, Planen, Wochenziele | a ✓ Startbestand (KB-Komplexe, Girls, Heroes; Tobis Workouts per Text), Suche, Herkunft- und Muster-Filter, Verlauf „wie oft, zuletzt“ (E-141); b1 ✓ Woche planen (Kopie je Tag), Kalender-Woche mit Muster-Raster, Heute (E-142); b2 ✓ Monat, „Passt in die Woche“, Verschieben (E-143, E-237), Ziehen am PC später; Plan nur für einen Tag anpassen ✓ (E-183); c ✓ Wochenziele von Hand, Soll im Raster, offene Muster beim Planen und im Editor (E-144) | Kreislauf bis „geplant → gestartet“ geschlossen |

### Meilenstein 3 in Schritten [E-145, E-146]

Gebaut nach Canvas „Entwürfe 3: Danach“, Variante A (eine Seite).

| Schritt | Inhalt | Fertig, wenn |
|---|---|---|
| M3.1 Rechenregeln ✓ | Bewertung am Verlaufseintrag, Ziel-RPE, zu leicht/passt/zu schwer, Steigern/Senken, e1RM-Prüfung (E-145) | Tests grün |
| M3.2 Danach-Seite ✓ | Ergebnis prüfen (AMRAP Runden + Wdh), Wdh und echtes Gewicht je Übung anpassen (E-205, E-213), Sterne (Pflicht), Gesamt-RPE, RPE je Übung mit Gewicht oder Zusatz (E-177) und Angebot direkt darunter, 1RM-Hinweis, „Mehr bewerten“ mit Notiz; übernommen wird erst beim Speichern (E-146) | ein Workout bewertet, Gewicht gesteigert, 1RM angenommen |
| M3.2b Verlauf ✓ | Ergebnis ansehen, bearbeiten, löschen; Verlauf im Workout mit bestem Ergebnis; Reiter „Verlauf“ im Kalender; vergangene Wochen mit allen Workouts (E-180); Reiter „Fortschritt“ je Bewegungsmuster (E-203), Einheiten, Minuten und Belastung je Woche (E-208), Belastung geplant, gegen den eigenen Schnitt und je Muster (E-214), Training ohne Timer nachtragen (E-215); Verlauf je Übung im Steckbrief (E-181) | ein gemachtes Workout im Monat, in der Woche und im Verlauf gefunden |
| M3.3 Sync | Daten-Repo auf GitHub, Token nur für dieses Repo | Handy und PC zeigen denselben Stand |
| M3.4 Export | Verlauf und Bibliothek als Datei | Datei lässt sich wieder einlesen |

## Kritik (ehrlich)

- **Auch dieses MVP ist groß.** Es hat rund 50 Anforderungen. Kleiner geht es kaum, ohne den Kreislauf zu brechen. Darum die drei Meilensteine: Schon nach dem ersten bringt die App Tobi im Training etwas.
- **Die Startbibliothek ist Arbeit.** Die Steckbriefe befüllt Claude (E-048), Tobi muss sie prüfen. Vorschlag: im MVP nur Pflichtfelder, rund 60 Übungen, der Rest wächst mit.
- **Ohne Intervals im MVP** pflegt Tobi den Intervals-Kalender eine Zeit lang weiter von Hand. Das ist bewusst so: Die Intervals-Anbindung hängt am CORS-Test (F-62) und soll das MVP nicht aufhalten.
- **Wochenziele von Hand** sind doppelte Pflege zum ATP. Tobi will das so (E-119); „Vorwoche kopieren“ hält den Aufwand klein.
