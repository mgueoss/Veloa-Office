# Execução e entrega
A cota relatada pelo Miguel é 100% no início. Recomendação de modelo: Astra, raciocínio médio; alto só para problema isolado. Orçamento de trabalho orientativo (pontos percentuais de cota, não estimativa garantida): S0 10, C1 20, C2 15, V 10, reserva 45. Migração/CI podem variar. Codex pode não enxergar cota: Miguel acompanha; se consumir ~55 pontos no total ou se aproximar de limite definido por Miguel, parar com checkpoint. Não assumir renovação de cota. Ao fim de C1, checkpoint e confirmação para prosseguir se saldo desconhecido. Duas tentativas sem progresso no mesmo bloqueio -> registrar e parar o bloco; não expandir escopo.
Checkpoint por bloco:
- SHA inicial/final, branch, status, arquivos afetados e delta;
- critérios Wxx (PASS/BLOCKED e provas), testes reais com comando, ambiente, resultado e contagem;
- limitações, alterações no modelo e riscos de migração; próxima tarefa exata;
- se for necessário sair da sessão sem push autorizado, entregar patch/bundle verificado ou instruções de retomada em ambiente que contém os commits, sem segredos. Não afirmar commit remoto antes de verificar.
Atualizar docs/releases/v0.2.0/{RELATORIO,EVIDENCIAS,MIGRACAO,COMPATIBILIDADE-DOCX,BENCHMARKS}.md quando pertinente, CHANGELOG, README somente se comportamento mudou. Preservar evidências/histórico prévio. Relatório com matriz integral, distinguir Linux/Chromium, Windows runner/VM física e SHA verdadeiro; anexos/links reais. Não usar resultado R2 para R4. Código pronto para revisão, PR #2 se autorização, sem publicação oficial.
