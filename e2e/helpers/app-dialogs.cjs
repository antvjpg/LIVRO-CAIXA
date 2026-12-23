'use strict';

/* C.O.D.E. — Diálogos nativos (alert/confirm) do app durante os testes. */

function attachDialogHandler(page, sink = []) {
  page.on('dialog', async (dialog) => {
    sink.push({ type: dialog.type(), message: dialog.message() });
    await dialog.accept();
  });
  return sink;
}

module.exports = {
  attachDialogHandler,
};
