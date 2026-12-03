# Evolução da arquitetura
| Versão | Componentes |
|---|---|
| 0.1 | HTML e regras locais |
| 0.2 | Python HTTP e conectores preliminares |
| 0.3 | Gemini, análise, recomendação, oferta e revisão; n8n independente |
| 0.4 | Supabase Auth, PostgreSQL e RLS |
| 0.5 | pgvector, embeddings e CRM |
| 0.6 | React, Tailwind e Vite |
| 0.7 | Monitor SQLite, scheduler e webhook interno |
| 0.8 | BI agregado e CSV |
| 0.9 | Validação, rechecagem de consentimento e RPC transacional |
| 1.0 RC1 | Nginx, Docker Compose e CI |
```mermaid
flowchart TD
 A[React] --> B[Nginx]
 B --> C[Python RC]
 C --> D[Supabase Auth e PostgreSQL]
 C --> E[Gemini]
 C --> F[SQLite monitor]
 G[n8n opcional] --> C
 H[APIs sociais autorizadas] --> F
```
O n8n Cloud exige gateway HTTPS protegido, ainda não implantado. O backend usa JWT do usuário e RLS; o segredo Gemini fica no servidor. Nenhum envio automático. Consulte AUDITORIA.md e DEPLOY.md para limitações.