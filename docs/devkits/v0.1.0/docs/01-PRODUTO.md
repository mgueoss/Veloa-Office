# 01 — Produto e escopo

## Usuário
Estudantes, professores, pequenos escritórios e pessoas que precisam criar textos de forma simples, sem cadastro e com controle local sobre seus dados.

## Fluxo principal obrigatório
Abrir Veloa → Criar documento → Digitar e formatar → confirmar "Salvo neste dispositivo" → recarregar/fechar o navegador → reabrir o mesmo documento → conteúdo intacto. Depois do primeiro carregamento bem-sucedido e do cache concluído, repetir em modo offline.

## Home
- Menu lateral: Início, Meus arquivos, Recentes, Favoritos, Lixeira; configurações acessíveis.
- Botão primário Criar (Documento ou Pasta). Criar documento sem exigir título inicial; abrir imediatamente com nome "Documento sem título".
- Pesquisa por nome (case/acentos insensíveis se viável), filtragem, ordenação por nome/data, navegação por pastas e breadcrumb.
- Lista ou grade; lista é obrigatória, grade é opcional. Mostrar tipo, título, pasta, data de alteração, favoritar/desfavoritar e menu contextual.
- Ações reais: abrir, criar, renomear, duplicar documento (novo ID), mover (não aceitar pasta dentro de descendente), excluir para lixeira, restaurar, excluir permanentemente com confirmação.
- Pastas têm hierarquia válida. Duplicar pasta inteira é fora do escopo; não ofereça a opção.
- Quando uma pasta é enviada à lixeira, descendentes ficam ocultos da navegação normal. Exclusão permanente da pasta inclui descendentes após confirmação. Restauração recoloca no pai original se válido; caso contrário na raiz, com feedback.
- Não inventar arquivos pessoais na primeira abertura. Estado vazio útil e ação primária.
- Recentes: ordenado por lastOpenedAt, atualizado ao abrir; não por cada render.
- Favoritos: itens não excluídos. Pesquisa deve ignorar lixeira na visualização normal.
- Sheets, Slides e PDF podem aparecer como itens discretamente identificados "Em desenvolvimento", sem entrar em um editor falso.

## Veloa Docs
- Editor experimental funcional com um fluxo contínuo de texto e aparência de superfície de documento; não prometer paginação A4 real.
- Título editável, negrito, itálico, sublinhado, títulos H1/H2/H3, parágrafos, listas ordenadas/não ordenadas, alinhamento, desfazer/refazer, limpar formatação, atalhos Ctrl/Cmd+B/I/U e editor navegável por teclado.
- Toolbar compacta, com estados ativos e tooltips; preservar seleção ao clicar nos controles. Menu overflow em telas pequenas.
- Contador de palavras/caracteres coerente; documento vazio = 0 palavras. Status salvando/salvo/erro.
- Exportar TXT e HTML sanitizado/autocontido com nomes seguros; imprimir via CSS print, sem toolbar/sidebar. PDF por opção "Salvar como PDF" do diálogo de impressão quando disponível.
- Tiptap JSON é conteúdo canônico; HTML é derivado. Undo/redo durante sessão; histórico persistente é futuro.
- Imagens, tabelas, fontes avançadas, paginação real, DOCX, cabeçalho/rodapé e colaboração ficam para versões posteriores.
- Navegação interna aguarda flush de alterações; em falha de gravação mantenha conteúdo em memória, sinalize erro e ofereça tentar novamente/exportar.

## Preferências
- Tema claro, escuro, sistema; persistir preferências.
- Interface inicial PT-BR, preparada para tradução via catálogo; incluir EN apenas se a tradução completa desta versão puder ser validada. Não misturar textos acidentalmente.
- Configurações de backup: exportar e importar backup integral local.
- Mostrar claramente que os documentos ficam no dispositivo/perfil do navegador. Limpeza dos dados pode removê-los.

## Fora do escopo v0.1.0
Planilhas/apresentações funcionais, DOCX/XLSX/PPTX, edição PDF, app desktop, sincronização, conta, compartilhamento, colaboração, IA, plugins, pagamento, histórico de versões e permissões multiusuário.
