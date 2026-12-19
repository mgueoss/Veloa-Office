# Histórico de alterações

## 0.1.0 · Foundation

Primeira implementação para revisão da VeloaLabs.

- Home responsiva, temas claro, escuro e do sistema, navegação por teclado e estados vazios.
- Arquivos locais com pastas hierárquicas, busca por nome, filtros, ordenação, recentes, favoritos e lixeira.
- Docs com superfície contínua, estilos de parágrafo e títulos, listas, alinhamento, atalhos, histórico da sessão e contadores.
- Salvamento automático transacional, detecção de conflitos e recuperação por cópia ou exportação.
- Exportação TXT e HTML, impressão, backup integral JSON v1 e restauração validada.
- Cache offline de produção e atualização sob comando do usuário.
- Testes unitários e de navegador, CI configurada e evidências locais.

Durante a verificação, corrigimos o foco ao fechar diálogos, desativamos a compilação dinâmica do Zod para manter a política de segurança e ajustamos a dependência de glob do Workbox. O módulo do editor e os dados agora carregam em paralelo.
