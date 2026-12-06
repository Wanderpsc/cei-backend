// ═══════════════════════════════════════════════════════════════════════════
// CEI - Gateway de E-mail (Google Apps Script)
// Envia e-mails pelo Gmail do Wander a pedido do sistema CEI (Edge Function).
//
// COMO PUBLICAR (uma única vez, ~5 minutos):
// 1. Acesse https://script.google.com (logado como wanderpsc@gmail.com)
// 2. "Novo projeto" → apague o conteúdo e cole ESTE arquivo inteiro
// 3. Renomeie o projeto para "CEI Email Gateway" (ícone de lápis no topo)
// 4. Botão azul "Implantar" → "Nova implantação" → ícone de engrenagem →
//    tipo "App da Web" → Executar como: "Eu" → Quem pode acessar:
//    "Qualquer pessoa" → Implantar
// 5. Autorize as permissões quando o Google pedir (Avançado → Acessar projeto)
// 6. COPIE a "URL do app da Web" (termina com /exec) e envie para o Claude
// ═══════════════════════════════════════════════════════════════════════════

const SEGREDO = 'CEI-EG-23767d44bda149119721';

function doPost(e) {
  const resposta = (obj) => ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);

  try {
    const dados = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    if (dados.segredo !== SEGREDO) {
      return resposta({ success: false, error: 'não autorizado' });
    }

    const para = String(dados.para || '').trim();
    if (!para) {
      return resposta({ success: false, error: 'destinatário ausente' });
    }

    MailApp.sendEmail({
      to: para,
      cc: String(dados.cc || ''),
      subject: String(dados.assunto || 'CEI - Controle Escolar Inteligente'),
      htmlBody: String(dados.html || dados.texto || ''),
      name: 'CEI - Controle Escolar Inteligente'
    });

    return resposta({ success: true });
  } catch (erro) {
    return resposta({ success: false, error: String(erro) });
  }
}