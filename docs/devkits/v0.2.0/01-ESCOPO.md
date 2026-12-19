# Escopo do produto
## P0 — núcleo obrigatório
- Editor Tiptap existente ampliado: estilos, fontes locais, tamanho, cores, destaque, alinhamento/justificação, recuo, espaçamento, listas, links seguros, quebra de página; desfazer/refazer, colagem e atalhos.
- Layout de páginas reais A4 e Carta, retrato/paisagem, margens configuráveis por documento, cabeçalho/rodapé simples e campos automáticos de número de página. Prévia paginada verdadeira, com conteúdo repartido, inclusive parágrafos longos. PDF/impresso e prévia usam o mesmo plano de páginas. Modo de edição contínuo continua disponível; procurar oferecer edição paginada com seleção/cursor corretos. Se viabilidade da edição diretamente na página for insuficiente, manter modo contínuo + prévia real bem identificada e declarar edição paginada incompleta; nunca simular páginas com linhas de fundo.
- Tabelas editáveis, seleção/células, inserir/remover linha/coluna, cabeçalho e manipulação de largura, imagens locais redimensionáveis com texto alternativo.
- Importar e exportar DOCX do subconjunto documentado, sem depender do Word/Office. Avisar perdas e manter origem intacta.
- Exportar PDF selecionável e multipágina diretamente no desktop, diálogo nativo/resultado confirmado; impressão real. Web mantém impressão/PDF pelo navegador quando houver, sem rotular como export direto.
- Dados Writer versionados, backup íntegro incluindo anexos, migração de Native v1, restauração e proteção de documentos existentes.
- Windows x64 release/NSIS e CI. Todos os fluxos antigos aplicáveis preservados.
## P1 — produtividade e UX
Busca e substituição literal (individual/todos, caixa sensível, contagem, undo), navegação por H1–H3, zoom 50–200%, sumário de navegação, status página/palavras/caracteres/seleção, 3 templates originais: trabalho escolar, relatório, carta. Modelos não são certificação ABNT; campos editáveis, nada pessoal. Layout de edição paginada se cumprir os testes. Corrigir CI herdada na mesma branch, sem diminuir cobertura.
## Não implementar
Planilhas, slides, IA, serviços externos, colaboração, PDF como editor, macros, OLE, SmartArt, equações complexas, mudanças controladas, footnotes/endnotes, seções com cabeçalhos distintos, formas flutuantes, mala direta, bibliografia automática e compatibilidade total com Office. Não anunciar funções fora do escopo. Quaisquer adiamentos P0 requerem justificativa e sinalização BLOCKED.
