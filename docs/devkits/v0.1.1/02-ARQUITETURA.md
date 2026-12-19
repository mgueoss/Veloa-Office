# Arquitetura
Preserve React/TS strict/Vite/Tailwind/Tiptap-ProseMirror/React Router, tokens e design. Não copie visual proprietário pixel a pixel. Estenda módulos atuais e teste contratos antes de reorganizar diretórios.

```
src/                        UI, editor, serviços existentes
  [storage]/                contrato e adapters Web/Desktop
src-tauri/                  Tauri, Rust, IPC, SQLite, migrações
  capabilities/             permissões mínimas
docs/devkits/v0.1.1/         este kit
docs/releases/v0.1.1/         aceite, benchmarks, decisões e evidências
scripts/                    setup reproduzível, utilitários de teste
.github/workflows/          ampliar CI web e adicionar/ajustar Windows Native
```
Os nomes internos acima são orientativos; respeite o layout real e não crie duplicações gratuitas.

## Contrato funcional
StorageAdapter oferece inicialização/estado, listagem paginada, busca, operação por nó, conteúdo e revisão, alterações compostas, preferências, backup/restore, flush e recuperação. Promessas tipadas e erros discriminados (validation, conflict, quota/disk, unavailable, permission). Um único adapter ativo por ambiente. App desktop bloqueia edição e orienta recuperação se backend falhar; nunca muda silenciosamente para Dexie.

IPC estreita, comandos vinculados ao domínio (não SQL bruto, caminhos arbitrários nem filesystem genérico). Ex: list_nodes, create_node, rename_node, move_node, load_document, save_revision, flush_document, trash/restore, get/set_preferences e operações específicas de backup pelo diálogo. Ajuste ao modelo atual; defina DTOs e validações. Batch operações e não envie cada tecla ao Rust. Salvar snapshot canônico JSON Tiptap com versão/revisão após debounce + flush explícito.

Rust: rusqlite + Serde, transações, migrações versionadas, índices baseados nos fluxos reais; operações bloqueantes em worker/fila de escrita, não thread UI. SQLite em app_data_dir; registros de erro sem conteúdo pessoal. Tokio apenas se necessário. Fixar toolchain e Cargo.lock, versões Tauri/plugin compatíveis. Não adicionar motor de edição nativo paralelo.

## Runtime
Desktop usa assets integrados via mecanismo de produção Tauri; sem localhost/porta 43927, service worker e lógica de atualização PWA desabilitados em desktop. Web conserva PWA/IndexedDB e seus testes. Evite CDN e telemetria. Uma instância do aplicativo desktop ou concorrência realmente testada; preserve identidade e perfil legado até migração confirmada. WebView2 é componente de renderização, não navegador externo aberto.

A identificação do ambiente deve usar o mecanismo suportado pela versão fixada de Tauri, nunca heurísticas frágeis de user-agent. Validar execução de build release e caminhos offline.
