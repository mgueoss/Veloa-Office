# Sessão de finalização — fases e checkpoints
0. Reconciliar estado remoto novo (HEAD b06e264... na consulta); ler AGENTS, DevKit original e PR. Não usar SHA antigo como base, não reverter reescrita de histórico. Registrar commit atual. Executar testes baseline quando necessário e reusar resultados do mesmo SHA. 
1. Contrato de anexos, persistência e migração/backup/draft. Commit pequeno e testes; gate de integridade.
2. UI de imagens + suporte a formatos/PDF; formatação e DOCX, fixtures e validação independente.
3. Fidelidade de layout, tabela e impressão; regressão e segurança; corrigir defeitos identificados.
4. Produtividade P1 e acabamento sem refatorações desnecessárias.
5. CI/benchmarks/documentação/artefatos, atualizar PR #2. Não reduzir cobertura ou falsear aprovação.
Se cota apertar, priorizar etapa coerente; checkpoint com testes e lista concreta. Não abrir outra branch, não merge automaticamente, não fazer force push nem release/tag sem autorização. Repositório público; respeitar AGENTS atual e identidade Git configurada, sem alterar histórico/autoria. 
Próximo marco futuro: Grid 0.3.0, condicionado à aprovação da Writer. Não antecipar engine de planilhas nesta tarefa.
