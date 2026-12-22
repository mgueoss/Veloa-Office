# Writer 0.2.0 R3 — plano incremental
Data: 21/12/2026. Repositório mgueoss/Veloa-Office. Branch feature/writer-0.2.0, PR #2 draft.
Baseline verificado: c5080ae9bdd2549394d2d4c08da0b16bed60b777 (código ce56130, relatório c5080ae). Main permanece Native 0.1.1. Antes de trabalhar, confirmar HEAD e estado local; se avançou, ler apenas o delta e adaptar o escopo.
Fontes: docs/releases/v0.2.0/RELATORIO.md, COMPATIBILIDADE-DOCX.md, MIGRACAO.md, BENCHMARKS.md e PR #2. CI 50627334357 success (4 jobs), W30/W31 PASS no runner Windows; VM limpa pendente. Relatório: 15 PASS, 17 BLOCKED; com PR: 17 PASS, 15 BLOCKED, considerando W31 apenas no runner. 17 Vitest + 22 Playwright + 12 Rust. Compacto 4.329.632 bytes, offline 300.561.943 bytes, exe 13.074.432 bytes (artefatos do runner, não assinados).
O r2 já tem imagens PNG/JPEG SHA-256, SQLite/Dexie v3, backup v3, import/export DOCX de imagem isolada, preview paginado e tabelas proporcionais. Não repetir. GC automático adiado para proteger rascunhos e undo.
Este kit complementa especificações anteriores; não substitui AGENTS.md ou DevKits existentes. Execute somente A inicialmente. Para B–E, obtenha autorização do Miguel em sessão separada.
