# 03 — Arquitetura e decisões

## Stack selecionada
- React + TypeScript strict + Vite (versões estáveis compatíveis; fixar no lockfile).
- Tailwind CSS + componentes próprios inspirados na abordagem shadcn/ui/Radix; Lucide; CSS Design Tokens; Motion opcional, não obrigatório.
- React Router com rota estática compatível com hospedagem em subpath; preferir HashRouter para GitHub Pages na v0.1, ou documentar fallback SPA no host.
- Dexie + IndexedDB; Zod para validar envelopes externos. Zustand apenas para estados globais da interface quando necessário.
- Tiptap + ProseMirror (núcleo e extensões gratuitas; validar licença e API). DOMPurify para HTML derivado não confiável.
- Vite PWA / Workbox, modo update com feedback, cache dos chunks e assets locais essenciais.
- pnpm, Vitest, Testing Library, Playwright, ESLint, checks de TypeScript. Turborepo somente se a divisão real de packages justificar.
- Nenhum backend nesta fase. Rust/Tauri, Univer, SheetJS, Konva, PDF.js, Spring Boot e PostgreSQL são futuro. Não instalar antecipadamente.
- Sem React Compiler ou WebAssembly obrigatórios nesta release; habilitar apenas depois de medir gargalos e compatibilidade.

## Estrutura inicial sugerida
    veloa-office/
      apps/
        web/
          src/
            app/          # shell, rotas, provider
            features/
              home/
              files/
              docs/
              settings/
            core/         # contratos, operações, editor registry
            storage/      # Dexie, migrations, repository
            ui/           # tokens, componentes comuns
            i18n/
            workers/      # apenas se necessário
          public/
          tests/
      docs/
      .github/workflows/
      pnpm-workspace.yaml
      package.json
      README.md
      CHANGELOG.md

Use fronteiras de módulos, não packages vazios. Extrair core/ui/storage para packages independentes quando houver pelo menos dois consumidores concretos. Permitir que um editor futuro seja registrado via meta de tipo, fábrica de documento e lazy import.

## Contrato de dados v1 (proposta normativa)
Usar UUID v4 via crypto.randomUUID ou implementação compatível, timestamps ISO UTC, validação explícita.
- nodes: id, kind ('folder' | 'doc'), name, parentId (null = raiz), createdAt, updatedAt, lastOpenedAt (null permitido), favorite, trashedAt (null permitido), revision (inteiro >= 1).
- contents: nodeId (chave e relação 1:1, existe apenas para docs), editorType ('docs'), schemaVersion (1), revision (inteiro >=1), data (objeto JSON Tiptap), updatedAt.
- settings: chaves conhecidas; theme ('light'|'dark'|'system'), locale (pt-BR ou en quando suportado).
- meta: versão de schema/backup, migrações não destrutivas.
- Índices úteis: parentId, kind, updatedAt, lastOpenedAt, trashedAt, favorite (IndexedDB não indexa boolean/null de forma útil; se precisar, derivar chave indexável ou filtrar em memória), combinação onde realmente usada.
- Não armazenar conteúdo editável em localStorage; não confundir cache PWA com dados.
- Não incluir relações a pastas ausentes. Implementar verificação contra ciclos.

## Serviços e contratos de responsabilidade (nomes orientativos)
- FileRepository: list/get/create/rename/duplicate/move/softDelete/restore/permanentDelete/setFavorite.
- ContentRepository: get/save(id, expectedRevision, data); write atômico da nova revisão e metadados. Se expectedRevision divergir, sinalizar conflito; não sobrescrever silenciosamente.
- FileService: invariantes, origem de dados, operações transacionais.
- EditorRegistry: mapeia tipo de documento para editor lazy-loaded e serialização. Apenas Docs registrado.
- BackupService: exportar envelope v1, validar, restaurar integralmente em transação.
- SettingsService: leitura/escrita/validação.
- AutosaveController: debounce ~500ms, somente quando dirty, fila serial, flush em navegação interna, tratar eventos de visibilidade como tentativa de gravação (não garantia no encerramento abrupto).
- UI usa hooks finos e consultas reativas Dexie. Estado transiente do editor permanece no editor, não no store global.

## Política de conflitos
Revisões otimistas para conteúdo: detecte alterações concorrentes entre abas. Ao detectar, mantenha o conteúdo local e mostre conflito com opções claras de recarregar versão salva ou criar cópia com alterações locais; nenhuma sobrescrita silenciosa. Tudo que for confirmado como salvo deve existir no IndexedDB. Se ocorrer encerramento abrupto durante a janela de debounce, alterações ainda não confirmadas podem ser perdidas; documente e minimize risco.

## Rotas sugeridas
/#/home, /#/files, /#/files/:folderId, /#/recent, /#/favorites, /#/trash, /#/docs/:id, /#/settings
Validar IDs, tratar rota inválida e documentos excluídos. Usar base relativa ou configurável para GitHub Pages. Não depender de rota server-side.
