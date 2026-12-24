# Writer 0.2.0 · R4 C2

**19 PASS e 13 BLOCKED** na matriz local. W14 passou para o subconjunto documentado com os testes C1 e C2. A validação final V depende de autorização.

Branch feature/writer-0.2.0-r4. HEAD inicial e final 6b6a06a525885f102a3e7a36d57107f664d26176. Alterações locais preservadas em patch incremental sobre a árvore da C1. Sem commit ou push. A C2 acrescenta formatação DOCX e imagens inline em parágrafos, com validação TS/Rust e referências recursivas. O esquema físico permanece v3.

[Resultados e comandos](EVIDENCIAS.md) · [Limites de compatibilidade](COMPATIBILIDADE-DOCX.md) · [Migração](MIGRACAO.md)

## Histórico R4 C1

Branch local feature/writer-0.2.0-r4 criada da main verificada em 6b6a06a525885f102a3e7a36d57107f664d26176 após merge do PR #2. HEAD inicial e final iguais, delta local entregue em patch binário. Sem push.

**18 PASS e 14 BLOCKED** na matriz local. W07 passou na amostra independente. W14 continua parcial. [DOCX exportado](c1.docx) e [PDF](c1.pdf). Consulte os limites em [Compatibilidade](COMPATIBILIDADE-DOCX.md). Sem mudanças de armazenamento, Rust, permissões ou dependências.

**Etapa prevista após a C1** · C2, propriedades tipográficas e de parágrafo, imagens inline reais entre trechos de texto.

## Histórico R3

