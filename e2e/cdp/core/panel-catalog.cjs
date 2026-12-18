'use strict';

/* C.O.D.E. CDP — catálogo de painéis do index.html e abridores reais do app.
 *
 * Dados somente: não abre nada. O consumidor decide como abrir (por exemplo
 * e2e/cdp/core/panel-opener.cjs). Os IDs foram levantados do DOM real; ao
 * adicionar um painel novo no index.html, atualizar aqui.
 */

const PANELS = [
  'panelNovo', 'panelBanco', 'panelCategoria', 'panelFiltros', 'panelFeatureProfile',
  'panelDiagnostico', 'panelTransferencia', 'panelBill', 'panelBillLaunch', 'panelReceivable',
  'panelBillShare', 'panelCard', 'panelPurchase', 'panelInvest', 'panelPocket',
  'panelPocketMovement', 'panelInvestMovement', 'panelCryptoReconcile', 'panelExportFormat',
  'panelEntryHistory', 'panelPaste', 'panelImport', 'panelGoalForm', 'panelAiChat',
  'panelOcrReview', 'panelCustomPeriod', 'panelPocketReconcile',
];

/* Abridores reais do app. Preferi-los à manipulação de classe porque vários
   painéis só são populados (e às vezes só podem ser abertos) pela função que
   os abre: openNewEntryModal exige banco, openPurchaseModal exige cartão,
   btnTransferencia exige dois destinos. Abrir por classe inventaria um estado
   que o usuário nunca alcança. */
const OPENERS = {
  panelAiChat: 'openAiChat',
  panelBanco: 'openBankManagementPanel',
  panelBill: 'openBillModal',
  panelCard: 'openCardModal',
  panelCustomPeriod: 'openCustomPeriodModal',
  panelDiagnostico: 'openDiagnostics',
  panelFeatureProfile: 'openFeatureProfile',
  panelGoalForm: 'openNewGoalModal',
  panelInvest: 'openNewInvestModal',
  panelNovo: 'openNewEntryModal',
  panelPocket: 'openNewPocketModal',
  panelPurchase: 'openPurchaseModal',
  panelReceivable: 'openReceivableModal',
};

module.exports = { PANELS, OPENERS };
