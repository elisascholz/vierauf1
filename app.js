(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const drop = $('drop'), input = $('file'), status = $('status');
  const progress = $('progress'), message = $('message'), download = $('download');
  let lastUrl = null;

  function show(text, isError) {
    status.hidden = false;
    status.classList.toggle('error', !!isError);
    message.textContent = text;
  }

  async function handle(file) {
    if (!file) return;
    if (lastUrl) { URL.revokeObjectURL(lastUrl); lastUrl = null; }
    download.hidden = true;
    progress.hidden = false;
    progress.value = 0;

    if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') {
      progress.hidden = true;
      return show('Bitte eine PDF-Datei auswählen.', true);
    }

    show(`Lese „${file.name}“ …`);
    try {
      const bytes = await file.arrayBuffer();
      const order = document.querySelector('input[name="order"]:checked').value;
      const result = await NUp.makeFourUp(PDFLib, bytes, {
        order,
        cutLines: $('cutlines').checked,
        paddingMm: $('padding').checked ? 3 : 0,
        onProgress: (done, total) => {
          progress.value = Math.round((done / total) * 100);
          show(`Verarbeite Seite ${done} von ${total} …`);
        },
      });

      const blob = new Blob([result.bytes], { type: 'application/pdf' });
      lastUrl = URL.createObjectURL(blob);
      download.href = lastUrl;
      download.download = file.name.replace(/\.pdf$/i, '') + '_4-pro-Blatt.pdf';
      download.hidden = false;
      progress.value = 100;
      const saved = result.pages - result.sheets;
      show(`Fertig: ${result.pages} Seiten → ${result.sheets} Blätter (${saved} Blatt Papier gespart).`);
    } catch (err) {
      progress.hidden = true;
      show(err && err.message ? err.message : 'Unbekannter Fehler bei der Verarbeitung.', true);
    } finally {
      input.value = '';
    }
  }

  drop.addEventListener('click', () => input.click());
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  input.addEventListener('change', () => handle(input.files[0]));
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => handle(e.dataTransfer.files[0]));
  // Versehentliches Fallenlassen neben das Feld soll die PDF nicht im Browser öffnen
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => e.preventDefault());

  // Offline-Fähigkeit (PWA)
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
