# Writer 0.2.0 · checkpoint de desenvolvimento

[PR #2](https://github.com/mgueoss/Veloa-Office/pull/2) · continuação r2 de b06e264 na branch feature/writer-0.2.0. Código ce56130. O PR registra a execução e os hashes gerados depois do envio. Base anterior validada na [CI](https://github.com/mgueoss/Veloa-Office/actions/runs/50557177177).

Linux · pnpm lint, typecheck, test (17), build, build:native, cargo clippy e cargo test --locked (12). Playwright passou nos 22 testes em um minuto. Resultados Windows no PR. pnpm audit --prod sem alertas. cargo audit aponta falta de manutenção em zbus_names, zvariant e zvariant_derive. A versão continua em desenvolvimento.

[Evidências](EVIDENCIAS.md) · [Dados](MIGRACAO.md) · [Medições](BENCHMARKS.md) · [DOCX](COMPATIBILIDADE-DOCX.md)

Próxima etapa · ampliar os testes de anexos em Windows e perto de 64 MiB. Completar listas, links seguros e formatação DOCX, depois P1. A coleta de bytes sem referência está adiada para proteger undo e rascunhos.

| Critério | Estado | Escopo |
|---|---|---|
| W01 | PASS | Base/repositório/branch preservados; migração incremental |
| W02 | PASS | CRUD Home, favoritos, pastas/lixeira, tema e offline regredidos |
| W03 | PASS | Edição/formatação básica antiga e undo/redo continuam |
| W04 | BLOCKED | Formatação avançada e estilos persistem após fechar/reabrir · Tachado, tamanho e cor disponíveis. Faltam famílias, destaque, espaçamentos, recuos e links. |
| W05 | BLOCKED | A4/Carta, retrato/paisagem e margens físicas corretas · Poppler A4 e Carta. Margens escolares e orientação persistidas em tests/import.spec.ts. Falta aferir todas as bordas. |
| W06 | PASS | Prévia multipágina real; quebra natural em parágrafo longo · tests/import.spec.ts e carta.pdf confirmam 2 mil palavras, 4 páginas. |
| W07 | BLOCKED | Quebra manual e lista/título respeitados sem perda de texto · Quebra antes do parágrafo em tests/docx.test.ts. Falta verificar listas e títulos juntos. |
| W08 | PASS | Cabeçalho/rodapé e PAGE/NUMPAGES preservados e corretos · Cabeçalho e rodapé por página no Chromium. Campos DOCX verificados em tests/docx.test.ts. |
| W09 | PASS | Tabelas editáveis com linhas/colunas e teclado, sem corrupção · tests/import.spec.ts cria 2 × 4 e reabre 3 × 5 após Tab e edição. tests/table.json validado no Rust. |
| W10 | BLOCKED | Tabela atravessa página com política explícita para overflow · PDF de 100 linhas verificado. Célula de duas mil palavras em dez páginas. Falta comparar visualmente todos os limites. |
| W11 | PASS | Imagens locais, proporção, alt text, persistência e undo · Chromium e testes unitários em tests/import.spec.ts e tests/unit.test.ts. Teste de UI no desktop ainda pendente. |
| W12 | PASS | DOCX importado de fixture independente, texto/estrutura editáveis · tests/externo.docx de python-docx 1.2.0 editado offline em tests/import.spec.ts. |
| W13 | PASS | DOCX exportado abre e edita em leitor independente |
| W14 | BLOCKED | Round-trip DOCX semântico do subconjunto, inclusive layout/imagens · Texto, seção e tabela simples em tests/docx.test.ts. Imagem simples em parágrafo próprio validada. Faltam listas e imagens misturadas com texto. |
| W15 | PASS | DOCX não suportado/hostil recusado ou aviso explícito, sem mutar origem · tests/docx.test.ts rejeita DTD, XML inválido, profundidade, caminho, relação externa e tamanho divergente. Cancelamento em tests/import.spec.ts. |
| W16 | PASS | PDF direto Native cria arquivo real selecionável, via diálogo · Confirmado no Windows em 0676446, CI 50550389310. Revalidação da revisão atual no PR. |
| W17 | BLOCKED | PDF página/medidas/texto/ordem/numeração equivalem à prévia · Plano compartilhado. Falta comparação completa de saídas com formas e imagens. |
| W18 | BLOCKED | Impressão real/cancelamento e exportação TXT/HTML preservados |
| W19 | PASS | Backup v1 Native convertido, dados antigos íntegros · foundation_exports_survive_migration_and_rollback, writer_upgrade_copy_and_rollback e tests/migration.spec.ts. |
| W20 | BLOCKED | Backup Writer com assets round-trip >16 MiB e limites simétricos · large_asset_backup passou. Falta o entorno de 64 MiB. |
| W21 | PASS | Migração SQLite/Dexie com rollback e reabertura · Falha induzida e reabertura em tests/unit.test.ts e writer_upgrade_copy_and_rollback. |
| W22 | BLOCKED | Autosave/draft/revisão/flush preservam novos campos e assets · assets_roundtrip recupera imagem após reabrir SQLite. Falta interrupção real com imagem no desktop. |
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
