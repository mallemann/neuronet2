/* NeuroNet2 - Bedienung, Netzgrafik, Fehlerkarte, Fehlerkurve und Vergleich. Gerechnet wird in netz.js. */
(function () {
  'use strict';

  const skript = document.currentScript;
  const workerUrl = skript.dataset.worker;
  const netzUrl = new URL(skript.dataset.netz, document.baseURI).href;

  const $ = id => document.getElementById(id);
  const MAX_EPOCHEN = 5000;
  const TAKT_MS = 30; // ein Zwischenstand pro Takt, damit man das Lernen sieht
  const N = Netz.MAX_ZAHL;

  let netz = null;      // fertig trainiertes Netz
  let stand = null;     // zuletzt angezeigter Zwischenstand (auch während des Trainings)
  let worker = null;
  let takt = null;
  let verlauf = [];     // [{ epoche, fehler }]

  const ganz = z => z.toLocaleString('de-CH');
  const zahlText = (z, stellen = 2) => z.toLocaleString('de-CH', { maximumFractionDigits: stellen });
  const k3 = z => z.toFixed(3).replace('-', '−');
  const k5 = z => z.toFixed(5).replace('-', '−'); // Ausgabe genauer, sonst geht das Zurückrechnen nicht auf
  const prozent = p => (p < 10 ? p.toFixed(2) : p < 1000 ? p.toFixed(1) : ganz(Math.round(p))) + ' %';

  function zahl(text) {
    const t = text.trim().replace(',', '.');
    return /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t) ? Number(t) : NaN;
  }

  function melde(id, text, art = '') {
    $(id).textContent = text;
    $(id).dataset.art = art;
  }

  const wahl = name => document.querySelector(`input[name=${name}]:checked`).value;
  const art = () => wahl('art');
  const mitLog = () => wahl('zahlen') === 'log';
  const anzahlNeuronen = () => Number(wahl('neuronen'));

  function svgTeil(name, attribute, text) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const k in attribute) el.setAttribute(k, attribute[k]);
    if (text !== undefined) el.textContent = text;
    return el;
  }

  /* ---------- Logarithmus-Wahl ---------- */

  function aktualisiereLogWahl() {
    const moeglich = Netz.RECHENARTEN[art()].log;
    $('logWahl').disabled = !moeglich;
    if (!moeglich && mitLog()) document.querySelector('input[name=zahlen][value=normal]').checked = true;
    const zeichen = Netz.RECHENARTEN[art()].zeichen;
    let text;
    if (!moeglich) {
      text = 'Logarithmisch geht nur bei × und ÷: log(A + B) lässt sich nicht aus log A und log B zusammensetzen, und negative Resultate haben keinen Logarithmus. Das Netz bekommt A / 100 und B / 100.';
    } else if (mitLog()) {
      text = art() === 'mul'
        ? 'Das Netz bekommt log A und log B. Weil log(A × B) = log A + log B, muss es nur noch addieren. Am Schluss wird zurückgerechnet: Resultat = 10 hoch (Ausgabe · 4).'
        : 'Das Netz bekommt log A und log B. Weil log(A ÷ B) = log A − log B, muss es nur noch subtrahieren. Am Schluss wird zurückgerechnet: Resultat = 10 hoch (Ausgabe · 2).';
    } else {
      text = `Das Netz bekommt A / 100 und B / 100 und muss A ${zeichen} B direkt liefern. Dafür muss es eine stark gekrümmte Fläche nachbilden: schwierig, vor allem bei kleinen Zahlen.`;
    }
    $('logHinweis').textContent = text;
  }

  /* ---------- Netzgrafik ---------- */

  const G = { b: 1000, h: 520, xEin: 110, xVer: 500, xAus: 890, rGross: 58 };
  let grafik = null; // Elemente der aktuellen Grafik

  function baueGrafik(anzahl) {
    const abstand = Math.min(110, (G.h - 60) / anzahl);
    const r = Math.min(44, abstand * 0.4);
    const ein = { a: [G.xEin, G.h / 2 - 105, 'A'], b: [G.xEin, G.h / 2 + 105, 'B'] };
    const aus = [G.xAus, G.h / 2];
    const ver = Array.from({ length: anzahl }, (_, j) => [G.xVer, G.h / 2 + (j - (anzahl - 1) / 2) * abstand]);

    const svg = svgTeil('svg', { class: 'netz', viewBox: `0 0 ${G.b} ${G.h}`, role: 'img',
      'aria-label': `Aufbau des Netzes: zwei Eingaben, ${anzahl} versteckte Neuronen, eine Ausgabe. Die Gewichte stehen in der Tabelle darunter.` });
    const linien = { ga: [], gb: [], gaus: [] };
    const linie = (von, nach) => {
      const l = svgTeil('line', { class: 'kante', x1: von[0], y1: von[1], x2: nach[0], y2: nach[1] });
      l.append(svgTeil('title'));
      svg.append(l);
      return l;
    };
    ver.forEach(p => {
      linien.ga.push(linie(ein.a, p));
      linien.gb.push(linie(ein.b, p));
      linien.gaus.push(linie(p, aus));
    });

    const werte = {};
    const gross = (id, [x, y], name, klasse) => {
      svg.append(svgTeil('circle', { class: 'neuron ' + klasse, cx: x, cy: y, r: G.rGross }));
      svg.append(svgTeil('text', { class: 'name', x, y: y - 28 }, name));
      werte[id] = svgTeil('text', { class: 'wert gross', x, y: y + 4 }, '–');
      werte[id + 'Netz'] = svgTeil('text', { class: 'netzwert', x, y: y + 32 }, '');
      svg.append(werte[id], werte[id + 'Netz']);
    };
    gross('a', ein.a, 'Eingabe A', 'eingabe');
    gross('b', ein.b, 'Eingabe B', 'eingabe');
    gross('aus', aus, 'Ausgabe', 'ausgabe');

    const kreise = [], kreisWerte = [];
    ver.forEach(([x, y], j) => {
      const c = svgTeil('circle', { class: 'neuron versteckt', cx: x, cy: y, r });
      c.append(svgTeil('title', {}, 'Neuron ' + (j + 1)));
      kreise.push(c);
      svg.append(c);
      if (r >= 20) {
        const t = svgTeil('text', { class: 'wert', x, y, style: `font-size:${Math.round(r * 0.62)}px` }, '');
        kreisWerte.push(t);
        svg.append(t);
      }
      svg.append(svgTeil('text', { class: 'name klein', x: x + r + 8, y, style: 'text-anchor:start' }, 'n' + (j + 1)));
    });
    svg.append(svgTeil('text', { class: 'name', x: G.xVer, y: 16 }, 'Versteckte Schicht (tanh)'));

    $('netzGrafik').replaceChildren(svg);
    grafik = { linien, werte, kreise, kreisWerte };
  }

  function zeigeGewichte(n) {
    for (const name of ['ga', 'gb', 'gaus']) {
      grafik.linien[name].forEach((l, j) => {
        const w = n ? n[name][j] : 0;
        l.classList.toggle('pos', !!n && w >= 0);
        l.classList.toggle('neg', !!n && w < 0);
        l.style.strokeWidth = n ? Math.min(1 + Math.abs(w) * 1.6, 11) : '';
        l.firstChild.textContent = n ? `Gewicht ${name === 'gaus' ? 'n' + (j + 1) + ' → Ausgabe' : (name === 'ga' ? 'A' : 'B') + ' → n' + (j + 1)}: ${k3(w)}` : '';
      });
    }
  }

  function leereErgebnis() {
    for (const id of ['a', 'b', 'aus']) {
      grafik.werte[id].textContent = '–';
      grafik.werte[id + 'Netz'].textContent = '';
    }
    grafik.kreise.forEach(c => { c.style.fill = ''; });
    grafik.kreisWerte.forEach(t => { t.textContent = ''; });
    $('rechnung').hidden = true;
  }

  function fuelleGewichtTabelle(n) {
    $('gewichtTabelle').tBodies[0].replaceChildren(...(n ? n.ga.map((_, j) => {
      const tr = document.createElement('tr');
      for (const text of ['n' + (j + 1), k3(n.ga[j]), k3(n.gb[j]), k3(n.b[j]), k3(n.gaus[j])]) tr.insertCell().textContent = text;
      return tr;
    }) : []));
    if (n) {
      const tr = $('gewichtTabelle').tBodies[0].insertRow();
      for (const text of ['Ausgabe', '', '', k3(n.baus), '']) tr.insertCell().textContent = text;
    }
  }

  /* ---------- Fehlerkarte und Kennzahlen ---------- */

  const STUFEN = [
    [0.5, [61, 220, 151], 'bis 0.5 %'],
    [1, [155, 224, 122], 'bis 1 %'],
    [5, [245, 185, 66], 'bis 5 %'],
    [20, [255, 138, 80], 'bis 20 %'],
    [Infinity, [230, 74, 90], 'mehr als 20 %'],
  ];
  const stufe = abw => STUFEN.find(s => abw <= s[0]);

  $('skala').replaceChildren(...STUFEN.map(([, [r, g, b], text]) => {
    const li = document.createElement('li');
    li.append(Object.assign(document.createElement('i'), { style: `background:rgb(${r},${g},${b})` }), text);
    return li;
  }));

  function zeichneKarte(karte) {
    const ctx = $('karteBild').getContext('2d');
    if (!karte) {
      ctx.clearRect(0, 0, N, N);
      $('karteLeer').hidden = false;
      return;
    }
    const bild = ctx.createImageData(N, N);
    for (let i = 0; i < karte.length; i++) {
      const [r, g, b] = stufe(karte[i])[1];
      bild.data.set([r, g, b, 255], i * 4);
    }
    ctx.putImageData(bild, 0, 0);
    $('karteLeer').hidden = true;
  }

  function zeigeKennzahlen(p) {
    $('kennzahlen').hidden = !p;
    if (!p) return;
    const stellen = Netz.RECHENARTEN[stand.art].stellen;
    const s = p.schlimmste;
    $('kTreffer').textContent = p.treffer.toFixed(1) + ' %';
    $('kGenau').textContent = p.genau.toFixed(1) + ' %';
    $('kMittel').textContent = prozent(p.mittel);
    $('kSchlimmste').textContent = prozent(s.abw);
    $('kSchlimmsteText').textContent = `${s.a} ${Netz.RECHENARTEN[stand.art].zeichen} ${s.b}: Netz ${zahlText(s.ist, stellen + 1)} statt ${zahlText(s.soll, stellen)}`;
  }

  $('karte').addEventListener('pointermove', e => {
    const tipp = $('karte').querySelector('.tipp');
    if (!stand) return;
    const r = $('karteBild').getBoundingClientRect();
    const b = Math.min(N, Math.max(1, Math.floor((e.clientX - r.left) / r.width * N) + 1));
    const a = Math.min(N, Math.max(1, Math.floor((e.clientY - r.top) / r.height * N) + 1));
    const { rechne, zeichen, stellen } = Netz.RECHENARTEN[stand.art];
    const soll = rechne(a, b);
    const ist = Netz.resultat(stand.netz, stand.art, stand.mitLog, a, b);
    tipp.textContent = `${a} ${zeichen} ${b} = ${zahlText(soll, stellen)} · Netz: ${zahlText(ist, stellen + 1)} (${prozent(Netz.abweichung(ist, soll))})`;
    tipp.hidden = false;
    const x = e.clientX - r.left, y = e.clientY - r.top;
    tipp.style.left = Math.min(Math.max(x - tipp.offsetWidth / 2, 0), r.width - tipp.offsetWidth) + 'px';
    tipp.style.top = Math.max(y - 40, 0) + 'px';
  });
  $('karte').addEventListener('pointerleave', () => { $('karte').querySelector('.tipp').hidden = true; });

  /* ---------- Training ---------- */

  function sperre(amTrainieren) {
    $('trainFelder').disabled = amTrainieren;
    $('testFelder').disabled = amTrainieren || !netz;
    $('trainKnopf').textContent = amTrainieren ? 'Abbrechen' : (netz ? 'Neu trainieren' : 'Netz trainieren');
  }

  function verwerfeNetz() {
    netz = stand = null;
    verlauf = [];
    zeigeGewichte(null);
    fuelleGewichtTabelle(null);
    leereErgebnis();
    zeichneKarte(null);
    zeigeKennzahlen(null);
    zeichneKurve(0);
    melde('testMeldung', 'Zuerst das Netz trainieren.');
  }

  function stoppeTraining() {
    clearInterval(takt);
    if (worker) worker.terminate();
    takt = worker = null;
  }

  function zeigeStand(s, epochen) {
    stand = s;
    // Epoche 0 (Zufallsgewichte) nicht in die Kurve: Sie liegt oft Millionen Prozent daneben und würde die Skala sprengen
    if (s.epoche > 0) verlauf.push({ epoche: s.epoche, fehler: s.pruefung.mittel });
    zeigeGewichte(s.netz);
    zeichneKarte(s.pruefung.karte);
    zeigeKennzahlen(s.pruefung);
    zeichneKurve(epochen);
  }

  function starteTraining() {
    const epochen = Number($('epochen').value.replace(/['’\s]/g, ''));
    if (!Number.isInteger(epochen) || epochen < 1 || epochen > MAX_EPOCHEN) {
      melde('trainMeldung', `Bitte eine ganze Zahl zwischen 1 und ${ganz(MAX_EPOCHEN)} eingeben.`, 'fehler');
      return;
    }
    verwerfeNetz();
    const auftrag = { skript: netzUrl, art: art(), mitLog: mitLog(), neuronen: anzahlNeuronen(), epochen };

    const warteschlange = [];
    worker = new Worker(workerUrl);
    worker.onmessage = e => warteschlange.push(Object.assign(e.data, auftrag));
    worker.onerror = () => {
      stoppeTraining();
      verwerfeNetz();
      sperre(false);
      melde('trainMeldung', 'Das Training konnte nicht gestartet werden. Bitte die Seite neu laden.', 'fehler');
    };
    worker.postMessage(auftrag);
    sperre(true);
    melde('trainMeldung', 'Training startet …');

    const ohneAnimation = matchMedia('(prefers-reduced-motion: reduce)').matches;
    takt = setInterval(() => {
      if (!warteschlange.length) return;
      // Ohne Animation nur den neuesten Stand zeigen, die Kurve bekommt trotzdem alle Punkte
      while (ohneAnimation && warteschlange.length > 1) {
        const s = warteschlange.shift();
        if (s.epoche > 0) verlauf.push({ epoche: s.epoche, fehler: s.pruefung.mittel });
      }
      const s = warteschlange.shift();
      zeigeStand(s, epochen);
      melde('trainMeldung', `Epoche ${ganz(s.epoche)} von ${ganz(epochen)}, Ø Abweichung ${prozent(s.pruefung.mittel)}`);
      if (s.fertig) beendeTraining(s);
    }, TAKT_MS);
  }

  function beendeTraining(s) {
    stoppeTraining();
    netz = s.netz;
    fuelleGewichtTabelle(netz);
    sperre(false);
    melde('testMeldung', 'Zwei Zahlen zwischen 1 und 100 eingeben.');
    melde('trainMeldung', `Trainiert mit ${ganz(s.epoche)} Epochen: ${s.pruefung.treffer.toFixed(1)} % Treffer, Ø Abweichung ${prozent(s.pruefung.mittel)}.`, 'gut');
    neueVergleichszeile(s);
    teste();
  }

  $('trainForm').addEventListener('submit', e => {
    e.preventDefault();
    if (worker) {
      stoppeTraining();
      verwerfeNetz();
      sperre(false);
      melde('trainMeldung', 'Training abgebrochen.');
    } else {
      starteTraining();
    }
  });

  document.querySelectorAll('input[name=art], input[name=zahlen], input[name=neuronen]').forEach(r => r.addEventListener('change', () => {
    aktualisiereLogWahl();
    if (grafik.kreise.length !== anzahlNeuronen()) baueGrafik(anzahlNeuronen());
    verwerfeNetz();
    sperre(false);
    melde('trainMeldung', 'Neue Einstellung gewählt: Das Netz muss neu trainiert werden.');
  }));

  /* ---------- Test mit Rechenweg ---------- */

  const zeile = text => Object.assign(document.createElement('div'), { textContent: text.replace(/\+ −/g, '− ') });

  function teste() {
    const a = zahl($('eingabeA').value);
    const b = zahl($('eingabeB').value);
    leereErgebnis();
    if (Number.isNaN(a) || Number.isNaN(b) || [a, b].some(x => x < 1 || x > N)) {
      melde('testMeldung', 'Bitte zwei Zahlen zwischen 1 und 100 eingeben.', 'fehler');
      return;
    }
    const { rechne, zeichen, stellen } = Netz.RECHENARTEN[stand.art];
    const log = stand.mitLog;
    const s = Netz.skalierung(stand.art, log);
    const x = s.ein(a), y = s.ein(b);
    const r = Netz.berechne(netz, x, y);
    const ist = s.zurueck(r.aus);
    const soll = rechne(a, b);

    grafik.werte.a.textContent = zahlText(a);
    grafik.werte.b.textContent = zahlText(b);
    grafik.werte.aNetz.textContent = k3(x);
    grafik.werte.bNetz.textContent = k3(y);
    grafik.werte.aus.textContent = zahlText(ist, ist < 10 ? stellen + 1 : 1);
    grafik.werte.ausNetz.textContent = k3(r.aus);
    r.versteckt.forEach((w, j) => {
      grafik.kreise[j].style.fill = w >= 0 ? `rgba(57,135,229,${0.15 + 0.85 * w})` : `rgba(230,103,103,${0.15 - 0.85 * w})`;
      if (grafik.kreisWerte[j]) grafik.kreisWerte[j].textContent = w.toFixed(2);
    });

    const umrechnung = (name, z, wert) => log
      ? `${name} = ${zahlText(z)} → log₁₀ ${zahlText(z)} / 2 = ${k3(wert)}`
      : `${name} = ${zahlText(z)} → ${zahlText(z)} / 100 = ${k3(wert)}`;
    const teiler = log ? (stand.art === 'mul' ? 4 : 2) : { add: 200, sub: 100, mul: 10000, div: 100 }[stand.art];
    const zurueck = log
      ? `Zurückrechnen: 10 hoch (${k5(r.aus)} · ${teiler}) = ${zahlText(ist, 4)}`
      : `Zurückrechnen: ${k5(r.aus)} · ${ganz(teiler)} = ${zahlText(ist, 4)}`;
    const summe = r.versteckt.map((w, j) => `${k3(netz.gaus[j])} · ${k3(w)}`).join(' + ');

    $('rechnung').replaceChildren(
      zeile('1. Eingaben umrechnen' + (log ? ' (Logarithmus)' : '')),
      zeile('   ' + umrechnung('A', a, x)),
      zeile('   ' + umrechnung('B', b, y)),
      zeile('2. Versteckte Schicht: n = tanh ( Gewicht A · A + Gewicht B · B + Bias )'),
      ...r.versteckt.map((w, j) => zeile(`   n${j + 1} = tanh ( ${k3(netz.ga[j])} · ${k3(x)} + ${k3(netz.gb[j])} · ${k3(y)} + ${k3(netz.b[j])} ) = ${k3(w)}`)),
      zeile('3. Ausgabe: Summe aller Neuronen mal Gewicht, plus Bias (ohne tanh)'),
      zeile(`   Ausgabe = ${summe} + ${k3(netz.baus)} = ${k5(r.aus)}`),
      zeile('4. ' + zurueck),
    );
    $('rechnung').hidden = false;

    const abw = Netz.abweichung(ist, soll);
    const faktor = 10 ** stellen;
    const richtig = Math.round(ist * faktor) === Math.round(soll * faktor);
    melde('testMeldung', `${zahlText(a)} ${zeichen} ${zahlText(b)} = ${zahlText(ist, stellen + 2)} laut Netz, richtig: ${zahlText(soll, 4)}`
      + (richtig ? ' ✓' : ` (${prozent(abw)} daneben)`), 'ergebnis');
  }

  $('testForm').addEventListener('submit', e => {
    e.preventDefault();
    teste();
  });

  /* ---------- Vergleich ---------- */

  function neueVergleichszeile(s) {
    const tr = $('vergleich').tBodies[0].insertRow(0);
    const r = Netz.RECHENARTEN[s.art];
    for (const text of [`${r.zeichen} ${r.name}`, s.mitLog ? 'logarithmisch' : 'normal', s.neuronen, ganz(s.epochen),
      s.pruefung.treffer.toFixed(1) + ' %', s.pruefung.genau.toFixed(1) + ' %', prozent(s.pruefung.mittel)]) {
      tr.insertCell().textContent = text;
    }
    tr.classList.add('neu');
    $('vergleich').hidden = false;
    $('vergleichLeer').hidden = true;
  }

  /* ---------- Fehlerkurve ---------- */

  const B = 1000, H = 260, RAND = { l: 96, r: 18, o: 18, u: 44 };
  let kurveX = null, kurveY = null;

  /** Beschriftung einer Zehnerpotenz: 1'000 %, 10 %, 1 %, 0.1 % … */
  const potenzText = k => (k >= 0 ? ganz(10 ** k) : (10 ** k).toFixed(-k)) + ' %';

  function zeichneKurve(bis) {
    const box = $('kurve');
    if (!verlauf.length) {
      box.replaceChildren(Object.assign(document.createElement('p'),
        { className: 'leer', textContent: 'Die Kurve erscheint, sobald das Netz trainiert wird.' }));
      return;
    }
    const log = f => Math.log10(Math.max(f, 1e-9));
    const fehlerwerte = verlauf.map(p => p.fehler);
    const oben = Math.ceil(log(Math.max(...fehlerwerte)));
    const unten = Math.min(Math.floor(log(Math.min(...fehlerwerte))), oben - 1);
    kurveX = epoche => RAND.l + (B - RAND.l - RAND.r) * epoche / bis;
    kurveY = fehler => RAND.o + (H - RAND.o - RAND.u) * (oben - log(fehler)) / (oben - unten);

    const svg = svgTeil('svg', { viewBox: `0 0 ${B} ${H}`, role: 'img', 'aria-label': 'Ø Abweichung nach Epoche' });
    const schritt = Math.ceil((oben - unten) / 6);
    for (let k = oben; k >= unten; k -= schritt) {
      const y = kurveY(10 ** k);
      svg.append(svgTeil('line', { class: 'raster', x1: RAND.l, x2: B - RAND.r, y1: y, y2: y }));
      svg.append(svgTeil('text', { class: 'achse', x: RAND.l - 10, y, 'text-anchor': 'end', 'dominant-baseline': 'central' }, potenzText(k)));
    }
    svg.append(svgTeil('text', { class: 'achse', x: RAND.l, y: H - 8 }, '0'));
    svg.append(svgTeil('text', { class: 'achse', x: (RAND.l + B - RAND.r) / 2, y: H - 8, 'text-anchor': 'middle' }, 'Epochen'));
    svg.append(svgTeil('text', { class: 'achse', x: B - RAND.r, y: H - 8, 'text-anchor': 'end' }, ganz(bis)));
    svg.append(svgTeil('polyline', { class: 'linie', points: verlauf.map(p => `${kurveX(p.epoche)},${kurveY(p.fehler)}`).join(' ') }));
    svg.append(svgTeil('line', { class: 'faden', y1: RAND.o, y2: H - RAND.u, visibility: 'hidden' }));
    svg.append(svgTeil('circle', { class: 'marke', r: 6, visibility: 'hidden' }));

    box.replaceChildren(svg, Object.assign(document.createElement('div'), { className: 'tipp', hidden: true }));
  }

  $('kurve').addEventListener('pointermove', e => {
    const svg = $('kurve').querySelector('svg');
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * B;
    const p = verlauf.reduce((best, q) => Math.abs(kurveX(q.epoche) - x) < Math.abs(kurveX(best.epoche) - x) ? q : best);
    const px = kurveX(p.epoche);
    const faden = svg.querySelector('.faden'), marke = svg.querySelector('.marke'), tipp = $('kurve').querySelector('.tipp');
    faden.setAttribute('x1', px);
    faden.setAttribute('x2', px);
    marke.setAttribute('cx', px);
    marke.setAttribute('cy', kurveY(p.fehler));
    faden.setAttribute('visibility', 'visible');
    marke.setAttribute('visibility', 'visible');
    tipp.textContent = `Epoche ${ganz(p.epoche)}: ${prozent(p.fehler)}`;
    tipp.hidden = false;
    const links = px / B * r.width - tipp.offsetWidth / 2;
    tipp.style.left = Math.min(Math.max(links, 0), r.width - tipp.offsetWidth) + 'px';
  });
  $('kurve').addEventListener('pointerleave', () => {
    $('kurve').querySelectorAll('.faden, .marke').forEach(el => el.setAttribute('visibility', 'hidden'));
    const tipp = $('kurve').querySelector('.tipp');
    if (tipp) tipp.hidden = true;
  });

  // Nach dem Neuladen stellt der Browser evtl. die Auswahl wieder her, das Netz aber nicht.
  aktualisiereLogWahl();
  baueGrafik(anzahlNeuronen());
  verwerfeNetz();
  sperre(false);
})();
