import React, { useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Divider,
  Table,
  TableBody,
  TableRow,
  TableCell
} from '@mui/material';
import { Print, Close } from '@mui/icons-material';
import { useData } from '../context/DataContext';

function TermoEmprestimo({ open, onClose, dados, tipo = 'preenchido', onNext = null, nextLabel = 'Próximo termo' }) {
  const termoRef = useRef();
  const { instituicoes, instituicaoAtiva, usuarioLogado } = useData();

  const handleImprimir = () => {
    const branco = tipo === 'branco';
    const v = (valor, largura = '') => branco || !valor || valor === 'N/A'
      ? `<span class="linha" style="min-width:${largura || '120px'}"> </span>`
      : `<b>${String(valor)}</b>`;
    const fmtData = (d) => {
      if (branco || !d) return '____/____/______';
      const data = new Date(d);
      return Number.isNaN(data.getTime()) ? '____/____/______' : data.toLocaleDateString('pt-BR');
    };

    const instituicaoIdAtual = usuarioLogado?.perfil === 'SuperAdmin' ? 0 : instituicaoAtiva;
    const instituicao = (instituicoes || []).find(i => i.id === instituicaoIdAtual) || {};
    const logo = instituicao.logoCabecalho || instituicao.logoEscola || instituicao.configRelatorios?.logoUrl || '';
    const nomeEscola = dados?.instituicaoNome && dados.instituicaoNome !== 'N/A'
      ? dados.instituicaoNome
      : (instituicao.nomeInstituicao || '______________________________________________');
    const cidadeEscola = dados?.instituicaoCidade && dados.instituicaoCidade !== 'N/A'
      ? dados.instituicaoCidade
      : (instituicao.cidade || '');
    const dataAtualPrint = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });

    const html = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <title>Termo de Empréstimo - ${branco ? 'Modelo' : (dados?.codigoEmprestimo || '')}</title>
        <style>
          @page { size: A4; margin: 1cm 1.2cm; }
          * { box-sizing: border-box; }
          html, body { margin: 0; padding: 0; }
          body {
            font-family: Arial, Helvetica, sans-serif;
            font-size: 8.5pt;
            line-height: 1.3;
            color: #000;
          }
          .cabecalho {
            display: flex;
            align-items: center;
            gap: 10px;
            border-bottom: 2.5px solid #1a237e;
            padding-bottom: 6px;
            margin-bottom: 8px;
          }
          .cabecalho img { max-height: 52px; max-width: 90px; }
          .cabecalho .texto { flex: 1; text-align: center; }
          .cabecalho h1 { margin: 0; font-size: 11.5pt; text-transform: uppercase; }
          .cabecalho h2 { margin: 2px 0 0; font-size: 10pt; font-weight: bold; color: #1a237e; }
          .cabecalho .sub { font-size: 7.5pt; color: #444; margin-top: 1px; }
          .meta { text-align: center; font-size: 8pt; margin-bottom: 6px; }
          .secao-titulo {
            background: #e8eaf6;
            border-left: 4px solid #1a237e;
            font-weight: bold;
            font-size: 8.5pt;
            padding: 2px 6px;
            margin: 6px 0 4px;
          }
          .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 2px 14px; }
          .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 2px 14px; }
          .campo { padding: 1px 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .campo .rotulo { font-weight: bold; }
          .linha { display: inline-block; border-bottom: 1px solid #000; min-height: 9px; }
          .legal {
            font-size: 7pt;
            text-align: justify;
            border: 1px solid #bbb;
            background: #f8f8f8;
            padding: 4px 6px;
            margin: 4px 0;
          }
          .obrigacoes { font-size: 7.2pt; margin: 2px 0; }
          .obrigacoes ol { margin: 2px 0 2px 16px; padding: 0; columns: 2; column-gap: 18px; }
          .obrigacoes li { margin-bottom: 1px; }
          .declaracao {
            border: 1.5px solid #1a237e;
            background: #e3f2fd;
            padding: 4px 6px;
            font-size: 7.5pt;
            text-align: justify;
            margin: 5px 0;
          }
          .assinaturas { margin-top: 24px; page-break-inside: avoid; }
          .assinaturas .data-local { text-align: center; margin-bottom: 20px; font-size: 8.5pt; }
          .assinaturas .colunas { display: grid; grid-template-columns: 1fr 1fr; gap: 30px; }
          .assinatura { text-align: center; border-top: 1px solid #000; padding-top: 3px; font-size: 7.5pt; }
          .assinatura b { font-size: 8pt; }
          .resp-legal { margin-top: 22px; display: flex; justify-content: center; }
          .resp-legal .assinatura { width: 55%; }
          .rodape {
            margin-top: 6px;
            border-top: 1px solid #999;
            padding-top: 3px;
            font-size: 6.5pt;
            color: #555;
            text-align: center;
          }
          @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
        </style>
      </head>
      <body>
        <div class="cabecalho">
          ${logo ? `<img src="${logo}" alt="Logo da escola">` : ''}
          <div class="texto">
            <h1>${nomeEscola}</h1>
            <h2>TERMO DE EMPRÉSTIMO DE MATERIAL DIDÁTICO/PARADIDÁTICO</h2>
            <div class="sub">Patrimônio Público — Comodato (arts. 579 a 585 do Código Civil)</div>
          </div>
          ${logo ? `<div style="width:90px"></div>` : ''}
        </div>

        ${branco ? '' : `<div class="meta"><b>Termo nº:</b> ${dados?.codigoEmprestimo || 'N/A'} &nbsp;|&nbsp; <b>Emitido em:</b> ${dataAtualPrint}</div>`}

        <div class="secao-titulo">1. DADOS DO EMPRÉSTIMO E DO MATERIAL</div>
        <div class="grid-3">
          <div class="campo"><span class="rotulo">Código: </span>${v(dados?.codigoEmprestimo)}</div>
          <div class="campo"><span class="rotulo">Empréstimo: </span><b>${fmtData(dados?.dataEmprestimo)}</b></div>
          <div class="campo"><span class="rotulo">Devolução: </span><b>${fmtData(dados?.dataDevolucao)}</b></div>
        </div>
        <div class="grid-2">
          <div class="campo"><span class="rotulo">Título: </span>${v(dados?.livroTitulo, '200px')}</div>
          <div class="campo"><span class="rotulo">Autor: </span>${v(dados?.livroAutor, '180px')}</div>
          <div class="campo"><span class="rotulo">Cód. Livro: </span>${v(dados?.livroCodigo)}</div>
          <div class="campo"><span class="rotulo">ISBN: </span>${v(dados?.livroISBN)}</div>
          <div class="campo"><span class="rotulo">Editora: </span>${v(dados?.livroEditora)}</div>
          <div class="campo"><span class="rotulo">Tipo: </span>${v(dados?.livroTipo)}</div>
        </div>

        <div class="secao-titulo">2. IDENTIFICAÇÃO DO COMODATÁRIO (LEITOR)</div>
        <div class="grid-2">
          <div class="campo"><span class="rotulo">Nome: </span>${v(dados?.leitorNome, '220px')}</div>
          <div class="campo"><span class="rotulo">CPF: </span>${v(dados?.leitorCPF)}</div>
          <div class="campo"><span class="rotulo">Matrícula: </span>${v(dados?.leitorMatricula)}</div>
          <div class="campo"><span class="rotulo">Série/Turma: </span>${v(dados?.leitorSerie ? `${dados?.leitorSerie} ${dados?.leitorTurma && dados?.leitorTurma !== 'N/A' ? '- ' + dados.leitorTurma : ''}` : '')}</div>
          <div class="campo"><span class="rotulo">Telefone: </span>${v(dados?.leitorTelefone)}</div>
          <div class="campo"><span class="rotulo">E-mail: </span>${v(dados?.leitorEmail, '200px')}</div>
        </div>
        <div class="campo"><span class="rotulo">Endereço: </span>${v(dados?.leitorEndereco, '480px')}</div>

        <div class="secao-titulo">3. FUNDAMENTAÇÃO LEGAL</div>
        <div class="legal">
          O presente termo rege-se pelas normas aplicáveis à guarda e conservação de patrimônio público, em especial:
          <b>Código Civil, arts. 579 a 585</b> (comodato) e <b>art. 927</b> (obrigação de reparar o dano);
          <b>Código Penal, art. 163, parágrafo único, III</b> (dano qualificado contra patrimônio público);
          <b>Lei Federal nº 9.605/98, art. 62</b> (deterioração de acervo protegido) e
          <b>Lei Federal nº 14.133/21</b> (execução fiel dos ajustes firmados com a Administração).
          O descumprimento sujeita o comodatário à reparação integral do dano, sem prejuízo das sanções civis, administrativas e penais cabíveis.
        </div>

        <div class="secao-titulo">4. OBRIGAÇÕES DO COMODATÁRIO</div>
        <div class="obrigacoes">
          <ol>
            <li>Conservar o material em perfeito estado, evitando danos, riscos, rabiscos ou manchas;</li>
            <li>Utilizar o material exclusivamente para fins educacionais;</li>
            <li>Devolver o material na data estabelecida, nas condições em que o recebeu;</li>
            <li>Comunicar imediatamente qualquer dano, perda ou furto;</li>
            <li>Não emprestar, ceder ou transferir o material a terceiros;</li>
            <li>Indenizar a instituição pelo valor de mercado em caso de perda ou dano irreparável;</li>
            <li>Arcar com os custos de reparação em caso de danos recuperáveis;</li>
            <li>Estar ciente de que o descumprimento pode gerar suspensão do direito de empréstimo, ressarcimento e demais sanções legais.</li>
          </ol>
        </div>

        <div class="declaracao">
          <b>DECLARAÇÃO DE CIÊNCIA E CONCORDÂNCIA:</b> Declaro que recebi o material descrito neste termo em perfeito
          estado de conservação, estou ciente de todas as obrigações e responsabilidades aqui estabelecidas e das
          penalidades previstas na legislação brasileira, comprometendo-me a devolvê-lo na data estipulada e nas mesmas
          condições em que foi recebido.
        </div>

        <div class="assinaturas">
          <div class="data-local">${branco
            ? '__________________________, ______ de ____________________ de __________.'
            : `${cidadeEscola || '__________________________'}, ${dataAtualPrint}.`}</div>
          <div class="colunas">
            <div class="assinatura">
              <b>${branco ? '&nbsp;' : (dados?.leitorNome || '&nbsp;')}</b><br>
              Comodatário (Leitor)<br>
              CPF: ${branco ? '______________________' : (dados?.leitorCPF || '______________________')}
            </div>
            <div class="assinatura">
              <b>${branco ? '&nbsp;' : (dados?.responsavelNome || '&nbsp;')}</b><br>
              Responsável pela Instituição<br>
              Cargo: ${branco ? '______________________' : (dados?.responsavelCargo || 'Bibliotecário(a)')}
            </div>
          </div>
          ${(branco || dados?.leitorMenorIdade) ? `
          <div class="resp-legal">
            <div class="assinatura">
              <b>${branco ? '&nbsp;' : (dados?.responsavelLegalNome || '&nbsp;')}</b><br>
              Responsável Legal (obrigatório para menores de 18 anos)<br>
              CPF: ${branco ? '______________________' : (dados?.responsavelLegalCPF || '______________________')}
            </div>
          </div>` : ''}
        </div>

        <div class="rodape">
          Documento gerado eletronicamente pelo Sistema CEI - Controle Escolar Inteligente |
          ${branco ? 'Modelo de Termo de Empréstimo' : `Termo: ${dados?.codigoEmprestimo || 'N/A'}`} |
          Emissão: ${new Date().toLocaleDateString('pt-BR')} ${new Date().toLocaleTimeString('pt-BR')} |
          Arquivar por no mínimo 5 anos (Lei 8.159/91)
        </div>
      </body>
      </html>
    `;

    const janelaImpressao = window.open('', '_blank');
    janelaImpressao.document.write(html);
    janelaImpressao.document.close();
    setTimeout(() => {
      janelaImpressao.print();
    }, 350);
  };

  const dataAtual = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { minHeight: '80vh' }
      }}
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6">
            {tipo === 'branco' ? '📄 Modelo de Termo de Empréstimo' : '📄 Termo de Empréstimo de Patrimônio Público'}
          </Typography>
        </Box>
      </DialogTitle>

      <DialogContent dividers>
        <Box ref={termoRef} sx={{ p: 2 }}>
          {/* CABEÇALHO */}
          <Box className="header">
            <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 1 }}>
              {dados?.instituicaoNome || '_____________________________________'}
            </Typography>
            <Typography variant="h6" sx={{ mb: 1 }}>
              TERMO DE EMPRÉSTIMO DE MATERIAL DIDÁTICO/PARADIDÁTICO
            </Typography>
            <Typography variant="body2" sx={{ fontStyle: 'italic' }}>
              Patrimônio Público - Lei Federal nº 8.666/93 e alterações
            </Typography>
            {tipo !== 'branco' && (
              <Typography variant="body2" sx={{ mt: 1, fontWeight: 'bold' }}>
                Número: {dados?.codigoEmprestimo || 'N/A'} | Data: {dataAtual}
              </Typography>
            )}
          </Box>

          {/* DADOS DO EMPRÉSTIMO */}
          <Box className="secao">
            <Typography className="secao-titulo" variant="subtitle1">
              1. DADOS DO EMPRÉSTIMO
            </Typography>
            
            <Box className="campo">
              <Typography className="campo-label">Código do Empréstimo:</Typography>
              <Typography className="campo-valor">
                {tipo === 'branco' ? '' : dados?.codigoEmprestimo}
              </Typography>
            </Box>

            <Box className="campo">
              <Typography className="campo-label">Data do Empréstimo:</Typography>
              <Typography className="campo-valor">
                {tipo === 'branco' ? '' : dados?.dataEmprestimo ? new Date(dados.dataEmprestimo).toLocaleDateString('pt-BR') : ''}
              </Typography>
            </Box>

            <Box className="campo">
              <Typography className="campo-label">Data de Devolução:</Typography>
              <Typography className="campo-valor">
                {tipo === 'branco' ? '' : dados?.dataDevolucao ? new Date(dados.dataDevolucao).toLocaleDateString('pt-BR') : ''}
              </Typography>
            </Box>
          </Box>

          {/* DADOS DO LIVRO */}
          <Box className="secao">
            <Typography className="secao-titulo" variant="subtitle1">
              2. IDENTIFICAÇÃO DO MATERIAL
            </Typography>

            <Box className="campo">
              <Typography className="campo-label">Código do Livro:</Typography>
              <Typography className="campo-valor">
                {tipo === 'branco' ? '' : dados?.livroCodigo}
              </Typography>
            </Box>

            <Box className="campo">
              <Typography className="campo-label">Título:</Typography>
              <Typography className="campo-valor">
                {tipo === 'branco' ? '' : dados?.livroTitulo}
              </Typography>
            </Box>

            <Box className="campo">
              <Typography className="campo-label">Autor:</Typography>
              <Typography className="campo-valor">
                {tipo === 'branco' ? '' : dados?.livroAutor}
              </Typography>
            </Box>

            <Box className="campo">
              <Typography className="campo-label">ISBN:</Typography>
              <Typography className="campo-valor">
                {tipo === 'branco' ? '' : dados?.livroISBN}
              </Typography>
            </Box>

            <Box className="campo">
              <Typography className="campo-label">Editora:</Typography>
              <Typography className="campo-valor">
                {tipo === 'branco' ? '' : dados?.livroEditora}
              </Typography>
            </Box>

            <Box className="campo">
              <Typography className="campo-label">Tipo:</Typography>
              <Typography className="campo-valor">
                {tipo === 'branco' ? '' : dados?.livroTipo}
              </Typography>
            </Box>
          </Box>

          {/* DADOS DO LEITOR */}
          <Box className="secao">
            <Typography className="secao-titulo" variant="subtitle1">
              3. IDENTIFICAÇÃO DO COMODATÁRIO (LEITOR)
            </Typography>

            <Box className="campo">
              <Typography className="campo-label">Código do Leitor:</Typography>
              <Typography className="campo-valor">
                {tipo === 'branco' ? '' : dados?.leitorCodigo}
              </Typography>
            </Box>

            <Box className="campo">
              <Typography className="campo-label">Nome Completo:</Typography>
              <Typography className="campo-valor">
                {tipo === 'branco' ? '' : dados?.leitorNome}
              </Typography>
            </Box>

            <Box className="campo">
              <Typography className="campo-label">CPF:</Typography>
              <Typography className="campo-valor">
                {tipo === 'branco' ? '' : dados?.leitorCPF}
              </Typography>
            </Box>

            <Box className="campo">
              <Typography className="campo-label">Telefone:</Typography>
              <Typography className="campo-valor">
                {tipo === 'branco' ? '' : dados?.leitorTelefone}
              </Typography>
            </Box>

            <Box className="campo">
              <Typography className="campo-label">E-mail:</Typography>
              <Typography className="campo-valor">
                {tipo === 'branco' ? '' : dados?.leitorEmail}
              </Typography>
            </Box>

            <Box className="campo">
              <Typography className="campo-label">Endereço:</Typography>
              <Typography className="campo-valor">
                {tipo === 'branco' ? '' : dados?.leitorEndereco}
              </Typography>
            </Box>

            {dados?.leitorMatricula && (
              <Box className="campo">
                <Typography className="campo-label">Matrícula:</Typography>
                <Typography className="campo-valor">
                  {tipo === 'branco' ? '' : dados?.leitorMatricula}
                </Typography>
              </Box>
            )}
          </Box>

          {/* FUNDAMENTAÇÃO LEGAL */}
          <Box className="legislacao">
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2, fontSize: '11pt' }}>
              4. FUNDAMENTAÇÃO LEGAL E RESPONSABILIDADES
            </Typography>

            <Box className="artigo">
              <Typography className="artigo-numero">
                Lei Federal nº 8.666/93 (Licitações e Contratos) - Art. 66:
              </Typography>
              <Typography variant="body2" sx={{ textAlign: 'justify' }}>
                "O contrato deverá ser executado fielmente pelas partes, de acordo com as cláusulas avençadas 
                e as normas desta Lei, respondendo cada uma pelas consequências de sua inexecução total ou parcial."
              </Typography>
            </Box>

            <Box className="artigo">
              <Typography className="artigo-numero">
                Lei Federal nº 9.605/98 (Crimes Ambientais) - Art. 62:
              </Typography>
              <Typography variant="body2" sx={{ textAlign: 'justify' }}>
                "Destruir, inutilizar ou deteriorar: I - bem especialmente protegido por lei, ato administrativo 
                ou decisão judicial; II - arquivo, registro, museu, biblioteca, pinacoteca, instalação científica 
                ou similar protegido por lei, ato administrativo ou decisão judicial: Pena - reclusão, de um a três anos, 
                e multa."
              </Typography>
            </Box>

            <Box className="artigo">
              <Typography className="artigo-numero">
                Código Penal Brasileiro - Art. 163 (Dano ao Patrimônio):
              </Typography>
              <Typography variant="body2" sx={{ textAlign: 'justify' }}>
                "Destruir, inutilizar ou deteriorar coisa alheia: Pena - detenção, de um a seis meses, ou multa."
                <br />
                <strong>Parágrafo único:</strong> Se o crime é cometido contra patrimônio da União, Estado, Município, 
                empresa concessionária de serviços públicos ou sociedade de economia mista, a pena é de detenção, 
                de seis meses a três anos, e multa, além da obrigação de reparar o dano.
              </Typography>
            </Box>

            <Box className="artigo">
              <Typography className="artigo-numero">
                Código Civil - Art. 927 (Responsabilidade Civil):
              </Typography>
              <Typography variant="body2" sx={{ textAlign: 'justify' }}>
                "Aquele que, por ato ilícito (arts. 186 e 187), causar dano a outrem, fica obrigado a repará-lo."
              </Typography>
            </Box>

            <Box className="artigo">
              <Typography className="artigo-numero">
                Lei de Improbidade Administrativa (Lei 8.429/92) - Art. 10, VIII:
              </Typography>
              <Typography variant="body2" sx={{ textAlign: 'justify' }}>
                Constitui ato de improbidade administrativa que causa lesão ao erário "frustrar a licitude de processo 
                licitatório ou de processo seletivo para celebração de parcerias com entidades sem fins lucrativos, 
                ou dispensá-los indevidamente".
              </Typography>
            </Box>
          </Box>

          {/* RESPONSABILIDADES DO COMODATÁRIO */}
          <Box className="responsabilidades">
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
              5. OBRIGAÇÕES E RESPONSABILIDADES DO COMODATÁRIO
            </Typography>

            <Typography variant="body2" component="div" sx={{ textAlign: 'justify' }}>
              <strong>O comodatário (leitor) compromete-se a:</strong>
              
              <Box component="ol" sx={{ mt: 1, pl: 2 }}>
                <li>Conservar o material em perfeito estado, evitando danos, riscos, rabiscos, manchas ou qualquer tipo de deterioração;</li>
                <li>Utilizar o material exclusivamente para fins educacionais e pedagógicos;</li>
                <li>Devolver o material na data estabelecida, nas mesmas condições em que foi recebido;</li>
                <li>Comunicar imediatamente à instituição qualquer dano, perda ou furto do material;</li>
                <li>Não emprestar, ceder ou transferir o material a terceiros sem autorização prévia;</li>
                <li>Responsabilizar-se integralmente pelo material enquanto estiver sob sua guarda;</li>
                <li>Indenizar a instituição pelo valor atual de mercado do material em caso de perda, furto ou danos irreparáveis;</li>
                <li>Arcar com todos os custos de reparação em caso de danos recuperáveis ao material;</li>
                <li>Estar ciente de que o não cumprimento deste termo pode acarretar em sanções administrativas, civis e penais;</li>
                <li>Concordar que a renovação do empréstimo está sujeita à disponibilidade e aprovação da instituição.</li>
              </Box>
            </Typography>
          </Box>

          {/* CLÁUSULAS ESPECIAIS */}
          <Box className="secao">
            <Typography className="secao-titulo" variant="subtitle1">
              6. CLÁUSULAS ESPECIAIS
            </Typography>

            <Typography variant="body2" sx={{ textAlign: 'justify', mb: 1 }}>
              <strong>6.1. PENALIDADES:</strong> O não cumprimento das obrigações previstas neste termo poderá acarretar 
              as seguintes penalidades:
            </Typography>
            
            <Box component="ul" sx={{ pl: 4 }}>
              <li><Typography variant="body2">Suspensão temporária ou definitiva do direito de empréstimo;</Typography></li>
              <li><Typography variant="body2">Obrigação de ressarcimento do valor integral do material;</Typography></li>
              <li><Typography variant="body2">Aplicação de multa correspondente a até 2 (duas) vezes o valor do material;</Typography></li>
              <li><Typography variant="body2">Responsabilização civil e criminal nos termos da legislação vigente;</Typography></li>
              <li><Typography variant="body2">Registro em sistema de inadimplentes da instituição.</Typography></li>
            </Box>

            <Typography variant="body2" sx={{ textAlign: 'justify', mb: 1, mt: 2 }}>
              <strong>6.2. VISTORIA:</strong> O material foi vistoriado e entregue em perfeito estado de conservação, 
              conforme verificado pelo comodatário no momento da retirada.
            </Typography>

            <Typography variant="body2" sx={{ textAlign: 'justify', mb: 1 }}>
              <strong>6.3. FORO:</strong> Fica eleito o foro da comarca da instituição para dirimir quaisquer questões 
              decorrentes deste termo de empréstimo.
            </Typography>
          </Box>

          {/* DECLARAÇÃO DE CIÊNCIA */}
          <Box sx={{ mt: 3, p: 2, bgcolor: '#e3f2fd', border: '2px solid #1976d2' }}>
            <Typography variant="body1" sx={{ textAlign: 'justify', fontWeight: 'bold' }}>
              DECLARAÇÃO DE CIÊNCIA E CONCORDÂNCIA
            </Typography>
            <Typography variant="body2" sx={{ textAlign: 'justify', mt: 1 }}>
              Declaro que recebi o material descrito neste termo em perfeito estado de conservação, 
              estou ciente de todas as obrigações e responsabilidades aqui estabelecidas, bem como das 
              penalidades previstas na legislação brasileira para dano, perda ou má conservação de 
              patrimônio público. Comprometo-me a devolver o material na data estipulada e nas mesmas 
              condições em que foi recebido.
            </Typography>
          </Box>

          {/* ASSINATURAS */}
          <Box className="assinaturas">
            <Typography variant="body2" sx={{ textAlign: 'center', mb: 5 }}>
              {tipo === 'branco' ? '__________________, ____ de _____________ de ________.' : 
               `${dados?.instituicaoCidade || '________________'}, ${dataAtual}`}
            </Typography>

            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, mt: 6 }}>
              <Box>
                <Box className="assinatura-campo" sx={{ textAlign: 'center' }}>
                  <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                    {tipo === 'branco' ? '' : dados?.leitorNome}
                  </Typography>
                  <Typography variant="body2" className="assinatura-info">
                    Comodatário (Leitor)
                  </Typography>
                  <Typography variant="body2" className="assinatura-info">
                    CPF: {tipo === 'branco' ? '___________________' : dados?.leitorCPF}
                  </Typography>
                </Box>
              </Box>

              <Box>
                <Box className="assinatura-campo" sx={{ textAlign: 'center' }}>
                  <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                    {tipo === 'branco' ? '' : dados?.responsavelNome || ''}
                  </Typography>
                  <Typography variant="body2" className="assinatura-info">
                    Responsável pela Instituição
                  </Typography>
                  <Typography variant="body2" className="assinatura-info">
                    Cargo: {tipo === 'branco' ? '___________________' : dados?.responsavelCargo || 'Bibliotecário(a)'}
                  </Typography>
                </Box>
              </Box>
            </Box>

            {/* Se for menor de idade, adicionar campo para responsável legal */}
            {tipo !== 'branco' && dados?.leitorMenorIdade && (
              <Box sx={{ mt: 6 }}>
                <Typography variant="body2" sx={{ fontWeight: 'bold', mb: 2, color: '#d32f2f' }}>
                  * Por ser menor de idade, é necessária a assinatura do responsável legal:
                </Typography>
                <Box className="assinatura-campo" sx={{ maxWidth: '400px', mx: 'auto', textAlign: 'center' }}>
                  <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                    {dados?.responsavelLegalNome || ''}
                  </Typography>
                  <Typography variant="body2" className="assinatura-info">
                    Responsável Legal
                  </Typography>
                  <Typography variant="body2" className="assinatura-info">
                    CPF: {dados?.responsavelLegalCPF || '___________________'}
                  </Typography>
                </Box>
              </Box>
            )}
          </Box>

          {/* RODAPÉ */}
          <Box className="rodape">
            <Typography variant="caption">
              Este documento foi gerado eletronicamente pelo Sistema CEI - Controle Escolar Inteligente
            </Typography>
            <Typography variant="caption" display="block">
              {tipo === 'branco' ? 'Modelo de Termo de Empréstimo' : `Termo: ${dados?.codigoEmprestimo || 'N/A'}`} | 
              Data de emissão: {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR')}
            </Typography>
            <Typography variant="caption" display="block" sx={{ mt: 1, fontWeight: 'bold' }}>
              ⚠️ ATENÇÃO: Este termo tem validade jurídica e deve ser arquivado pela instituição conforme 
              Lei de Arquivos (Lei 8.159/91) pelo prazo mínimo de 5 (cinco) anos.
            </Typography>
          </Box>
        </Box>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} startIcon={<Close />}>
          Fechar
        </Button>
        <Button
          variant="contained"
          onClick={handleImprimir}
          startIcon={<Print />}
          color="primary"
        >
          Imprimir Termo
        </Button>
      </DialogActions>
        {typeof onNext === 'function' && (
          <Button
            onClick={onNext}
            variant="outlined"
            color="primary"
          >
            {nextLabel}
          </Button>
        )}
    </Dialog>
  );
}

export default TermoEmprestimo;
