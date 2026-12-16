# 17 – MVP: die erste nutzbare Version

_Status: v0.2 – von Tobi bestätigt [E-086, E-088]: Umfang und Meilensteine gelten. Die Erfolgskriterien sind noch Vorschlag [F-03]._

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

## Erfolgskriterien für das MVP [Annahme, F-03]

1. Tobi macht **vier Wochen lang alle MetCons** mit der App, ohne einen anderen Timer.
2. Ein Workout wie seine Beispiel-Workouts (E3MOM, AMRAP mit Buy-in/Buy-out) ist **am Handy in unter 5 Minuten** gebaut.
3. Die Erfassung nach dem Workout dauert **unter einer Minute** (E-085).
4. **Kein Datenverlust**: kein Absturz, Neuladen oder Gerätewechsel verliert ein Workout, einen Zwischenstand oder ein Ergebnis.
5. Handy und PC zeigen denselben Stand (Sync, E-029).

## Umfang

### Im MVP (Stufe 1)

| Bereich | Was | Anforderungen |
|---|---|---|
| **Bibliothek** | Startbibliothek mit den Übungen aus Tobis Beispiel-Workouts plus gängigen MC-Übungen, Steckbrief mit Pflichtfeldern (Name englisch, Hauptmuster, Nebenmuster mit Faktor, Messart, Gerät, uni-/bilateral, Tempo je Arbeitsgewicht-Bereich als Standardwert [E-099]), dauerhafter Hinweis; eigene Übungen anlegen; **Meine Übungen** | FA-30 (Pflichtfelder), FA-31, FA-64, FA-66, FA-87 (Teil), FA-88, FA-117 (ohne Vorschläge) |
| **Gewichte** | 1RM je Übung eingeben; **vier Arbeitsgewichte** Heavy/Moderate/Light/Volume direkt einstellbar; einmalige Startwerte aus dem 1RM | FA-124, FA-126 |
| **Ausstattung** | Eigene Orte mit vorhandenen Gewichten und Anzahl (KB, DB, Scheiben, feste Gewichte), Übung ↔ Gerät je Ort; Lasten auf Vorhandenes runden; Körpergewicht im Profil und „Körpergewicht einrechnen“ am Gerät [E-099] | FA-32, FA-70 (ohne Anzahl-Prüfung) |
| **Wochenziele** | ATP-Wochenziele je Woche **von Hand** eingeben: MC-Einheiten und -Minuten, Einheiten je Muster, optional Wdh-Ziel (E-088); Vorwoche kopieren; je Muster „zuletzt vor X Tagen“ und Wdh dieser Woche | FA-128, FA-129 [E-083] |
| **Editor** | Module untereinander (Rolle, Timer, Runden, Rundenpause, Titel, **Wiederholungsschema** wie 21-15-9 mit Faktor je Übung, Übergang inkl. Restzeit-AMRAP [E-102]), Übungen darin (auch dieselbe mehrfach) mit Dosierung (Wdh, Sekunden, Cal/m, Max Reps, Bereich), **Last aus Arbeitsgewicht oder Ziel-RPE** (E-084), Seite, Notiz; Bibliothek daneben mit Muster-Filter und Suche; Drag & Drop (PC) und Antippen (Handy); Rückgängig, Autosave, Vollständigkeits-Check | FA-93, FA-94, FA-95, FA-108, FA-110, FA-111, FA-114, FA-115, FA-116, FA-89, FA-130 |
| **Gesamtbilanz** | Wdh und Sätze je Muster gegen das Wochen-Soll, Dauer und Brutto-Zeit, geschätzter Session-Load, Lastrundung | FA-96 (ohne Regel-Hinweise) |
| **Workout-Bibliothek** | speichern, kopieren, Name, Beschreibung, Tags; Liste mit Suche und Muster-Filter; Verlauf je Workout mit Ergebnissen und Bestergebnis | FA-97, FA-98, FA-101, FA-103 |
| **Planen** | Workout auf einen Tag legen (Kopie, E-061), einfacher Kalender (Woche/Liste), sofort starten | FA-99 (ohne Intervals), FA-54 (einfach) |
| **Timer** | For Time, AMRAP, EMOM/EXMOM, Tabata/Intervalle, Pause; Buy-in/Buy-out als eigene Module; Time Cap; Zählrichtung; Vorlauf, 3-2-1-Piep, eigener Klang je Ereignis (festes Klangschema), Wake Lock; Pause/Fortsetzen, Übersicht, Finish; Runden tippen; **Fokus-Karte**; Seitenlogik; Briefing; Autosave mit Fortsetzen nach Absturz | FA-40 (Teil), FA-41, FA-42, FA-43, FA-72, FA-77, FA-78, FA-79, FA-84, FA-107, FA-109, FA-120 |
| **Danach** | Ergebnis je Modul (vorausgefüllt), Session-RPE, **ein Regler je Übung**, Sterne (Pflicht), weitere Bewertung aufklappbar, Notiz; Steigern/Senken anbieten; e1RM-Hinweis | FA-50, FA-100, FA-125, FA-127, FA-38 [E-085] |
| **Daten** | lokal zuerst, Sync über das private GitHub-Daten-Repo, Export als Datei | FA-65, FA-67, FA-68, FA-53 |
| **Qualität** | offline, Timer-Genauigkeit, Lesbarkeit aus 3 m, große Tipp-Ziele, schnelle Live-Bilanz, deutsche Oberfläche | NFA-01 bis NFA-05, NFA-07, NFA-08 |

