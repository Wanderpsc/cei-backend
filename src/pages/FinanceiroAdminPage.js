import React, { useState } from 'react';
import Layout from '../components/Layout';
import { useData } from '../context/DataContext';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Grid,
  Alert,
  IconButton,
  Tooltip,
  MenuItem
} from '@mui/material';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import WarningIcon from '@mui/icons-material/Warning';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import BlockIcon from '@mui/icons-material/Block';
import ReceiptIcon from '@mui/icons-material/Receipt';
import NotificationsIcon from '@mui/icons-material/Notifications';
import FilterListIcon from '@mui/icons-material/FilterList';
import RefreshIcon from '@mui/icons-material/Refresh';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import EmailIcon from '@mui/icons-material/Email';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { CircularProgress } from '@mui/material';
import { chamarPagamentos } from '../services/pagamentoApi';

export default function FinanceiroAdminPage() {
  const { 
    instituicoes, 
    registrarPagamento, 
    verificarInadimplencia,
    calcularProximoVencimento,
    obterHistoricoPagamentos 
  } = useData();

  const [dialogPagamento, setDialogPagamento] = useState(false);
  const [dialogHistorico, setDialogHistorico] = useState(false);
  const [instituicaoSelecionada, setInstituicaoSelecionada] = useState(null);
  const [valorPagamento, setValorPagamento] = useState('');
  const [metodoPagamento, setMetodoPagamento] = useState('manual');
  const [filtroStatus, setFiltroStatus] = useState('todos');

  // Cobrança mensal via PIX (Mercado Pago) com envio por e-mail/WhatsApp
  const [dialogPix, setDialogPix] = useState(false);
  const [pixCobranca, setPixCobranca] = useState(null);
  const [gerandoPix, setGerandoPix] = useState(false);
  const [verificandoPix, setVerificandoPix] = useState(false);
  const [valorCobranca, setValorCobranca] = useState('');
  const [referenciaCobranca, setReferenciaCobranca] = useState('');
  const [copiadoPix, setCopiadoPix] = useState(false);
  const [reciboCobranca, setReciboCobranca] = useState(null);

  const instituicoesAtivas = instituicoes.filter(i => i.status !== 'pendente');

  const getStatusFinanceiroChip = (status) => {
    const configs = {
      em_dia: { label: 'Em Dia', color: 'success', icon: <CheckCircleIcon /> },
      pendente: { label: 'Pendente', color: 'warning', icon: <WarningIcon /> },
      atrasado: { label: 'Atrasado', color: 'error', icon: <WarningIcon /> },
      bloqueado_financeiro: { label: 'Bloqueado', color: 'error', icon: <BlockIcon /> }
    };
    
    const config = configs[status] || configs.em_dia;
    return <Chip icon={config.icon} label={config.label} color={config.color} size="small" />;
  };

  const calcularDiasParaVencimento = (instituicao) => {
    const proximoVencimento = calcularProximoVencimento(instituicao.id);
    if (!proximoVencimento) return null;
    
    const hoje = new Date();
    const diffTime = proximoVencimento - hoje;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays;
  };

  const handleRegistrarPagamento = () => {
    if (!instituicaoSelecionada || !valorPagamento) {
      alert('Preencha todos os campos');
      return;
    }

    registrarPagamento(
      instituicaoSelecionada.id,
      parseFloat(valorPagamento),
      metodoPagamento
    );

    setDialogPagamento(false);
    setInstituicaoSelecionada(null);
    setValorPagamento('');
  };

  const handleAbrirCobrancaPix = (instituicao) => {
    setInstituicaoSelecionada(instituicao);
    setValorCobranca((instituicao.valorMensal ?? 97).toFixed(2));
    const hoje = new Date();
    setReferenciaCobranca(`${String(hoje.getMonth() + 1).padStart(2, '0')}/${hoje.getFullYear()}`);
    setPixCobranca(null);
    setCopiadoPix(false);
    setReciboCobranca(null);
    setDialogPix(true);
  };

  const handleGerarPixCobranca = async () => {
    if (!instituicaoSelecionada || !valorCobranca) return;
    setGerandoPix(true);
    try {
      const data = await chamarPagamentos('create-pix', {
        amount: parseFloat(valorCobranca),
        email: instituicaoSelecionada.email || instituicaoSelecionada.emailResponsavel || 'contato@cei.com.br',
        cpf: String(instituicaoSelecionada.cpfResponsavel || '').replace(/\D/g, ''),
        nome: instituicaoSelecionada.nomeResponsavel || instituicaoSelecionada.nomeInstituicao,
        instituicaoId: instituicaoSelecionada.id,
        plano: `Mensalidade ${referenciaCobranca} - ${instituicaoSelecionada.nomeInstituicao}`
      });
      if (data.success && data.payment) {
        setPixCobranca(data.payment);
      } else {
        alert('Erro ao gerar PIX: ' + (data.error || 'tente novamente.'));
      }
    } catch (error) {
      alert('Erro ao gerar PIX: ' + (error?.message || error));
    } finally {
      setGerandoPix(false);
    }
  };

  const montarMensagemCobranca = () => {
    const nomeResp = instituicaoSelecionada?.nomeResponsavel ? ` ${instituicaoSelecionada.nomeResponsavel}` : '';
    return [
      `Olá${nomeResp}! Segue a cobrança da renovação mensal do Sistema CEI - Gerenciamento de Biblioteca.`,
      '',
      `Escola: ${instituicaoSelecionada?.nomeInstituicao || ''}`,
      `Referência: ${referenciaCobranca}`,
      `Valor: R$ ${Number(valorCobranca || 0).toFixed(2)}`,
      '',
      'PIX Copia e Cola (no app do banco, escolha PIX > Copia e Cola e cole o código abaixo):',
      '',
      pixCobranca?.qr_code || '',
      '',
      pixCobranca?.ticket_url ? `Prefere escanear o QR Code? Abra este link: ${pixCobranca.ticket_url}` : '',
      '',
      'Após a confirmação do pagamento, a licença é renovada. Qualquer dúvida, estou à disposição!'
    ].join('\n');
  };

  const obterTelefoneWhatsApp = () => {
    const bruto = String(instituicaoSelecionada?.telefoneResponsavel || instituicaoSelecionada?.telefone || '').replace(/\D/g, '');
    if (!bruto) return '';
    return bruto.startsWith('55') ? bruto : `55${bruto}`;
  };

  const handleEnviarWhatsApp = () => {
    const fone = obterTelefoneWhatsApp();
    const texto = encodeURIComponent(montarMensagemCobranca());
    const url = fone ? `https://wa.me/${fone}?text=${texto}` : `https://wa.me/?text=${texto}`;
    window.open(url, '_blank');
  };

  const handleEnviarEmail = () => {
    const destino = instituicaoSelecionada?.email || instituicaoSelecionada?.emailResponsavel || '';
    const assunto = encodeURIComponent(`Renovação mensal CEI - ${referenciaCobranca} - ${instituicaoSelecionada?.nomeInstituicao || ''}`);
    const corpo = encodeURIComponent(montarMensagemCobranca());
    window.open(`mailto:${destino}?subject=${assunto}&body=${corpo}`, '_self');
  };

  const handleCopiarPix = () => {
    if (!pixCobranca?.qr_code) return;
    navigator.clipboard.writeText(pixCobranca.qr_code);
    setCopiadoPix(true);
    setTimeout(() => setCopiadoPix(false), 2000);
  };

  const handleVerificarPixCobranca = async () => {
    if (!pixCobranca?.id || !instituicaoSelecionada) return;
    setVerificandoPix(true);
    try {
      const data = await chamarPagamentos('check-payment', { paymentId: pixCobranca.id });
      if (data.success && data.status === 'approved') {
        const expiracaoAtual = instituicaoSelecionada.dataExpiracao ? new Date(instituicaoSelecionada.dataExpiracao) : null;
        const base = expiracaoAtual && expiracaoAtual > new Date() ? expiracaoAtual : new Date();
        const novaValidade = new Date(base.getTime() + 30 * 24 * 60 * 60 * 1000);
        registrarPagamento(instituicaoSelecionada.id, parseFloat(valorCobranca), 'pix', 30);
        setReciboCobranca({ validade: novaValidade.toLocaleDateString('pt-BR') });
      } else if (data.success) {
        alert(`Pagamento ainda não confirmado (status: ${data.status || 'pendente'}).`);
      } else {
        alert('Erro ao verificar: ' + (data.error || ''));
      }
    } catch (error) {
      alert('Erro ao verificar: ' + (error?.message || error));
    } finally {
      setVerificandoPix(false);
    }
  };

  const montarMensagemRecibo = () => [
    '✅ Pagamento confirmado - Sistema CEI - Gerenciamento de Biblioteca',
    '',
    `Escola: ${instituicaoSelecionada?.nomeInstituicao || ''}`,
    `Referência: ${referenciaCobranca}`,
    `Valor: R$ ${Number(valorCobranca || 0).toFixed(2)}`,
    `Licença renovada até: ${reciboCobranca?.validade || ''}`,
    '',
    'Obrigado pela parceria!'
  ].join('\n');

  const handleReciboWhatsApp = () => {
    const fone = obterTelefoneWhatsApp();
    const texto = encodeURIComponent(montarMensagemRecibo());
    window.open(fone ? `https://wa.me/${fone}?text=${texto}` : `https://wa.me/?text=${texto}`, '_blank');
  };

  const handleReciboEmail = () => {
    const destino = instituicaoSelecionada?.email || instituicaoSelecionada?.emailResponsavel || '';
    const assunto = encodeURIComponent(`Pagamento confirmado - CEI - ${referenciaCobranca}`);
    window.open(`mailto:${destino}?subject=${assunto}&body=${encodeURIComponent(montarMensagemRecibo())}`, '_self');
  };

  const handleVerHistorico = (instituicao) => {
    setInstituicaoSelecionada(instituicao);
    setDialogHistorico(true);
  };

  const handleAbrirPagamento = (instituicao) => {
    setInstituicaoSelecionada(instituicao);
    setValorPagamento(instituicao.valorMensal?.toString() ?? '97.00');
    setDialogPagamento(true);
  };

  const calcularReceitaMensal = () => {
    return instituicoesAtivas.reduce((total, inst) => {
      return total + (inst.valorMensal ?? 97.00);
    }, 0);
  };

  const contarInadimplentes = () => {
    return instituicoesAtivas.filter(i => 
      i.statusFinanceiro === 'atrasado' || i.statusFinanceiro === 'bloqueado_financeiro'
    ).length;
  };

  const handleFiltrar = () => {
    // Função para atualizar a lista conforme filtro
  };

  const handleAtualizar = () => {
    // Força re-render para atualizar dados
    setFiltroStatus('todos');
  };

  const instituicoesFiltradas = instituicoesAtivas.filter(inst => {
    if (filtroStatus === 'todos') return true;
    if (filtroStatus === 'em_dia') return inst.statusFinanceiro === 'em_dia';
    if (filtroStatus === 'inadimplentes') return inst.statusFinanceiro === 'atrasado' || inst.statusFinanceiro === 'bloqueado_financeiro';
    if (filtroStatus === 'bloqueados') return inst.statusFinanceiro === 'bloqueado_financeiro';
    return true;
  });

  return (
    <Layout title="Gestão Financeira">
      {/* Painel de Botões */}
      <Box sx={{ mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <TextField
          select
          size="small"
          value={filtroStatus}
          onChange={(e) => setFiltroStatus(e.target.value)}
          sx={{ minWidth: 200 }}
          InputProps={{
            startAdornment: <FilterListIcon sx={{ mr: 1, color: 'text.secondary' }} />
          }}
        >
          <MenuItem value="todos">Todas as Escolas</MenuItem>
          <MenuItem value="em_dia">Adimplentes</MenuItem>
          <MenuItem value="inadimplentes">Inadimplentes</MenuItem>
          <MenuItem value="bloqueados">Bloqueados</MenuItem>
        </TextField>

        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={handleAtualizar}
        >
          Atualizar
        </Button>

        <Box sx={{ flex: 1 }} />

        <Tooltip title="Total de escolas filtradas">
          <Chip 
            label={`${instituicoesFiltradas.length} escola(s)`} 
            color="primary"
            variant="outlined"
          />
        </Tooltip>
      </Box>

      {/* Cards Resumo */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Receita Mensal Prevista
              </Typography>
              <Typography variant="h4">
                R$ {calcularReceitaMensal().toFixed(2)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Instituições Ativas
              </Typography>
              <Typography variant="h4" color="success.main">
                {instituicoesAtivas.length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Inadimplentes
              </Typography>
              <Typography variant="h4" color="error.main">
                {contarInadimplentes()}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Em Dia
              </Typography>
              <Typography variant="h4" color="success.main">
                {instituicoesAtivas.filter(i => i.statusFinanceiro === 'em_dia').length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Tabela de Instituições */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Controle de Pagamentos por Instituição
          </Typography>
          
          <TableContainer component={Paper} sx={{ mt: 2 }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Instituição</TableCell>
                  <TableCell>Valor Mensal</TableCell>
                  <TableCell>Vencimento</TableCell>
                  <TableCell>Último Pagamento</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="center">Ações</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {instituicoesFiltradas.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center">
                      <Typography color="text.secondary">
                        {filtroStatus === 'todos' 
                          ? 'Nenhuma instituição cadastrada'
                          : `Nenhuma instituição ${filtroStatus === 'em_dia' ? 'adimplente' : filtroStatus === 'bloqueados' ? 'bloqueada' : 'inadimplente'}`
                        }
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  instituicoesFiltradas.map((instituicao) => {
                  const diasVencimento = calcularDiasParaVencimento(instituicao);
                  const historico = obterHistoricoPagamentos(instituicao.id);
                  
                  return (
                    <TableRow key={instituicao.id}>
                      <TableCell>
                        <Typography variant="body1" fontWeight="bold">
                          {instituicao.nomeInstituicao}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {instituicao.cnpj}
                        </Typography>
                      </TableCell>
                      
                      <TableCell>
                        <Typography variant="body1">
                          R$ {(instituicao.valorMensal ?? 97.00).toFixed(2)}
                        </Typography>
                      </TableCell>
                      
                      <TableCell>
                        <Typography>Dia {instituicao.diaVencimento || 10}</Typography>
                        {diasVencimento !== null && (
                          <Typography variant="caption" color={diasVencimento < 5 ? 'error' : 'textSecondary'}>
                            {diasVencimento > 0 
                              ? `${diasVencimento} dias` 
                              : `Vencido há ${Math.abs(diasVencimento)} dias`}
                          </Typography>
                        )}
                      </TableCell>
                      
                      <TableCell>
                        {instituicao.ultimoPagamento ? (
                          <Typography variant="caption">
                            {new Date(instituicao.ultimoPagamento).toLocaleDateString('pt-BR')}
                          </Typography>
                        ) : (
                          <Typography variant="caption" color="textSecondary">
                            Nenhum pagamento
                          </Typography>
                        )}
                      </TableCell>
                      
                      <TableCell>
                        {getStatusFinanceiroChip(instituicao.statusFinanceiro || 'em_dia')}
                      </TableCell>
                      
                      <TableCell align="center">
                        <Tooltip title="Registrar Pagamento">
                          <IconButton
                            color="primary"
                            size="small"
                            onClick={() => handleAbrirPagamento(instituicao)}
                          >
                            <AttachMoneyIcon />
                          </IconButton>
                        </Tooltip>
                        
                        <Tooltip title="Ver Histórico">
                          <IconButton
                            color="info"
                            size="small"
                            onClick={() => handleVerHistorico(instituicao)}
                          >
                            <ReceiptIcon />
                          </IconButton>
                        </Tooltip>
                        
                        <Tooltip title="Cobrar renovação — novo PIX por e-mail/WhatsApp">
                          <IconButton
                            color="success"
                            size="small"
                            onClick={() => handleAbrirCobrancaPix(instituicao)}
                          >
                            <QrCode2Icon />
                          </IconButton>
                        </Tooltip>

                        {diasVencimento !== null && diasVencimento < 5 && (
                          <Tooltip title="Enviar Lembrete de Vencimento (PIX)">
                            <IconButton
                              color="warning"
                              size="small"
                              onClick={() => handleAbrirCobrancaPix(instituicao)}
                            >
                              <NotificationsIcon />
                            </IconButton>
                          </Tooltip>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                }))
                }
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Dialog Registrar Pagamento */}
      <Dialog open={dialogPagamento} onClose={() => setDialogPagamento(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Registrar Pagamento</DialogTitle>
        <DialogContent>
          {instituicaoSelecionada && (
            <>
              <Alert severity="info" sx={{ mb: 2 }}>
                <strong>{instituicaoSelecionada.nomeInstituicao}</strong>
              </Alert>
              
              <TextField
                fullWidth
                label="Valor do Pagamento"
                type="number"
                value={valorPagamento}
                onChange={(e) => setValorPagamento(e.target.value)}
                sx={{ mb: 2, mt: 1 }}
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 1 }}>R$</Typography>
                }}
              />
              
              <TextField
                fullWidth
                select
                label="Método de Pagamento"
                value={metodoPagamento}
                onChange={(e) => setMetodoPagamento(e.target.value)}
                SelectProps={{ native: true }}
              >
                <option value="manual">Confirmação Manual</option>
                <option value="pix">PIX</option>
                <option value="boleto">Boleto</option>
                <option value="cartao">Cartão de Crédito</option>
                <option value="transferencia">Transferência Bancária</option>
              </TextField>
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogPagamento(false)}>
            Cancelar
          </Button>
          <Button onClick={handleRegistrarPagamento} variant="contained" color="primary">
            Confirmar Pagamento
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Cobrança PIX mensal */}
      <Dialog open={dialogPix} onClose={() => setDialogPix(false)} maxWidth="sm" fullWidth>
        <DialogTitle>💰 Cobrança Mensal via PIX</DialogTitle>
        <DialogContent>
          {instituicaoSelecionada && (
            <>
              <Alert severity="info" sx={{ mb: 2 }}>
                <strong>{instituicaoSelecionada.nomeInstituicao}</strong>
                {instituicaoSelecionada.email ? ` — ${instituicaoSelecionada.email}` : ''}
              </Alert>

              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Valor"
                    type="number"
                    value={valorCobranca}
                    onChange={(e) => setValorCobranca(e.target.value)}
                    disabled={Boolean(pixCobranca)}
                    InputProps={{ startAdornment: <Typography sx={{ mr: 1 }}>R$</Typography> }}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Referência (mês/ano)"
                    value={referenciaCobranca}
                    onChange={(e) => setReferenciaCobranca(e.target.value)}
                    disabled={Boolean(pixCobranca)}
                  />
                </Grid>
              </Grid>

              {reciboCobranca ? (
                <>
                  <Alert severity="success" sx={{ mb: 2 }}>
                    <strong>Pagamento confirmado!</strong> Licença renovada até {reciboCobranca.validade}.
                  </Alert>
                  <Typography variant="body2" sx={{ mb: 2 }}>
                    Envie a confirmação para a escola:
                  </Typography>
                  <Grid container spacing={1}>
                    <Grid item xs={12} sm={6}>
                      <Button fullWidth variant="contained" color="success" startIcon={<WhatsAppIcon />} onClick={handleReciboWhatsApp}>
                        Confirmar por WhatsApp
                      </Button>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Button fullWidth variant="contained" color="info" startIcon={<EmailIcon />} onClick={handleReciboEmail}>
                        Confirmar por E-mail
                      </Button>
                    </Grid>
                  </Grid>
                </>
              ) : !pixCobranca ? (
                <Button
                  fullWidth
                  variant="contained"
                  size="large"
                  startIcon={gerandoPix ? <CircularProgress size={20} /> : <QrCode2Icon />}
                  onClick={handleGerarPixCobranca}
                  disabled={gerandoPix}
                >
                  {gerandoPix ? 'Gerando PIX...' : 'Gerar novo PIX'}
                </Button>
              ) : (
                <>
                  {pixCobranca.qr_code_base64 && (
                    <Box sx={{ textAlign: 'center', my: 2 }}>
                      <img
                        src={`data:image/png;base64,${pixCobranca.qr_code_base64}`}
                        alt="QR Code PIX"
                        style={{ width: 180, height: 180 }}
                      />
                    </Box>
                  )}
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    value={pixCobranca.qr_code || ''}
                    InputProps={{ readOnly: true }}
                    sx={{ mb: 2 }}
                  />
                  <Grid container spacing={1}>
                    <Grid item xs={12} sm={4}>
                      <Button fullWidth variant="outlined" startIcon={<ContentCopyIcon />} onClick={handleCopiarPix}>
                        {copiadoPix ? 'Copiado!' : 'Copiar'}
                      </Button>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Button fullWidth variant="contained" color="success" startIcon={<WhatsAppIcon />} onClick={handleEnviarWhatsApp}>
                        WhatsApp
                      </Button>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Button fullWidth variant="contained" color="info" startIcon={<EmailIcon />} onClick={handleEnviarEmail}>
                        E-mail
                      </Button>
                    </Grid>
                    <Grid item xs={12}>
                      <Button
                        fullWidth
                        variant="outlined"
                        color="secondary"
                        startIcon={verificandoPix ? <CircularProgress size={18} /> : <CheckCircleIcon />}
                        onClick={handleVerificarPixCobranca}
                        disabled={verificandoPix}
                        sx={{ mt: 1 }}
                      >
                        {verificandoPix ? 'Verificando...' : 'Verificar pagamento e renovar +30 dias'}
                      </Button>
                    </Grid>
                  </Grid>
                </>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogPix(false)}>Fechar</Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Histórico */}
      <Dialog open={dialogHistorico} onClose={() => setDialogHistorico(false)} maxWidth="md" fullWidth>
        <DialogTitle>Histórico de Pagamentos</DialogTitle>
        <DialogContent>
          {instituicaoSelecionada && (
            <>
              <Alert severity="info" sx={{ mb: 2 }}>
                <strong>{instituicaoSelecionada.nomeInstituicao}</strong>
              </Alert>
              
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Data</TableCell>
                      <TableCell>Referência</TableCell>
                      <TableCell>Valor</TableCell>
                      <TableCell>Método</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {obterHistoricoPagamentos(instituicaoSelecionada.id).length > 0 ? (
                      obterHistoricoPagamentos(instituicaoSelecionada.id)
                        .sort((a, b) => new Date(b.dataPagamento) - new Date(a.dataPagamento))
                        .map((pag) => (
                          <TableRow key={pag.id}>
                            <TableCell>
                              {new Date(pag.dataPagamento).toLocaleDateString('pt-BR')}
                            </TableCell>
                            <TableCell>{pag.referenciaMes}</TableCell>
                            <TableCell>R$ {pag.valor.toFixed(2)}</TableCell>
                            <TableCell sx={{ textTransform: 'capitalize' }}>
                              {pag.metodoPagamento}
                            </TableCell>
                            <TableCell>
                              <Chip label={pag.status} color="success" size="small" />
                            </TableCell>
                          </TableRow>
                        ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={5} align="center">
                          <Typography color="textSecondary">
                            Nenhum pagamento registrado
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogHistorico(false)}>
            Fechar
          </Button>
        </DialogActions>
      </Dialog>
    </Layout>
  );
}
