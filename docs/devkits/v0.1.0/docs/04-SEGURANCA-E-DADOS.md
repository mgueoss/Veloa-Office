# 04 — Segurança, dados e offline

## Local-first
Nada de conta ou upload implícito. O primeiro carregamento exige rede; após cache confirmado, a versão instalada/carregada deve abrir Home e Docs offline, inclusive em refresh. Solicite armazenamento persistente quando a API estiver disponível e explique que o navegador pode negar.

Use Service Worker exclusivamente para recursos estáticos da aplicação, com cache versionado e estratégia de atualização que não recarrega inesperadamente um documento em edição. Precache dos módulos essenciais de Docs, mesmo que carregados sob demanda. Não confundir cache com persistência do IndexedDB. Cache PWA deve funcionar sob HTTPS/localhost. Não anunciar offline antes de confirmar readiness (controller/cache). Sem CDN, fontes remotas ou APIs externas para recursos essenciais.

## Escrita e recuperação
- Alterações de conteúdo: debounce ~500ms, fila de escrita serializada e indicador real de sucesso/erro. Atualize timestamps apenas quando apropriado.
- Flush ao trocar de documento dentro do app. Capturar visibilidade/background como melhor esforço, sem prometer gravação em kill abrupto do navegador.
- Em erro de quota, persistência indisponível ou corrupção: avisar, manter edição recuperável em memória enquanto aberta, exportar e tentar novamente. Não apagar dados como "correção".
- Migrations incrementais com testes; nunca usar db.delete() para upgrade do usuário.
- Soft delete preserva conteúdo e hierarquia. Exclusão permanente exige confirmação e transação.

## Backup JSON
Envelope:
    {
      "format": "veloa-office-backup",
      "version": 1,
      "createdAt": "2026-12-19T00:00:00.000Z",
      "data": {"nodes": [], "contents": [], "settings": {"theme": "system", "locale": "pt-BR"}}
    }

Exportar todos os nós, documentos e preferências suportadas (inclusive lixeira), sem dados estranhos. Nome com data, extensão .veloa-backup.json.
Importar em ação explícita, validar com Zod e validações relacionais: formato, versão, UUID/timestamps, tipos/extensão de conteúdo permitida, campos e limites razoáveis, IDs únicos, nós pais existentes, pais folder, sem ciclos, relação 1:1 doc/conteúdo, sem orphan. Valide o JSON Tiptap contra o schema oficial configurado; rejeite estrutura incompatível e atributos/links perigosos.
Importação v0.1 substitui o workspace integral em transação única somente após confirmar claramente e permitir exportar o backup atual. Não adivinhar política de mesclagem. Em erro, manter dados anteriores intactos. Testar importação de arquivo inválido e restauração integral.
Definir limites documentados de tamanho/número de registros e profundidade antes de processar entradas maliciosamente grandes; não bloquear a UI com parse excessivo. Exibir confirmação com contagem de itens e data. Não prometer criptografia do backup.

## Superfícies de ataque
- Não renderizar HTML arbitrário; sanitizar exportação HTML e qualquer conteúdo importado antes de renderizar. Bloquear scripts, iframes e URLs javascript: ou data: não autorizadas.
- Sanitizar nomes para downloads e escapar conteúdo na exportação. Abrir links externos com proteção adequada; se links não estiverem no escopo, não habilitar extensão.
- Não inserir dados em logs remotos. Não incluir segredo em Vite env.
- Não registrar serviço worker de terceiros.
- Auditar dependências e licenças, registrar vulnerabilidades conhecidas e riscos residuais.
- CSP quando compatível com Vite/PWA e editor, testada em produção; não comprometer funcionalidades sem documentar.
