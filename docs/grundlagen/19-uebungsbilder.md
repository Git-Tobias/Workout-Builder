# 19 – Übungsbilder: Figur und eigene Bilder

_Status: Entwurf v0.2 [E-091, E-092]. Entschieden: **Standard ist die Übung ohne Bild**, darauf liegt der Hauptfokus des Designs. Optional gibt es je Übung eine eigene Figur oder ein eigenes Bild. Die Regeln unten sind [Annahme], bis Tobi F-105 bis F-107 beantwortet hat. Danach gelten sie fest, und jede neue Figur-Pose und jedes eigene Bild wird daran gemessen._

## Wozu Übungsbilder

Ein Bild ist eine **optionale Hilfe**: Ein Blick zeigt, was zu tun ist, in der Bibliothek, im Editor und auf der Fokus-Karte im Timer. Es ersetzt keine Beschreibung und ist nie die einzige Information (Name steht immer dabei).

## Standard: ohne Bild [E-092]

- Jede Übung ist **ohne Bild vollständig** nutzbar, und jeder Bildschirm ist ohne Bild fertig gestaltet und ausgewogen. Das ist der Hauptfokus des Designs.
- Ohne Bild gibt es **keinen Platzhalter**, keine leere Fläche und kein Ersatzbild. Name, Dosierung, Last, Muster-Plakette und Hinweis tragen die Gestaltung allein (Typografie, Abstände, Chips).
- Hat eine Übung ein Bild und ist es eingeschaltet, kommt es **dazu**: als kleines Vorschaubild in Listen, größer im Steckbrief und auf der Fokus-Karte. Die übrige Anordnung bleibt gleich, nichts springt.
- In den Einstellungen lassen sich Bilder zusätzlich **ganz ausblenden** (z. B. im Timer) [Annahme].

## Bildquellen je Übung [E-091, E-092]

| Quelle | Was | Standard |
|---|---|---|
| **Kein Bild** | Übung nur mit Text, Chips und Muster-Plakette | **ja** |
| **Figur** | Die app-eigene Figur, gezeichnet aus den Posen der Übung (Daten im Steckbrief, [12](12-bewegungsbibliothek.md)), mit Claude erstellt. Standbild und Bewegung, Farben folgen dem Theme | nein |
| **Eigenes Bild** | Ein Bild, das Tobi selbst hinzufügt (eigenes Foto, gekauftes Bild, Zeichnung), mit transparentem Hintergrund | nein |

- **Einstellung je Übung:** „Bild: keins / Figur / eigenes Bild“, Standard „keins“. Wählbar ist nur, was vorhanden ist. Lädt man ein eigenes Bild hoch oder legt eine Figur an, fragt die App einmal, ob es ab jetzt gezeigt werden soll.
- **Varianten erben** das Bild der Basisübung (E-047), bis sie ein eigenes haben.

## Feste Regeln für die Figur

### Zeichenfläche

| Regel | Wert |
|---|---|
| Format | quadratisch, 200 × 200 Einheiten (skaliert verlustfrei auf jede Größe) |
| Boden | Linie bei 178 von 200 (89 % der Höhe); Füße bzw. tiefster Körperpunkt stehen darauf |
| Rand | mindestens 10 Einheiten frei an allen Seiten |
| Hintergrund | abgerundete Fläche (Radius 28 = 14 %), dahinter optional ein Kreis oben rechts [F-105] |

### Figur

| Regel | Wert |
|---|---|
| Ansicht | **Seitenansicht, Blick nach rechts.** Frontansicht nur, wo die Seite nichts zeigt (z. B. Jumping Jack, Lateral Raise); dafür braucht es eine zweite Figur-Ansicht (später) |
| Proportionen (fest) | Kopf Radius 12 · Rumpf 50 · Oberarm 29 · Unterarm 27 · Oberschenkel 38 · Unterschenkel 37 · Fuß 11 |
| Strichstärken (fest) | Rumpf 24 · Beine 14 · Arme 9 · Füße 8; runde Enden und Ecken, keine Konturlinien |
| Aussehen | flach, ohne Schatten und Verläufe; Kopf als Kreis; Gesicht und Haare nach [F-106] |
| Kleidung | Shirt in **Blau-Violett** (Akzent, E-090), Hose dunkel, Schuhe weiß |
| Zwei Körperseiten | ferne Seite (Arm, Bein) etwa 20 % dunkler und hinter dem Rumpf; nahe Seite davor |
| Einseitige Übungen | die **arbeitende Seite ist die nahe Seite**; Seitenwechsel wird nicht gezeigt |

### Geräte

- Eigene kleine Geräte-Sammlung im selben Stil, maßstäblich zur Figur: KB, Kurzhantel, Langhantel mit Scheiben, Box, Wall Ball, Sandbag, Ringe, Klimmzugstange, Seil, Rower, Airbike, SkiErg.
- Hell: Geräte fast schwarz. **Dunkel: Geräte hellgrau**, und die Hose wird heller, sonst verschwinden sie auf der dunklen Fläche (im Versuch gesehen).
- Ein Gerät hängt an einem Gelenk (Hände, Schulter, Rücken) und bewegt sich mit.

