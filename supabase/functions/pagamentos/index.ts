// ═══════════════════════════════════════════════════════════════════════════
// Edge Function: pagamentos — Mercado Pago (PIX + Cartão) e notificação de compra
// © 2026 Wander Pires Silva Coelho
//
// Chamada: POST /functions/v1/pagamentos
// Body JSON: { action: 'create-pix' | 'check-payment' | 'create-card' | 'purchase-confirmation', ... }
//
// Secrets necessários (supabase secrets set):
//   MERCADOPAGO_ACCESS_TOKEN  — token privado do Mercado Pago (produção)
//   CALLMEBOT_API_KEY         — WhatsApp do dono (opcional)
//   OWNER_WHATSAPP            — telefone do dono, ex.: 5589981398723 (opcional)
// ═══════════════════════════════════════════════════════════════════════════

const MP_API = 'https://api.mercadopago.com/v1/payments';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

// Mensagens amigáveis para recusas de cartão (espelha o server.js)
const getErrorMessage = (statusDetail: string) => {
  const messages: Record<string, string> = {
    cc_rejected_insufficient_amount: 'Cartão sem saldo suficiente',
    cc_rejected_bad_filled_card_number: 'Número do cartão incorreto',
    cc_rejected_bad_filled_date: 'Data de validade incorreta',
    cc_rejected_bad_filled_security_code: 'Código de segurança incorreto',
    cc_rejected_call_for_authorize: 'Entre em contato com sua operadora',
    cc_rejected_card_disabled: 'Cartão desabilitado',
    cc_rejected_duplicated_payment: 'Pagamento duplicado',
    cc_rejected_high_risk: 'Pagamento recusado por segurança',
    cc_rejected_invalid_installments: 'Parcelamento não disponível',
    cc_rejected_max_attempts: 'Número máximo de tentativas excedido',
  };
  return messages[statusDetail] || 'Pagamento recusado. Verifique os dados do cartão.';
};

