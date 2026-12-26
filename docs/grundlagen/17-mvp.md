# 17 – MVP: die erste nutzbare Version

_Status: gültig, von Tobi bestätigt [E-086, E-088, E-104]. Gebaut wird seit E-120: Meilenstein 1 (Timer) und 2 (Bibliothek und Editor) stehen, von Meilenstein 3 fehlen Sync (M3.3) und Export (M3.4), beide von Tobi zurückgestellt. Was die App genau tut, steht in der [Spezifikation](../spezifikation/README.md)._

## Was „MVP“ heißt

**MVP = Minimum Viable Product**, die kleinste Version der App, die Tobi **wirklich im Training nutzen** kann und die schon den ganzen Kernkreislauf abdeckt. Alles andere kommt danach in Ausbaustufen. Ziel: früh echte Erfahrung sammeln, statt monatelang an 100 Funktionen zu bauen, von denen einige sich im Alltag als unwichtig herausstellen.

Ein MVP ist **kein Prototyp**: Was drin ist, ist fertig, getestet und zuverlässig (E-078, E-082). Es fehlen nur Funktionen, nicht Qualität.

## Maßstab: der Kernkreislauf aus dem Leitbild [E-065, E-086]

```
 Bibliothek          Editor               Timer                 Danach               Bibliothek
 (Übungen,     ──►   Workout aus     ──►  starten, geführt ──►  Ergebnis,       ──►  speichern,
 Gewichte,           Modulen bauen,       werden (Fokus,         RPE je Übung,        anpassen,
 Orte)               Gesamtbilanz         Klänge, Runden)        Sterne               kopieren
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

Gebaut bis auf die Zeile „Daten“ (Sync, Export). Einzelheiten, die beschlossen sind und noch fehlen, stehen in der [Liste darunter](#beschlossen-aber-noch-nicht-gebaut-stufe-2).

| Bereich | Was | Anforderungen |
|---|---|---|
| **Bibliothek** | Startbibliothek mit den Übungen aus Tobis Beispiel-Workouts plus gängigen MC-Übungen, Steckbrief mit Pflichtfeldern (Name englisch, ein oder mehrere Bewegungsmuster, Einheiten mit Tempo [E-099, E-169], Equipment, einseitig), dauerhafter Hinweis; eigene Übungen anlegen | FA-30 (Pflichtfelder), FA-31, FA-64, FA-66, FA-87 (Teil), FA-88 |
| **Gewichte** | 1RM je Übung eingeben; **vier Arbeitsgewichte** Heavy/Moderate/Light/Volume direkt einstellbar; einmalige Startwerte aus dem 1RM | FA-124, FA-126 |
| **Ausstattung** | Eigene Orte mit vorhandenen Gewichten und Anzahl (KB, DB, Scheiben, feste Gewichte), das Equipment am Ort wählt die Automatik [E-168]; Lasten auf Vorhandenes runden; Körpergewicht im Profil, Zusatz und Hilfe im Steckbrief und Editor [E-156 bis E-158] | FA-32, FA-70 (ohne Anzahl-Prüfung) |
| **Wochenziele** | ATP-Wochenziele je Woche **von Hand** eingeben: Einheiten und Minuten [E-193], Einheiten je Muster, optional Wdh-Ziel (E-088); Vorwoche kopieren; je Muster „zuletzt vor X Tagen“ und Wdh dieser Woche | FA-128, FA-129 [E-083] |
| **Editor** | Module untereinander (Rolle, Timer, Runden, Rundenpause, Titel, **Wiederholungsschema** wie 21-15-9 mit Faktor je Übung, Übergang inkl. Restzeit-AMRAP [E-102]), Übungen darin (auch dieselbe mehrfach) mit Menge (Wdh, Sekunden, Kalorien, Meter, Max), **Last aus Arbeitsgewicht oder Ziel-RPE** (E-084), Seite, Notiz; Bibliothek daneben mit Muster-Filter und Suche; Drag & Drop (PC) und Antippen (Handy); Rückgängig, Autosave, Vollständigkeits-Check | FA-93, FA-94, FA-95, FA-110, FA-111, FA-114, FA-115, FA-116, FA-89, FA-130 |
| **Gesamtbilanz** | Wdh und Sätze je Muster gegen das Wochen-Soll, Dauer und Brutto-Zeit, geschätzter Session-Load, Lastrundung | FA-96 (ohne Regel-Hinweise) |
| **Workout-Bibliothek** | Startbestand: Tobis Workouts, KB-Komplexe, Girls und Heroes [E-118]; speichern, kopieren, Name, Beschreibung; Liste mit Suche und Filtern [E-244]; Verlauf je Workout mit Ergebnissen und bestem Ergebnis | FA-97, FA-98, FA-101, FA-103 |
| **Planen** | Workout auf einen Tag legen (Kopie, E-061), einfacher Kalender (Woche/Liste), sofort starten | FA-99 (ohne Intervals), FA-54 (einfach) |
| **Timer** | For Time, AMRAP, EMOM/EXMOM, Tabata/Intervalle, Pause; Buy-in/Buy-out als eigene Module; Time Cap; Vorlauf, 3-2-1-Piep, eigener Klang je Ereignis (festes Klangschema), Wake Lock; Pause/Fortsetzen, Übersicht, Finish; Runden tippen; **Fokus-Karte**; Seitenlogik; Briefing; Autosave mit Fortsetzen nach Absturz | FA-40 (Teil), FA-41, FA-42, FA-43, FA-72, FA-77, FA-78, FA-79, FA-84, FA-107, FA-109, FA-120 |
| **Danach** | Ergebnis je Modul (vorausgefüllt), Gesamt-RPE, **RPE je Übung** (≤5 bis 10), Sterne (Pflicht), weitere Bewertung aufklappbar, Notiz; Steigern/Senken anbieten; e1RM-Hinweis | FA-50, FA-100, FA-125, FA-127, FA-38 [E-085] |
| **Daten** | lokal zuerst, Sync über das private GitHub-Daten-Repo, Export als Datei | FA-65, FA-67, FA-68, FA-53 |
| **Qualität** | offline, Timer-Genauigkeit, Lesbarkeit aus 3 m, große Tipp-Ziele, schnelle Live-Bilanz, deutsche Oberfläche | NFA-01 bis NFA-05, NFA-07, NFA-08 |

**Tabata Timer als Mindeststandard (E-052):** Die Kernfunktionen (Arbeits-/Pausenzeiten, Runden, Zyklen, Vorlauf, Klänge, Bildschirm an) sind im MVP. Eigene Klänge und Vorlesen sind beschlossen, aber nicht gebaut (Liste unten).

### Beschlossen, aber noch nicht gebaut (Stufe 2)

Die eine Liste für alles, was Tobi beschlossen hat und die App noch nicht kann (P-39). In den anderen Dokumenten steht an solchen Stellen **[später]**. „Vorschlag“ ist Claudes Meinung [Annahme]: Streichen, vorziehen oder so lassen entscheidet Tobi. Was gebaut ist, verlässt die Liste und steht in der [Spezifikation](../spezifikation/README.md).

| Was | Beschluss | Heute stattdessen | Vorschlag |
|---|---|---|---|
| **Editor und Timer** | | | |
| Einschub: alle X Minuten eine Übung, während das Workout weiterläuft | E-042, FA-76 | geht nicht | bauen, dafür gibt es keinen Ersatz |
| EMOM im Wechsel: ungerade Minuten A, gerade Minuten B | E-012, FA-40 | jedes Fenster eine ganze Runde (E-039); im Wechsel nur als „Intervalle 16 × 60/0“ | bauen, steht so in Tobis Trainingsplan |
| Gewicht je Runde steigern oder senken | E-102, E-125 | Mengen je Runde über das Schema; Gewicht nur mit einem Modul je Stufe | bauen |
| Death By als Vorlage | E-102, FA-40 | EMOM mit Schema „1 bis 10“, von Hand beenden, wenn es nicht mehr geht | bauen, klein |
| Klang für letzte Runde, Halbzeit und Seitenwechsel | E-051, FA-90 | Start, Pause, 3-2-1, Endspurt, Haltezeit und Ende klingen verschieden | nur die letzte Runde |
| Ansagen („Gleich 15 KB Swing“), abschaltbar | E-113, FA-82 | Klänge und Vibration | später |
| Eigene Klänge importieren, Tasten und Zeitformat im Timer wählen | E-052, FA-91 | vier Lautstärken, feste Tasten | streichen |
| PC-Timer quer: große Uhr links, Runde rechts | E-103 | derselbe Aufbau wie am Handy, 640 px breit | bauen, mit Entwurf vorher |
| Pacer: vor oder hinter Plan | E-045, FA-80 | Zeit je Runde nach dem Workout | später |
| Zählrichtung je Timer umschalten | E-014 | For Time zählt hoch, AMRAP runter; mit Cap steht „Cap noch 4:10“ daneben | streichen |
| Vorbereitung je Übung | E-123 | ein Wert für alle im Profil | streichen |
| Wdh-Bereich als Dosis (8–12) | FA-108 | eine Zahl, oder Max mit Ziel-RPE | streichen |
| Übungen im Intervall blockweise oder in eigener Folge | E-054, FA-107 | reihum; blockweise mit zwei Modulen | streichen |
| Arbeitszeit je Runde bei Intervallen (60-45-30) | E-102 | ein Modul je Stufe (E-184) | streichen |
| Nur eine Seite einer einseitigen Übung | E-028, FA-66 | „Seite je Runde“ oder eine Notiz an der Übung | streichen |
| Module einklappen und am PC als Ganzes ziehen | FA-110 | ↑ ↓ im Blatt des Moduls | streichen |
| Pacing-Tipp im Briefing | E-045, FA-79 | geschätzte Zeit und Runden je Modul, Beschreibung des Workouts | streichen |
| Beschreibung je Modul | FA-101 | Titel des Moduls, Notiz je Übung, Beschreibung des Workouts | streichen |
| **Finden und planen** | | | |
| Workouts sortieren (lange nicht gemacht, beste) | FA-97 | „3× · vor 2 Tagen“ in jeder Zeile, Filter (E-244) | bauen, klein |
| Filterprofile speichern | E-064, FA-118, FA-119 | Filter bleiben stehen, bis man die Seite neu öffnet | später |
| Module speichern und in andere Workouts einsetzen | FA-102, FA-112 | Modul duplizieren, Workout kopieren (E-252) | später |
| Tags, Favorit, Archiv für Workouts | FA-97 | Kategorien (E-244), Löschen | streichen |
| Wochenvorlagen: eine Woche speichern und wieder einplanen | E-111 | Ziele der Vorwoche kopieren, Vorschläge für alle freien Tage | später |
| Ziehen am PC in Planen | E-095 | „Umplanen“ mit einem Tipp auf den Tag (E-237) | streichen |
| **Übungen** | | | |
| Übungsbilder: Figur und eigenes Bild | E-112, [19](19-uebungsbilder.md) | keine Bilder | später |
| Varianten Scaled / Rx / Rx+ je Übung | E-066, FA-121 | echtes Gewicht und echte Wdh nach dem Workout (E-213) | streichen |
| Varianten einer Übung erben ihre Werte | E-047, FA-87 | jede Übung hat eigene Werte | streichen |
| Grenzen der Bereiche je Übung verschieben | E-126 | dieselben Grenzen für alle Übungen | streichen |
| 10-Sekunden-Test fürs Tempo | E-100 | geeichte Start-Tempi (E-251), von Hand änderbar | streichen |
| Hinweis „1RM älter als 12 Wochen“ | E-109 | das Datum steht am 1RM | bauen, klein |
| Weitere Bestwerte je Übung: Max-Wdh, Haltezeit, Pace | E-022, FA-36 | nur 1RM; ohne 1RM keine Last nach Ziel-RPE | später |
| Push und Pull getrennt zählen, Ziele je Richtung | E-021, E-025 | ein Muster; der Fortschritt zeigt die Richtung | streichen |
| Übungen oder Muster eine Zeit lang ausschließen | FA-74 | geht nicht; Vorschläge und Bibliothek zeigen alles | später |
| Bewegungsstandard, Beschreibung und Video je Übung | FA-35 | ein Hinweis je Übung, auch im Timer | streichen |
| **Nach dem Workout** | | | |
| Pausenanteil aus Ergebnissen lernen | E-099 | fester Anteil von 40 % | bauen: macht alle Zeiten persönlich |
| „Nächstes Mal“ über das Gewicht hinaus (Wdh, Runden, erst mehr Wdh und dann mehr Gewicht) | E-068, FA-122, FA-125 | Steigern oder Senken je Übung, 1RM-Hinweis | später |
| Zeit bei For Time korrigieren | E-043, FA-78 | die Zeit kommt aus dem Timer; Runden und Wdh sind änderbar | bauen, klein |
| Rundenzeiten auswerten (schnellste, langsamste, Abfall) und 1RM im Verlauf zeigen | FA-52, FA-81 | Zeit je Runde steht im Ergebnis, das Datum am 1RM | später |
| Heatmap, CT-Regionen, Bodenkontakte, Gewebebelastung über alle Sportarten | FA-26, FA-55, FA-56, FA-63 | Fortschritt je Muster, Belastung je Woche und Muster | später |
| **Daten** | | | |
| Sync über das private Daten-Repo | E-029, M3.3 | jedes Gerät hat seine eigenen Daten | von Tobi zurückgestellt |
| Export als Datei | E-117, M3.4 | – | von Tobi zurückgestellt |
| Intervals.icu: Kalender, Ergebnis anhängen, andere Einheiten grau | E-011, E-026, E-032, E-034, E-106, E-108 | von Hand; hängt am CORS-Test (F-62) | nach dem Sync |
| Liftosaur: 1RM und Orte einmal übernehmen | E-023, E-073, FA-39 | von Hand eintragen | nach dem Sync |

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

- **Größter Schwachpunkt sind die Daten:** Ohne Sync und Export liegt alles nur auf einem Gerät. Geht es verloren oder räumt der Browser auf, sind Workouts, Verlauf und Gewichte weg. Tobi hat beides bewusst nach hinten gestellt; vor der ersten echten Trainingsplanung sollte wenigstens der Export stehen.
- **Die Startbibliothek ist noch ungeprüft.** Claude hat rund 100 Steckbriefe befüllt (E-048); Tobi will sie vor der ersten vollständigen Version gemeinsam durchgehen.
- **Die Liste oben ist lang.** Etwa ein Drittel schlägt Claude zum Streichen vor. Jeder gestrichene Punkt macht die App klarer und spart Pflege.
- **Ohne Intervals im MVP** pflegt Tobi den Intervals-Kalender eine Zeit lang weiter von Hand. Das ist bewusst so: Die Intervals-Anbindung hängt am CORS-Test (F-62) und soll das MVP nicht aufhalten.
- **Wochenziele von Hand** sind doppelte Pflege zum ATP. Tobi will das so (E-119); „Vorwoche kopieren“ hält den Aufwand klein.
