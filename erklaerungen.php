<?php
require __DIR__ . '/includes/start.php';

kopf('NeuroNet2 · Der Logarithmus-Trick und die Rechenschritte erklärt',
    'Warum ein neuronales Netz Addition leicht lernt, Multiplikation aber kaum, und wie der Logarithmus das ändert: Skalierung, tanh und alle Rechenschritte erklärt.', 'erklaerungen.php');

// tanh-Kurve für x von -3 bis 3
$punkte = [];
for ($x = -3.0; $x <= 3.001; $x += 0.125) {
    $punkte[] = round(40 + ($x + 3) / 6 * 400, 1) . ',' . round(80 - 60 * tanh($x), 1);
}

/**
 * Ausschnitt aus assets/netz.js: die Funktion bzw. Konstante $name samt Kommentar darüber.
 * Gelesen wird die echte Datei, damit Anzeige und ausgeführter Code nie auseinanderlaufen.
 */
function codeteil(string $quelle, string $name): ?string
{
    $kommentar = '(?:  \/\*\*(?:(?!\*\/).)*\*\/\n)?';
    if (!preg_match('/^(' . $kommentar . ')  (const ' . $name . ' = [^\n]*\n|function ' . $name . '\(.*?\n  \}\n)/ms', $quelle, $m)) {
        return null;
    }
    return preg_replace('/^  /m', '', rtrim($m[1] . $m[2]));
}

/** Code als HTML, Kommentare abgesetzt. */
function code_html(string $code): string
{
    return preg_replace('/(\/\*\*.*?\*\/|\/\/[^\n]*)/s', '<span class="kommentar">$1</span>', h($code));
}

$quelle = str_replace("\r\n", "\n", (string)@file_get_contents(__DIR__ . '/assets/netz.js'));
$code = [
    ['tanh', 'Die Aktivierungsfunktion', 'Eine Zeile: Sie macht aus jeder Zahl einen Wert zwischen −1 und 1.'],
    ['skalierung', 'Zahlen für das Netz aufbereiten', 'Hier steckt der Logarithmus-Trick. Normal werden die Zahlen nur geteilt, mit Logarithmus rechnet das Netz mit log₁₀ der Zahlen. Das Netz selbst ist in beiden Fällen dasselbe.'],
    ['berechne', 'Das Netz rechnet', 'Schicht für Schicht: Jedes Neuron multipliziert die Werte der Schicht davor mit seinen Gewichten, zählt sie zusammen, addiert den Bias und schickt das Ergebnis durch tanh. Nur die Ausgabe kommt ohne Aktivierungsfunktion aus, damit sie beliebig grosse Werte liefern kann.'],
    ['trainiereEpoche', 'Das Netz lernt', 'Für jedes der 10\'000 Beispiele rechnet die Funktion zuerst wie oben, vergleicht die Ausgabe mit dem erwarteten Wert und geht dann rückwärts durch die Schichten: Der Fehler wird anteilsmässig auf die Neuronen davor verteilt. Dabei schiebt sie jedes Gewicht ein kleines Stück in die Richtung, die den Fehler verkleinert (Backpropagation).'],
];

