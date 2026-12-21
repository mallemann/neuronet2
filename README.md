🇩🇪 **Deutsch** | 🇬🇧 [English](README.en.md)

# NeuroNet2 1.0

![NeuroNet2: Netz trainieren und testen](TopIMG.jpg)

**Ein neuronales Netz lernt rechnen.** NeuroNet2 ist der grössere Bruder von
[NeuroNet](https://github.com/mallemann/NeuroNet): wieder zwei Eingaben und eine Ausgabe, aber eine
versteckte Schicht mit wählbar vielen Neuronen (2, 4, 8 oder 16). Das Netz lernt eine der vier
**Grundrechenarten** für alle 10'000 Zahlenpaare von 1 bis 100. Man sieht zu, wie sich Gewichte,
Fehlerkarte und Fehlerkurve beim Training verändern, und kann jeden Rechenschritt nachvollziehen.

**Die Lehre:** Addition und Subtraktion lernt das Netz schnell und fast fehlerfrei. Mit Multiplikation
und Division tut es sich schwer, auch mit mehr Neuronen und mehr Training. Ein Schalter lässt das Netz
mit den **Logarithmen** der Zahlen rechnen: Aus A × B wird log A + log B, und dasselbe Netz lernt
die Aufgabe plötzlich fast perfekt. Die Daten passend aufzubereiten ist oft wichtiger als ein
grösseres Netz.

| Multiplikation, 8 Neuronen, 1'000 Epochen | Auf 1 % genau | Ø Abweichung |
|---|---|---|
| normal | rund 70 % | rund 6 % |
| logarithmisch | über 90 % | rund 0.4 % |

**Zum Nachlesen im Code:** Das ganze Netz steht in [`assets/netz.js`](assets/netz.js), rund 150 Zeilen
JavaScript ohne Bibliotheken. `skalierung()` enthält den Logarithmus-Trick, `berechne()` rechnet
vorwärts, `trainiereEpoche()` ist das Lernen. Die App zeigt diese Funktionen auch selbst an
(Seite «Links und Erklärungen», Abschnitt «Der Code»).

## Funktionen

- Vier Rechenarten, 2 bis 16 versteckte Neuronen, 1 bis 5'000 Epochen
- Schalter «logarithmisch» für Multiplikation und Division, mit Erklärung, was er bewirkt
- Netzgrafik live während des Trainings: Farbe und Dicke jeder Verbindung zeigen das Gewicht
- Fehlerkarte: Abweichung für jedes der 10'000 Paare, live während des Trainings
- Kennzahlen: Treffer (gerundet richtig), auf 1 % genau, Ø Abweichung, schlimmster Fall
- Fehlerkurve (logarithmische Skala), jederzeit abbrechbar
- Test mit eigenen Zahlen, mit vollständigem Rechenweg von der Umrechnung bis zum Resultat
- Vergleichstabelle aller Trainings seit dem Laden der Seite
- Seite mit Erklärungen: Skalierung, Logarithmus-Trick, tanh, Rechenschritte und der Code des Netzes,
  direkt aus `netz.js` gelesen

## Lernverfahren

Backpropagation nach jedem Beispiel, Lernrate 0.02, tanh in der versteckten Schicht, lineare Ausgabe.
Gewichte und Bias-Werte beginnen mit Zufallszahlen zwischen −1 und 1. Eine Epoche ist ein Durchgang
durch alle 10'000 Paare in zufälliger Reihenfolge. Eingaben und Resultate werden auf Werte um −1 bis 1
skaliert (zum Beispiel A / 100 und A · B / 10'000), mit Logarithmus auf log₁₀ A / 2 und log₁₀(A · B) / 4.

## Dateien

| Datei | Inhalt |
|---|---|
| `index.php` | Die Seite |
| `erklaerungen.php` | Links und Erklärungen |
| `includes/start.php` | Wartungsmodus, Seitenkopf und Seitenfuss |
| `assets/netz.js` | Das neuronale Netz: umrechnen, rechnen, trainieren, prüfen |
| `assets/training.js` | Training im Hintergrund (Web Worker) |
| `assets/app.js` | Bedienung, Netzgrafik, Fehlerkarte, Fehlerkurve und Vergleich |
| `assets/app.css` | Gestaltung |
| `web.config` | Zugriffsschutz für IIS |

Keine Konfiguration, keine Daten, kein Login, keine fremden Bibliotheken. PHP liefert nur die Seiten
aus, **das Training läuft im Browser** und belastet den Server nicht.

## Betrieb

Jeder Webserver mit PHP 8 genügt. Für Wartungsarbeiten `_app_offline.htm` in `app_offline.htm` umbenennen.

## Lizenz

[MIT](LICENSE)

## Lokal testen

Im Projektordner:

```
php -S localhost:8177
```
