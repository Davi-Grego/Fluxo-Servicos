# Administração

A visão geral consulta somente três contagens no SQLite. As seções em `/admin/[modulo]` solicitam suas próprias páginas. Os detalhes em `/admin/[modulo]/[id]` carregam um registro por vez. As rotas respectivas ficam em `/api/admin`. A autenticação existente fornece o papel da conta e o Service exige administrador ativo em cada requisição.

Prestadores são usuários com oferta cadastrada ou papel legado de prestador. Contratantes são usuários com pelo menos um pedido feito. As seções podem se sobrepor. A lista de usuários mantém o recorte de contas não bloqueadas. Contratações administrativas mostram participantes, etapa e preços acordados. Chat, notas privadas e anexos continuam restritos às partes no fluxo operacional.

A API oferece pesquisa por ID exato ou prefixo dos campos indicados na interface. O SQLite usa o comportamento ASCII do LIKE para maiúsculas e minúsculas e mantém os acentos significativos. A busca usa parâmetros vinculados e trata curingas como texto literal. São aceitos termos de 2 a 80 caracteres e os valores dos filtros definidos pelo módulo.

As listas usam ordem decrescente por data de criação e ID. O cursor contém o último ID lido. A primeira consulta busca os IDs pelo índice e aplica o limite no SQLite. Relações são carregadas em lote apenas para os IDs devolvidos. A página padrão contém três denúncias ou 15 registros das demais seções. O máximo é 30. Filtros seletivos por texto podem percorrer parte do índice de ordenação. A migration cria índices para as páginas, as contagens e as buscas por prefixo em nomes e títulos.

O navegador aplica debounce de 300 ms, cancela buscas obsoletas e reinicia o cursor a cada alteração de termo ou filtro. A navegação dentro do painel reutiliza até 18 respostas por 30 segundos, na memória da sessão autenticada. As APIs privadas usam `Cache-Control: private, no-store`. Ao moderar, a tela atualiza o registro com a resposta do PATCH. A lista afetada, aquele detalhe e os indicadores dependentes são invalidados. Outras seções ficam disponíveis no cache durante o prazo.

Teste com `tests/admin.ts` em SQLite sintético previamente migrado. Com `TCC_ADMIN_BASELINE` apontando para o repository anterior, o teste também mede o número de consultas e o tamanho do JSON. A produção usa a migration incremental `20261210210000_indices_admin`. Para rollback, a versão anterior é compatível com os índices e pode voltar a ler a mesma base atualizada.

## Acesso por papel

As páginas `/admin` exigem uma sessão de página assinada, emitida em `/api/auth/sync` após verificação do token Firebase e do papel atual `ADMIN`. O servidor consulta o papel e o bloqueio no banco em cada acesso e redireciona para `/` quando o acesso não está autorizado. O menu usa o papel retornado pela mesma sincronização. As APIs administrativas continuam exigindo o token Firebase e autorização própria.

A unidade de implantação monta `/srv/secrets/tcc/admin-page.key` em somente leitura no container. A chave tem 32 bytes, pertence ao UID do aplicativo e fica fora do Git. O cookie é HttpOnly, limitado a `/admin` e expira no máximo junto com o token Firebase. A mesma verificação de papel atende loopback, LAN, VPN e Named Tunnel.
