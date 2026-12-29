# Inventário e aprovação — Fluxo Serviços

Controlador: Davi Gregório, pessoa física. Canal público: davigrnsilva@gmail.com. Versão 1.0 aprovada para produção, com vigência em 14/12/2026. Os textos publicados estão em `deploy/versoes/1.0/`.

| Tratamento | Evidência na implementação | Base proposta para revisão |
|---|---|---|
| Identidade e login | Firebase Auth com Google fornece UID, nome, e-mail e tokens; o servidor valida o token. SQLite guarda UID, nome, e-mail, papel, visibilidade, bloqueio e data. O app não guarda senhas Google. | LGPD art. 7º, V; segurança sob art. 7º, IX após avaliação. |
| Perfil e portfólio | Nome, biografia, telefone, localização, foto, projetos e mídia. Perfis visíveis podem ser consultados publicamente. Produção anterior exibia e-mail e telefone. O candidato os reserva ao titular por padrão, salvo opção explícita de exposição. | Art. 7º, V para prestação; aprovar alcance da visibilidade e da escolha de contato. |
| Contratantes e prestadores | Serviços, preço por unidade, extras, participante, etapas, cancelamentos, mensagens, notas, avaliações e anexos. APIs de contratos verificam participação. Avaliações e reputação aparecem conforme visibilidade. | Art. 7º, V; art. 7º, VI para defesa de direitos justificada. |
| Comprovantes e evidências | Arquivos e colunas legadas de anexos, junto a metadados, ligados a contratos. Podem conter dados de terceiros e dados financeiros inseridos pelos usuários. O app não liquida pagamentos. | Necessidade e minimização; análise de acesso e retenção por categoria. |
| Moderação e solicitações | Relatos, notificações, decisões administrativas e aceites. Nova trilha guarda operador, ação, horário e justificativa por solicitação. | Art. 7º, IX condicionado a teste de balanceamento; art. 7º, II quando obrigação identificada. |
| Navegador e sessão | Persistência Firebase, cookie administrativo `tcc_admin_page`, e chaves `simulador_id`/`simulador_usuario` no simulador de desenvolvimento. Nenhum SDK de publicidade, análise ou rastreamento opcional identificado no código. | Autenticação e segurança necessárias. Confirmar configuração de cookies na borda antes de publicar. |
| Entrega, IP e logs | HTTPS público via Cloudflare. A borda trata dados de tráfego; o gateway local registra falhas, categoria e identificador de requisição quando presente. O aplicativo tem logs técnicos com rotação configurada, sem cadastro de IP no esquema Prisma. Não foi confirmado plano de logs da Cloudflare nem eventual retenção legal de registros de acesso. | Segurança por necessidade e balanceamento; avaliar Marco Civil art. 15 conforme enquadramento. |
| Serviços externos e transferências | Firebase/Google para autenticação e Cloudflare para tráfego. O deploy anterior busca imagens em Unsplash; o candidato entrega copias locais das mesmas imagens. O build baixa a fonte, e o navegador a recebe da aplicação. A localização efetiva e os mecanismos contratuais de transferência precisam de confirmação. | LGPD arts. 33–36 e Resolução CD/ANPD 19/2024; revisar contratos e eventual aplicação das cláusulas-padrão. |
| Backup e retenção | SQLite e arquivos locais em produção, com snapshots pontuais de manutenção. A lista ativa do backup Restic de infraestrutura não inclui o diretório de dados TCC. A retenção sugerida para o Restic de infraestrutura não é política confirmada de dados do TCC. | Definir prazos por categoria, guarda de cópias pontuais e descarte. Não prometer data de purga ainda. |

## Decisões de tratamento pendentes

- Confirmar o enquadramento do projeto acadêmico no Marco Civil e no CDC e documentar a avaliação das bases legais por finalidade.
- Definir política de retenção de conta, contratos, mensagens, evidências, solicitações, aceites e backups. Avaliar guarda para obrigações específicas e exercício de direitos, com revisão individual das exclusões.
- Confirmar fornecedores, contratos e mecanismos de transferência internacional. Confirmar produtos ativos na Cloudflare e mecanismos/cookies de borda.
- Provisionar credencial Firebase restrita que permita confirmar revogação de sessão administrativa e excluir a identidade. O deploy atual verifica ID tokens com chaves públicas. A exclusão efetiva permanece desabilitada até aprovação e configuração da operação.

## Procedimento de publicação e recuperação