### Bewegung

| Regel | Wert |
|---|---|
| Posen | als **Gelenkwinkel** gespeichert (Rumpf, Arme, Beine, Füße je Seite); Standard **zwei Posen** (Start, Ende), komplexe Übungen **drei bis fünf** (z. B. Snatch, Turkish Get-up, Burpee) |
| Ablauf | hin und zurück mit sanfter Kurve, Dauer passend zum Tempo der Übung (1,5–3 s), läuft in Schleife |
| Standbild | eine festgelegte **Schlüsselpose** je Übung (meist die Endpose, z. B. Swing oben) |
| Wo bewegt | Steckbrief und Fokus-Karte im Timer (dort abschaltbar); Listen, Bibliothek und Editor zeigen das Standbild |
| Barrierefreiheit | „Bewegung reduzieren“ des Systems zeigt nur das Standbild; Bild hat den Übungsnamen als Beschreibung |

### Farben aus dem Theme

Alle Farben der Figur sind **Design-Tokens** (18): Haut, Shirt, Shirt-fern, Hose, Hose-fern, Schuhe, Gerät, Fläche, Kreis, Boden. Hell und dunkel sind je ein Satz Werte; die Pose-Daten bleiben gleich.

## Vorgaben für eigene Bilder

| Vorgabe | Wert | Warum |
|---|---|---|
| Dateiformat | **PNG oder WebP** mit Transparenz | Transparenz, überall lesbar |
| Nicht erlaubt | SVG von außen, GIF | SVG kann Skripte enthalten (Sicherheit, 16); GIF hat keine echte Transparenz und ist groß |
| Hintergrund | **transparent** (Pflicht) | Die App legt ihre Theme-Fläche dahinter, wie bei der Figur |
| Seitenverhältnis | **1 : 1** (quadratisch) | gleiche Fläche wie die Figur |
| Größe beim Hochladen | mindestens **512 × 512 px**, empfohlen 1024 × 1024, höchstens 5 MB | scharf auch groß am PC |
| Bildaufbau | Motiv mittig, **Blick nach rechts**, Boden bei etwa 89 % der Höhe, rundum mindestens 5 % frei | sieht neben Figur-Bildern einheitlich aus |
| Hell und dunkel | muss auf heller und dunkler Fläche erkennbar sein | beide Themes (E-089) |
| Rechte | nur Bilder, die Tobi nutzen darf (eigene oder gekaufte mit Lizenz) | gekaufte Bilder z. B. von Gymvisual dürfen nicht weitergegeben werden |

### Was die App beim Hochladen tut

1. **Prüft** echten Dateityp (nicht nur die Endung), Größe und Abmessungen; bei Fehlern klare Meldung.
2. **Prüft Transparenz:** Sind die Ecken nicht durchsichtig, warnt sie („Hintergrund nicht transparent“), lässt das Bild aber zu.
3. **Schneidet zu** auf 1 : 1, wenn nötig (Vorschau zum Verschieben).
4. **Rechnet neu** in WebP: 512 × 512 für die Anzeige und 128 × 128 für Listen. Dabei fallen Metadaten weg (z. B. Ort aus Handyfotos).
5. **Zeigt eine Vorschau** auf heller und dunkler Fläche, bevor gespeichert wird.
6. **Speichert** im privaten Daten-Repo (09), nie im öffentlichen App-Repo; Ziel unter etwa 100 KB je Bild.

## Kritik (ehrlich)

- **Ohne Bild ist die strengere Prüfung fürs Design.** Ein Bild überdeckt schwache Typografie leicht. Deshalb werden alle Entwürfe zuerst ohne Bild gebaut und geprüft, Bilder erst danach eingesetzt.
- **Eine Figur für sehr viele Übungen ist Fleißarbeit.** Zwei Posen je Übung sind schnell, aber Hände, Griffe und Geräte sauber hinzubekommen kostet Zeit. Weil Bilder optional sind, entstehen Figuren nur dort, wo Tobi eine haben will.
- **Die Seitenansicht zeigt nicht alles.** Breite des Stands, Griffweite oder Rotationen sind von der Seite kaum zu sehen. Dafür sind Hinweis und Bewegungsstandard da.
- **Eigene Bilder brechen leicht den Stil.** Darum die Vorgaben zu Blickrichtung, Boden und Rand; ganz einheitlich wird es trotzdem nicht.

## Fragen an Tobi

- **F-105** Hintergrund der Figur: A bunt (Mint + Gelb), B Ton in Ton Blau-Violett (Empfehlung) oder C ruhig?
- **F-106** Aussehen der Figur: 1 neutral ohne Haare und Gesicht (Empfehlung), 2 mit Haaren, 3 mit Haaren und einstellbarem Hautton?
- **F-107** Wann: Da Bilder optional sind, kommen **Figur und eigenes Bild in Stufe 2** und das MVP bleibt ohne Bilder (Empfehlung)?

Varianten zum Ansehen: Design-Canvas „Workout Builder – Design-Entwürfe“, Tafel „Figur: Varianten“ (nur für Tobi sichtbar, außerhalb des Repos).