[PR #2](https://github.com/mgueoss/Veloa-Office/pull/2) · feature/writer-0.2.0. Partida c5080ae, checkpoint A abd1495, checkpoint B identificado por `git log -1 --format=%H --grep="^Writer R3 B"`. O DevKit R3 foi preservado sem editar os arquivos originais. O escopo autorizado abrange apenas A e B.

**Aceite local** · 17 PASS e 15 BLOCKED. W20 e W04 passaram com as evidências novas. W11 foi confirmado novamente. W22 e W24 continuam bloqueados. W30 e W31 passaram no runner da [R2](https://github.com/mgueoss/Veloa-Office/actions/runs/50627334357), sem atribuir esse resultado aos novos commits.

**Bloco A** · Validação do tamanho do JSON completo por contagem de bytes Rust e reutilização do Blob de saída Web. Testes de restauração com falha antes e durante a transação, conflito de revisão, rascunho, histórico e imagens. Sem alterações de permissão, migração ou coleta de anexos.

**Bloco B** · O botão de tipografia reúne fontes offline, cor, tamanho, destaque, recuo, espaçamento e link. TS e Rust validam os mesmos campos. A prévia desenha o destaque e usa a família do plano PDF. O diálogo de exportação informa as perdas do formato DOCX. O cache offline passou de 17 para 25 entradas, de 3.483,33 para 5.597,27 KiB, pelas oito variantes de fonte. Vite ainda alerta sobre chunks maiores que 500 kB e anotações de dependência. Não foram definidos novos limites de desempenho.

[Evidências e comandos](EVIDENCIAS.md) · [Migração e fontes](MIGRACAO.md) · [Medições anteriores](BENCHMARKS.md) · [DOCX](COMPATIBILIDADE-DOCX.md)

**Próximo passo previsto na R3** · Executar o cenário de imagem com interrupção forçada no Windows instalado, em perfil descartável, e conferir a revisão e os bytes após reabertura. Não iniciar C, D ou E sem nova autorização.

| Critério | Estado | Escopo |
|---|---|---|
| W01 | PASS | Base/repositório/branch preservados; migração incremental |
| W02 | PASS | CRUD Home, favoritos, pastas/lixeira, tema e offline regredidos |
| W03 | PASS | Edição/formatação básica antiga e undo/redo continuam |
| W04 | PASS | Persistência de estilos, espaçamentos e link após reabertura no Chromium offline e no SQLite. tests/format.spec.ts, writer_format_reopen e formato-r3.pdf. |
| W05 | BLOCKED | A4/Carta, retrato/paisagem e margens físicas corretas · Poppler A4 e Carta. Margens escolares e orientação persistidas em tests/import.spec.ts. Falta aferir todas as bordas. |
| W06 | PASS | Prévia multipágina real; quebra natural em parágrafo longo · tests/import.spec.ts e carta.pdf confirmam 2 mil palavras, 4 páginas. |
| W07 | PASS | Lista, título e quebra antes do parágrafo preservados em duas páginas. scripts/check-c1.py e tests/import.spec.ts. |
| W08 | PASS | Cabeçalho/rodapé e PAGE/NUMPAGES preservados e corretos · Cabeçalho e rodapé por página no Chromium. Campos DOCX verificados em tests/docx.test.ts. |
| W09 | PASS | Tabelas editáveis com linhas/colunas e teclado, sem corrupção · tests/import.spec.ts cria 2 × 4 e reabre 3 × 5 após Tab e edição. tests/table.json validado no Rust. |
| W10 | BLOCKED | Tabela atravessa página com política explícita para overflow · PDF de 100 linhas verificado. Célula de duas mil palavras em dez páginas. Falta comparar visualmente todos os limites. |
| W11 | PASS | Imagens locais, proporção, alt text, persistência e undo · Chromium e testes unitários em tests/import.spec.ts e tests/unit.test.ts. Teste de UI no desktop ainda pendente. |
| W12 | PASS | DOCX importado de fixture independente, texto/estrutura editáveis · tests/externo.docx de python-docx 1.2.0 editado offline em tests/import.spec.ts. |
| W13 | PASS | DOCX exportado abre e edita em leitor independente |
| W14 | PASS | Round-trip DOCX semântico do subconjunto, inclusive layout/imagens · Texto, seção e tabela simples em tests/docx.test.ts. Imagem simples em parágrafo próprio validada. Listas e links comprovados em C1. Estilos e mídia mista conferidos com python-docx, SHA-256 e reabertura offline em C2. Escopo limitado ao subconjunto documentado. |
| W15 | PASS | DOCX não suportado/hostil recusado ou aviso explícito, sem mutar origem · tests/docx.test.ts rejeita DTD, XML inválido, profundidade, caminho, relação externa e tamanho divergente. Cancelamento em tests/import.spec.ts. |
| W16 | PASS | PDF direto Native cria arquivo real selecionável, via diálogo · Confirmado no Windows em 0676446, CI 50550389310. Revalidação da revisão atual no PR. |
| W17 | BLOCKED | PDF página/medidas/texto/ordem/numeração equivalem à prévia · Plano compartilhado. Falta comparação completa de saídas com formas e imagens. |
| W18 | BLOCKED | Impressão real/cancelamento e exportação TXT/HTML preservados |
| W19 | PASS | Backup v1 Native convertido, dados antigos íntegros · foundation_exports_survive_migration_and_rollback, writer_upgrade_copy_and_rollback e tests/migration.spec.ts. |
| W20 | PASS | JSON v3 UTF-8, limite inclusivo e ida e volta >16 MiB. Ver backup_utf8_boundary e large_asset_backup. |
| W21 | PASS | Migração SQLite/Dexie com rollback e reabertura · Falha induzida e reabertura em tests/unit.test.ts e writer_upgrade_copy_and_rollback. |
| W22 | BLOCKED | Rascunho e revisão SQLite, undo/redo, flush Dexie e reabertura com imagem passaram. Falta executar -ImageRecovery no Windows instalado. |
| W23 | PASS | Disco cheio/erro/concorrência não perde revisão confirmada |
| W24 | BLOCKED | Validação de imagens e links coberta parcialmente. Revisão integral de IPC, filesystem, CSP, ZIP/XML e clipboard pendente. |
| W25 | BLOCKED | Pesquisa/substituição e undo (P1) |
| W26 | BLOCKED | Navegação títulos, zoom, contadores, modelos (P1) |
| W27 | PASS | Edição paginada direta com seleção, IME e undo; se ausente, modo contínuo e prévia claramente distintos (P1) · Edição contínua e prévia separadas, zoom 50–200%. Edição diretamente na página adiada. |
| W28 | BLOCKED | Acessibilidade, tema, DPI, foco, teclado e screenshots reais · Regressão de 360 a 1920 px. Falta matriz DPI. |
| W29 | BLOCKED | Benchmarks comparáveis e metas/limites documentados |
| W30 | BLOCKED | Quatro jobs preservados. CI R3 passou em 51124866448. Sem CI da R4. |
| W31 | BLOCKED | Sem instaladores R4. Requer runner Windows e validação em VM limpa. |
| W32 | BLOCKED | PR revisável, lockfiles, documentação, migração, relatório, sem segredos/release não autorizada |
