# Writer 0.2.0 · checkpoint de desenvolvimento

[PR #2 e resultados da CI](https://github.com/mgueoss/Veloa-Office/pull/2) na branch feature/writer-0.2.0, sem merge ou release. Base 0676446 validada pela [CI anterior](https://github.com/mgueoss/Veloa-Office/actions/runs/50550389310). Checkpoints 8050dcc (leitor), 5f93444 (dados), 7100b60 (prévia) e af15ebb (tabelas e correções).

Linux, código de af15ebb. pnpm lint, pnpm typecheck, pnpm test (14), pnpm build, pnpm build:native, pnpm test:e2e (20), cargo clippy --locked --all-targets -- -D warnings e cargo test --locked (10). PASS refere-se aos casos exercitados. BLOCKED inclui implementação parcial. O estado de W30 e W31 no PR após o envio prevalece sobre esta fotografia anterior à CI.

[Evidências](EVIDENCIAS.md) · [Dados](MIGRACAO.md) · [Medições](BENCHMARKS.md) · [DOCX](COMPATIBILIDADE-DOCX.md)

Próxima etapa prioritária para W11, W20 e W22. Introduzir anexos PNG/JPEG por hash, validação de dimensões e bytes, armazenamento SQLite e IndexedDB, vínculo a rascunhos, backup e restauração transacionais. Só habilitar inserção após verificar rollback, lixeira e recuperação. Não usar base64 no conteúdo alterado a cada tecla.

| Critério | Estado | Escopo |
|---|---|---|
| W01 | PASS | Base/repositório/branch preservados; migração incremental |
| W02 | PASS | CRUD Home, favoritos, pastas/lixeira, tema e offline regredidos |
| W03 | PASS | Edição/formatação básica antiga e undo/redo continuam |
| W04 | BLOCKED | Formatação avançada e estilos persistem após fechar/reabrir · Tachado disponível. Faltam fontes, tamanhos, cores, espaçamentos e links. |
| W05 | BLOCKED | A4/Carta, retrato/paisagem e margens físicas corretas · Poppler A4 e Carta. Margens escolares e orientação persistidas em tests/import.spec.ts. Falta aferir todas as bordas. |
| W06 | PASS | Prévia multipágina real; quebra natural em parágrafo longo · tests/import.spec.ts e carta.pdf confirmam 2 mil palavras, 4 páginas. |
| W07 | BLOCKED | Quebra manual e lista/título respeitados sem perda de texto · Quebra antes do parágrafo em tests/docx.test.ts. Falta verificar listas e títulos juntos. |
| W08 | PASS | Cabeçalho/rodapé e PAGE/NUMPAGES preservados e corretos · Cabeçalho e rodapé por página no Chromium. Campos DOCX verificados em tests/docx.test.ts. |
| W09 | PASS | Tabelas editáveis com linhas/colunas e teclado, sem corrupção · tests/import.spec.ts cria 2 × 4 e reabre 3 × 5 após Tab e edição. tests/table.json validado no Rust. |
| W10 | BLOCKED | Tabela atravessa página com política explícita para overflow · PDF de 100 linhas verificado. Falta estressar uma célula maior que a página. |
| W11 | BLOCKED | Imagens locais, proporção, alt text, persistência e undo · Pendente. Referências transacionais e integridade de backups precedem a UI. |
| W12 | PASS | DOCX importado de fixture independente, texto/estrutura editáveis · tests/externo.docx de python-docx 1.2.0 editado offline em tests/import.spec.ts. |
| W13 | PASS | DOCX exportado abre e edita em leitor independente |
| W14 | BLOCKED | Round-trip DOCX semântico do subconjunto, inclusive layout/imagens · Texto, seção e tabela simples em tests/docx.test.ts. Imagens e listas pendentes. |
| W15 | PASS | DOCX não suportado/hostil recusado ou aviso explícito, sem mutar origem · tests/docx.test.ts rejeita DTD, XML inválido, profundidade, caminho, relação externa e tamanho divergente. Cancelamento em tests/import.spec.ts. |
| W16 | PASS | PDF direto Native cria arquivo real selecionável, via diálogo · Confirmado no Windows em 0676446, CI 50550389310. Revalidação da revisão atual no PR. |
| W17 | BLOCKED | PDF página/medidas/texto/ordem/numeração equivalem à prévia · Plano compartilhado. Falta comparação completa de saídas com formas e imagens. |
| W18 | BLOCKED | Impressão real/cancelamento e exportação TXT/HTML preservados |
| W19 | PASS | Backup v1 Native convertido, dados antigos íntegros · foundation_exports_survive_migration_and_rollback, writer_upgrade_copy_and_rollback e tests/migration.spec.ts. |
| W20 | BLOCKED | Backup Writer com assets round-trip >16 MiB e limites simétricos |
| W21 | PASS | Migração SQLite/Dexie com rollback e reabertura · Falha induzida e reabertura em tests/unit.test.ts e writer_upgrade_copy_and_rollback. |
| W22 | BLOCKED | Autosave/draft/revisão/flush preservam novos campos e assets · Página em draft SQLite validada. Anexos pendentes. |
| W23 | PASS | Disco cheio/erro/concorrência não perde revisão confirmada |
| W24 | BLOCKED | IPC/CSP/filesystem restritos, ZIP/XML/clipboard/imagem validados |
| W25 | BLOCKED | Pesquisa/substituição e undo (P1) |
| W26 | BLOCKED | Navegação títulos, zoom, contadores, modelos (P1) |
| W27 | PASS | Edição paginada direta com seleção, IME e undo; se ausente, modo contínuo e prévia claramente distintos (P1) · Edição contínua e prévia separadas, zoom 50–200%. Edição diretamente na página adiada. |
| W28 | BLOCKED | Acessibilidade, tema, DPI, foco, teclado e screenshots reais · Regressão de 360 a 1920 px. Falta matriz DPI. |
| W29 | BLOCKED | Benchmarks comparáveis e metas/limites documentados |
| W30 | BLOCKED | CI Web/SQLite/Windows e smoke; falha herdada investigada, sem afrouxar · Quatro jobs preservados. Resultado final anexado no PR após execução. |
| W31 | BLOCKED | Exe e instaladores compact/offline com hashes, teste Windows e limites · Artefatos, hashes e instalação registrados no PR por execução. VM limpa ainda pendente. |
| W32 | BLOCKED | PR revisável, lockfiles, documentação, migração, relatório, sem segredos/release não autorizada |
