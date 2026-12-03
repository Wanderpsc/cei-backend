import React, { useMemo, useState } from 'react';
import Layout from '../components/Layout';
import { useData } from '../context/DataContext';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Grid,
  Chip,
  MenuItem,
  Tooltip,
  InputAdornment,
  Paper
} from '@mui/material';
import { Search, MenuBook, Storefront, Place } from '@mui/icons-material';

const isEmprestimoAtivo = (status) => {
  const statusNormalizado = String(status || '').toLowerCase();
  return statusNormalizado === 'ativo' || statusNormalizado === 'emprestado';
};

export default function ExpositorLivrosPage() {
  const { livros, emprestimos } = useData();
  const [busca, setBusca] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('');
  const [prateleiraFiltro, setPrateleiraFiltro] = useState('');

  const calcularDisponiveis = (livro) => {
    if (livro.baixa) return 0;
    const total = Number(livro.quantidade) || 0;
    const ativos = (emprestimos || []).filter(
      (e) => String(e.livroId) === String(livro.id) && isEmprestimoAtivo(e.status)
    ).length;
    return Math.max(total - ativos, 0);
  };

  const categorias = useMemo(
    () => [...new Set((livros || []).map((l) => l.categoria).filter(Boolean))].sort(),
    [livros]
  );

  const prateleiras = useMemo(
    () => [...new Set((livros || []).map((l) => (l.localizacao || '').trim()).filter(Boolean))].sort(),
    [livros]
  );

  const livrosFiltrados = useMemo(() => {
    const termo = busca.toLowerCase();
    return (livros || [])
      .filter((l) => !l.baixa)
      .filter((l) =>
        !termo ||
        l.titulo?.toLowerCase().includes(termo) ||
        l.autor?.toLowerCase().includes(termo) ||
        String(l.isbn || '').includes(termo)
      )
      .filter((l) => !categoriaFiltro || l.categoria === categoriaFiltro)
      .filter((l) => !prateleiraFiltro || (l.localizacao || '').trim() === prateleiraFiltro);
  }, [livros, busca, categoriaFiltro, prateleiraFiltro]);

  // Agrupar por prateleira/localização
  const grupos = useMemo(() => {
    const mapa = new Map();
    livrosFiltrados.forEach((livro) => {
      const chave = (livro.localizacao || '').trim() || '📦 Sem localização definida';
      if (!mapa.has(chave)) mapa.set(chave, []);
      mapa.get(chave).push(livro);
    });
    return [...mapa.entries()].sort((a, b) =>
      a[0].localeCompare(b[0], 'pt-BR', { numeric: true })
    );
  }, [livrosFiltrados]);

  const totais = useMemo(() => {
    const titulos = livrosFiltrados.length;
    const exemplares = livrosFiltrados.reduce((soma, l) => soma + (Number(l.quantidade) || 0), 0);
    const disponiveis = livrosFiltrados.reduce((soma, l) => soma + calcularDisponiveis(l), 0);
    return { titulos, exemplares, disponiveis, emprestados: exemplares - disponiveis };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [livrosFiltrados, emprestimos]);

  const coresCapa = ['#667eea', '#764ba2', '#1976d2', '#00897b', '#f57c00', '#8e24aa', '#d32f2f', '#5c6bc0'];

  return (
    <Layout title="Expositor de Livros">
      {/* Painel de totais */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { rotulo: 'Títulos no expositor', valor: totais.titulos, cor: '#667eea' },
          { rotulo: 'Exemplares em estoque', valor: totais.exemplares, cor: '#1976d2' },
          { rotulo: 'Disponíveis na prateleira', valor: totais.disponiveis, cor: '#2e7d32' },
          { rotulo: 'Emprestados', valor: totais.emprestados, cor: '#ef6c00' }
        ].map((item) => (
          <Grid item xs={6} md={3} key={item.rotulo}>
            <Card sx={{ borderTop: `4px solid ${item.cor}` }}>
              <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                <Typography variant="caption" color="text.secondary">{item.rotulo}</Typography>
                <Typography variant="h5" fontWeight={700} sx={{ color: item.cor }}>
                  {item.valor}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Filtros */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <TextField
          placeholder="Buscar por título, autor ou ISBN..."
          size="small"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          sx={{ flex: 1, minWidth: 240 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search />
              </InputAdornment>
            )
          }}
        />
        <TextField
          select
          size="small"
          label="Categoria"
          value={categoriaFiltro}
          onChange={(e) => setCategoriaFiltro(e.target.value)}
          sx={{ minWidth: 180 }}
        >
          <MenuItem value="">Todas</MenuItem>
          {categorias.map((c) => (
            <MenuItem key={c} value={c}>{c}</MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Prateleira/Local"
          value={prateleiraFiltro}
          onChange={(e) => setPrateleiraFiltro(e.target.value)}
          sx={{ minWidth: 180 }}
        >
          <MenuItem value="">Todas</MenuItem>
          {prateleiras.map((p) => (
            <MenuItem key={p} value={p}>{p}</MenuItem>
          ))}
        </TextField>
      </Box>

      {grupos.length === 0 && (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Storefront sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
          <Typography color="text.secondary">
            Nenhum livro encontrado no expositor com os filtros atuais.
          </Typography>
        </Paper>
      )}

      {/* Prateleiras */}
      {grupos.map(([prateleira, livrosDaPrateleira]) => (
        <Box key={prateleira} sx={{ mb: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
            <Place sx={{ color: '#8d6e63' }} />
            <Typography variant="h6" fontWeight={700}>
              {prateleira}
            </Typography>
            <Chip
              label={`${livrosDaPrateleira.length} título(s)`}
              size="small"
              sx={{ bgcolor: '#efebe9', fontWeight: 600 }}
            />
          </Box>

          <Box
            sx={{
              display: 'flex',
              gap: 2,
              flexWrap: 'wrap',
              p: 2,
              pb: 0.5,
              borderRadius: 2,
              background: 'linear-gradient(180deg, #fdfaf5 0%, #f1e4d3 100%)',
              borderBottom: '10px solid #a1887f',
              boxShadow: 'inset 0 -14px 18px -14px rgba(0,0,0,0.35)'
            }}
          >
            {livrosDaPrateleira.map((livro, indice) => {
              const disponiveis = calcularDisponiveis(livro);
              const total = Number(livro.quantidade) || 0;
              const corCapa = coresCapa[indice % coresCapa.length];
              return (
                <Tooltip
                  key={livro.id}
                  arrow
                  title={
                    <Box>
                      <Typography variant="subtitle2">{livro.titulo}</Typography>
                      <Typography variant="caption" display="block">Autor: {livro.autor || 'N/A'}</Typography>
                      <Typography variant="caption" display="block">Categoria: {livro.categoria || 'N/A'}</Typography>
                      <Typography variant="caption" display="block">ISBN: {livro.isbn || 'N/A'}</Typography>
                      <Typography variant="caption" display="block">
                        Disponíveis: {disponiveis} de {total}
                      </Typography>
                    </Box>
                  }
                >
                  <Card
                    sx={{
                      width: 124,
                      mb: 1.5,
                      borderRadius: '4px 10px 10px 4px',
                      overflow: 'hidden',
                      transition: 'all 0.25s',
                      cursor: 'pointer',
                      boxShadow: '2px 4px 10px rgba(0,0,0,0.25)',
                      '&:hover': {
                        transform: 'translateY(-10px) scale(1.04)',
                        boxShadow: '4px 10px 20px rgba(0,0,0,0.35)'
                      }
                    }}
                  >
                    {livro.fotoUrl ? (
                      <Box
                        component="img"
                        src={livro.fotoUrl}
                        alt={livro.titulo}
                        sx={{ width: '100%', height: 160, objectFit: 'cover', display: 'block' }}
                      />
                    ) : (
                      <Box
                        sx={{
                          width: '100%',
                          height: 160,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 1,
                          px: 1,
                          background: `linear-gradient(160deg, ${corCapa} 0%, ${corCapa}99 100%)`,
                          borderLeft: '6px solid rgba(0,0,0,0.25)'
                        }}
                      >
                        <MenuBook sx={{ color: 'rgba(255,255,255,0.85)', fontSize: 30 }} />
                        <Typography
                          variant="caption"
                          sx={{
                            color: 'white',
                            fontWeight: 700,
                            textAlign: 'center',
                            display: '-webkit-box',
                            WebkitLineClamp: 4,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden'
                          }}
                        >
                          {livro.titulo}
                        </Typography>
                      </Box>
                    )}
                    <Box sx={{ p: 0.75, textAlign: 'center', bgcolor: 'white' }}>
                      <Typography
                        variant="caption"
                        fontWeight={600}
                        sx={{
                          display: 'block',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                        title={livro.titulo}
                      >
                        {livro.titulo}
                      </Typography>
                      <Chip
                        label={disponiveis > 0 ? `${disponiveis}/${total} disp.` : 'Emprestado'}
                        size="small"
                        color={disponiveis > 0 ? 'success' : 'error'}
                        sx={{ mt: 0.5, height: 18, fontSize: '0.62rem', fontWeight: 700 }}
                      />
                    </Box>
                  </Card>
                </Tooltip>
              );
            })}
          </Box>
        </Box>
      ))}
    </Layout>
  );
}
