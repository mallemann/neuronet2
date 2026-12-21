/*
 * NeuroNet2 - Training im Hintergrund (Web Worker), damit die Seite bedienbar bleibt.
 * Erhält { skript, art, mitLog, neuronen, epochen } und meldet höchstens 151 Zwischenstände,
 * jeder mit dem Netz und der Prüfung über alle 10'000 Paare.
 */
'use strict';

self.onmessage = e => {
  const { skript, art, mitLog, neuronen, epochen } = e.data;
  importScripts(skript);

  const daten = Netz.beispiele(art, mitLog);
  const netz = Netz.neuesNetz(neuronen);
  const schritt = Math.ceil(epochen / 150);

  const melde = (epoche, fertig) => {
    const pruefung = Netz.auswertung(netz, art, mitLog);
    self.postMessage({ epoche, netz, pruefung, fertig }, [pruefung.karte.buffer]);
  };

  melde(0, false); // Zustand vor dem Training: zufällige Gewichte
  for (let epoche = 1; epoche <= epochen; epoche++) {
    Netz.trainiereEpoche(netz, daten);
    if (epoche % schritt === 0 || epoche === epochen) melde(epoche, epoche === epochen);
  }
};
