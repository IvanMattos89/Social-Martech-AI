# SocialMatch AI
MVP acadêmico MarTech. Abra index.html no navegador; não requer instalação. Dados fictícios e persistência local. Não use dados pessoais reais.

## Teste
1. Monitor Social: use o exemplo de corrida e marque autorização. Analise: Esportes, 95 pontos, produtos em estoque. Prepare oferta e confira em Ofertas.
2. Repita sem autorização: oferta bloqueada.
3. Use texto sem categoria: nenhuma recomendação.
4. Cadastre produto no catálogo e repita análise.
5. Revogue autorização em Perfis: rascunhos associados são removidos.

## Arquitetura futura
Interface -> webhook autenticado n8n -> validação de permissões -> Gemini (classificação estruturada, sem atributos sensíveis) -> consulta ao catálogo Supabase -> revisão -> aprovação humana. Integrações oficiais de redes sociais dependem de permissões e termos; não implementar coleta indiscriminada. Aplicar RLS, autenticação, gestão de segredos, retenção, auditoria e exclusão antes de produção. O motor atual usa expressões regulares e pontuação fixa; não representa probabilidade de compra. Nenhuma mensagem é enviada. Não há backend nem integração real nesta versão.
