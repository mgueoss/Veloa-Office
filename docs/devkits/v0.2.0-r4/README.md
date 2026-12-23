# VeloaLabs · Writer 0.2.0 R4 — Compatibilidade e Fidelidade Documental
**Data:** 22/12/2026. **Produto:** Veloa Office. **Repositório:** mgueoss/Veloa-Office.
**Branch:** feature/writer-0.2.0 · PR #2 (rascunho).
O kit complementa AGENTS.md, docs/DESENVOLVIMENTO.md e DevKits preservados. Não reescreva o histórico. Arquivos não são código de produção. Escopo: consolidar R3, implementar C1 e C2, validar e empacotar. D/E (R5/R6), Grid e Slides excluídos.
## Baseline
- Remoto confirmado nesta data: c5080ae9bdd2549394d2d4c08da0b16bed60b777 (R2); [PR #2](https://github.com/mgueoss/Veloa-Office/pull/2).
- R3 local, conforme relatório Writer-R3.md: A abd1495d5fd42c2141afe804f7adff61e2867b2b, B b0891ecb0abb40114af6ad441466c00f1ffb9f80. Não confirmados no remoto.
- R3 local: 17 PASS/15 BLOCKED; 18 Vitest + 23 Playwright + 14 Rust; W04/W20 novos PASS. W22/W24/W30/W31 bloqueados. CI R2 50627334357 (4 jobs) não comprova R3.
- R3 mantém SQLite/Dexie v3, backup v3, anexos SHA-256, tipografia/links e preview/PDF. Não refazer. R3: cache 5597,27 KiB, início frio 268,2 ms, inserção p95 4,3 ms (uma execução Linux, sem inferência Windows).
## Navegação
01 continuidade; 02 escopo e checkpoints; 03 OOXML listas e links; 04 formatação e mídia; 05 segurança; 06 testes e aceite; 07 desempenho/build; 08 entrega e orçamento; PROMPT-MESTRE; MANIFEST.
Leia o kit antes de implementar. Execute em sequência, checkpoint obrigatório após cada bloco. Se faltarem os commits R3, pare e solicite a sincronização. Não recrie R3 a partir de c5080ae.
