# Contratações, condições comerciais e registros

Cada oferta usa preço fixo por serviço ou por hora, dia, semana ou mês. O cliente escolhe de 1 a 10.000 unidades inteiras (uma em preço fixo). O servidor consulta a oferta disponível e os adicionais ativos do mesmo serviço e calcula em centavos inteiros. Valores positivos são arredondados para o centavo mais próximo, com meio centavo para cima. Cada adicional entra uma vez por contratação. A unidade define a composição do preço. Pagamento e medição de tempo continuam manuais.

O pedido grava unidade, quantidade, preço unitário, total e uma cópia dos adicionais (ID, nome, descrição e valor). A migration de dezembro acrescenta colunas, tabelas e índices. Mantém os estados, preços de oferta, arquivos e avaliações anteriores. Pedidos anteriores têm preço acordado desconhecido e ficam fora da soma dos valores registrados. Ofertas antigas continuam com unidade fixa.

| Origem | Destino | Autor | Evidência |
| --- | --- | --- | --- |
| Solicitação enviada | Aguardando aceite (PENDENTE) | Sistema em nome do solicitante | Recebimento automático do pedido |
| Aguardando aceite | Aceita / Recusada | Prestador participante | Confirmação expressa |
| Aguardando aceite | Cancelada | Cliente participante | Confirmação expressa |
| Aceita | Agendada | Prestador | Confirmação do agendamento, com os detalhes na observação |
| Agendada | Em execução (EM_ANDAMENTO) | Prestador | Confirmação de início |
| Em execução | Aguardando validação | Prestador | Confirmação e comprovante de execução |
| Aguardando validação | Concluída | Cliente | Confirmação, comprovante de execução e comprovante de pagamento |

Cada transição manual exige justificativa. O histórico, a nota automática, a notificação e a atualização condicional do estado são gravados na mesma transação. O percurso é unidirecional. Repetir a mesma transição pelo mesmo autor e com a mesma justificativa devolve o estado atual. O par contratação/destino é único. O estado CANCELADA legado mantém o sentido anterior de recusa ou cancelamento. O sistema não cria eventos retroativos.

Somente as partes acessam chat, comprovantes, Work Notes e histórico. O administrador mantém as permissões de moderação já existentes. Correções de notas são novas entradas. A paginação usa o ID crescente e lotes de 30. O chat aberto e visível consulta mensagens mais recentes a cada 15 segundos. Abrir as mensagens recentes marca a conversa como lida até o último ID apresentado.

Os comprovantes novos são imutáveis, com nomes UUID em /data/evidencias no volume persistente do TCC. A API valida conteúdo, tipo e limite de 5 MiB, sincroniza o arquivo e o diretório antes de registrar a referência. A execução usa um único comprovante por tipo e contratação. O histórico referencia esses comprovantes pelo tipo de evidência e pela contratação. Os anexos antigos permanecem no SQLite. A API conserva o download autenticado dos dois formatos de armazenamento.

## Operação e recuperação

Com o serviço parado, faça backup consistente do SQLite com deploy/sqlite-backup.py e copie todo o diretório de evidências, as configurações protegidas e a revisão da aplicação. Valide a cópia com integrity_check, foreign_key_check e deploy/reconciliar-evidencias.py. Preserve as imagens do aplicativo e da migration anterior. No candidato, use a mesma configuração Compose, faça o build, teste com base isolada e valide a migration numa restauração da produção. No corte, pare somente o app do TCC, atualize o backup, aplique migrate deploy e valide o serviço antes de liberar tráfego.

Para auditar, execute python3 deploy/reconciliar-evidencias.py /srv/tcc-data. O modo --offline permite mover arquivos sem referência com mais de 24 horas para quarentena enquanto o TCC estiver parado. Arquivos referenciados ausentes interrompem a operação.

Se a atualização falhar antes da reabertura, mantenha a aplicação parada, preserve o volume da tentativa e retome a imagem anterior com a cópia consistente do corte. Após a reabertura, interrompa gravações e preserve o volume atualizado antes de qualquer reversão. A imagem antiga desconhece os novos estados e arquivos. Nesse caso, reconcilie as escritas com o proprietário ou publique uma correção compatível.

## Página de acompanhamento e retirada de ofertas

A página em `/servicos/[id]/contratacoes/[contratacaoId]` usa os dois identificadores porque um serviço pode ter várias contratações simultâneas. A API confere o vínculo e a participação antes de entregar os dados. A visão geral usa o papel devolvido pela API. O envio de comprovantes usa a mesma regra de papel e etapa no cliente e no servidor.

A ação Retirar oferta em Projetos arquiva o serviço. As consultas de catálogo e as novas contratações excluem ofertas arquivadas. As partes mantêm acesso às contratações anteriores.

## Mês de referência em `/prestador`

O painel usa a data de conclusão para contar as contratações concluídas e somar os totais registrados. Para uma conclusão antiga sem data, usa a criação do pedido. O indicador de cancelamentos e recusas considera o mês de criação. A lista de cancelamentos e recusas inclui todos os meses, assim como a contagem de pedidos ativos. A paginação de 20 itens afeta apenas as linhas exibidas.
