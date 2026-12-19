# Migração por backup v1 e retorno seguro

## Antes de começar

Use um perfil de teste para avaliar esta candidata. Não remova o Electron nem limpe dados do navegador. O JSON inclui textos, títulos, datas, preferências e lixeira em claro. Proteja as cópias e não as anexe a issues. Espere o estado “Salvo neste dispositivo” e feche outros editores.

1. **Web.** Abra a Foundation no navegador, perfil, protocolo, endereço e porta em que os documentos foram criados. Em Preferências, use **Exportar backup**.
2. **Electron.** Abra a versão antiga no mesmo usuário do sistema. A origem interna é `http://127.0.0.1:43927/`. Exporte pelo próprio aplicativo. Um navegador aberto nessa URL tem outro perfil. Se a porta estiver ocupada, encerre o conflito antes de tentar novamente. O [commit legado](https://github.com/mgueoss/Veloa-Office/tree/2b4f2ab582ae252b796472bc828fe771ffd8b605) contém o empacotador Electron. A tag v0.1.0 é anterior a ele.
3. Guarde arquivos distintos, confira datas e tamanhos e faça uma segunda cópia protegida. Sem o JSON, reabra a origem correta. Não manipule LevelDB ou copie perfis entre aplicativos.
4. **Native.** Abra “Importar meus arquivos da versão anterior” ou Preferências → Importar backup. Também é possível soltar um JSON em Preferências. Confira a data e quantidades. A origem declarada é informativa porque o formato v1 não registra o aplicativo de origem.
5. A operação **Substituir tudo** apaga a base de destino e importa a escolhida. Não há mesclagem. Exporte antes se houver documentos no destino. Se precisar combinar origens, preserve cada cópia separada e evite substituições sucessivas sem exportação.
6. Aguarde a confirmação. Confira algumas pastas, a lixeira, formatação e tema, feche, reabra e exporte novamente antes de decidir sobre a versão antiga.

## Segurança e reversão

O Native usa `%APPDATA%\com.veloalabs.office.native\office.sqlite`, separado do Electron. A cópia automática `antes-<UUID>.veloa-backup.json` fica na mesma pasta. O app valida os dados em Rust e em um worker com ProseMirror. A transação imediata recusa rascunhos pendentes e grava uma cópia lógica em arquivo temporário sincronizado antes da troca. A comparação inclui todos os registros, revisões e preferências, em ordem de ID, sem a data do envelope. Há conferência SHA-256 antes do commit e após reabrir o banco.

- Se falhar antes do commit, a transação desfaz a substituição. Corrija espaço ou permissões e preserve o diretório inteiro. Não retire só o arquivo SQLite enquanto a aplicação estiver usando WAL e SHM.
- Em erro após o commit, preserve o diretório com o app fechado, inclusive a cópia anterior. Para voltar, importe a cópia anterior pela mesma tela e confira novamente. Se o banco estiver inacessível, não o apague. Recupere o JSON em perfil separado.
- Para retornar ao Electron ou à Web, abra o perfil original preservado. Alterações posteriores no Native não são sincronizadas. A Foundation recusa arquivos acima de 16 MiB. Preserve o JSON Native e exporte documentos individuais se necessário.
- O backup integral aceita até 64 MiB, 20 mil itens, 64 ancestrais por item, 100 mil nós e profundidade 48 por documento. Acima dos limites, use TXT/HTML por documento e preserve o banco original. TXT/HTML não substituem o backup integral.
- Ao voltar de uma interrupção, reabra o documento. Compare data e revisão antes de recuperar ou descartar o rascunho. Gravações usam WAL e synchronous FULL. Os alvos de 250 ms para rascunho e 500 ms de inatividade para revisão somam latência de fila, IPC e disco. Alterações ainda em memória podem ser perdidas. O backup v1 contém revisões confirmadas, sem rascunhos.
