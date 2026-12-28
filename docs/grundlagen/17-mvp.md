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
| **Editor** | Module untereinander, einzeln speichern und wieder einsetzen [E-285] (Rolle, Timer, Runden, Rundenpause, Titel, **Wiederholungsschema** wie 21-15-9 mit Faktor je Übung, Übergang inkl. Restzeit-AMRAP [E-102]), Übungen darin (auch dieselbe mehrfach) mit Menge (Wdh, Sekunden, Kalorien, Meter, Max), **Last aus Arbeitsgewicht oder Ziel-RPE** (E-084), Seite, Notiz; Bibliothek daneben mit Muster-Filter und Suche; Drag & Drop (PC) und Antippen (Handy); Rückgängig, Autosave, Vollständigkeits-Check | FA-93, FA-94, FA-95, FA-110, FA-111, FA-114, FA-115, FA-116, FA-89, FA-130 |
| **Gesamtbilanz** | Wdh und Sätze je Muster gegen das Wochen-Soll, Dauer und Brutto-Zeit, geschätzter Session-Load, Lastrundung | FA-96 (ohne Regel-Hinweise) |
| **Workout-Bibliothek** | Startbestand: Tobis Workouts, KB-Komplexe, Girls und Heroes [E-118]; speichern, kopieren, Name, Beschreibung; Liste mit Suche und Filtern [E-244]; Verlauf je Workout mit Ergebnissen und bestem Ergebnis | FA-97, FA-98, FA-101, FA-103 |
| **Planen** | Workout auf einen Tag legen (Kopie, E-061), einfacher Kalender (Woche/Liste), sofort starten | FA-99 (ohne Intervals), FA-54 (einfach) |
| **Timer** | For Time, AMRAP, EMOM/EXMOM, Tabata/Intervalle, Pause; Buy-in/Buy-out als eigene Module; Time Cap; Vorlauf, 3-2-1-Piep, eigener Klang je Ereignis (festes Klangschema), Wake Lock; Pause/Fortsetzen, Übersicht, Finish; Runden tippen; **Fokus-Karte**; Seitenlogik; Briefing; Autosave mit Fortsetzen nach Absturz | FA-40 (Teil), FA-41, FA-42, FA-43, FA-72, FA-77, FA-78, FA-79, FA-84, FA-107, FA-109, FA-120 |
| **Danach** | Ergebnis je Modul (vorausgefüllt), Gesamt-RPE, **RPE je Übung** (≤5 bis 10), Sterne (Pflicht), weitere Bewertung aufklappbar, Notiz; „Nächstes Mal“ mit Vorschlägen zu Wdh, Gewicht, Tempo, Runden und Schema [E-288, E-296]; e1RM-Hinweis | FA-50, FA-100, FA-122, FA-125, FA-127, FA-38 [E-085] |
| **Daten** | lokal zuerst, Sync über das private GitHub-Daten-Repo, Workouts und Übungen als Datei weitergeben [E-263] | FA-65, FA-67, FA-68, FA-53 |
| **Qualität** | offline, Timer-Genauigkeit, Lesbarkeit aus 3 m, große Tipp-Ziele, schnelle Live-Bilanz, deutsche Oberfläche | NFA-01 bis NFA-05, NFA-07, NFA-08 |

**Tabata Timer als Mindeststandard (E-052):** Die Kernfunktionen (Arbeits-/Pausenzeiten, Runden, Zyklen, Vorlauf, Klänge, Bildschirm an) sind im MVP. Ansagen [E-281] und eigene Klänge [E-259] gibt es nicht.

### Beschlossen, aber noch nicht gebaut (Stufe 2)

Die eine Liste für alles, was Tobi beschlossen hat und die App noch nicht kann (P-39). In den anderen Dokumenten steht an solchen Stellen **[später]**. Tobi hat sie am 26.12.2026 Punkt für Punkt durchgesehen [E-259]: **bauen** kommt als Nächstes, „später“ bleibt stehen, Gestrichenes steht unter „Bewusst nicht“. Seine letzten fünf Antworten stehen in E-263, die offenen Punkte zum Timer [E-281] drei zum Planen und Bauen [E-284] und den 10-Sekunden-Test [E-287] hat er am 28.12.2026 gestrichen. Was gebaut ist, verlässt die Liste und steht in der [Spezifikation](../spezifikation/README.md).

