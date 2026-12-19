# Matriz de aceite Native (N01–N26)
Use PASS / FAIL / BLOCKED / N/A, com comando, SHA, ambiente, evidência e observação. PASS apenas teste realmente executado no ambiente adequado. N/A exige justificativa; requisitos P0 bloqueados não permitem declarar release pronta.

| ID | Critério verificável | Evidência mínima |
|---|---|---|
| N01 | Baseline e branch identificadas; tag e legado preservados | SHA, diff |
| N02 | Web mantém fluxos Foundation aplicáveis A01–A20 | matriz de equivalência + testes |
| N03 | Tauri release Windows x64 abre e funciona | log + teste de exe |
| N04 | NSIS compacto/offline válidos conforme pré-requisitos | instalação + hash |
| N05 | App sem navegador externo, localhost e Node/Python em runtime | processo/porta + teste |
| N06 | Offline real com assets embarcados, WebView2 provisionado | VM offline |
| N07 | CRUD, busca, favoritos, pastas/lixeira, relações | cenários integração |
| N08 | edição Docs, atalhos, formatação, contadores, undo/redo | E2E |
| N09 | SQLite autoridade; persistência após reabrir/reiniciar | teste Windows |
| N10 | Importação de backup v1 web mantendo conteúdo e preferências | fixture compatível |
| N11 | Importação de backup v1 Electron, origem antiga intocada | export real legado e comparação |
| N12 | Backup round-trip >16 MiB; limites coerentes | fixtures + assert |
| N13 | Rollback de restauração/importação e DB migration falha | fault injection |
| N14 | Rascunho recuperável, flush e kill preservam revisões confirmadas | teste + janela de perda |
| N15 | Disco cheio/permissão/DB ocupado; sem falso salvo | fault injection |
| N16 | Conflitos e concorrência/single instance | testes |
| N17 | Exportar TXT/HTML, imprimir de fato | arquivos + teste impressão |
| N18 | Foco, temas, atalhos, controles janela, DPI e acessibilidade | screenshots/testes |
| N19 | Sem CDN/telemetria obrigatória e renderer offline | rede bloqueada |
| N20 | CSP/capabilities restritas, IPC input inválido/hostil | testes + revisão |
| N21 | Dependências/lockfiles/licenças/auditoria registradas | relatório |
| N22 | Atualizar/desinstalar/reinstalar sem perder dados | VM Windows |
| N23 | Benchmark release comparável; metas atendidas ou justificadas | dados crus + relatório |
| N24 | CI web e Windows verde no SHA candidato (não apenas YAML) | links de jobs |
| N25 | Fonte, documentação, changelog, evidências, hashes e artefatos | manifesto |
| N26 | PR revisável, sem segredos nem publish/release não autorizado | link/diff + revisão |

A métrica N23 é cumprimento do protocolo de medição e transparência; metas de velocidade são aspiracionais. Se medição Windows estiver bloqueada, N23 BLOCKED. Os dados de Foundation em Chromium não substituem testes Native. Não declarar “aprovado” com requisito obrigatório bloqueado/falhando. Miguel decide aceitação final após revisão.
