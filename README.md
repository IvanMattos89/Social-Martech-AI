# SocialMatch AI V0.2
Python 3.10+, sem dependências externas. No PowerShell: `Copy-Item .env.example .env`, edite `.env` localmente e execute `python app.py`. Abra http://127.0.0.1:8765. Nunca compartilhe tokens. O servidor é apenas local, não publique sem autenticação e revisão de segurança.

14 conectores HTTP preliminares; Snapchat planejado. Instagram, Facebook, YouTube, Threads e Bluesky têm coleta agregada opcional de uma fonte configurada, limitada a uma página. Demais conectores apenas verificam um endpoint de conta/bot; não monitoram perfis. Credenciais devem ser obtidas nos portais oficiais com escopos apropriados. Versões, permissões e termos precisam ser confirmados antes do uso. Meta versão configurável. A coleta fica desabilitada por padrão. Não use para perfilar menores, identificar pessoas ou enviar publicidade não solicitada. O simulador anterior usa dados fictícios e regras locais; Gemini, n8n, Supabase e OAuth interativo não estão implementados. Não há envio de mensagens.

## Testes
`python -m unittest -v` verifica estados sem credenciais, bloqueio de coleta, extração e agregação com dados fictícios. Testes reais exigem credenciais e acesso externo. Não confundir resposta HTTP bem-sucedida com autorização comercial.
