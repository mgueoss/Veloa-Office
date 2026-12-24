# C1 — OOXML listas e links
## Listas
- Mapear numbering.xml: numId -> abstractNumId -> nível ilvl; suporte inicial decimal e marcadores comuns, início personalizado, continuidade quando numId coincide, reinício via startOverride, aninhamento (limite explícito e testado, por exemplo níveis 0–8). Resolução de estilos apenas no subconjunto que seja determinístico; avisar sobre formatos avançados/lvlText não suportados. Não simular lista por texto literal.
- Construir blocos de lista editáveis, preservar ordem original, títulos, parágrafos, listas consecutivas independentes. Um item pode conter múltiplos trechos/estilos; não inventar semântica quando numId não resolvido. Avisar e preservar texto se fallback seguro; se não preservar dados, recusar antes de salvar.
- Exportar numbering.xml e relacionamentos/Content_Types necessários, com numId únicos, níveis e início coerentes. Não gerar XML inválido, referências inexistentes ou numeração silenciosamente reiniciada.
- Preview e PDF representam recuo, marcadores, continuidade, quando suportados; regressão de quebras e seleção. Testes de Enter/Tab/Shift+Tab, editor, undo/redo, persistência e import/export. Se comportamento do editor não suporta determinado recurso, delimitar subconjunto e não declarar PASS indevido.
## Hyperlinks
- Reusar whitelist R3 de HTTP/HTTPS com host ASCII e mailto simples, sem credenciais/porta/parâmetros mail; rejeitar esquemas e destinos não permitidos. Não ampliar política de URL por conveniência.
- Ler relações hyperlink externas apenas como metadado de destino autorizado, sem fetch/redirecionamento automático. Resolver por ID da parte correta, tipo e TargetMode explícitos; não liberar outras relações externas. Links internos/bookmarks podem ser avisados como não suportados.
- Preservar texto, estilos e ordem do link; exportar relacionamento externo de tipo hyperlink para links aceitos. Nunca buscar recursos externos e nunca navegar automaticamente. Se rejeitado, manter texto inerte e avisar.
Gate C1: listas com níveis, reinício e continuidade, links seguros e hostis com comportamento verificável, export abre em leitor independente, quebra manual/título/lista não perde conteúdo.