| Was | Beschluss | Heute stattdessen | Tobi [E-259, E-263] |
|---|---|---|---|
| **Finden und planen** | | | |
| Standardbibliothek neu aufstellen, gemeinsam mit Tobi: alle gängigen Übungen, The Girls, Heroes, CrossFit Open, etablierte MetCons, KB-Komplexe; erst danach bleibende eigene Workouts | E-275 | Übungen und Workouts zum Testen | später, vor der Fertigstellung |
| Sechs feste Kategorien für Übungen, zum Filtern: Warm-up, Mobility, Skill, Explosiv, Grip, Ohne Sprünge | E-278 | Filter nach Muster, Equipment und Body Focus | mit der neuen Standardbibliothek |
| **Übungen** | | | |
| Varianten Scaled / Rx / Rx+ je Übung | E-066, FA-121 | echtes Gewicht und echte Wdh nach dem Workout (E-213) | später, vorerst behalten [E-287] |
| Kurze Beschreibung mit Bewegungsstandard und Video-Link je Übung | FA-35, E-287 | ein Hinweis je Übung, auch im Timer | mit der neuen Standardbibliothek |
| **Nach dem Workout** | | | |
| Bodenkontakte und Gewebebelastung über alle Sportarten, mit Liftosaur und Intervals | E-263, FA-26, FA-55, FA-63 | Fortschritt je Muster und als Figur je Körperregion (E-291) | später |
| **Daten** | | | |
| Sync über das private Daten-Repo | E-029, M3.3 | jedes Gerät hat seine eigenen Daten | später |
| Workouts und Übungen an andere weitergeben: Datei, in der man auswählt, was hineinkommt | E-263, E-117, M3.4 | ein Workout über „Als Text“ kopieren, der andere fügt es dort ein (E-140); eigene Übungen legt er selbst an | später |
| Intervals.icu: Kalender, Ergebnis anhängen, andere Einheiten grau | E-011, E-026, E-032, E-034, E-106, E-108 | von Hand; hängt am CORS-Test (F-62) | später |
| Liftosaur: 1RM holen, auch wenn die Namen abweichen, und die Muster absolvierter Krafteinheiten für die Planung | E-259, FA-39 | von Hand eintragen; Krafttage fehlen in der Planung | später |

### Später oder nie

Generator (E-053), KI als Option (z. B. Whiteboard-Foto lesen, nur mit eigenem Schlüssel [E-115]), Athletenprofil mit Beschwerden (FA-33), kg/lb-Umschaltung (NFA-09), Notiz mitten im Workout (FA-85).

**Idee für später: Kurs als Coach** (Tobi, 28.12.2026: „erst einmal für später“). Wer in einer Box einen Kurs gibt, sucht oder baut das Workout in der App und startet es über den Timer, ohne selbst mitzumachen. Es kommt mit einem Hinweis wie „Coach“ in den Verlauf und zählt nicht für den Fortschritt.

- **Vorschlag von Claude [Annahme]:** Im Briefing wählt man „Mitmachen“ (voreingestellt) oder „Coachen“. Bei For Time und AMRAP tippt man keine Runden, danach gibt es nur eine Notiz statt RPE und Ergebnis. Der Eintrag lässt sich filtern und umstellen; auch geplante Kurse zählen nicht. Rx-Gewichte kämen mit Scaled / Rx, der große Bildschirm mit dem Sync. Keine Teilnehmerlisten und keine Ergebnisse der Teilnehmer.
- **Vor dem Bauen zu klären:** Gibt Tobi selbst Kurse, oder ist es für andere Nutzer? Schaut der Kurs auf einen Bildschirm, oder nutzt nur der Coach die App?

**Bewusst nicht:** ATP-Import oder ATP-Editor (Wochenziele immer von Hand, E-119), Sätze und Gewichte aus Liftosaur anzeigen (E-107), Orte aus Liftosaur (E-259), Workouts auf die Uhr (E-114), Strava oder Health (E-117), Konten und Server (E-116).

**Am 26.12.2026 gestrichen [E-259]**, mit dem, was stattdessen geht: eigene Klangdateien, Tasten und Zeitformat im Timer (vier Lautstärken) · Zählrichtung umschalten (mit Cap steht „Cap noch 4:10“ daneben) · Wdh als Bereich (eine Zahl oder Max) · Übungen im Intervall blockweise (zwei Module) · nur eine Seite trainieren (Notiz an der Übung) · Pacing-Tipp und Beschreibung je Modul (Beschreibung des Workouts, Notiz je Übung) · Tags, Favorit und Archiv (Kategorien, Sterne, Sortieren, seit E-273 eigene Sammlungen) · Umplanen durch Ziehen am PC („Umplanen“, dann der Tag) · Übungsbilder · verwandte Übungen teilen Werte · Grenzen der Bereiche je Übung · Push und Pull mit eigenen Zielen je Richtung (der Fortschritt zeigt sie).

