## Revisão posterior de integridade

[MELHORIAS.md](MELHORIAS.md) registra as correções de autoria operacional, estoque, retenção, revisão humana e testes locais de RLS. A auditoria V0.9 abaixo permanece como histórico; homologação externa e requisitos operacionais continuam pendentes.

# Auditoria V0.9 — 02/12/2026
Base: V0.8. Revisão estática dos módulos Python, SQL, React e workflow de monitoramento; não constitui auditoria exaustiva de todos os arquivos. Não houve pentest externo.

Correções: servidor restrito server_v09.py, origem uniforme, segredo operacional para coleta, bloqueio de IA anônima, cabeçalhos, timeout, bloqueio de redirecionamentos, limite de resposta, chave publishable, UUID frontend, limpeza de estado, revalidação de consentimento, RPC transacional e triggers de consentimento. Scripts antigos são legados e não devem ser usados para exposição externa. A interface HTML antiga de IA e coleta não funciona sem adaptação ao novo controle de acesso.

Testes: consultar logs anexos. npm install offline falhou por cache ausente. Não há build React nem lockfile. Não há PostgreSQL/Supabase CLI disponível; SQL não executado. Sem credenciais ou instâncias reais testadas. Nenhum workflow foi importado ou publicado. Não há validação de versões atuais das APIs ou dependências.

Bloqueadores de produção: executar SQL e testes RLS com dois usuários e anon; testar rollback e revogação concorrente; verificar estoque após análise; impedir manipulação direta de recomendações/score por usuários autorizados (RPC invoker não garante autoria da IA); revisar permissões de consentimento e exclusão LGPD; retenção de eventos SQLite ainda indefinida; implementar exclusão/exportação de dados pessoais, política de privacidade, evidência verificável de consentimento e avaliação jurídica; revisar XSS nas páginas HTML legadas antes de disponibilizar; implementar autenticação de webhooks nativos, limites de requisições, gateway TLS, gestão de segredos, monitoramento e backups; validar Gemini e cada API, n8n e compilação React; auditoria de dependências com lockfile. Não expor servidor de desenvolvimento diretamente à internet. Não há envio automático de ofertas. A autorização registrada pelo operador não comprova por si só consentimento válido.

Decisão: manter SQLite local e arquitetura de proprietário único; não alterar serviços remotos. Status: candidato a homologação local, não produção.
