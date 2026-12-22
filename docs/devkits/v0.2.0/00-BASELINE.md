# Diagnóstico e decisões
Consulta direta ao repositório em 19/12/2026. HEAD main 886868dbc72e78474ab9b8ac22f63c56aced9461. PR #1 da Native incorporado.
- package.json e Cargo.toml: 0.1.1, Tauri 2, React 19, TypeScript strict, Tiptap 3, Vite, Dexie, Rust 1.94 + rusqlite bundled.
- src/Docs.tsx contém editor contínuo, Ctrl+S/n/o/k/p, fila Autosave, rascunho nativo 250 ms, exportação TXT/HTML e impressão. src/storage.ts fornece adapter Web/Native, office IPC, revisão/epoch.
- src-tauri/src/lib.rs utiliza SQLite com WAL, synchronous FULL, migração user_version 1 e backup JSON v1 até 64 MiB. Validação Rust em validation.rs e TS/ProseMirror deve evoluir conjuntamente.
- Relatório Native: 6 Vitest + 16 Playwright + 8 integrações Rust passaram nos checkpoints citados. 15/26 critérios PASS e 11 BLOCKED naquele checkpoint. A execução 50520242521 teve 4/4 jobs verdes; instalador compacto 3,33 MB. A CI mais recente conhecida da main, 50521155654, teve 3/4 verdes; SendWait inválido em scripts/smoke-windows.ps1:102. O dono testou o app localmente e aprovou continuar apesar da pendência. Não confundir aprovação para evolução com aprovação formal de todos os testes.
- Não encerrar o trabalho para executar hotfix isolado; corrigir a automação no escopo secundário, sem ocultar falhas ou reduzir cobertura. Se ainda falhar, separar defeito de teste de defeito do produto e informar.
- Benchmarks Windows RAM/CPU/latência/frame times ainda sem amostras. Repetir em equipamento comparável, não divulgar ganho de velocidade não medido.
- Base Web mantém IndexedDB/PWA secundária. Não excluir a Native nem reintroduzir Electron/servidor HTTP.

Referências:
https://github.com/mgueoss/Veloa-Office/commit/886868dbc72e78474ab9b8ac22f63c56aced9461
https://github.com/mgueoss/Veloa-Office/blob/main/src/Docs.tsx
https://github.com/mgueoss/Veloa-Office/blob/main/src/storage.ts
https://github.com/mgueoss/Veloa-Office/blob/main/docs/releases/v0.1.1/RELATORIO.md
https://github.com/mgueoss/Veloa-Office/blob/main/docs/releases/v0.1.1/BENCHMARKS.md
https://github.com/mgueoss/Veloa-Office/actions/runs/50521155654
Se main mudou desde a consulta, audite o estado vigente e reaproveite qualquer implementação existente, sem sobrescrever. Registrar SHA de partida.
