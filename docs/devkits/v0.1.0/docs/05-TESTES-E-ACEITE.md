# 05 — Testes e critérios de aceite

## Portões obrigatórios
| ID | Cenário | Aprovação |
|---|---|---|
| A01 | Primeira abertura | Home limpa, sem conta, sem erros não tratados |
| A02 | Criar doc | Abre editor real, título e texto editáveis |
| A03 | Formatação | Negrito/itálico/sublinhado, títulos, listas, alinhamento, undo/redo realmente alteram documento |
| A04 | Autosave | Após edição e confirmação de salvo, reload mantém conteúdo e título |
| A05 | Troca rápida de doc | Alterações não vazam de um arquivo para outro; flush ao navegar |
| A06 | Concorrência | Duas abas geram conflito detectável, sem sobrescrever silenciosamente |
| A07 | Pastas | Criar, mover e navegar; ciclo e destino inválido rejeitados |
| A08 | Gerenciamento | Renomear, duplicar doc com novo ID, favoritar, buscar, ordenar |
| A09 | Lixeira | Excluir, restaurar (inclusive pai ausente), excluir definitivamente com confirmação; descendentes tratados |
| A10 | Exportações | TXT e HTML correspondem ao texto atual, HTML seguro; impressão sem chrome da aplicação |
| A11 | Backup | Exportar, apagar/alterar workspace, restaurar e comparar conteúdo/metadados |
| A12 | Backup inválido | JSON malformado, versão desconhecida, IDs duplicados, ciclo/órfão, conteúdo hostil rejeitados sem alterar dados |
| A13 | Offline | Build de produção: após SW pronto, bloquear rede, recarregar app, abrir/criar/editar doc e persistir após reload |
| A14 | Temas | Claro/escuro/sistema funcionam e persistem; contraste e foco identificáveis |
| A15 | Mobile | 360/390px: criar, editar, salvar; sem overflow horizontal global |
| A16 | Teclado | Criar, navegar, editar, abrir menu/deselecionar/fechar diálogo sem mouse |
| A17 | Falha de armazenamento | Indicador de erro verdadeiro; dados em memória e alternativa de exportar/repetir |
| A18 | Build e CI | install --frozen-lockfile, lint, typecheck, testes, build e E2E executáveis; sem erro crítico |
| A19 | Rotas estáticas | Deep link/reload no deploy escolhido; caminho base de subpasta testado |
| A20 | Atualização SW | Atualização disponível sem recarregar automaticamente edição não salva; comportamento documentado |

## Estratégia
Unitários: normalização de busca, regras de hierarquia, transações/validações de backup, conflitos, autosave timers, exportação segura. Integração com fake-indexeddb se adequado e testes em browser real. Playwright em Chromium real para fluxo principal, offline, tema, mobile e teclado; testar outros browsers quando possível. Testar impressão em preview manual e, se viável, via PDF browser automation. Não simular sucesso do service worker apenas com mock.
Testar UI em 360×800 e 1440×900 no mínimo; screenshots home e docs em claro/escuro. Inspecionar clipping, contraste, conteúdo, estados vazios e foco.

## Performance — metas a validar
- Shell em cache <1s, doc pequeno <300ms; ações comuns p95 <100ms, digitação alvo p95 <16ms em hardware de referência quando mensurável.
- Shell JS inicial comprimido alvo <300 KB, sem motores de editores futuros.
- INP <=200ms, LCP <=2,5s como indicadores de referência quando ferramentas permitirem.
- Animações alvo 60 FPS, sem blocos longos durante digitação; sem garantia de 120 FPS.
- Cenários: documento de 1.000 palavras, 10.000 palavras, lista de 1.000 arquivos; registrar tempo/ambiente. Medir inicial frio e com cache separadamente.
- Se não for medido, marcar "não medido". Se meta falhar, relatar resultado e gargalo; não falsificar benchmark.

## Definition of Done
Todos os portões essenciais (A01–A20) aprovados ou desvios explicitamente identificados e aceitos pelo proprietário. Build reproduzível e documentação real. Não classificar v0.1.0 como estável/pronta se falhar persistência, segurança, backup ou edição offline. Sem erros fatais em cenário normal, sem ações enganosas, sem perda silenciosa de dados confirmados como salvos.

Comandos esperados (ajustar nomes reais e documentar):
    pnpm install --frozen-lockfile
    pnpm dev
    pnpm lint
    pnpm typecheck
    pnpm test
    pnpm build
    pnpm test:e2e