**Am 28.12.2026 gestrichen [E-281]**, mit dem, was stattdessen geht: Ansagen (Klänge und Vibration; die Pause zeigt schon die nächste Übung) · Pacer, auch als Vergleich mit dem letzten Mal im Timer (Zeit je Runde nach dem Workout) · Vorbereitung je Übung (ein Wert für alle im Profil) · Takt je Wdh und alle X Sekunden (3-2-1 und Endspurt) · Handy als Fernbedienung und Bluetooth-Taste (am PC die Leertaste).

**Ebenfalls am 28.12.2026 gestrichen [E-284]**, mit dem, was stattdessen geht: Wochenvorlagen (Vorschläge für alle freien Tage, Ziele der Vorwoche kopieren) · Filterprofile (Filter bleiben in der Bibliothek an [E-276], eigene Sammlungen [E-273]) · Module einklappen und am PC als Ganzes ziehen (↑ ↓ im Blatt des Moduls).

**Und am 28.12.2026 gestrichen [E-287]:** 10-Sekunden-Test fürs Tempo (geeichte Start-Tempi [E-251], im Steckbrief von Hand änderbar).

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
| **M2.1 Grundgerüst und Übungsliste** | Navigation Heute · Bibliothek · Start · Kalender · Profil (E-098), Adressen je Seite (Zurück-Taste am Handy), lokale Datenbank (Dexie) mit Prüfung beim Einlesen, Startbibliothek mit Pflichtfeldern, Liste „Übungen“ mit Suche und Muster-Filter | Bibliothek öffnet, sucht und filtert; Daten bleiben nach Neuladen |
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
| M3.2 Danach-Seite ✓ | Ergebnis prüfen (AMRAP Runden + Wdh), Wdh und echtes Gewicht je Übung anpassen (E-205, E-213), Sterne (Pflicht), Gesamt-RPE, RPE je Übung, „Nächstes Mal“ für Wdh, Gewicht, Tempo, Runden und Schema (E-288, E-296), 1RM-Hinweis, „Mehr bewerten“ mit Notiz; übernommen wird erst beim Speichern (E-146) | ein Workout bewertet, Gewicht gesteigert, 1RM angenommen |
| M3.2b Verlauf ✓ | Ergebnis ansehen, bearbeiten, löschen; Verlauf im Workout mit bestem Ergebnis; Reiter „Verlauf“ im Kalender; vergangene Wochen mit allen Workouts (E-180); Reiter „Fortschritt“ je Bewegungsmuster (E-203), Einheiten, Minuten und Belastung je Woche (E-208), Belastung geplant, gegen den eigenen Schnitt und je Muster (E-214), Training ohne Timer nachtragen (E-215); Verlauf je Übung im Steckbrief (E-181) | ein gemachtes Workout im Monat, in der Woche und im Verlauf gefunden |
| M3.3 Sync | Daten-Repo auf GitHub, Token nur für dieses Repo | Handy und PC zeigen denselben Stand |
| M3.4 Weitergeben | ausgewählte Workouts und Übungen als Datei (E-263); die Sicherung ist der Sync | ein anderer liest die Datei ein und hat dieselben Workouts |

## Kritik (ehrlich)

- **Größter Schwachpunkt sind die Daten:** Ohne Sync liegt alles nur auf einem Gerät. Geht es verloren oder räumt der Browser auf, sind Workouts, Verlauf und Gewichte weg. Tobi hat ihn bewusst nach hinten gestellt; vor der ersten echten Trainingsplanung sollte er stehen.
- **Die Startbibliothek ist noch ungeprüft.** Claude hat rund 100 Steckbriefe befüllt (E-048); Tobi will sie vor der ersten vollständigen Version gemeinsam durchgehen.
- **Ohne Intervals im MVP** pflegt Tobi den Intervals-Kalender eine Zeit lang weiter von Hand. Das ist bewusst so: Die Intervals-Anbindung hängt am CORS-Test (F-62) und soll das MVP nicht aufhalten.
- **Wochenziele von Hand** sind doppelte Pflege zum ATP. Tobi will das so (E-119); „Vorwoche kopieren“ hält den Aufwand klein.