// Beispiel für den Logarithmus-Trick
$beispiele = [[12, 8, '×'], [12, 8, '÷'], [3, 4, '×'], [99, 98, '×']];
?>
  <header class="kopf">
    <div>
      <h1><span class="akzent">◈</span> Links und Erklärungen</h1>
      <div class="sub">Mehr Neuronen, eine zweite Schicht, Skalierung, der Logarithmus-Trick und der Code</div>
    </div>
    <a class="knopf zweit" href="./">← Zurück zum Netz</a>
  </header>

  <section class="panel">
    <h2>Weiterführende Links</h2>
    <div class="links">
      <a class="knopf zweit" href="https://masdrive.ch/neuronet/" target="_blank" rel="noopener">Das einfache NeuroNet ↗</a>
      <a class="knopf zweit" href="https://github.com/mallemann/neuronet2" target="_blank" rel="noopener">Repo auf GitHub ↗</a>
      <a class="knopf zweit" href="https://de.wikipedia.org/wiki/K%C3%BCnstliches_neuronales_Netz" target="_blank" rel="noopener">Wikipedia ↗</a>
      <a class="knopf zweit" href="https://de.wikipedia.org/wiki/Logarithmus" target="_blank" rel="noopener">Logarithmus ↗</a>
      <a class="knopf zweit" href="https://www.ibm.com/de-de/topics/neural-networks" target="_blank" rel="noopener">IBM-Artikel ↗</a>
    </div>
  </section>

  <section class="panel">
    <h2>Was ist anders als im einfachen NeuroNet?</h2>
    <div class="text">
      <p><b>Mehr Neuronen.</b> Jedes versteckte Neuron trägt eine S-förmige Kurve (tanh) zum Resultat bei. Mit zwei Neuronen lassen sich nur einfache Formen bilden; mit 8 Kurven, die das Netz verschiebt, streckt und gewichtet, kann es auch gekrümmte Flächen nachbilden. Mehr Neuronen heisst aber auch: mehr Gewichte, die gelernt werden müssen.</p>
      <p><b>Eine Ausgabe ohne Aktivierungsfunktion.</b> Im einfachen NeuroNet liegt die Ausgabe immer zwischen 0 und 1. Hier zählt das Ausgabeneuron nur zusammen, damit es auch negative Werte liefern kann.</p>
      <p><b>tanh statt Sigmoid.</b> tanh hat dieselbe S-Form, liegt aber zwischen −1 und 1 statt zwischen 0 und 1. Damit lernt dieses Netz schneller.</p>
      <p><b>Skalierung.</b> Netze lernen am besten mit Werten um −1 bis 1. Darum bekommt das Netz nicht 37, sondern 0.37, und statt 9'702 lernt es 0.9702. Für die Anzeige wird zurückgerechnet.</p>
    </div>
    <div class="breit">
      <table>
        <thead><tr><th>Rechenart</th><th>Eingaben ans Netz</th><th>Erwartete Ausgabe (normal)</th><th>Erwartete Ausgabe (logarithmisch)</th></tr></thead>
        <tbody>
          <tr><td>A + B</td><td>A / 100, B / 100</td><td>(A + B) / 200</td><td>–</td></tr>
          <tr><td>A − B</td><td>A / 100, B / 100</td><td>(A − B) / 100</td><td>–</td></tr>
          <tr><td>A × B</td><td>A / 100, B / 100 oder log₁₀ A / 2, log₁₀ B / 2</td><td>A · B / 10'000</td><td>log₁₀(A · B) / 4</td></tr>
          <tr><td>A ÷ B</td><td>A / 100, B / 100 oder log₁₀ A / 2, log₁₀ B / 2</td><td>(A / B) / 100</td><td>log₁₀(A / B) / 2</td></tr>
        </tbody>
      </table>
    </div>
  </section>

  <section class="panel">
    <h2>Was bringt eine zweite Schicht?</h2>
    <div class="text">
      <p>Die Neuronen der ersten Schicht sehen nur A und B. Die der zweiten Schicht sehen die Kurven der ersten und können sie nochmals verbiegen und kombinieren. So entstehen mit gleich vielen Parametern (Gewichten und Bias-Werten) kompliziertere Formen. Das zeigt sich bei Aufgaben mit stark gekrümmten Flächen, vor allem bei der Division:</p>
    </div>
    <div class="breit">
      <table>
        <thead><tr><th>Ø Abweichung</th><th>8 Neuronen<br>33 Parameter</th><th>4 + 4 Neuronen<br>37 Parameter</th><th>8 + 8 Neuronen<br>105 Parameter</th></tr></thead>
        <tbody>
          <tr><td>Addition</td><td>0.1 %</td><td>0.1 %</td><td>0.1 %</td></tr>
          <tr><td>Multiplikation, normal</td><td>7 %</td><td>13 %</td><td>2 %</td></tr>
          <tr><td>Division, normal</td><td>35 %</td><td>13 %</td><td>8 %</td></tr>
          <tr><td>Division, logarithmisch</td><td>0.1 %</td><td>0.1 %</td><td>0.1 %</td></tr>
        </tbody>
      </table>
    </div>
    <div class="text">
      <p>Gerundete mittlere Werte (Median) aus je 5 Trainings mit 1'000 Epochen. Jedes Training beginnt mit anderen Zufallswerten, deine Resultate weichen darum ab.</p>
      <p><b>Tiefe hilft nicht immer.</b> Bei der Multiplikation ist 4 + 4 nicht besser als eine Schicht mit 8 Neuronen, und bei der Addition gibt es nichts zu gewinnen. <b>Und der Logarithmus schlägt jede zweite Schicht:</b> Mit ihm ist schon das kleine Netz bei der Division viel genauer als das grösste ohne.</p>
    </div>
  </section>

  <section class="panel">
    <h2>Der Logarithmus-Trick</h2>
    <div class="text">
      <p>Der Logarithmus verwandelt Multiplikation in Addition und Division in Subtraktion:</p>
      <p class="formel">log(A × B) = log A + log B &nbsp;&nbsp;&nbsp; log(A ÷ B) = log A − log B</p>
      <p>Bekommt das Netz die Logarithmen statt der Zahlen, muss es bei × und ÷ also nur noch addieren oder subtrahieren. Das ist eine gerade Ebene statt einer gekrümmten Fläche, und die lernt dasselbe Netz fast perfekt. Am Schluss wird zurückgerechnet: Resultat = 10 hoch (Ausgabe · Teiler).</p>
    </div>
    <div class="breit">
      <table>
        <thead><tr><th>Rechnung</th><th>log₁₀ A</th><th>log₁₀ B</th><th>verknüpft</th><th>10 hoch …</th></tr></thead>
        <tbody>
          <?php foreach ($beispiele as [$a, $b, $op]): $la = log10($a); $lb = log10($b); $l = $op === '×' ? $la + $lb : $la - $lb; ?>
            <tr><td><?= "$a $op $b" ?></td><td><?= number_format($la, 3) ?></td><td><?= number_format($lb, 3) ?></td>
              <td><?= number_format($la, 3) . ($op === '×' ? ' + ' : ' − ') . number_format($lb, 3) . ' = ' . number_format($l, 3) ?></td>
              <td><?= number_format(10 ** $l, 2, '.', "'") ?></td></tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    </div>
    <div class="text">
      <h3>Warum scheitert das Netz ohne Logarithmus vor allem bei kleinen Zahlen?</h3>
      <p>Das Training verkleinert die Abweichung in Netz-Werten. Bei der Multiplikation entspricht 0.001 in Netz-Werten 10 im Resultat. Bei 99 × 98 = 9'702 fällt eine Abweichung von 10 kaum auf (0.1 %), bei 3 × 4 = 12 ist sie riesig (über 80 %). Das Netz sieht keinen Unterschied, beide Fehler sind für es gleich gross. Mit Logarithmus misst das Netz dagegen Verhältnisse: 1 % daneben ist bei 12 gleich viel wie bei 9'702.</p>
      <h3>Die Lehre daraus</h3>
      <p>Ein grösseres Netz und mehr Training helfen bei × und ÷ nur wenig. Der Logarithmus hilft viel. In der Praxis ist es oft so: Wer die Daten so aufbereitet, dass der Zusammenhang einfach wird, kommt weiter als mit mehr Rechenleistung. Man nennt das <i>Feature Engineering</i>.</p>
      <p>Gerundet genau richtig sind × und ÷ trotzdem selten: Bei 9'702 müsste das Netz auf 0.005 % genau sein. Darum zeigt die App neben den Treffern auch, wie viele Resultate auf 1 % genau sind.</p>
    </div>
  </section>

  <section class="panel">
    <h2>Berechnungsschritte</h2>
    <div class="text">
      <h3>1. Eingaben umrechnen</h3>
      <p class="formel">x = A / 100 &nbsp;&nbsp; oder mit Logarithmus &nbsp;&nbsp; x = log₁₀ A / 2</p>
      <h3>2. Versteckte Schicht, für jedes Neuron</h3>
      <p class="formel">n = tanh ( Gewicht · x + Gewicht · y + Bias )</p>
      <p>Gibt es eine zweite Schicht, rechnet sie gleich weiter, aber mit den Werten der ersten Schicht:</p>
      <p class="formel">m = tanh ( Gewicht · n₁ + Gewicht · n₂ + … + Bias )</p>
      <h3>3. Ausgabe</h3>
      <p class="formel">Ausgabe = Gewicht · n₁ + Gewicht · n₂ + … + Bias</p>
      <p>Bei zwei Schichten stehen hier m₁, m₂ … statt n₁, n₂ …</p>
      <h3>4. Zurückrechnen</h3>
      <p class="formel">Resultat = Ausgabe · Teiler &nbsp;&nbsp; oder mit Logarithmus &nbsp;&nbsp; Resultat = 10 hoch (Ausgabe · Teiler)</p>
      <h3>Die Funktion tanh</h3>
      <p>tanh ist die Aktivierungsfunktion. Sie wandelt jede Zahl in einen Wert zwischen −1 und 1 um:</p>
      <svg class="skizze" viewBox="0 0 480 165" style="max-width:480px" role="img" aria-label="Verlauf der Funktion tanh von minus 1 nach 1">
        <path class="s" d="M40 80H440M240 10V150"/>
        <polyline class="s1" points="<?= implode(' ', $punkte) ?>"/>
        <text x="250" y="20">1</text><text x="250" y="140">−1</text><text class="m" x="40" y="100">−3</text><text class="m" x="440" y="100">3</text>
      </svg>
    </div>
  </section>

  <section class="panel" id="code">
    <h2>Der Code <small>JavaScript, direkt aus der Datei, die das Netz rechnet</small></h2>
    <div class="text">
      <p>Das ganze Netz steht in einer einzigen Datei ohne Bibliotheken. Das Netz ist eine Liste von Schichten: <code>gewichte[j][i]</code> ist das Gewicht vom Wert i der Schicht davor zum Neuron j, <code>bias[j]</code> sein Bias. Derselbe Code rechnet darum mit einer oder zwei versteckten Schichten.</p>
    </div>
    <div class="links code-links">
      <a class="knopf zweit" href="https://github.com/mallemann/neuronet2" target="_blank" rel="noopener">Repo auf GitHub ↗</a>
    </div>
    <?php foreach ($code as [$name, $titel, $text]): $teil = codeteil($quelle, $name); if ($teil === null) { continue; } ?>
      <h3 class="code-titel"><?= h($titel) ?> <code><?= h($name) ?></code></h3>
      <p class="code-text"><?= h($text) ?></p>
      <pre class="quellcode"><code><?= code_html($teil) ?></code></pre>
    <?php endforeach; ?>
    <p class="code-text"><a href="https://github.com/mallemann/neuronet2/blob/master/assets/netz.js" target="_blank" rel="noopener">Ganze Datei netz.js auf GitHub ↗</a></p>
  </section>
<?php fuss();
