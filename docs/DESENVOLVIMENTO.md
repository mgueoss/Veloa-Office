# Desenvolvimento contínuo da VeloaLabs

## Repositório e histórico

O destino privado é `mgueoss/veloa-office`. A tag `v0.1.0` preserva o código, a documentação e as evidências da entrega Foundation original. Os três ZIPs dessa entrega também permanecem no workspace. O DevKit original está em [docs/devkits/v0.1.0](devkits/v0.1.0/README.md). Mantenha novos DevKits em diretórios próprios e registre as decisões permanentes no AGENTS.md da raiz.

Trabalhe em uma branch por mudança, abra PR para `main` e confira os dois jobs de CI. Mantenha a branch principal protegida quando os controles do plano GitHub estiverem disponíveis. O workflow envia os instaladores à aba Artifacts da execução, com retenção de 30 dias. Permissões para ler o repositório privado são necessárias para baixá-los.

## Codex Cloud

1. Em Settings → Plugins, confira se a integração GitHub tem acesso ao repositório privado.
2. Em Settings → Codex Cloud → Environments, crie um ambiente privado VeloaLabs, selecione `mgueoss/veloa-office` e Node.js 24. Defina o comando de setup abaixo na raiz do checkout.
3. Permita que o setup acesse o registro npm. Caso o executor não traga Chromium, autorize também os hosts de download do Playwright. O script usa o Chromium do sistema se disponível e instala o navegador do Playwright no perfil caso contrário. Em uma imagem Linux sem bibliotecas do navegador, o mantenedor pode provisioná-las na configuração da imagem ou executar `pnpm exec playwright install --with-deps chromium` com as permissões do ambiente.
4. Aplique ao chat de setup e depois salve para chats futuros. Em uma tarefa nova, confira a branch e rode `pnpm test`. Nenhum segredo é necessário para os testes web.

```bash
bash scripts/setup-codex.sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
```

O script usa pnpm fixado no package.json, com instalação via npx quando a versão correspondente não estiver disponível. O runtime Windows é baixado na etapa de empacotamento, usando o executor Windows do GitHub Actions.

## Windows x64

O Electron abre o build Vite existente em `http://127.0.0.1:43927/`, com servidor restrito à interface loopback. Se a porta estiver ocupada, o aplicativo informa o conflito e encerra para preservar a origem usada pelo IndexedDB. O renderer usa sandbox e isolamento de contexto com Node desativado. O desktop tem seu próprio perfil IndexedDB. Para transferir documentos de ou para o navegador, use a exportação e a restauração de backup já existentes. A edição não depende de conectividade.

No Windows x64 com Node.js 24 e pnpm 11.25.0, execute

```powershell
pnpm install --frozen-lockfile
pnpm build:windows
```

A pasta `release/` recebe o executável portátil e o instalador NSIS. A versão vem do package.json. Os binários são de teste e saem sem assinatura Authenticode. O Windows pode exibir um aviso de editor desconhecido. O instalador é por usuário e conserva os dados se for desinstalado. O modo portátil dispensa instalação e usa o perfil local do aplicativo.

A CI valida a instalação silenciosa, a arquitetura PE x64, a abertura da aplicação, o cache offline e a persistência após reinício do executável instalado. Os arquivos publicados como artefatos da execução incluem SHA256SUMS.txt. A assinatura e a distribuição externa dependem de uma decisão futura do proprietário. A auditoria das ferramentas de build pode sinalizar `glob` na cadeia transitiva do instalador Squirrel, que não é alvo deste workflow. Os alvos usados aqui são NSIS e portátil.

Os requisitos de produto continuam definidos pelo DevKit. Para registrar mudanças de produto futuras, atualize o changelog e guarde as evidências da versão correspondente.