**Tabata Timer als Mindeststandard (E-052):** Die Kernfunktionen (Arbeits-/Pausenzeiten, Runden, Zyklen, Vorlauf, Klänge, Bildschirm an) sind im MVP. Eigene Klänge importieren und Vorlesen folgen in Stufe 2 [Annahme]. Bis dahin bleibt Tobis Tabata Timer als Rückfall.

### Stufe 2 (direkt danach)

| Bereich | Was | Anforderungen |
|---|---|---|
| Intervals.icu | Kalendereintrag, Rückschreiben, eigene Aktivität ohne Uhr | FA-28, FA-49, FA-60, FA-69, FA-73 |
| Schneller bauen | Text-Schnelleingabe, Modul-Bibliothek, Varianten Scaled/Rx/Rx+, Einschub „alle X min“ | FA-102, FA-106, FA-112, FA-121, FA-76 |
| Finden | „Was passt heute?“, Filterprofile, Ausstattungs-Check mit Anzahl | FA-105, FA-118, FA-119 |
| Timer | Death By, Ladder, Chipper-Details, eigene Sequenz; Klänge anpassen und importieren; Ansagen, Pacer, Splits, Übergänge | FA-40 (Rest), FA-45, FA-80 bis FA-83, FA-90, FA-91 |
| Auswertung | Belastungsüberblick mit Verläufen und Heatmap, CT-Regionen, Bodenkontakte | FA-55, FA-56, FA-63 |
| Lernen | „Nächstes Mal“-Vorschlag, Referenzwerte aus Workouts | FA-122, FA-39 (Teil) |
| Import | Liftosaur-1RM einmalig | FA-39 (Teil) |

### Später oder nie

Generator (E-053), Wochenvorlagen (F-82), ATP-Import aus Datei, Kontext anderer Sportarten im Kalender (F-40), Benchmarks als Startbestand (FA-104), Athletenprofil mit Beschwerden (FA-33), kg/lb-Umschaltung (NFA-09), Takt und Fernbedienung (FA-85, FA-92).

## Reihenfolge beim Bauen [E-088]

Drei Meilensteine, jeder für sich nutzbar:

1. **Timer zuerst:** Ein Workout als fest eingegebene Module abspielen, mit Fokus-Karte, Klängen und Autosave. Damit testet Tobi das wichtigste Risiko (Timer am Handy) im echten Training.
2. **Bibliothek und Editor:** Übungen, Arbeitsgewichte, Ausstattung, Wochenziele, Editor mit Gesamtbilanz, Workout-Bibliothek, Planen.
3. **Danach und Sync:** Erfassung, Steigern, e1RM, GitHub-Sync, Export.

Danach ist der Kreislauf geschlossen, und das MVP ist fertig.

## Kritik (ehrlich)

- **Auch dieses MVP ist groß.** Es hat rund 50 Anforderungen. Kleiner geht es kaum, ohne den Kreislauf zu brechen. Darum die drei Meilensteine: Schon nach dem ersten bringt die App Tobi im Training etwas.
- **Die Startbibliothek ist Arbeit.** Die Steckbriefe befüllt Claude (E-048), Tobi muss sie prüfen. Vorschlag: im MVP nur Pflichtfelder, rund 60 Übungen, der Rest wächst mit.
- **Ohne Intervals im MVP** pflegt Tobi den Intervals-Kalender eine Zeit lang weiter von Hand. Das ist bewusst so: Die Intervals-Anbindung hängt am CORS-Test (F-62) und soll das MVP nicht aufhalten.
- **Wochenziele von Hand** sind doppelte Pflege zum ATP. Die Funktion „Vorwoche kopieren“ hält den Aufwand klein; eine Austauschdatei aus dem ATP bleibt eine spätere Möglichkeit.

## Offene Punkte

- Soll je Muster: MC-Einheiten wie im ATP, optional Wdh-Ziel [E-088].
- Erfolgskriterien bestätigen [F-03].
