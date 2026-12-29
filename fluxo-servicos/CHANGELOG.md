## 7 de dezembro de 2026

Adicionais por serviço e cobrança por unidade com condições acordadas em centavos. Fluxo de contratação com agendamento, execução e validação do cliente. Histórico, Work Notes, chat paginado e evidências privadas por contratação. A migration incremental preserva os dados e arquivos legados. Consulte deploy/CONTRATACOES.md para a matriz, validação, backup e rollback.

## 10 de dezembro de 2026

Página de acompanhamento em `/servicos/[id]/contratacoes/[contratacaoId]`, com visão geral, chat, Work Notes e histórico de etapas. O servidor confirma o vínculo entre serviço e contratação, identifica a parte autenticada e valida cada ação. Retirar uma oferta em Projetos arquiva o serviço e mantém as contratações acessíveis. Projetos do portfólio continuam removíveis pelo proprietário.

Os painéis carregam 20 resumos por página e calculam os totais mensais no SQLite. A página da contratação carrega avaliações e detalhes completos. Chat, Work Notes e histórico são consultados ao abrir a seção.

Administração com dashboard agregado, seis seções paginadas, pesquisa no SQLite e detalhes por ID. A moderação atualiza a tela e invalida os dados afetados. Consulte deploy/ADMIN.md para os contratos e critérios de consulta.

## 29 de dezembro de 2026

O painel do prestador permite escolher mês e ano e abrir a contratação pelo resumo. A retirada da oferta preserva esses atalhos. O admin valida a sessão de página e o papel atual, compartilha consultas simultâneas e reúne as solicitações de privacidade. O cadastro registra a versão aceita dos termos e o titular pode configurar a exposição dos contatos.

[Atualização e testes](deploy/README.md) · [Critérios dos totais](deploy/CONTRATACOES.md) · [Acesso administrativo](deploy/ADMIN.md)
