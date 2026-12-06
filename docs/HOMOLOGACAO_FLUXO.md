# Homologação do percurso comercial

O script `scripts/homologation_flow.py` executa o percurso por HTTP real no backend local, Supabase Auth/Data API e Gemini. Não substitui o ensaio visual do navegador nem aprovação de produção. Gemini pode gerar custo. O projeto permitido é exclusivamente `tczkdeoxbfencefrhnpv` (SocialMatch Homologação).

Use duas identidades descartáveis, confirmadas, com login por senha e proprietários distintos. O arquivo de contas deve ser JSON com dois objetos contendo `id`, `email` e `password`. Guarde-o em `.env.homologation`, ignorado pelo Git. Não use contas de clientes, service_role ou segredos em argumentos de linha de comando.

```powershell
python scripts/homologation_flow.py --run-live --env-file .env --accounts-file .env.homologation
```

O arquivo de ambiente precisa de SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, GEMINI_API_KEY, GEMINI_MODEL e SM_WRITE_SECRET correspondentes à instalação. Somente essas variáveis são carregadas explicitamente. O backend de teste abre uma porta temporária no loopback.

Cobertura: login com dois JWT emitidos por Auth; duas empresas; criação de catálogo e autorização sintéticos; leitura e escrita cruzadas negadas; indexação com embeddings reais; classificação e recomendação Gemini; persistência; idempotência da RPC; proteção de score; revisão humana; mudança de etapa; BI; revogação e bloqueio de nova análise. O relatório JSON contém somente nomes dos testes, status e tipos de erro, sem tokens ou dados comerciais.

Limpeza: o script encerra as sessões que conseguiu abrir. Os registros sintéticos ficam vinculados exclusivamente aos dois UUIDs de teste. O administrador deve conferir esses UUIDs, remover primeiro as empresas desses proprietários (dependentes por cascade) e depois as identidades descartáveis. Excluir diretamente o usuário pode falhar pela referência reviewer_id em sm_reviews. Confirme que nenhum registro ou sessão desses UUIDs permanece. Nunca use exclusão por domínio de e-mail ou por prefixo de nome. Remova também o arquivo local de credenciais após a limpeza.

Em 04/12/2026 as identidades da execução inicial foram provisionadas como fixtures SQL no projeto vazio de homologação, sem envio de e-mail; login e JWT são reais. Esse procedimento não valida cadastro, confirmação de e-mail ou recuperação de senha. Concurrency/revogação simultânea, backup, carga, n8n e permissões reais de redes sociais permanecem fora deste ensaio.

## Resultado da execução de 04/12/2026

Os oito grupos do relatório homologation-flow-results.json passaram na segunda execução. A primeira passou em login, criação, isolamento e indexação, mas falhou na asserção do grupo Gemini/RAG; o diagnóstico inicial não capturou o status exato da resposta. Não foi feita alteração no produto entre essas duas execuções. A passagem posterior não comprova repetibilidade da qualidade de classificação/seleção/revisão do modelo; essa avaliação permanece pendente. O script passou a registrar código HTTP, status de domínio e linha da falha sem conteúdo sensível.

O percurso usa backend HTTP local real e serviços hospedados reais; o navegador foi validado separadamente com respostas simuladas. Não afirmar que o percurso real foi executado pela interface gráfica.
