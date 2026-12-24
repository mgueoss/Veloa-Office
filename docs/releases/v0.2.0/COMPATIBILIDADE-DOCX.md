# DOCX · subconjunto do Writer

Use **Abrir DOCX** ou Ctrl+O. O relatório mostra adaptações antes de criar uma cópia. Cancelar não grava nada. O nome da cópia leva um sufixo para evitar confusão com o original. Na exportação, escolha outro destino se quiser preservar um DOCX existente.

- O leitor e o gravador tratam parágrafos, Heading1 a Heading3, Unicode, quebras de linha, quebra antes do parágrafo, negrito, itálico, sublinhado, tachado e alinhamento. Tabelas retangulares simples com primeira linha de cabeçalho e larguras de grade são editáveis. Células mescladas são recusadas.
- Uma seção A4 ou Carta, orientação, margens arredondadas a milímetros inteiros de 15 a 50, cabeçalho e rodapé curtos. O par de campos simples PAGE e NUMPAGES do Writer retorna como numeração automática. Campos complexos, estilos herdados, fontes, múltiplas seções e cabeçalhos externos podem ser simplificados ou recusados. A prévia usa larguras proporcionais e avisa quando a coluna superior fica estreita demais.
- PNG e JPEG em parágrafo próprio preservam bytes, largura e descrição. Objetos e controle de alterações não são aceitos. A paginação em outros editores pode mudar. Use PDF para saída fixa.

## R4 C1

- Listas do corpo com numPr explícito, numId e ilvl de 0 a 8, formato decimal ou marcador, start e startOverride. O leitor resolve o arquivo de numeração pela relação da parte principal. Um título ou parágrafo interrompe o bloco visual. A retomada usa o próximo valor do mesmo numId. A exportação gera IDs próprios e inícios explícitos. Depois de editar um bloco anterior, o início de outro bloco permanece fixo. Não há renumeração dinâmica entre blocos separados.
- Um parágrafo por item, com sublistas. Itens com vários parágrafos são recusados na exportação. Numeração herdada de estilos, níveis órfãos e listas em tabelas podem virar texto com aviso. Marcadores são normalizados. A quebra testada é pageBreakBefore. Quebra de página dentro de um trecho continua convertida em quebra de linha com aviso.
- HTTP, HTTPS com domínio ASCII e mailto simples, pela política R3. O editor não navega ao clicar. Destino ausente ou inseguro deixa o texto inerte com aviso. Imagens externas são recusadas. A contagem de texto inclui destinos de links expandidos.
- Reproduza com pnpm test e python3 scripts/check-c1.py. scripts/fixture-c1.py gera tests/c1.docx com python-docx, sem depender do exportador do Writer.

## Limites

O worker usa ZIP clássico em memória, sem escrita no disco, CRC32 e DecompressionStream. Limites de 25 MiB compactados, 100 MiB expandidos, 2 mil entradas, 300 mil elementos XML, profundidade 64, 4 milhões de unidades UTF-16 de texto e 30 segundos. Diretórios explícitos, comentários e descritores ZIP clássicos são aceitos. ZIP64 e criptografia são recusados. A única relação externa admitida é o hyperlink explícito da parte principal. Alguns DOCX legítimos não abrem. O parser saxes 6.0.0 (ISC) exige XML bem formado e namespaces. O leitor bloqueia DTD e instruções de processamento. Não há processamento de macros nem carregamento de recursos externos. Os testes de entradas malformadas são amostrais.

## Evidências

[Fixture independente](../../../tests/externo.docx) criada com python-docx 1.2.0 e [tabela exportada](tabela.docx) lida pelo mesmo pacote. Execute pnpm test e python3 scripts/check-writer.py antes do Playwright. Os testes em tests/docx.test.ts cobrem XML, ZIP e equivalência parcial. tests/import.spec.ts verifica edição offline, cancelamento e persistência.

## R4 C2

- PNG e JPEG incorporados em wp:inline dentro do parágrafo mantêm a posição entre os trechos, descrição e bytes. O Writer usa pixels inteiros a 96 dpi e deriva a altura da imagem original. A importação avisa sobre distorção corrigida. Um parágrafo simples com uma única imagem sem marcas pode voltar como bloco legado. Links de mídia, âncoras flutuantes e formatos vetoriais não são suportados.
- Runs diretos e estilos explícitos simples de parágrafo e caractere. Cadeia basedOn limitada a 12 estilos, com aviso de ciclo. Normal e Heading1–3 usam os padrões do editor. Temas, estilos condicionais e herança completa do Word ficam fora do subconjunto. Fontes ausentes são substituídas por Roboto com aviso. O exportador grava Roboto ou Liberation Serif por nome, sem incorporar TTF no DOCX.
- Tamanhos inteiros de 6 a 96 pt, RGB, negrito, itálico, sublinhado e tachado. Os destaques amarelo, verde, azul e rosa correspondem a yellow, green, cyan e magenta no Word. A tonalidade visual pode variar. Alinhamento, recuo esquerdo de 0 a 120 pt, antes/depois de 0 a 72 pt e entrelinha auto de 100 a 300%. Valores fracionários podem ser arredondados. Entrelinhas exact e atLeast geram aviso.
- Reproduza com python3 scripts/fixture-c2.py (Pillow e python-docx), pnpm build, pnpm exec playwright test tests/import.spec.ts -g C2 e python3 scripts/check-c2.py. O verificador lê o arquivo produzido pelo navegador e confere os hashes vinculados a cada desenho, propriedades e texto após edição independente.
