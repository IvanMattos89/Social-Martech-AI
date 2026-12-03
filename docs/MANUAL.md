# Manual de utilização
## Instalação local
Instale Git e Docker Desktop, inicie o Engine e confirme com docker info.
```powershell
cd C:\Social-Martech-AI
git pull origin main
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
docker compose up -d --build --wait
docker compose ps
Start-Process "http://localhost:8080/dashboard/"
```
Configure Supabase URL, chave publishable, Gemini API key e segredo operacional aleatório de pelo menos 32 caracteres. Nunca versione .env. Em banco de teste, aplique setup.sql e upgrades v05, v08, v09 em ordem, apenas os ainda não aplicados.
## Primeiro uso
1. Explore o modo demonstração com dados fictícios.
2. Configure URL e chave pública Supabase na interface, cadastre usuário, confirme e-mail e entre.
3. Crie empresa e produto com nome, descrição, preço e estoque. Indexe o produto.
4. Registre autorização documentada de adulto; para teste use dados fictícios.
5. Insira interação autorizada, selecione intenção observada e execute RAG.
6. Revise a oferta antes de qualquer atendimento. Não existe disparo automático.
7. Atualize estágio no CRM e consulte BI; receitas e custos são registros manuais.
## Diagnóstico
ERR_CONNECTION_REFUSED: confirme docker desktop status, docker info, docker compose ps e docker compose logs --tail=100. Não compartilhe segredos nos logs.
Para parar: docker compose down (sem -v para preservar volume).
Veja DEPLOY.md para requisitos e AUDITORIA.md para bloqueadores.