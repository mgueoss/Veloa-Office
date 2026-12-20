# Estado real e prioridades
Consulta em 20/12/2026.
- Main mantém Native 0.1.1. PR #2 Writer possui 9 commits segundo metadados consultados; está em rascunho e não incorporado.
- Implementado: importação DOCX via worker com parser limitado e confirmação; exportação de DOCX simples, tabelas editáveis, cabeçalho/rodapé/numeração, A4/Carta, margens e orientação, prévia paginada separada, zoom, PDF direto com pdfmake, SQLite/Dexie v2, backup v1/v2 sem anexos, migração/rollback.
- Relatório: 14 Vitest, 20 Playwright, 10 Rust, lint, typecheck, Clippy e builds passaram no checkpoint citado. A CI 50553479459 foi reportada verde no PR. Verificação direta mais recente 50557177177 no HEAD consultado: 4/4 jobs success. A execução anterior 50557177156 foi cancelada. Não confundir cancelamento com falha.
- Matriz: PASS W01,02,03,06,08,09,12,13,15,16,19,21,23,27; W30 e W31 aprovados posteriormente no PR em runner Windows Server, com limites de ambiente. Total 16/32 com evidência reportada, não porcentagem de trabalho. W27 é PASS devido à alternativa contínua/prévia explícita, não edição paginada direta.
- Pendentes W04,05,07,10,11,14,17,18,20,22,24,25,26,28,29,32. W31 não demonstra VM limpa sem runtime; W30 deve ser revalidado no novo SHA. Prioridade absoluta W11/W20/W22/W24 e migração sem perda, antes de expor imagens.
- Limitações DOCX: rejeita alguns ZIP válidos (ZIP64, descritores, diretórios explícitos, comentários); listas interrompem exportação; imagens, links, estilos e tipos avançados pendentes; tabela retangular sem mescla. PDF de colunas iguais e situação de célula maior que página precisam correção. Não prometer fidelidade universal.
- Instalador compacto 4.063.937 bytes e EXE 12.305.920 em checkpoint 5780fac reportado, não necessariamente no HEAD reescrito. Foram observados 496,6 ms frio, 215,7 ms recarga, 207 ms editor, 5,5 ms inserção sintética p95 10k em uma rodada Web com compilação concorrente. Não inferir regressão/ganho Windows.
Referências:
https://github.com/mgueoss/Veloa-Office/pull/2
https://github.com/mgueoss/Veloa-Office/blob/b06e2646236d6aa777da28741ffb553a28b3cfaa/docs/releases/v0.2.0/RELATORIO.md
https://github.com/mgueoss/Veloa-Office/blob/b06e2646236d6aa777da28741ffb553a28b3cfaa/docs/releases/v0.2.0/COMPATIBILIDADE-DOCX.md
https://github.com/mgueoss/Veloa-Office/blob/b06e2646236d6aa777da28741ffb553a28b3cfaa/docs/releases/v0.2.0/MIGRACAO.md
https://github.com/mgueoss/Veloa-Office/actions/runs/50557177177
