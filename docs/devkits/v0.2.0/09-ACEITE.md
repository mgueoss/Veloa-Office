# Critérios W01–W32
Cada item PASS/FAIL/BLOCKED/N/A com SHA, ambiente, comando, link ou evidência. N/A justificado. PASS só teste real. P0 bloqueado impede release estável; candidato pode ser entregue explicitando lacunas. P1 pendente não deve fingir recurso pronto.
| ID | Critério |
|---|---|
| W01 | Base/repositório/branch preservados; migração incremental |
| W02 | CRUD Home, favoritos, pastas/lixeira, tema e offline regredidos |
| W03 | Edição/formatação básica antiga e undo/redo continuam |
| W04 | Formatação avançada e estilos persistem após fechar/reabrir |
| W05 | A4/Carta, retrato/paisagem e margens físicas corretas |
| W06 | Prévia multipágina real; quebra natural em parágrafo longo |
| W07 | Quebra manual e lista/título respeitados sem perda de texto |
| W08 | Cabeçalho/rodapé e PAGE/NUMPAGES preservados e corretos |
| W09 | Tabelas editáveis com linhas/colunas e teclado, sem corrupção |
| W10 | Tabela atravessa página com política explícita para overflow |
| W11 | Imagens locais, proporção, alt text, persistência e undo |
| W12 | DOCX importado de fixture independente, texto/estrutura editáveis |
| W13 | DOCX exportado abre e edita em leitor independente |
| W14 | Round-trip DOCX semântico do subconjunto, inclusive layout/imagens |
| W15 | DOCX não suportado/hostil recusado ou aviso explícito, sem mutar origem |
| W16 | PDF direto Native cria arquivo real selecionável, via diálogo |
| W17 | PDF página/medidas/texto/ordem/numeração equivalem à prévia |
| W18 | Impressão real/cancelamento e exportação TXT/HTML preservados |
| W19 | Backup v1 Native convertido, dados antigos íntegros |
| W20 | Backup Writer com assets round-trip >16 MiB e limites simétricos |
| W21 | Migração SQLite/Dexie com rollback e reabertura |
| W22 | Autosave/draft/revisão/flush preservam novos campos e assets |
| W23 | Disco cheio/erro/concorrência não perde revisão confirmada |
| W24 | IPC/CSP/filesystem restritos, ZIP/XML/clipboard/imagem validados |
| W25 | Pesquisa/substituição e undo (P1) |
| W26 | Navegação títulos, zoom, contadores, modelos (P1) |
| W27 | Edição paginada direta com seleção, IME e undo; se ausente, modo contínuo e prévia claramente distintos (P1) |
| W28 | Acessibilidade, tema, DPI, foco, teclado e screenshots reais |
| W29 | Benchmarks comparáveis e metas/limites documentados |
| W30 | CI Web/SQLite/Windows e smoke; falha herdada investigada, sem afrouxar |
| W31 | Exe e instaladores compact/offline com hashes, teste Windows e limites |
| W32 | PR revisável, lockfiles, documentação, migração, relatório, sem segredos/release não autorizada |
