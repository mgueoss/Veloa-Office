# Writer · dados e retorno

Antes de experimentar, exporte um backup JSON na v0.1.1 e guarde uma cópia do perfil fechado. Os arquivos locais e backups não são criptografados. Valide primeiro com um perfil descartável.

## Desktop

Ao encontrar SQLite v1 ou v2, o Writer usa VACUUM INTO para criar uma cópia consistente office.pre-writer-UUID.sqlite ao lado de office.sqlite em `%APPDATA%/com.veloalabs.office.native`. Reserve espaço para outra base completa. O Writer valida os documentos e rascunhos em uma transação imediata, adiciona verificações de versão e grava user_version 3. Se a migração falhar, a versão anterior permanece e a cópia é mantida. Novas tentativas geram novas cópias. As versões anteriores recusam user_version 3.

Para voltar, feche todas as janelas, preserve o diretório inteiro da v3 em outro local, incluindo WAL e SHM, e use uma pasta de dados vazia. Copie o arquivo pré-migração escolhido para essa pasta como office.sqlite e abra a v0.1.1. Outra opção é restaurar o JSON original em um perfil novo da v0.1.1. Alterações feitas depois da migração ficam apenas na v3. Exporte essas alterações separadamente antes do retorno.

## Web e formato

Dexie v2 adiciona o índice schemaVersion e valida os registros de conteúdo na transação de atualização. Guarde o JSON v1 para abrir na Web antiga em um perfil separado. Não abra o mesmo perfil alternadamente nas duas versões.

O backup v2 preserva os corpos v1 até a primeira edição. Documentos novos e editados recebem schemaVersion 2. O atributo opcional data.attrs.page preserva as configurações junto com o conteúdo, inclusive na fila de rascunhos do desktop. Na ausência dele, usa-se A4 retrato com margens de 25 mm e numeração. A restauração aceita backups v1, v2 e v3 e substitui a base inteira. Limite de 64 MiB em JSON UTF-8. Dexie v3 acrescenta a tabela assets. SQLite v3 usa assets e asset_refs. Com imagens, o backup v3 inclui um exemplar dos bytes em base64 por SHA-256. Sem imagens, permanece v2. A coleta automática está desativada e bytes removidos dos documentos podem continuar no perfil. A cópia pré-migração deve ser aberta com a versão que a criou. Para abrir um DOCX como cópia, use Ctrl+O.

Os testes writer_upgrade_copy_and_rollback, table_contract_survives_backup e tests/unit.test.ts cobrem a atualização e a reabertura.

### R3 A
Nenhuma migração, permissão ou coleta nova. O teto inclusivo de 67.108.864 bytes vale para o arquivo e para o JSON compacto UTF-8 completo, incluindo nomes, metadados, escapes e base64. A validação Rust conta bytes com o serializador usado na saída. Web valida um único Blob para download, recusa UTF-8 inválido e exige base64 canônico. A restauração SQLite valida antes de substituir, grava a cópia de segurança e reverte a transação se uma inserção falhar. A revisão confirmada após reabrir é a garantia testada. Alterações ainda em “Salvando…” podem ser perdidas.
