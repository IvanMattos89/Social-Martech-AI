# Instagram: login unificado e HTTPS para homologação

O painel local continua em `http://127.0.0.1:8765/dashboard/?view=monitor`.
Em Monitor social, abra Conectores com credenciais, informe o segredo operacional
e use Conectar Instagram. Verificar conexão e Consultar publicações reais usam
o mesmo segredo operacional. Não grave tokens no navegador ou no repositório.

Configure no `.env` local: `META_APP_ID`, `META_CONFIG_ID`, `META_APP_SECRET`,
`META_REDIRECT_URI` e `INSTAGRAM_USERNAME`. Use a chave secreta do aplicativo Meta,
obtida em Configurações do app > Básico. Nunca envie essa chave pelo chat.
Reinicie o backend após mudar o arquivo. A URI deve terminar exatamente em
`/api/instagram/callback` e usar HTTPS, sem query ou fragmento.

Execute `python scripts/instagram_callback_proxy.py` para servir somente esse
retorno na interface loopback, porta 8766. Aponte o Cloudflare Quick Tunnel
para `http://127.0.0.1:8766`, nunca diretamente para o backend 8765.
Registre a URI HTTPS gerada na configuração da Meta e no `.env`.
O proxy rejeita todas as outras rotas e não registra URLs contendo códigos.

Quick Tunnel é gratuito, temporário e destinado a testes. Precisa do computador,
proxy, backend e cloudflared em execução. Reiniciar o túnel pode gerar outro
domínio: remova a URI antiga da Meta e registre a nova antes de reconectar.
Não publique o aplicativo em produção usando esse endereço temporário.

O início do OAuth e a consulta de resultados exigem o segredo operacional.
O retorno exige estado de uso único com validade de dez minutos e cookie
HttpOnly/Secure/SameSite=Lax vinculado ao navegador. O servidor troca o código,
valida a conta esperada e guarda o token somente na memória. Reiniciar o backend
apaga a conexão. Não se trata de armazenamento para vários clientes/empresas.

A consulta real lê até 25 publicações da conta autorizada. Não pesquisa todos
os perfis do Instagram. A configuração de permissões é definida no painel Meta;
o aplicativo não publica, envia mensagens nem cria anúncios nesse fluxo.

Validação: `python -m unittest discover -v`, build do frontend e verificações
HTTP locais/públicas. Sem a chave secreta e a autorização final, os testes de
troca e seleção de conta usam respostas simuladas e não comprovam conexão real.

## Pesquisa de produtos e hashtags

O painel oferece busca manual por hashtag em `/api/instagram/hashtags`, protegida
pelo segredo operacional. Consulta `ig_hashtag_search` e depois `top_media`,
com amostra limitada a 25 publicações, cache de cinco minutos, links originais
e curtidas/comentários disponíveis. Não mede volume de buscas, vendas ou
ranking global de produtos. Trechos públicos são limitados a 24 palavras.

Teste real em 3 de dezembro de 2026: `modamasculina` foi recusada pela Meta
com HTTP 400 e código 10. Não há resultados públicos validados dessa pesquisa.
O recurso depende de Instagram Public Content Access e de fluxo/token compatível;
a autenticação da conta pelo login unificado não comprova essa capacidade.
A referência do endpoint exige Facebook Login e token de usuário compatível.
Não contornar esse bloqueio por scraping ou apresentar dados de outra fonte como Instagram.

Teste real do perfil autorizado: 53 seguidores, 58 seguindo, media_count 0;
esses valores são uma fotografia da consulta, não dados fixos do aplicativo.
Facebook assigned_pages retornou lista vazia; o Business Suite também mostrou
Nenhuma Página adicionada no portfólio. Para integrar Facebook, é preciso
identificar e compartilhar uma Página e autorizar as permissões correspondentes.

Referências: https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-hashtag-search
e https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-hashtag/top-media
