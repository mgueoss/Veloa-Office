# DOCX · subconjunto do Writer

Use **Abrir DOCX** ou Ctrl+O. O relatório mostra adaptações antes de criar uma cópia. Cancelar não grava nada. O nome da cópia leva um sufixo para evitar confusão com o original. Na exportação, escolha outro destino se quiser preservar um DOCX existente.

- O leitor e o gravador tratam parágrafos, Heading1 a Heading3, Unicode, quebras de linha, quebra antes do parágrafo, negrito, itálico, sublinhado, tachado e alinhamento. Tabelas retangulares simples com primeira linha de cabeçalho e larguras de grade são editáveis. Células mescladas são recusadas.
- Uma seção A4 ou Carta, orientação, margens arredondadas a milímetros inteiros de 15 a 50, cabeçalho e rodapé curtos. O par de campos simples PAGE e NUMPAGES do Writer retorna como numeração automática. Campos complexos, estilos herdados, fontes, listas, múltiplas seções e cabeçalhos externos podem ser simplificados ou recusados. O exportador interrompe a conversão de listas. A prévia usa larguras proporcionais e avisa quando a coluna superior fica estreita demais.
- PNG e JPEG em parágrafo próprio preservam bytes, largura e descrição. Objetos, links e controle de alterações não são aceitos. A paginação em outros editores pode mudar. Use PDF para saída fixa.

## Limites

O worker usa ZIP clássico em memória, sem escrita no disco, CRC32 e DecompressionStream. Limites de 25 MiB compactados, 100 MiB expandidos, 2 mil entradas, 300 mil elementos XML, profundidade 64, 4 milhões de unidades UTF-16 de texto e 30 segundos. Diretórios explícitos, comentários e descritores ZIP clássicos são aceitos. ZIP64, criptografia e relações externas são recusados. Alguns DOCX legítimos não abrem. O parser saxes 6.0.0 (ISC) exige XML bem formado e namespaces. O leitor bloqueia DTD e instruções de processamento. Não há processamento de macros nem carregamento de recursos externos. Os testes de entradas malformadas são amostrais.

## Evidências

[Fixture independente](../../../tests/externo.docx) criada com python-docx 1.2.0 e [tabela exportada](tabela.docx) lida pelo mesmo pacote. Execute pnpm test e python3 scripts/check-writer.py antes do Playwright. Os testes em tests/docx.test.ts cobrem XML, ZIP e equivalência parcial. tests/import.spec.ts verifica edição offline, cancelamento e persistência.
