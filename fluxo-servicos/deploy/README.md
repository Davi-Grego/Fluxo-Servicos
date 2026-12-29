# Fluxo Serviços no Home Server

Repositório [Davi-Grego/TCC](https://github.com/Davi-Grego/TCC). Consulte [Contratações](CONTRATACOES.md), [Administração](ADMIN.md) e [Privacidade](PRIVACIDADE.md) antes da atualização.

## Arquitetura

Next.js 16 e React 19 no mesmo processo Node 24, com rotas de API de mesma origem. Firebase Auth/Google autentica o navegador, Firebase Admin valida o token e o Prisma 6 acessa SQLite. As mídias gerenciadas pela aplicação também ficam no SQLite. Código em `/srv/apps/tcc`, dados em `/srv/tcc-data/tcc.sqlite3` e camadas Docker no SSD. O banco é um arquivo local do contêiner e o serviço tem uma rede exclusiva.

Build Next standalone, UID/GID 1000, filesystem da imagem somente leitura, tmpfs para cache e temporários, capabilities descartadas, sem acesso ao socket Docker. App com 1 CPU, 512 MiB e 100 PIDs, restart unless-stopped e rotação de três logs de 10 MiB. Job de migração com 0,75 CPU e 512 MiB. Healthcheck consulta o SQLite em `/api/health`.

O contêiner publica em `127.0.0.1:18083`. Configure o proxy e as regras de acesso no ambiente de destino.

## Firebase e primeiro deploy real

Habilite o login Google no Firebase e autorize o domínio de acesso em Authentication → Settings → Authorized domains.

No servidor, provisione `/srv/secrets/tcc/web.env` com as quatro variáveis de `web.env.example`, usando `sudoedit`. O build recebe a configuração pública. O servidor usa o mesmo ID de projeto e verifica assinatura, emissor e audiência pelo SDK Firebase Admin. Provisione também a chave de sessão descrita em [Administração](ADMIN.md). Para exclusões, siga o procedimento de [Privacidade](PRIVACIDADE.md) e inclua o override correspondente no Compose.

```bash
sudo -n install -d -o root -g root -m 0700 /srv/secrets/tcc
sudo -n install -o root -g root -m 0600 deploy/web.env.example /srv/secrets/tcc/web.env
sudoedit /srv/secrets/tcc/web.env
```

Para atualizar a configuração web, edite o arquivo existente sem reinstalar o exemplo. Valide login, perfil e catálogo com uma conta de teste do projeto antes de usar dados reais.

## Inicializar ou atualizar sem apagar dados

Crie um worktree com a revisão aprovada e mantenha o checkout e as imagens anteriores para rollback. Teste as migrations sobre uma restauração isolada antes do corte.

No candidato revisado de `fluxo-servicos`:

```bash
(
set -euo pipefail
revision=$(git rev-parse HEAD)
compose=(sudo -n env TCC_REVISION="$revision" docker compose --env-file /srv/secrets/tcc/web.env -p tcc)
"${compose[@]}" config --quiet
"${compose[@]}" --profile maintenance build app migrate
sudo -n install -d -o 1000 -g 1000 -m 0700 /srv/tcc-data
first_install=1
if test -f /srv/tcc-data/tcc.sqlite3; then
    first_install=0
    "${compose[@]}" stop app
    before=$(mktemp -d /srv/tcc-data/pre-migration.XXXXXXXX)
    python3 deploy/sqlite-backup.py /srv/tcc-data/tcc.sqlite3 "$before/tcc.sqlite3"
    printf 'Cópia anterior: %s\n' "$before/tcc.sqlite3"
fi
"${compose[@]}" run --rm migrate
if (( first_install )); then python3 deploy/bootstrap-categories.py /srv/tcc-data/tcc.sqlite3; fi
"${compose[@]}" up -d --no-build --wait app
curl --noproxy '*' -fsS http://127.0.0.1:18083/api/health
)
```

Aplicar somente migrations do Prisma com `migrate deploy`. O seed de desenvolvimento inclui contas sintéticas e foi deixado fora da implantação. No primeiro banco, o bootstrap preenche apenas as seis categorias padrão do projeto, de forma idempotente. Valide a abertura de uma contratação pelo prestador e pelo cliente, o mês de referência e a paginação administrativa antes de liberar o acesso.

## Rollback

Use a revisão anterior do app com a imagem preservada se as migrations forem compatíveis com ela. Em caso de incompatibilidade, mantenha a aplicação parada, preserve o banco atualizado com todos os arquivos auxiliares e avalie a cópia anterior à migração. Restaurar essa cópia pode perder as escritas posteriores e exige confirmação. Evite `down -v`, `migrate reset` e copiar o SQLite com a aplicação gravando.

## Backup

O Restic do host inclui código e configurações de `/srv/apps` e o diretório criptografado de segredos em `/srv/secrets`. O SQLite bruto em `/srv/tcc-data` fica fora da varredura. Para incluí-lo, integrar `deploy/sqlite-backup.py` ao staging do backup com uma cópia root-owned do script, abortar em erro e validar uma restauração. Isso preserva as mídias gravadas no banco. Essa integração ainda depende de um deploy real e de teste com o banco de produção.

### Ajustes e achados da análise

O Linux distingue maiúsculas e minúsculas. O nome do arquivo do repositório de notificações foi alinhado ao import existente. A migration do sprint 2 continha texto inválido antes do comentário, removido localmente para o banco novo. Em um eventual banco legado, confira o histórico e os checksums antes de aplicar essa alteração. O lock original tinha avisos críticos. A revisão local atualiza Next.js e dependências transitivas. O aviso alto remanescente na seleção do lock é `deepmerge-ts` do CLI Prisma. O CLI fica na imagem separada de migração, que lê a configuração local e não recebe tráfego. Reavalie o CLI ao atualizar Prisma.

O fluxo de contratação, os preços acordados e os comprovantes privados seguem a [matriz de transições e o procedimento de backup e recuperação](CONTRATACOES.md). Inclua o diretório de evidências e o SQLite no mesmo ponto de recuperação.

## Migrations e testes da atualização

O Prisma aplica as versões pendentes em ordem. Confira `20261207223000_evolucao_contratacoes` (condições e acompanhamento), `20261210120000_arquivar_servico` (retirada da oferta), `20261210210000_indices_admin` (paginação) e `20261211170000_privacidade` (aceites e solicitações). O painel do prestador usa o mesmo esquema das contratações.

Execute em uma cópia de desenvolvimento com SQLite descartável, a partir de `fluxo-servicos`. O teste Python verifica a preservação de pedidos legados.

```bash
set -eu
npm ci
python3 -m pytest tests/test_migration.py
export NODE_ENV=development
export DATABASE_URL="file:/tmp/teste-tcc-$$.db"
npx prisma generate
for suite in contratacoes admin privacy; do
  export DATABASE_URL="file:/tmp/teste-tcc-$suite-$$.db"
  if [ "$suite" = privacy ]; then export DATABASE_URL="file:/tmp/privacidade-teste-$$.db"; fi
  npx prisma migrate deploy
  npx tsx "tests/$suite.ts"
done
npx tsc --noEmit
npm run lint
```

O build da imagem `app` executa `npm run build` com as variáveis públicas do Firebase. Para reverter uma atualização conjunta, confira os estados novos e as evidências em [Contratações](CONTRATACOES.md) e a guarda de restauração em [Privacidade](PRIVACIDADE.md). A compatibilidade dos índices administrativos cobre apenas a alteração de índices.
