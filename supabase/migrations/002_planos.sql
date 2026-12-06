-- ═══════════════════════════════════════════════════════════════════════════
-- 002: Tabela de PLANOS (preços editáveis pelo SuperAdmin, visíveis no
-- cadastro público de escolas em qualquer dispositivo)
--
-- Observação: as políticas abaixo seguem o modelo permissivo ATUAL do banco
-- (anon pode ler/escrever). Quando a migração 001_seguranca_rls.sql for
-- aplicada, restringir INSERT/UPDATE/DELETE ao perfil SuperAdmin.
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS planos (
  id BIGINT PRIMARY KEY,
  nome TEXT,
  dias INTEGER DEFAULT 30,
  valor NUMERIC(10,2) DEFAULT 0,
  ativo BOOLEAN DEFAULT TRUE,
  dados JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE planos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "planos_select" ON planos;
CREATE POLICY "planos_select" ON planos FOR SELECT USING (true);

DROP POLICY IF EXISTS "planos_write" ON planos;
CREATE POLICY "planos_write" ON planos FOR ALL USING (true) WITH CHECK (true);
