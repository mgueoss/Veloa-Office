# Baseline observada em 19/12/2026

Leitura direta de arquivos do GitHub, sem executar código. O commit recente observado foi [2b4f2ab](https://github.com/mgueoss/Veloa-Office/commit/2b4f2ab582ae252b796472bc828fe771ffd8b605). Antes de implementar, conferir o HEAD atualizado e o estado de outras branches/PRs.

| Item | Observado |
|---|---|
| Repositório | mgueoss/Veloa-Office, público, main |
| Produto | package.json versão 0.1.0 |
| Frontend | React, TS strict, Vite, Tailwind, Tiptap, Dexie |
| Desktop existente | Electron 45.8.2 + electron-builder; desktop/main.cjs |
| Origem Electron | http://127.0.0.1:43927/; porta fixa para manter IndexedDB |
| Windows | NSIS e portátil configurados; sem assinatura; preserva dados na desinstalação |
| Codex | scripts/setup-codex.sh; Node 24, pnpm 11.25.0, Chromium |
| Dados atuais | IndexedDB/Dexie v1, perfil web e Electron independentes |
| Tauri | src-tauri/tauri.conf.json não encontrado em main; não tratar como implementado |
| CI | execução [50513503644](https://github.com/mgueoss/Veloa-Office/actions/runs/50513503644) consultada em andamento; status final não verificado |

O relatório da Foundation documenta 6 testes Vitest e 15 cenários Playwright; A01–A20 reportados como PASS em Chromium Linux. Não são testes da edição Native. Não reproduzimos nem validamos independentemente os números. A referência de 306,8 ms cold, 94,4 ms warm, 56,6 ms criação, 102,2 ms para 10k palavras e 8,7 ms p95 de inserção sintética veio desse relatório, não é comparação direta com Windows.

Débitos explícitos: backup exportado pode ser maior que limite de importação de 16 MiB; falta medir RAM, CPU, latência até pintura e FPS; risco de perder gravação pendente em encerramento abrupto; ausência de histórico persistente; dependência do perfil e porta fixa no Electron; ESLint 9 em fim de suporte segundo relatório; impressão nativa ainda a validar. Não introduzir histórico persistente completo nem paginação real nesta atualização.

Referências internas:
- https://github.com/mgueoss/Veloa-Office/blob/main/package.json
- https://github.com/mgueoss/Veloa-Office/blob/main/desktop/main.cjs
- https://github.com/mgueoss/Veloa-Office/blob/main/electron-builder.yml
- https://github.com/mgueoss/Veloa-Office/blob/main/docs/DESENVOLVIMENTO.md
- https://github.com/mgueoss/Veloa-Office/blob/main/RELATORIO.md
- https://github.com/mgueoss/Veloa-Office/blob/main/AGENTS.md

Não solicitar ZIP do fonte se o checkout do GitHub estiver acessível. Se estiver desatualizado, comunicar o SHA e buscar a branch/PR correta antes de começar. Se v0.1.1 já estiver integralmente implementada/validada em outra branch, parar e informar; não recriar a atualização.
