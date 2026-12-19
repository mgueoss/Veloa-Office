# VeloaLabs — DevKit v0.1.1 Native, revisão 2
Data: 19/12/2026. Produto: Veloa Office. Documento de planejamento, não release concluída.

**Comece por PROMPT-MESTRE.md**, depois leia todos os arquivos deste pacote.
Esta revisão substitui a especificação Native r1 para a próxima implementação, preservando as decisões úteis e adaptando-as ao repositório real. Não altera o código-fonte.
- Repositório público oficial: https://github.com/mgueoss/Veloa-Office
- Base observada: main, produto 0.1.0; referência de consulta 2b4f2ab582ae252b796472bc828fe771ffd8b605.
- Branch proposta: feature/native-0.1.1. Se já houver trabalho Native não incorporado, audite-o e continue em vez de duplicar.
- Destino dos arquivos dentro do projeto: docs/devkits/v0.1.1/; mantenha v0.1.0 e outros históricos.
- AGENTS-ATUALIZACAO.md é um adendo para integrar ao AGENTS.md raiz, não uma substituição cega.
- A distribuição principal será Windows x64. Web permanece alvo secundário.
- O dono aprova merge, releases públicas e mudanças de licença; o repositório continua público.

## Ordem de leitura
1. 00-BASELINE.md: diferença entre código real e plano.
2. 01-ESCOPO-E-ROADMAP.md: requisitos e limites.
3. 02-ARQUITETURA.md: desenho do software e migração.
4. 03-DADOS-MIGRACAO.md: contratos, recuperação, backups.
5. 04-INTERFACE.md: UX e identidade.
6. 05-SEGURANCA.md: limites e repositório público.
7. 06-BUILD-CI.md: Windows, Codex e CI.
8. 07-BENCHMARKS.md: regressão, medições e metas.
9. 08-ACEITE.md: matriz de aprovação.
10. 09-EXECUCAO.md: etapas e pontos de controle.
11. AGENTS-ATUALIZACAO.md e PROMPT-MESTRE.md: instruções ao executor.

Não há binários neste DevKit. Não confunda planejamento, código, build e teste em Windows.
