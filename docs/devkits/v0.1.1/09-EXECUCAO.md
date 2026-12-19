# Execução econômica e pontos de controle
O objetivo é aproveitar o trabalho existente, evitar repetição de tarefas e manter mudanças verificáveis. Não fazer múltiplas reescritas ou instalar stacks desnecessárias.

1. **Auditoria:** rever HEAD/AGENTS/PRs, conferir baseline e logs CI. Rodar setup + testes existentes, mapear armazenamento/rotas e riscos. Se branch Native já existir, continuar nela com autorização; se Native estiver pronta, interromper e reportar.
2. **Shell desktop:** integrar Tauri e build de assets. Provar abertura local sem HTTP e web preservada. Commit local/checkpoint.
3. **Dados:** contratos, SQLite, migrações, operações de CRUD e revisões; unitários e integração. Teste de paridade do adapter.
4. **Migração e recuperação:** migração Web/Electron v1, >16 MiB, falhas e rollback, recuperação de rascunho. Não remover legado antes desse checkpoint.
5. **Experiência:** janela, diálogos, atalhos, impressão, visual e acessibilidade. Verificar fluxos.
6. **Windows/CI:** configurar e executar jobs possíveis, empacotar variantes e documentar dependências. Se a execução fora do ambiente Cloud precisar GitHub Actions do PR, enviar candidato apenas na branch devida; não merge. 
7. **Validação:** regressões, segurança, benchmarks release e instalação. Corrigir problemas prioritários; marcar bloqueios reais sem simular.
8. **Entrega:** PR para main (se autorizado e ferramenta permitir), resumo e relatório; sem merge/tag/release automática. Entregar artefatos via Actions quando disponíveis, links, hashes. Não duplicar código em ZIP se o GitHub é fonte canônica.

## Registros esperados em docs/releases/v0.1.1/
- RELATORIO.md: ambiente/SHA, N01–N26, limitações, comandos.
- BENCHMARKS.md + resultados brutos; só números medidos.
- MIGRACAO.md: passo a passo de backup e retorno seguro.
- EVIDENCIAS.md: links de CI, imagens reais de teste sem dados pessoais, hashes e status dos binários.
- README/CHANGELOG e docs/DESENVOLVIMENTO.md atualizados.
- Se necessário, lista concisa de decisões técnicas e trabalho pendente.

Se o limite de sessão se aproximar, finalizar unidade coerente, rodar seus testes, registrar progresso/checkpoint e pendências para continuar em próxima tarefa. Não declarar atualização concluída incompleta. Não estimar consumo de créditos/cotas sem dados observados.
