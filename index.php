<?php
require __DIR__ . '/includes/start.php';

$arten = ['add' => '+ Addition', 'sub' => '− Subtraktion', 'mul' => '× Multiplikation', 'div' => '÷ Division'];
$neuronen = [2, 4, 6, 8];

kopf('NeuroNet2 · Ein neuronales Netz lernt rechnen',
    'Ein kleines neuronales Netz lernt im Browser die vier Grundrechenarten mit den Zahlen 1 bis 100. Mit Fehlerkarte, Rechenweg und dem Logarithmus-Trick für Multiplikation und Division.', '', true);
?>
  <header class="kopf">
    <div>
      <h1><span class="akzent">◈</span> NeuroNet2</h1>
      <div class="sub">Ein neuronales Netz lernt die vier Grundrechenarten mit den Zahlen von 1 bis 100</div>
    </div>
    <div class="knoepfe">
      <a class="knopf zweit" href="erklaerungen.php">Links und Erklärungen</a>
      <a class="knopf zweit" href="erklaerungen.php#code">Code ansehen</a>
      <a class="knopf zweit" href="https://masdrive.ch/neuronet/" target="_blank" rel="noopener">Das einfache NeuroNet ↗</a>
    </div>
  </header>

  <details class="panel" open>
    <summary>Was passiert hier?</summary>
    <div class="text weit">
      <div class="duo">
        <p>Das Netz hat zwei Eingaben (A und B), eine oder zwei versteckte Schichten und eine Ausgabe. Es soll für alle 10'000 Paare von 1 bis 100 das Resultat von A + B, A − B, A × B oder A ÷ B liefern. Niemand programmiert ihm das Rechnen: Es sieht nur Beispiele und passt seine Gewichte so lange an, bis die Resultate stimmen.</p>
        <p>Anders als im <a href="https://masdrive.ch/neuronet/" target="_blank" rel="noopener">einfachen NeuroNet</a> wählst du hier den Aufbau: eine oder zwei versteckte Schichten mit je 2 bis 8 Neuronen. Mehr Neuronen und eine zweite Schicht können kompliziertere Zusammenhänge nachbilden, brauchen aber mehr Rechenzeit. Für jede Rechenart wird ein eigenes Netz trainiert.</p>
        <p><b>Addition und Subtraktion</b> lernt das Netz schnell und fast fehlerfrei. <b>Multiplikation und Division</b> sind viel schwieriger: die Resultate von 2 × 3 und 99 × 98 liegen rund 1'600-fach auseinander, und das Netz muss eine stark gekrümmte Fläche nachbilden.</p>
        <p><b>Der Logarithmus-Trick:</b> Rechnet das Netz statt mit den Zahlen mit ihren Logarithmen, wird aus A × B die Summe log A + log B und aus A ÷ B die Differenz log A − log B. Das Netz ist dasselbe, aber die Aufgabe wird so einfach wie die Addition. Die Daten passend aufzubereiten ist oft wichtiger als ein grösseres Netz.</p>
      </div>
      <p class="vor"><b>So probierst du es aus:</b> Trainiere die Multiplikation zuerst mit «normal», dann mit «logarithmisch», und vergleiche die Fehlerkarte und die Tabelle «Vergleich deiner Trainings» ganz unten. Nimm dann die Division mit «normal» und vergleiche eine Schicht mit 8 Neuronen mit zwei Schichten zu 4 + 4: fast gleich viele Parameter, aber meist ein deutlich kleinerer Fehler.</p>
    </div>
  </details>

  <div class="spalten">
    <section class="panel">
      <h2>Netz trainieren</h2>
      <form id="trainForm" novalidate>
        <fieldset id="trainFelder">
          <div class="gruppe">
            <span class="gruppe-titel">Rechenart</span>
            <div class="segs" role="radiogroup" aria-label="Rechenart">
              <?php foreach ($arten as $id => $name): ?>
                <label class="seg"><input type="radio" name="art" value="<?= $id ?>"<?= $id === 'mul' ? ' checked' : '' ?>><span><?= h($name) ?></span></label>
              <?php endforeach; ?>
            </div>
          </div>
          <div class="gruppe">
            <span class="gruppe-titel">Zahlen ans Netz</span>
            <div class="segs" role="radiogroup" aria-label="Zahlen ans Netz">
              <label class="seg"><input type="radio" name="zahlen" value="normal" checked><span>normal</span></label>
              <label class="seg"><input type="radio" name="zahlen" value="log" id="logWahl"><span>logarithmisch</span></label>
            </div>
          </div>
          <p class="hinweis" id="logHinweis"></p>
          <div class="gruppe">
            <span class="gruppe-titel">Versteckte Schichten</span>
            <div class="segs" role="radiogroup" aria-label="Versteckte Schichten">
              <label class="seg"><input type="radio" name="schichten" value="1" checked><span>1 Schicht</span></label>
              <label class="seg"><input type="radio" name="schichten" value="2"><span>2 Schichten</span></label>
            </div>
          </div>
          <?php foreach ([1 => 8, 2 => 4] as $schicht => $vorgabe): ?>
            <fieldset class="gruppe halb" id="schicht<?= $schicht ?>">
              <span class="gruppe-titel">Neuronen in Schicht <?= $schicht ?></span>
              <div class="segs" role="radiogroup" aria-label="Neuronen in Schicht <?= $schicht ?>">
                <?php foreach ($neuronen as $anzahl): ?>
                  <label class="seg"><input type="radio" name="neuronen<?= $schicht ?>" value="<?= $anzahl ?>"<?= $anzahl === $vorgabe ? ' checked' : '' ?>><span><?= $anzahl ?></span></label>
                <?php endforeach; ?>
              </div>
            </fieldset>
          <?php endforeach; ?>
          <p class="hinweis" id="aufbauInfo"></p>
          <label class="feld">Epochen <input type="text" inputmode="numeric" id="epochen" value="1000" autocomplete="off"></label>
        </fieldset>
        <button type="submit" class="knopf" id="trainKnopf">Netz trainieren</button>
      </form>
      <p class="meldung" id="trainMeldung" role="status">Eine Epoche ist ein Durchgang durch alle 10'000 Paare.</p>
    </section>

    <section class="panel">
      <h2>Netz testen</h2>
      <form id="testForm" novalidate>
        <fieldset id="testFelder" disabled>
          <label class="feld">Eingabe A <input type="text" inputmode="decimal" id="eingabeA" value="12" autocomplete="off"></label>
          <label class="feld">Eingabe B <input type="text" inputmode="decimal" id="eingabeB" value="8" autocomplete="off"></label>
          <button type="submit" class="knopf">Ausgabe berechnen</button>
        </fieldset>
      </form>
      <p class="meldung" id="testMeldung" role="status">Zuerst das Netz trainieren.</p>
      <dl class="zahlen" id="kennzahlen" hidden>
        <div><dt>Treffer</dt><dd id="kTreffer">–</dd><span>Resultat gerundet genau richtig</span></div>
        <div><dt>Auf 1 % genau</dt><dd id="kGenau">–</dd><span>Abweichung höchstens 1 %</span></div>
        <div><dt>Ø Abweichung</dt><dd id="kMittel">–</dd><span>über alle 10'000 Paare</span></div>
        <div><dt>Schlimmster Fall</dt><dd id="kSchlimmste">–</dd><span id="kSchlimmsteText"></span></div>
      </dl>
    </section>
  </div>

  <section class="panel">
    <h2>Das Netz
      <small class="legende"><i class="pos"></i>positiver Wert <i class="neg"></i>negativer Wert · Linie dicker = grösseres Gewicht, blass = schwach</small>
    </h2>
    <div id="netzGrafik"></div>
    <p class="leer">Gross steht die echte Zahl, klein darunter («Netz») der umgerechnete Wert, mit dem das Netz rechnet, meist zwischen −1 und 1. Die Umrechnung steht nach dem Testen im Rechenweg.</p>
    <div class="rechnung" id="rechnung" hidden></div>
    <details class="unter">
      <summary>Alle Gewichte als Tabelle</summary>
      <div id="gewichtTabellen"></div>
    </details>
  </section>

  <section class="panel">
    <h2>Fehlerkarte <small>Abweichung für jedes Paar: A von oben nach unten, B von links nach rechts</small></h2>
    <div class="karte-box">
      <div class="karte" id="karte">
        <canvas id="karteBild" width="100" height="100" aria-label="Fehlerkarte: Abweichung des Netzes für jedes Paar A und B"></canvas>
        <div class="tipp" hidden></div>
      </div>
      <div class="karte-text">
        <ul class="skala" id="skala"></ul>
        <p class="leer" id="karteLeer">Die Karte erscheint, sobald das Netz trainiert wird. Fahre mit der Maus darüber, um einzelne Paare zu sehen.</p>
        <p class="leer">Oben links sind die kleinen Zahlen, unten rechts die grossen. Ohne Logarithmus liegt das Netz bei × und ÷ vor allem bei kleinen Resultaten weit daneben: Ein Fehler von 20 fällt bei 9'000 kaum auf, bei 3 × 4 = 12 ist er riesig.</p>
      </div>
    </div>
  </section>

  <section class="panel">
    <h2>Fehler während des Trainings <small>Ø Abweichung über alle 10'000 Paare, logarithmische Skala</small></h2>
    <div class="kurve" id="kurve">
      <p class="leer">Die Kurve erscheint, sobald das Netz trainiert wird.</p>
    </div>
  </section>

  <section class="panel">
    <h2>Vergleich deiner Trainings <small>bleibt bis zum Neuladen der Seite</small></h2>
    <p class="leer" id="vergleichLeer">Noch kein Training abgeschlossen.</p>
    <div class="breit">
      <table id="vergleich" hidden>
        <thead><tr><th>Rechenart</th><th>Zahlen</th><th>Neuronen</th><th>Parameter</th><th>Epochen</th><th>Treffer</th><th>Auf 1 % genau</th><th>Ø Abweichung</th></tr></thead>
        <tbody></tbody>
      </table>
    </div>
  </section>

  <script src="<?= asset('assets/netz.js') ?>"></script>
  <script src="<?= asset('assets/app.js') ?>" data-worker="<?= asset('assets/training.js') ?>" data-netz="<?= asset('assets/netz.js') ?>"></script>
<?php fuss();
