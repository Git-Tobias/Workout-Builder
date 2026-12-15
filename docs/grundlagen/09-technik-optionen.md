# 09 – Technik-Optionen

_Status: Entwurf v0.1 – **keine Entscheidung**. Dient nur dazu, die richtigen Fragen zu stellen. Die Entscheidung fällt in Phase 2._

## Entscheidungskriterien

1. Auf welchen Geräten wird trainiert? [F-17, F-20]
2. Zuverlässigkeit von Timer, Audio und Wake Lock im Hintergrund.
3. Offline-Fähigkeit [F-21].
4. Aufwand für Entwicklung und Wartung (wer pflegt den Code langfristig?) [F-24].
5. Verteilung: nur für Tobi, für Athleten, im App Store? [F-01]
6. Integrationen: Intervals.icu, Liftosaur, Sportuhr/Brustgurt [F-23, F-31].

## Plattform-Optionen

| Option | Vorteile | Nachteile |
|---|---|---|
| **Progressive Web App (PWA)** | Eine Codebasis für alle Geräte, kein App Store nötig, schnell iterierbar, auch auf Tablet/TV im Browser | Audio und Timer im Hintergrund auf iOS eingeschränkt; begrenzter Zugriff auf Health/Watch |
| **Cross-Platform nativ (React Native/Expo, Flutter)** | Echte App, gute Hintergrund-/Audio-Kontrolle, Health-Integrationen möglich, eine Codebasis | Store-Prozesse, mehr Setup, Builds |
| **Nativ (Swift/Kotlin)** | Beste Integration (Apple Watch, Live Activities, Health) | Zwei Codebasen bzw. Festlegung auf eine Plattform |

**[Annahme]** Sinnvoller Weg könnte sein: Fachlogik (Generator, Timer-Modell, Datenmodell) als plattformunabhängiger Kern, zuerst eine PWA für schnelles Ausprobieren, später ggf. native Hülle. Das hängt jetzt vor allem an F-45 (siehe unten).

## Pulsgurt und Plattform [E-015, E-016]

Gesetzt: Smartphone **und** Desktop/Laptop, Pulsgurt per Bluetooth. Der Knackpunkt ist Bluetooth:

| Umgebung | Bluetooth-Pulsgurt im Browser (Web Bluetooth) | Stand Dezember 2026 |
|---|---|---|
| Chrome / Edge auf Windows, macOS, Linux | ja | unterstützt |
| Chrome auf Android | ja | unterstützt |
| Safari (macOS, iPhone, iPad) | **nein** | nicht unterstützt (nur über Dritt-Apps als Umweg) |
| Firefox | **nein** | nicht unterstützt |

Quellen: [caniuse Web Bluetooth](https://caniuse.com/web-bluetooth), [Implementierungsstatus der Spezifikation](https://raw.githubusercontent.com/whatwg/bluetooth/main/implementation-status.md).

**Folgerung:**
- **Android-Smartphone + PC/Laptop mit Chrome/Edge:** Eine **Web-App (PWA)** reicht für alles, eine Codebasis.
- **iPhone:** Für den Pulsgurt am Handy braucht es eine **native App** (z. B. React Native/Expo, Flutter oder Swift). Der PC-Teil könnte trotzdem Web bleiben, oder man nimmt ein Framework, das Mobil und Desktop abdeckt.
- Deshalb ist die wichtigste Technikfrage jetzt: **iPhone oder Android?** [F-45]

Weitere Punkte:
- Viele Brustgurte erlauben mehrere Bluetooth-Verbindungen gleichzeitig (z. B. Uhr + App) – modellabhängig [F-46].
- Timer im Hintergrund und Bildschirm-an (Wake Lock) sind am PC unkritisch, am Smartphone im Browser eingeschränkter als nativ.

## Bestehende Werkzeuge in Tobis Umfeld [F-31]

| Werkzeug | Rolle heute | Schnittstelle | Mögliche Rolle für den Workout Builder |
|---|---|---|---|
| **ATP (Excel)** | Jahres-/Wochenziele | Datei; Tokens als JSON | Quelle der Wochenziele (über Austauschformat, siehe [04](04-annual-training-plan.md)) |
| **Intervals.icu** | Ausdauer-Planung, Workouts, Analyse | MCP-Connector (Beta), REST-API | **Kalender-Übersicht der MC-Workouts (E-009)**; Quelle für Kontext (geplante/absolvierte Ausdauer, Wellness) |
| **Liftosaur** | Kraftprogramme, Gewichte, Tracking | REST-API mit Liftoscript (Premium vorhanden) | Kein Ziel (E-009); evtl. Quelle für aktuelle Lasten/1RMs und geplante schwere Tage [F-31] |
| Sportuhr + Brustgurt | Aufzeichnung, HF, HRV | über Intervals.icu | Herzfrequenz im MetCon, Tagesform (HRV) |

**Entschieden [E-009]:** Der Builder macht MetCon (Generator + Timer) selbst und schreibt eine Übersicht in den Intervals.icu-Kalender. Kraft und Ausdauer bleiben in ihren Werkzeugen.

## Daten

- **Local-first:** Daten liegen auf dem Gerät; optionaler Sync später.
- Bewegungsbibliothek und Regeln als **versionierte Daten** (z. B. strukturierte Dateien im Repo), damit sie ohne Code-Änderung gepflegt werden können.
- Export/Import (JSON/CSV) von Anfang an mitdenken.

## KI-Anbindung (optional)

- Sprachmodell nur für optionale Funktionen (Freitext, Erklärungen, Import), nicht für den Kern.
- Benötigt Internet, API-Schlüssel und verursacht laufende Kosten – muss bewusst entschieden werden [F-02].

## Kritik

- Die Wahl „Web vs. nativ“ entscheidet sich am Timer im Hintergrund und am Display-Setup im Training. Diese Fragen zuerst beantworten, nicht die Lieblings-Technologie.
- Das Repo ist derzeit **öffentlich**. Für Code ist das unkritisch, für persönliche Trainingsdaten oder einen echten ATP nicht [F-27].
