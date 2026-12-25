# Matriz R5
Histórico R4 22 PASS/10 BLOCKED; meta mínima 26/32 se W05/W10/W17/W18 comprovados. W29/W31 adicionais, sem metas falsamente fechadas. Os critérios originais permanecem (relatório v0.2.0).
| W | Evidência |
|---|---|
| W05 | 4 combinações A4/Carta e retrato/paisagem, 15/25/50 mm e escolar assimétrica, pdfinfo ±1pt, bbox marcadores ±2pt, sem colisão |
| W10 | tabela extensa e célula longa: contagem texto, cabeçalhos, última linha, snapshots limites, mídia estreita |
| W17 | prévia/PDF/impressão da mesma revisão: página, texto, imagens, posição, escala e numeração; renderer digital + Windows |
| W18 | imprimir de verdade e cancelar, TXT/HTML; se impressora ausente ou cancelamento não demonstrado, manter BLOCKED |
| W29 | pares comparáveis + série nativa Windows incluindo subprocessos, limites e resultados |
| W31 | exe/NSIS/hash, runner e VM limpa independente conforme critério |
Regressões: W01–W04, W06–W09, W11–W16, W19–W23, W27, W30, W32; W24 auditoria transversal ainda aberta, W25/26 produtividade e W28 matriz DPI R6. Não confundir PASS histórico com novo teste. Usar arquivos de teste sintéticos, artefatos de render e comandos reproduzíveis. Verificar 50/100/200% sem alterar dimensão impressa. Revalidar backups e round-trip DOCX com scripts existentes.
