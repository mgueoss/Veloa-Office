# Rotina para reduzir consumo de cota
Modelo recomendado: médio; alto apenas para bug isolado que resista a investigação. O modelo pode não enxergar cota; Miguel controla o indicador. Interromper manualmente em aproximadamente 20–30 pontos percentuais consumidos por bloco (meta, não garantia). Não iniciar trabalho adicional por conta própria.
1. Confirmar branch, HEAD e git status. Ler AGENTS, guia e especificação aplicável; não reler histórico inteiro a cada retomada.
2. Fazer inspeção direcionada, plano breve com arquivos/testes necessários.
3. Implementar uma entrega pequena, executar testes relacionados. Corrigir causa raiz; se duas tentativas sem progresso, registrar blocker e parar. Não mascarar falhas.
4. Antes de concluir bloco, executar regressões proporcionais (lint/typecheck, testes afetados, build pertinente; Rust se alterado). CI completa e empacotamento no checkpoint autorizado; não repetir build Windows a cada ajuste. Se não houver como testar Windows, declarar pendência.
5. Gerar checkpoint curto: SHA inicial/final, alterações, Wxx com evidências, testes/comandos/resultados, bloqueios, próximo passo exato. Não registrar segredos. Atualizar PR existente somente com autorização de commit/push específica; preservar AGENTS, identidade, refs e histórico. Não merge, force-push, tag ou release.
6. Encerrar ao completar A ou atingir bloqueio, ainda que haja outros itens no kit. Na retomada, ler checkpoint e diff desde SHA registrado, evitando repetir análise.
