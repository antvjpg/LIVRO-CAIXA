/* LIVRO-CAIXA · js/domain/security-utils.js — Re-exporta funções de segurança do secure-storage.js.
   Mantém compatibilidade com imports existentes sem duplicar lógica. */

import { sanitizeInput } from './secure-storage.js';

export {
  escapeHTML,
  sanitizeInput,
  sanitizeDisplayName,
  sanitizeAttribute,
} from './secure-storage.js';

export { default } from './secure-storage.js';

// Ponte de compatibilidade para scripts clássicos (não-módulo) que ainda
// consomem sanitizeInput, como 25-bills-receivables.js e 26-receipts.js.
if (typeof window !== 'undefined') window.sanitizeInput = sanitizeInput;
