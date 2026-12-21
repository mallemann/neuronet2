/*
 * NeuroNet2 - das neuronale Netz: 2 Eingaben, eine versteckte Schicht mit wählbar vielen Neuronen (tanh),
 * 1 lineare Ausgabe. Lernt eine der vier Grundrechenarten mit den Zahlen 1 bis 100.
 * Rechnet ohne Zugriff auf die Seite und wird darum von app.js und vom Worker (training.js) benutzt.
 * Lernverfahren: Backpropagation nach jedem Beispiel, Lernrate 0.02.
 */
(function (global) {
  'use strict';

  const LERNRATE = 0.02;
  const MAX_ZAHL = 100; // Eingaben von 1 bis 100

  /** Die Aktivierungsfunktion der versteckten Neuronen: macht aus jeder Zahl einen Wert zwischen -1 und 1. */
  const tanh = x => Math.tanh(x);

  /** Die vier Rechenarten. stellen: auf wie viele Nachkommastellen ein Resultat stimmen muss. */
  const RECHENARTEN = {
    add: { name: 'Addition', zeichen: '+', rechne: (a, b) => a + b, stellen: 0, log: false },
    sub: { name: 'Subtraktion', zeichen: '−', rechne: (a, b) => a - b, stellen: 0, log: false },
    mul: { name: 'Multiplikation', zeichen: '×', rechne: (a, b) => a * b, stellen: 0, log: true },
    div: { name: 'Division', zeichen: '÷', rechne: (a, b) => a / b, stellen: 2, log: true },
  };

  /**
   * Umrechnung zwischen echten Zahlen und den Werten, mit denen das Netz rechnet (ungefähr -1 bis 1).
   * Normal wird nur geteilt. Mit Logarithmus rechnet das Netz mit log10 der Zahlen:
   * aus a × b wird log a + log b, aus a ÷ b wird log a − log b.
   */
  function skalierung(art, mitLog) {
    if (mitLog) {
      const teiler = art === 'mul' ? 4 : 2; // log10(10'000) = 4, log10(100) = 2
      return {
        ein: z => Math.log10(z) / 2,
        aus: r => Math.log10(r) / teiler,
        zurueck: y => 10 ** (y * teiler),
      };
    }
    const teiler = { add: 200, sub: 100, mul: 10000, div: 100 }[art]; // grösstes mögliches Resultat
    return {
      ein: z => z / MAX_ZAHL,
      aus: r => r / teiler,
      zurueck: y => y * teiler,
    };
  }

  /** Trainingsdaten: alle 10'000 Paare, je [Eingabe A, Eingabe B, erwartete Ausgabe] in Netz-Werten. */
  function beispiele(art, mitLog) {
    const s = skalierung(art, mitLog);
    const rechne = RECHENARTEN[art].rechne;
    const daten = [];
    for (let a = 1; a <= MAX_ZAHL; a++) {
      for (let b = 1; b <= MAX_ZAHL; b++) daten.push([s.ein(a), s.ein(b), s.aus(rechne(a, b)), a, b]);
    }
    return daten;
  }

  /** Neues Netz mit zufälligen Gewichten und Bias-Werten zwischen -1 und 1. */
  function neuesNetz(anzahl) {
    const zufall = () => Math.random() * 2 - 1;
    const liste = () => Array.from({ length: anzahl }, zufall);
    return {
      ga: liste(),    // Gewichte Eingabe A → verstecktes Neuron
      gb: liste(),    // Gewichte Eingabe B → verstecktes Neuron
      b: liste(),     // Bias der versteckten Neuronen
      gaus: liste(),  // Gewichte verstecktes Neuron → Ausgabe
      baus: zufall(), // Bias der Ausgabe
    };
  }

  /** Vorwärts rechnen: Werte der versteckten Neuronen und der Ausgabe (die Ausgabe ohne Aktivierungsfunktion). */
  function berechne(n, a, b) {
    const versteckt = [];
    let aus = n.baus;
    for (let j = 0; j < n.ga.length; j++) {
      versteckt[j] = tanh(n.ga[j] * a + n.gb[j] * b + n.b[j]);
      aus += n.gaus[j] * versteckt[j];
    }
    return { versteckt, aus };
  }

  /** Eine Epoche trainieren (ändert das Netz): jedes Beispiel einmal, in zufälliger Reihenfolge. */
  function trainiereEpoche(n, daten) {
    mische(daten);
    for (const [a, b, soll] of daten) {
      const { versteckt, aus } = berechne(n, a, b);

      // Wie weit liegt die Ausgabe neben dem erwarteten Wert?
      const dAus = soll - aus;

      for (let j = 0; j < versteckt.length; j++) {
        // Fehler von der Ausgabe zum versteckten Neuron j zurückführen (Ableitung von tanh: 1 − Wert²)
        const d = dAus * n.gaus[j] * (1 - versteckt[j] * versteckt[j]);

        // Jedes Gewicht ein kleines Stück in die Richtung verschieben, die den Fehler verkleinert
        n.gaus[j] += LERNRATE * dAus * versteckt[j];
        n.ga[j] += LERNRATE * d * a;
        n.gb[j] += LERNRATE * d * b;
        n.b[j] += LERNRATE * d;
      }
      n.baus += LERNRATE * dAus;
    }
  }

  /** Zufällige Reihenfolge, damit das Netz nicht die Reihenfolge der Beispiele lernt. */
  function mische(liste) {
    for (let i = liste.length - 1; i > 0; i--) {
      const k = Math.floor(Math.random() * (i + 1));
      [liste[i], liste[k]] = [liste[k], liste[i]];
    }
  }

  /** Was das Netz für a und b ausrechnet, als echte Zahl. */
  function resultat(n, art, mitLog, a, b) {
    const s = skalierung(art, mitLog);
    return s.zurueck(berechne(n, s.ein(a), s.ein(b)).aus);
  }

  /**
   * Abweichung in Prozent vom richtigen Resultat. Bei Resultaten nahe 0 (Subtraktion) zählt die
   * Abweichung absolut, sonst wäre 0.3 statt 0 eine unendlich grosse Abweichung.
   */
  const abweichung = (ist, soll) => 100 * Math.abs(ist - soll) / Math.max(Math.abs(soll), 1);

  /** Prüft das Netz mit allen 10'000 Paaren: Treffer, auf 1 % genau, mittlere und grösste Abweichung. */
  function auswertung(n, art, mitLog) {
    const { rechne, stellen } = RECHENARTEN[art];
    const faktor = 10 ** stellen;
    const karte = new Float32Array(MAX_ZAHL * MAX_ZAHL);
    let treffer = 0, genau = 0, summe = 0, schlimmste = null;
    for (let a = 1; a <= MAX_ZAHL; a++) {
      for (let b = 1; b <= MAX_ZAHL; b++) {
        const soll = rechne(a, b);
        const ist = resultat(n, art, mitLog, a, b);
        const abw = abweichung(ist, soll);
        if (Math.round(ist * faktor) === Math.round(soll * faktor)) treffer++;
        if (abw <= 1) genau++;
        summe += abw;
        karte[(a - 1) * MAX_ZAHL + (b - 1)] = abw;
        if (!schlimmste || abw > schlimmste.abw) schlimmste = { a, b, soll, ist, abw };
      }
    }
    const anzahl = MAX_ZAHL * MAX_ZAHL;
    return { treffer: 100 * treffer / anzahl, genau: 100 * genau / anzahl, mittel: summe / anzahl, schlimmste, karte };
  }

  global.Netz = { MAX_ZAHL, RECHENARTEN, skalierung, beispiele, neuesNetz, berechne, trainiereEpoche, resultat, abweichung, auswertung };
})(typeof self !== 'undefined' ? self : globalThis);
