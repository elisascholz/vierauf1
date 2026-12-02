/*
 * nup.js – Kernlogik: n Seiten einer PDF zu je 4 Seiten pro A4-Blatt (2×2) zusammenfassen.
 * Läuft komplett lokal (Browser oder Node). Keine Netzwerkzugriffe.
 */
(function (root) {
  'use strict';

  const MM = 72 / 25.4;                 // 1 mm in PDF-Punkten
  const A4 = { w: 595.28, h: 841.89 };  // A4 hochkant in Punkten

  /**
   * Ermittelt für Seite i (0-basiert) von n Seiten: Blatt und Position (0=oben links, 1=oben rechts,
   * 2=unten links, 3=unten rechts).
   *  - 'normal':  Blatt 1 = Seiten 1–4, Blatt 2 = Seiten 5–8, …
   *  - 'stapel':  Stapelschnitt – nach dem Schneiden des ganzen Stapels liegen die vier Teilstapel
   *               (oben links, oben rechts, unten links, unten rechts) aufeinandergelegt wieder in
   *               Originalreihenfolge 1…n.
   */
  function placement(i, n, order) {
    if (order === 'stapel') {
      const sheets = Math.ceil(n / 4);
      return { sheet: i % sheets, pos: Math.floor(i / sheets) };
    }
    return { sheet: Math.floor(i / 4), pos: i % 4 };
  }

  /**
   * @param {object} PDFLib  – die pdf-lib-Bibliothek
   * @param {ArrayBuffer|Uint8Array} bytes – Original-PDF
   * @param {object} opts
   *   order:    'normal' | 'stapel'   (Standard 'stapel')
   *   paddingMm: Abstand jeder Mini-Seite zum Rand ihres Viertels (Standard 3)
   *   cutLines: Schnittlinien zeichnen (Standard true)
   *   onProgress(done, total): optionaler Fortschritts-Callback
   * @returns {Promise<{bytes:Uint8Array, pages:number, sheets:number}>}
   */
  async function makeFourUp(PDFLib, bytes, opts = {}) {
    const { PDFDocument, rgb } = PDFLib;
    const order = opts.order || 'stapel';
    const pad = (opts.paddingMm ?? 3) * MM;
    const cutLines = opts.cutLines !== false;
    const onProgress = opts.onProgress || (() => {});

    let src;
    try {
      src = await PDFDocument.load(bytes, { updateMetadata: false });
    } catch (e) {
      if (/encrypt/i.test(String(e && e.message))) {
        throw new Error('Die PDF ist verschlüsselt bzw. passwortgeschützt und kann nicht verarbeitet werden.');
      }
      throw new Error('Die Datei konnte nicht als PDF gelesen werden.');
    }

    const n = src.getPageCount();
    if (n === 0) throw new Error('Die PDF enthält keine Seiten.');

    const out = await PDFDocument.create();
    out.setTitle('Druckbogen (4 pro Seite)');
    out.setProducer('QR-Druckbogen (lokal im Browser)');
    out.setCreator('QR-Druckbogen');

    const sheetsCount = Math.ceil(n / 4);
    const sheets = [];
    for (let s = 0; s < sheetsCount; s++) sheets.push(out.addPage([A4.w, A4.h]));

    const qw = A4.w / 2, qh = A4.h / 2;
    const origins = [
      { x: 0,  y: qh }, // oben links
      { x: qw, y: qh }, // oben rechts
      { x: 0,  y: 0  }, // unten links
      { x: qw, y: 0  }, // unten rechts
    ];

    // In Blöcken einbetten, damit der Fortschritt sichtbar bleibt und der Browser nicht einfriert.
    const CHUNK = 10;
    for (let start = 0; start < n; start += CHUNK) {
      const idx = [];
      for (let i = start; i < Math.min(n, start + CHUNK); i++) idx.push(i);
      const embedded = await out.embedPdf(src, idx);

      embedded.forEach((ep, k) => {
        const i = idx[k];
        const { sheet, pos } = placement(i, n, order);
        const page = sheets[sheet];
        const o = origins[pos];
        const availW = qw - 2 * pad, availH = qh - 2 * pad;
        const scale = Math.min(availW / ep.width, availH / ep.height);
        const w = ep.width * scale, h = ep.height * scale;
        page.drawPage(ep, {
          x: o.x + (qw - w) / 2,
          y: o.y + (qh - h) / 2,
          width: w,
          height: h,
        });
      });

      onProgress(Math.min(n, start + CHUNK), n);
      await new Promise((r) => setTimeout(r, 0));
    }

    if (cutLines) {
      const color = rgb(0.6, 0.6, 0.6);
      for (const page of sheets) {
        page.drawLine({ start: { x: qw, y: 0 }, end: { x: qw, y: A4.h }, thickness: 0.4, color, dashArray: [4, 3] });
        page.drawLine({ start: { x: 0, y: qh }, end: { x: A4.w, y: qh }, thickness: 0.4, color, dashArray: [4, 3] });
      }
    }

    const outBytes = await out.save();
    return { bytes: outBytes, pages: n, sheets: sheetsCount };
  }

  const api = { makeFourUp, placement };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NUp = api;
})(typeof self !== 'undefined' ? self : this);
