/**
 * ═══════════════════════════════════════════════════════════════════════════
 * PAGAMENTO API - chamadas à Edge Function "pagamentos" (Supabase)
 * Mercado Pago: PIX, cartão e verificação de status + notificação de compra
 * © 2026 Wander Pires Silva Coelho
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { supabaseFunctionsUrl, supabasePublicAnonKey } from './supabaseClient';

export const pagamentoOnlineDisponivel = Boolean(supabaseFunctionsUrl && supabasePublicAnonKey);

/**
 * Chama a Edge Function de pagamentos.
 * @param {string} action - create-pix | check-payment | create-card | purchase-confirmation
 * @param {object} payload - dados específicos da ação
 * @returns {Promise<object>} resposta JSON ({ success, ... })
 */
export const chamarPagamentos = async (action, payload = {}) => {
  if (!pagamentoOnlineDisponivel) {
    throw new Error('Serviço de pagamentos não configurado.');
  }

  const response = await fetch(`${supabaseFunctionsUrl}/pagamentos`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${supabasePublicAnonKey}`,
      apikey: supabasePublicAnonKey
    },
    body: JSON.stringify({ action, ...payload })
  });

  return response.json();
};

const pagamentoApi = { chamarPagamentos, pagamentoOnlineDisponivel };
export default pagamentoApi;
