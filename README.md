# SocialMatch AI V0.2
Python 3.10+, sem dependências externas. No PowerShell: `Copy-Item .env.example .env`, edite `.env` localmente e execute `python app.py`. Abra http://127.0.0.1:8765. Nunca compartilhe tokens. O servidor é apenas local, não publique sem autenticação e revisão de segurança.

14 conectores HTTP preliminares; Snapchat planejado. Instagram, Facebook, YouTube, Threads e Bluesky têm coleta agregada opcional de uma fonte configurada, limitada a uma página. Demais conectores apenas verificam um endpoint de conta/bot; não monitoram perfis. Credenciais devem ser obtidas nos portais oficiais com escopos apropriados. Versões, permissões e termos precisam ser confirmados antes do uso. Meta versão configurável. A coleta fica desabilitada por padrão. Não use para perfilar menores, identificar pessoas ou enviar publicidade não solicitada. O simulador anterior usa dados fictícios e regras locais; Gemini, n8n, Supabase e OAuth interativo não estão implementados. Não há envio de mensagens.

## Testes
`python -m unittest -v` verifica estados sem credenciais, bloqueio de coleta, extração e agregação com dados fictícios. Testes reais exigem credenciais e acesso externo. Não confundir resposta HTTP bem-sucedida com autorização comercial.

## V0.3 — Gemini e n8n
Configure GEMINI_API_KEY em .env (https://aistudio.google.com/apikey). Modelo padrão gemini-2.5-flash, alterável. Execute python app.py e abra http://127.0.0.1:8765/ai.html. Use dados fictícios. O backend local chama Gemini diretamente; o workflow n8n é uma alternativa independente, não conectado automaticamente ao frontend.

Importe workflow-n8n.json no n8n. Configure credencial Header Auth no Webhook (nome X-SocialMatch-Token, valor secreto próprio) e outra credencial Header Auth nos quatro nós HTTP (nome x-goog-api-key, valor chave Gemini). Use URL de teste e Listen for test event. Envie POST JSON com text, catalog (id, name, available), adult_confirmed e consent. Sem autorização o fluxo encerra com erro; sem produto válido também. Nenhum envio comercial automático. Revise manualmente as ofertas. Não use dados pessoais reais sem validar permissões, finalidade e termos. Desative persistência de execuções e revise segurança antes de produção. O servidor Python é apenas local, sem autenticação multiusuário.

Exemplo de corpo: {"text":"Quero correr","catalog":[{"id":"1","name":"Tênis","available":true}],"adult_confirmed":true,"consent":true}

Testes: python -m unittest -v (12 testes locais, Gemini simulado). Workflow não executado em instância n8n; APIs externas não verificadas ao vivo. Não há RAG vetorial ou Supabase nesta versão.