const mpHeaders = (mpToken: string) => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${mpToken}`,
  'X-Idempotency-Key': crypto.randomUUID(),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  let body: Record<string, any> = {};
  try {
    body = await req.json();
  } catch (_err) {
    return json({ success: false, error: 'JSON inválido' }, 400);
  }

  const action = String(body.action || '');
  const mpToken = Deno.env.get('MERCADOPAGO_ACCESS_TOKEN') || '';

  try {
    if (action === 'create-pix') {
      if (!mpToken) {
        return json({ success: false, error: 'Mercado Pago não configurado (MERCADOPAGO_ACCESS_TOKEN ausente).' }, 500);
      }

      const resp = await fetch(MP_API, {
        method: 'POST',
        headers: mpHeaders(mpToken),
        body: JSON.stringify({
          transaction_amount: parseFloat(String(body.amount)),
          description: `Sistema CEI - ${body.plano || 'Licença'}`,
          payment_method_id: 'pix',
          payer: {
            email: body.email,
            first_name: body.nome,
            // CPF é opcional no PIX (cobranças mensais podem não ter o CPF salvo)
            ...(String(body.cpf || '').replace(/\D/g, '')
              ? { identification: { type: 'CPF', number: String(body.cpf || '').replace(/\D/g, '') } }
              : {}),
          },
          external_reference: String(body.instituicaoId || ''),
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        console.error('Erro MP create-pix:', JSON.stringify(data));
        return json({ success: false, error: data?.message || 'Erro ao criar PIX no Mercado Pago' });
      }

      const td = data?.point_of_interaction?.transaction_data || {};
      return json({
        success: true,
        payment: {
          id: data.id,
          qr_code_base64: td.qr_code_base64,
          qr_code: td.qr_code,
          ticket_url: td.ticket_url,
          status: data.status,
        },
      });
    }

    if (action === 'check-payment') {
      if (!mpToken) {
        return json({ success: false, error: 'Mercado Pago não configurado.' }, 500);
      }

      const id = String(body.paymentId || '');
      const resp = await fetch(`${MP_API}/${id}`, {
        headers: { Authorization: `Bearer ${mpToken}` },
      });
      const data = await resp.json();
      if (!resp.ok) {
        return json({ success: false, error: data?.message || 'Erro ao consultar pagamento' });
      }

      return json({
        success: true,
        status: data.status,
        status_detail: data.status_detail,
        payment: {
          id: data.id,
          status: data.status,
          amount: data.transaction_amount,
          approved_at: data.date_approved,
        },
      });
    }

    if (action === 'create-card') {
      if (!mpToken) {
        return json({ success: false, error: 'Mercado Pago não configurado (MERCADOPAGO_ACCESS_TOKEN ausente).' }, 500);
      }

      const nome = String(body.nome || '');
      const resp = await fetch(MP_API, {
        method: 'POST',
        headers: mpHeaders(mpToken),
        body: JSON.stringify({
          transaction_amount: parseFloat(String(body.amount)),
          token: body.cardToken,
          description: `Sistema CEI - ${body.plano || 'Licença'}`,
          installments: parseInt(String(body.installments || '1'), 10),
          payer: {
            email: body.email,
            first_name: nome.split(' ')[0] || nome,
            last_name: nome.split(' ').slice(1).join(' ') || nome,
            identification: { type: 'CPF', number: String(body.cpf || '').replace(/\D/g, '') },
          },
          external_reference: String(body.instituicaoId || ''),
          statement_descriptor: 'SISTEMA CEI',
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        console.error('Erro MP create-card:', JSON.stringify(data));
        return json({ success: false, error: data?.message || 'Erro ao processar o cartão no Mercado Pago' });
      }

      if (data.status === 'rejected') {
        return json({
          success: false,
          payment: { id: data.id, status: data.status, status_detail: data.status_detail },
          error: getErrorMessage(data.status_detail),
        });
      }

      return json({
        success: true,
        payment: {
          id: data.id,
          status: data.status,
          status_detail: data.status_detail,
          installments: data.installments,
          amount: data.transaction_amount,
        },
      });
    }

    if (action === 'purchase-confirmation') {
      const valorFormatado = Number(body.valor || 0).toFixed(2);

      // 1) WhatsApp para o dono (CallMeBot)
      let whatsappResult: Record<string, unknown> = { success: false, skipped: true, reason: 'NOT_CONFIGURED' };
      const phone = Deno.env.get('OWNER_WHATSAPP') || '';
      const apiKey = Deno.env.get('CALLMEBOT_API_KEY') || '';
      if (phone && apiKey) {
        try {
          const texto = [
            '🛒 NOVA COMPRA NO CEI!',
            `Escola: ${body.instituicaoNome || '-'}`,
            `Responsável: ${body.compradorNome || '-'} (${body.compradorEmail || '-'})`,
            `Plano: ${body.planoNome || '-'} — R$ ${valorFormatado}`,
            `Pagamento: ${body.metodoPagamento || '-'}`,
            `Transação: ${body.transacaoId || '-'}`,
            `Login criado: ${body.loginAdmin || '-'}`,
          ].join('\n');
          const urlWhats = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(texto)}&apikey=${encodeURIComponent(apiKey)}`;
          const respWhats = await fetch(urlWhats);
          whatsappResult = { success: respWhats.ok };
        } catch (e) {
          whatsappResult = { success: false, error: String(e) };
        }
      }

      // 2) E-mail automático ao comprador (via Google Apps Script)
      let emailResult: Record<string, unknown> = { success: false, skipped: true, reason: 'NOT_CONFIGURED' };
      const gmailUrl = Deno.env.get('GMAIL_WEBAPP_URL') || '';
      const gmailSegredo = Deno.env.get('GMAIL_WEBAPP_SEGREDO') || '';
      const destinoEmail = String(body.compradorEmail || '').trim();
      if (gmailUrl && gmailSegredo && destinoEmail) {
        try {
          const html = `
            <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e0e0e0;border-radius:10px;overflow:hidden">
              <div style="background:linear-gradient(135deg,#667eea,#764ba2);color:#fff;padding:22px;text-align:center">
                <h2 style="margin:0">✅ Compra confirmada!</h2>
                <p style="margin:6px 0 0">CEI - Controle Escolar Inteligente - Biblioteca</p>
              </div>
              <div style="padding:22px;color:#333">
                <p>Olá, <strong>${body.compradorNome || ''}</strong>!</p>
                <p>Recebemos o pagamento e a licença da escola
                  <strong>${body.instituicaoNome || ''}</strong> está ativa.</p>
                <table style="width:100%;border-collapse:collapse;margin:14px 0">
                  <tr><td style="padding:6px 0;color:#777">Plano</td><td style="text-align:right"><strong>${body.planoNome || '-'}</strong></td></tr>
                  <tr><td style="padding:6px 0;color:#777">Valor</td><td style="text-align:right"><strong>R$ ${valorFormatado}</strong></td></tr>
                  <tr><td style="padding:6px 0;color:#777">Pagamento</td><td style="text-align:right">${body.metodoPagamento || '-'}</td></tr>
                  <tr><td style="padding:6px 0;color:#777">Transação</td><td style="text-align:right">${body.transacaoId || '-'}</td></tr>
                  ${body.notaNumero ? `<tr><td style="padding:6px 0;color:#777">Nota (série/nº)</td><td style="text-align:right">${body.notaSerie || ''} / ${body.notaNumero}</td></tr>` : ''}
                </table>
                <div style="background:#f5f7fa;border-radius:8px;padding:14px;margin:14px 0">
                  <p style="margin:0 0 6px"><strong>Seu acesso:</strong></p>
                  <p style="margin:0">Site: <a href="https://cei-sistema-biblioteca.surge.sh">cei-sistema-biblioteca.surge.sh</a><br/>
                  Login: <strong>${body.loginAdmin || '-'}</strong><br/>
                  Senha: a que você cadastrou</p>
                </div>
                <p>Qualquer dúvida, responda este e-mail ou fale pelo WhatsApp
                  <a href="https://wa.me/5589981398723">(89) 98139-8723</a>.</p>
                <p style="color:#999;font-size:12px;margin-top:18px">Sistema desenvolvido por Wander Pires Silva Coelho ®</p>
              </div>
            </div>`;
          const respEmail = await fetch(gmailUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              segredo: gmailSegredo,
              para: destinoEmail,
              assunto: `✅ Compra confirmada - CEI Biblioteca - ${body.planoNome || ''}`,
              html,
            }),
          });
          const dataEmail = await respEmail.json().catch(() => ({}));
          emailResult = { success: Boolean((dataEmail as { success?: boolean })?.success) };
        } catch (e) {
          emailResult = { success: false, error: String(e) };
        }
      }

      return json({ success: true, whatsapp: whatsappResult, email: emailResult });
    }

    return json({ success: false, error: `Ação desconhecida: ${action}` }, 400);
  } catch (error) {
    console.error('Erro na função pagamentos:', error);
    return json({ success: false, error: String((error as Error)?.message || error) }, 500);
  }
});
