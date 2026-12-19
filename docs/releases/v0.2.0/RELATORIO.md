# Writer 0.2.0 · etapa 1

[PR #2](https://github.com/mgueoss/Veloa-Office/pull/2) sobre 886868d. O [teste da correção Windows](https://github.com/mgueoss/Veloa-Office/actions/runs/50549908059) passou nos quatro jobs em 05ccaba. A sequência Ctrl+A, Ctrl+V e Enter agora usa chamadas separadas e confere a janela ativa.

No Linux, 9a36623 passou em pnpm lint, typecheck, test (8), build, build:native, test:e2e (17), cargo clippy e cargo test --locked (8). pnpm audit sem alertas. [Evidências](EVIDENCIAS.md) · [Dados](MIGRACAO.md) · [Medições](BENCHMARKS.md) · [DOCX](COMPATIBILIDADE-DOCX.md).

A próxima etapa é validar o leitor DOCX com limites ZIP/XML e finalizar o plano compartilhado de prévia, impressão e PDF antes de habilitar o modelo v2. A versão está em desenvolvimento. BLOCKED indica cobertura parcial ou verificação ainda pendente.

| Critério | Estado | Escopo |
|---|---|---|
| W01 | PASS | Base/repositório/branch preservados; migração incremental |
| W02 | PASS | CRUD Home, favoritos, pastas/lixeira, tema e offline regredidos |
| W03 | PASS | Edição/formatação básica antiga e undo/redo continuam |
| W04 | BLOCKED | Formatação avançada e estilos persistem após fechar/reabrir |
| W05 | BLOCKED | A4/Carta, retrato/paisagem e margens físicas corretas |
| W06 | BLOCKED | Prévia multipágina real; quebra natural em parágrafo longo |
| W07 | BLOCKED | Quebra manual e lista/título respeitados sem perda de texto |
| W08 | BLOCKED | Cabeçalho/rodapé e PAGE/NUMPAGES preservados e corretos |
| W09 | BLOCKED | Tabelas editáveis com linhas/colunas e teclado, sem corrupção |
| W10 | BLOCKED | Tabela atravessa página com política explícita para overflow |
| W11 | BLOCKED | Imagens locais, proporção, alt text, persistência e undo |
| W12 | BLOCKED | DOCX importado de fixture independente, texto/estrutura editáveis |
| W13 | PASS | DOCX exportado abre e edita em leitor independente |
| W14 | BLOCKED | Round-trip DOCX semântico do subconjunto, inclusive layout/imagens |
| W15 | BLOCKED | DOCX não suportado/hostil recusado ou aviso explícito, sem mutar origem |
| W16 | BLOCKED | PDF direto Native cria arquivo real selecionável, via diálogo |
| W17 | BLOCKED | PDF página/medidas/texto/ordem/numeração equivalem à prévia |
| W18 | BLOCKED | Impressão real/cancelamento e exportação TXT/HTML preservados |
| W19 | BLOCKED | Backup v1 Native convertido, dados antigos íntegros |
| W20 | BLOCKED | Backup Writer com assets round-trip >16 MiB e limites simétricos |
| W21 | BLOCKED | Migração SQLite/Dexie com rollback e reabertura |
| W22 | BLOCKED | Autosave/draft/revisão/flush preservam novos campos e assets |
| W23 | PASS | Disco cheio/erro/concorrência não perde revisão confirmada |
| W24 | BLOCKED | IPC/CSP/filesystem restritos, ZIP/XML/clipboard/imagem validados |
| W25 | BLOCKED | Pesquisa/substituição e undo (P1) |
| W26 | BLOCKED | Navegação títulos, zoom, contadores, modelos (P1) |
| W27 | BLOCKED | Edição paginada direta com seleção, IME e undo; se ausente, modo contínuo e prévia claramente distintos (P1) |
| W28 | BLOCKED | Acessibilidade, tema, DPI, foco, teclado e screenshots reais |
| W29 | BLOCKED | Benchmarks comparáveis e metas/limites documentados |
| W30 | BLOCKED | CI Web/SQLite/Windows e smoke; falha herdada investigada, sem afrouxar |
| W31 | BLOCKED | Exe e instaladores compact/offline com hashes, teste Windows e limites |
| W32 | BLOCKED | PR revisável, lockfiles, documentação, migração, relatório, sem segredos/release não autorizada |
