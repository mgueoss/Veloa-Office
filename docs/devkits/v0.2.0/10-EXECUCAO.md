# Execução em fases
0. Auditoria de main e testes da Native, verificar dados e CI; atualizar AGENTS pela integração do adendo. Copiar kit para docs/devkits/v0.2.0.
1. Provas de conceito de maior risco: layout multiplágina (parágrafo/tabela quebrados), DOCX round-trip independente, PDF direto Windows. Fazer checkpoint e decisão técnica. Não construir UI para recursos inviáveis.
2. Modelo Writer, migração e testes paridade, backup v2/assets, rascunhos. Gate: v1 abre antes de avançar.
3. Editor/formatação/imagem/tabela e configurações; testes e UI original.
4. Layout, preview, cabeçalho/rodapé, export PDF/print e validação visual.
5. DOCX import/export e limites/avisos, fixtures reais sintéticas. Produtividade P1.
6. Performance, testes e correção da automação Windows herdada. Evitar refatorações não relacionadas.
7. Build Windows x64, variante com WebView2 prévio e offline, validar em CI, SHA-256 e evidências. Não retornar .exe fictício. Se ambiente Linux, usar GitHub Actions; teste de VM limpa e desempenho físico explicitamente pendentes quando não realizados.
8. Entrega: criar PR para main em feature/writer-0.2.0 se autorizado, não merge automático. Preserve v0.1.1 para rollback. Versão coerente package.json, Cargo.toml/lock/config, README/CHANGELOG. 
## Pastas de evidência
docs/releases/v0.2.0/{RELATORIO.md,BENCHMARKS.md,COMPATIBILIDADE-DOCX.md,MIGRACAO.md,EVIDENCIAS.md}; matriz W01–W32, links de CI, fixtures sintéticas, screenshots reais, manifest SHA/tamanho dos binários e arquivos PDF/DOCX de teste. Sem dados pessoais. Se limite de sessão estiver próximo, faça checkpoint coerente e relatório com próximos passos, sem declarar conclusão falsa.
## Roadmap
0.1.0 Foundation → 0.1.1 Native (aprovada para continuidade) → 0.2.0 Writer → 0.3.0 Grid → 0.4.0 Canvas → 0.5.0 Workspace. Avançar só após revisão do dono.
