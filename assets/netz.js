/*
 * NeuroNet2 - das neuronale Netz: 2 Eingaben, versteckte Schichten mit wählbar vielen Neuronen (tanh),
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

  /**
   * Neues Netz mit zufälligen Gewichten und Bias-Werten zwischen -1 und 1.
   * aufbau: Neuronen je versteckte Schicht, z.B. [8] oder [4, 4]. Das Netz ist eine Liste von Schichten,
   * die letzte ist die Ausgabe. gewichte[j][i] führt vom Wert i der Schicht davor zum Neuron j.
   */
  function neuesNetz(aufbau) {
    const zufall = () => Math.random() * 2 - 1;
    const liste = anzahl => Array.from({ length: anzahl }, zufall);
    const groessen = [2, ...aufbau, 1];
    return groessen.slice(1).map((anzahl, s) => ({
      gewichte: Array.from({ length: anzahl }, () => liste(groessen[s])),
      bias: liste(anzahl),
    }));
  }

  /** Vorwärts rechnen, Schicht für Schicht. werte[0] sind die Eingaben, der letzte Eintrag ist die Ausgabe. */
  function berechne(netz, a, b) {
    const werte = [[a, b]];
    for (let s = 0; s < netz.length; s++) {
      const { gewichte, bias } = netz[s];
      const davor = werte[s];
      const neu = [];
      for (let j = 0; j < bias.length; j++) {
        let summe = bias[j];
        for (let i = 0; i < davor.length; i++) summe += gewichte[j][i] * davor[i];
        neu[j] = s < netz.length - 1 ? tanh(summe) : summe; // die Ausgabe ohne tanh
      }
      werte.push(neu);
    }
    return { werte, aus: werte[netz.length][0] };
  }

  /** Eine Epoche trainieren (ändert das Netz): jedes Beispiel einmal, in zufälliger Reihenfolge. */
  function trainiereEpoche(netz, daten) {
    mische(daten);
    for (const [a, b, soll] of daten) {
      const { werte, aus } = berechne(netz, a, b);

      // Wie weit liegt die Ausgabe neben dem erwarteten Wert?
      let fehler = [soll - aus];

      // Von der Ausgabe rückwärts durch alle Schichten
      for (let s = netz.length - 1; s >= 0; s--) {
        const { gewichte, bias } = netz[s];
        const davor = werte[s];
        const fehlerDavor = new Array(davor.length).fill(0);

        for (let j = 0; j < bias.length; j++) {
          for (let i = 0; i < davor.length; i++) {
            // Fehler anteilsmässig an die Schicht davor weitergeben
            fehlerDavor[i] += fehler[j] * gewichte[j][i];
            // Jedes Gewicht ein kleines Stück in die Richtung verschieben, die den Fehler verkleinert
            gewichte[j][i] += LERNRATE * fehler[j] * davor[i];
          }
          bias[j] += LERNRATE * fehler[j];
        }

        // Ableitung von tanh: 1 − Wert²
        fehler = fehlerDavor;
        for (let i = 0; i < davor.length; i++) fehler[i] *= 1 - davor[i] * davor[i];
      }
    }
  }

  /** Anzahl Parameter: alle Gewichte und Bias-Werte, die das Training anpasst. */
  function anzahlParameter(aufbau) {
    const groessen = [2, ...aufbau, 1];
    return aufbau.concat(1).reduce((summe, anzahl, s) => summe + anzahl * (groessen[s] + 1), 0);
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

  global.Netz = { MAX_ZAHL, RECHENARTEN, skalierung, beispiele, neuesNetz, anzahlParameter, berechne, trainiereEpoche, resultat, abweichung, auswertung };
})(typeof self !== 'undefined' ? self : globalThis);
