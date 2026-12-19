# Escopo e roadmap
## Missão
Transformar a Foundation empacotada em Electron em um desktop Tauri 2 com backend Rust e persistência SQLite, eliminando a dependência de porta/servidor HTTP em produção. Entregar um aplicativo instalável, local-first e utilizável offline. Reaproveitar a interface e motor de edição existentes; não reescrever o editor em Rust.

## P0 — Obrigatório
- Auditar checkout, preservar baseline e testes existentes.
- Tauri 2 + Rust; assets compilados locais, sem servidor HTTP em produção; runtime WebView2.
- StorageAdapter tipado: Dexie web + SQLite desktop via IPC restrita; nenhuma queda silenciosa para IndexedDB.
- CRUD, pastas, pesquisa, recentes, favoritos, lixeira e restauração; Docs e formatação/atalhos, undo/redo, contadores, temas, TXT/HTML, impressão, backups.
- Migração verificável dos arquivos web/Electron via exportação v1, com rollback e preservação da origem antiga.
- Corrigir round-trip de backups, recuperação de rascunho, aviso de erro e gravações transacionais.
- Instalador NSIS Windows x64; variante com runtime offline e compacta com pré-requisito explícito.
- Build, CI, regressão, testes Windows e documentação. Nenhum binário de mentira.

## P1 — Refinamento
- Integração visual desktop, janela persistente, diálogos e atalhos, teclado/foco, DPI e temas.
- Benchmarks com árvore de processos inteira, comparativo Electron vs Native na mesma máquina.
- Remover dependências/entradas Electron do build Native após validar migração; preservar a versão legada identificável e instruções para exportação.
- Atualizar ESLint para versão suportada compatível se não criar regressão; registrar bloqueio caso contrário.

## Fora de escopo
DOCX, paginação A4 real, tabelas complexas, Sheets, Slides, OCR/PDF avançado, colaboração, login, sincronização, plugins, IA integrada e atualizador automático. Não implementar funcionalidades futuras como mocks/botões ativos.

## Roadmap sujeito à aprovação
0.1.0 Foundation (existente) → 0.1.1 Native (agora) → 0.2.0 Writer (avançar Docs: layout, recursos ricos e formatos após especificação própria) → 0.3.0 Grid → 0.4.0 Canvas → 0.5.0 Workspace.
