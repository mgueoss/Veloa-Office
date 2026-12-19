# ORDEM DE DESENVOLVIMENTO — Veloa Office v0.1.0 Foundation

Você é o desenvolvedor executor responsável pela primeira versão da suíte de produtividade original Veloa Office, da VeloaLabs. Miguel é o proprietário e diretor do produto.

Leia integralmente o DevKit anexado, começando pelo AGENTS.md e todos os documentos em docs/. Use o fixture de backup somente como exemplo; não popular o workspace inicial com dados fictícios. O DevKit contém a especificação, não uma implementação.

## Missão
Implemente, de ponta a ponta, uma primeira versão funcional, moderna, bonita, intuitiva, rápida e local-first. Não entregue apenas um protótipo, uma landing page, um mockup ou um setup vazio. A pessoa deve conseguir abrir a aplicação, criar e editar documentos reais, organizar arquivos, confirmar que estão salvos, fechar e reabrir o navegador, continuar de onde parou e trabalhar offline após o primeiro carregamento.

## Prioridades
1. Integridade de arquivos e gravação confiável.
2. Experiência visual original, profissional, responsiva e consistente.
3. Fluidez e baixo custo de renderização; medir, não presumir.
4. Modularidade suficiente para adicionar Sheets e Slides depois, sem excesso de arquitetura.
5. Testes, documentação e build reproduzível.

## Stack
React + TypeScript strict + Vite, pnpm, Tailwind CSS, tokens CSS, base de componentes Radix/shadcn quando útil, Lucide, fonte Inter local ou fallback, Dexie/IndexedDB, Tiptap/ProseMirror gratuito, Zod, DOMPurify, Vite PWA/Workbox, Vitest e Playwright. Motion e Zustand somente onde agreguem valor. Escolha versões estáveis compatíveis com o ambiente, consulte documentação e licenças, gere lockfile. Não instale motores futuros, backend, Tauri ou pacotes pagos.

## Escopo obrigatório
- Veloa Home original, navegação, pesquisa, ações, arquivos/pastas/favoritos/recentes/lixeira, estados vazios e erros.
- Docs real: título, texto e formatação de acordo com a especificação, toolbar confortável, contador, undo/redo, autosave confirmado, revisão de conteúdo, exportação TXT/HTML, impressão e opção PDF do navegador.
- Persistência local com transações, pastas, operações válidas e recuperação. Trate conflitos sem sobrescrita silenciosa.
- Tema claro/escuro/sistema, interface PT-BR preparada para tradução.
- Exportação e restauração segura de backup local, com validações e confirmação.
- PWA offline verificável no build de produção, incluindo o fluxo real de criação e edição.
- Layout desktop e celular, controles funcionais e acessíveis. Sem copiar de forma indistinguível as interfaces do Office, Google Docs ou outros produtos.
- Planilha, apresentação, PDF independente e nuvem não serão implementados nesta versão; não criar mocks funcionais falsos.

## Método de execução
1. Inspecione o ambiente, arquivos e git. Se repo preexistente, preserve código/instruções; trabalhe em branch separada quando possível. Não faça push/publicação.
2. Defina um plano breve de tarefas e implemente em fases, mas continue até completar a versão, salvo bloqueio real.
3. Use a especificação e testes como fonte de verdade. Faça ajustes técnicos justificáveis sem expandir arbitrariamente o escopo.
4. Execute comandos reais: instalação, lint, typecheck, unit/integration, build, E2E e teste de PWA offline em produção. Se ferramentas/dependências falharem, informe o bloqueio concreto; não finja resultados.
5. Faça revisão visual em diferentes tamanhos de tela e temas; corrija overflow, contraste, cliques, estados de erro e acessibilidade. Meça performance nos cenários especificados.
6. Finalize com fonte completa, instruções de execução, changelog, evidências (screenshots reais, resultados de testes e medições) e limitações. Entregue o projeto em ZIP quando apropriado. Não faça upload remoto ou publique sem autorização.

## Entrega esperada
Aplicação Veloa Office v0.1.0 Foundation, utilizável e verificável, com documentação de instalação e testes. Relatório comparando cada critério A01–A20 com PASS/FAIL/NÃO TESTADO e evidência breve. Explicite decisões de stack, licença, eventuais desvios e riscos restantes. Considere a primeira versão aprovada apenas após os testes e revisão de Miguel. Não anuncie recursos futuros como presentes.

COMECE AGORA. Não pare na fase de planejamento e não espere confirmações para escolhas técnicas reversíveis que já foram autorizadas no DevKit. Se encontrar um bloqueio que impossibilite a execução segura, explique exatamente o que precisa ser resolvido.