- Executar migration aditiva com backup SQLite consistente, em janela sem escritores na cópia final. Registrar a migration e verificar contagens, integridade e status de saúde. As primeiras provas usam apenas registros sintéticos.
- Após aprovação, arquivar o texto revisado da versão, definir `TCC_LEGAL_VERSION=1.0` e `TCC_LEGAL_EFFECTIVE_DATE` no build e runtime. O primeiro acesso exige o aceite dos termos; o aviso de privacidade é informativo. Nenhum aceite é preenchido retroativamente.
- No catálogo protegido de TCC, permitir apenas `/privacy`, `/terms`, `/cookies`, `/settings/privacy`, `/manifest.webmanifest`, `/apple-touch-icon.png`, `/icon-(16|32|192|512).png`, `/branding/(equipe|profissional).webp` e `/api/privacy` com subrotas `export` e `requests`. A proteção da área admin e a rota Cloudflare permanecem as atuais. Preservar `private, no-store` nos dados.
- Para execução da exclusão, fornecer `TCC_PRIVACY_LEDGER` apontando a um arquivo persistente, inicialmente vazio, em volume separado do SQLite. Montar esse registro na instância antes de habilitar `TCC_PRIVACY_DELETE_ENABLED=1`. Colocar o registro e backups do SQLite sob controles independentes. O registro contém hashes de UID e deve ser tratado como dado pseudonimizado.
- A operação bloqueia localmente, registra o hash externamente e exclui a identidade Firebase antes da transação de anonimização e limpeza. Contratos pendentes impedem execução e um segundo operador é necessário para um admin solicitar a própria exclusão. Falha remota deixa o pedido em execução e a conta bloqueada; repetir após corrigir a causa.
- Se o SQLite for restaurado, não liberar acesso com build antigo. O candidato recusa iniciar enquanto o registro externo tiver hash sem reconciliação local. Em atualização, emergência ou recuperação, guarde o registro externo atual e revise cada exclusão cujo marcador ficou ausente. Concilie a identidade no Firebase e reaplique anonimização no banco restaurado antes de reabrir. Nunca restaure uma cópia antiga do registro externo por cima da cópia atual.
- Rollback do release em condições normais: manter bloqueio de publicação durante a decisão, guardar o SQLite atualizado e preservar o ledger. Uma vez habilitada a exclusão real, reverter para build sem a guarda de restauração pode reativar dados antigos e exige operação offline segura. Antes dessa habilitação, a migration aditiva permite voltar ao build anterior e manter as tabelas novas sem apagar registros. Não aplicar rollback destrutivo de banco sem decisão do proprietário.

Imagens do candidato copiadas das duas URLs Unsplash do projeto. [Licença Unsplash](https://unsplash.com/license).

Referências: [LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm), [direitos do titular](https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados/direito-dos-titulares), [Cookies ANPD](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia_orientativo_cookies_e_protecao_de_dados_pessoais), [Legítimo interesse](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia_legitimo_interesse.pdf), [Resolução 19/2024](https://www.gov.br/anpd/pt-br/acesso-a-informacao/institucional/atos-normativos/regulamentacoes_anpd/resolucao-cd-anpd-no-19-de-23-de-agosto-de-2024), [Marco Civil](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12965.htm), [CDC](https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm), [Firebase](https://firebase.google.com/support/privacy), [Cloudflare](https://www.cloudflare.com/privacypolicy/).

## Validação concluída em 14/12/2026

- Build Next.js e TypeScript concluídos no candidato isolado. A migration foi aplicada em banco sintético com backup prévio. O cadastro preexistente foi preservado, o SQLite permaneceu íntegro e nenhum aceite foi inserido retroativamente.
- Testes executaram isolamento da exportação, versão de documentos, reautenticação, pedido duplicado, exclusão com Firebase simulado, repetição após falha e guarda do registro externo. A cópia isolada com exclusão ausente do banco ficou indisponível.
- Chromium móvel confirmou as minutas, o rodapé, os metadados dos ícones e o fluxo de download com dados sintéticos. As APIs sem credenciais responderam com recusa e sem cache compartilhado. A página administrativa funcionou com sessão de teste.
- Exclusão real do Firebase e restauração de dados reais continuam pendentes de homologação e configuração.

## Implantação em 14/12/2026

- Versão 1.0 publicada com os links jurídicos no login, cadastro e rodapé. A Central de Privacidade e a gestão administrativa estão disponíveis conforme as permissões da conta.
- Backup consistente do SQLite e da configuração anterior em `/var/backups/homeserver/tcc-privacidade-20261214-f1kael77`, acessível somente a root. A primeira tentativa foi revertida antes de alterar o banco devido a uma falha de leitura do esquema Prisma. A imagem corrigida passou por ensaio sintético antes do segundo corte.
- A revisão `20261211170000_privacidade` foi aplicada. A verificação de integridade e as contagens das tabelas existentes passaram. Nenhum aceite retroativo foi criado. Os testes HTTPS confirmaram os documentos, os ícones, o redirecionamento administrativo sem sessão e o bloqueio de APIs privadas sem cache compartilhado.
- Chromium em viewport móvel confirmou a navegação do login para os três documentos e os destinos dos ícones. Os testes autenticados de exportação e exclusão foram executados no ambiente sintético.
- O rollback operacional `implantacao-privacidade-20261214/reverter.sh` usa o catálogo salvo e a imagem anterior, mantendo as tabelas aditivas e os registros criados após a publicação. A cópia SQLite fica reservada à recuperação.
- A execução da exclusão definitiva continua desativada. O registro e o acompanhamento dos pedidos estão disponíveis. Ainda é preciso homologar a revogação e a exclusão no Firebase com credencial dedicada, a recuperação a partir de backups e a retenção dos dados do TCC.
