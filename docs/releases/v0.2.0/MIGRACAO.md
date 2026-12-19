# Writer · dados e retorno

Antes de experimentar, exporte um backup JSON na v0.1.1 e guarde uma cópia do perfil fechado. Os arquivos locais e backups não são criptografados. Valide primeiro com um perfil descartável.

## Desktop

Ao encontrar SQLite v1, o Writer usa VACUUM INTO para criar uma cópia consistente office.pre-writer-UUID.sqlite ao lado de office.sqlite em `%APPDATA%/com.veloalabs.office.native`. Reserve espaço para outra base completa. O Writer valida os documentos e rascunhos em uma transação imediata, adiciona verificações de versão e grava user_version 2. Se a migração falhar, a versão anterior permanece e a cópia é mantida. Novas tentativas geram novas cópias. A v0.1.1 recusa user_version 2.

Para voltar, feche todas as janelas, preserve o diretório inteiro da v2 em outro local, incluindo WAL e SHM, e use uma pasta de dados vazia. Copie o arquivo pré-migração escolhido para essa pasta como office.sqlite e abra a v0.1.1. Outra opção é restaurar o JSON original em um perfil novo da v0.1.1. Alterações feitas depois da migração ficam apenas na v2. Exporte essas alterações separadamente antes do retorno.

## Web e formato

Dexie v2 adiciona o índice schemaVersion e valida os registros de conteúdo na transação de atualização. Guarde o JSON v1 para abrir na Web antiga em um perfil separado. Não abra o mesmo perfil alternadamente nas duas versões.

O backup v2 preserva os corpos v1 até a primeira edição. Documentos novos e editados recebem schemaVersion 2. O atributo opcional data.attrs.page preserva as configurações junto com o conteúdo, inclusive na fila de rascunhos do desktop. Na ausência dele, usa-se A4 retrato com margens de 25 mm e numeração. A restauração aceita backups v1 e v2 e substitui a base inteira. Limite de 64 MiB em JSON UTF-8. O formato atual ainda não inclui anexos. Para abrir um DOCX como cópia, use Ctrl+O.

Os testes writer_upgrade_copy_and_rollback, table_contract_survives_backup e tests/unit.test.ts cobrem a atualização e a reabertura. A revisão de falhas e restauração com imagens fica para a próxima etapa.
