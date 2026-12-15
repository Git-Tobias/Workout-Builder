# 09 – Technik-Optionen

_Status: Entwurf v0.1 – **keine Entscheidung**. Dient nur dazu, die richtigen Fragen zu stellen. Die Entscheidung fällt in Phase 2._

## Entscheidungskriterien

1. Auf welchen Geräten wird trainiert? [F-17, F-20]
2. Zuverlässigkeit von Timer, Audio und Wake Lock im Hintergrund.
3. Offline-Fähigkeit [F-21].
4. Aufwand für Entwicklung und Wartung (wer pflegt den Code langfristig?) [F-24].
5. Verteilung: nur für Tobi, für Athleten, im App Store? [F-01]
6. Integrationen (Apple Health/Google Fit, Pulsgurt, Smartwatch) [F-23].

## Plattform-Optionen

| Option | Vorteile | Nachteile |
|---|---|---|
| **Progressive Web App (PWA)** | Eine Codebasis für alle Geräte, kein App Store nötig, schnell iterierbar, auch auf Tablet/TV im Browser | Audio und Timer im Hintergrund auf iOS eingeschränkt; begrenzter Zugriff auf Health/Watch |
| **Cross-Platform nativ (React Native/Expo, Flutter)** | Echte App, gute Hintergrund-/Audio-Kontrolle, Health-Integrationen möglich, eine Codebasis | Store-Prozesse, mehr Setup, Builds |
| **Nativ (Swift/Kotlin)** | Beste Integration (Apple Watch, Live Activities, Health) | Zwei Codebasen bzw. Festlegung auf eine Plattform |

**[Annahme]** Sinnvoller Weg könnte sein: Fachlogik (Generator, Timer-Modell, Datenmodell) als plattformunabhängiger Kern, zuerst eine PWA für schnelles Ausprobieren, später ggf. native Hülle. Das hängt aber stark von den Antworten auf F-17/F-20 ab.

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
