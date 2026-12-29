import { contatoPrivacidade, controlador } from "./documentos";

const contato = `${controlador}, pessoa física, responde pelo Fluxo Serviços. Escreva para ${contatoPrivacidade}, inclusive se não tiver conta. Informe apenas o necessário para o atendimento. Podemos pedir confirmação proporcional de identidade antes de entregar ou alterar dados.`;

export const textos = {
  privacy: {
    titulo: "Política de Privacidade",
    secoes: [
      ["controlador","Quem trata os dados",contato],
      ["coleta","Dados que usamos","O login Google via Firebase fornece identificador da conta, nome e e-mail. O aplicativo registra papel, estado da conta e data de criação. No perfil e no portfólio você pode inserir biografia, telefone, localização, foto, projetos e imagens. O uso também gera ofertas, preços, adicionais, contratações, mensagens, notas, andamento, avaliações, denúncias, notificações e comprovantes eventualmente anexados."],
      ["finalidades","Finalidades e bases legais","Tratamos cadastro, perfil e contratações para prestar o serviço e executar os termos ou procedimentos solicitados. Segurança, prevenção de abuso e moderação podem envolver legítimo interesse, sujeito a avaliação de necessidade e impacto. Obrigações legais e exercício regular de direitos podem justificar registros específicos. Consentimento, quando necessário, é específico e revogável. A ciência desta política não é consentimento geral."],
      ["visibilidade","Visibilidade e compartilhamento","Perfis visíveis mostram identidade, descrição, mídia, serviços e avaliações conforme a funcionalidade. A preferência de contatos controla a exibição de e-mail e telefone no perfil. Registros de contratação e comunicação são compartilhados conforme os papéis dos participantes. Operadores autorizados acessam informações necessárias para moderação, atendimento e administração."],
      ["fornecedores","Serviços externos","Firebase e Google operam a autenticação. A Cloudflare encaminha e protege o tráfego do domínio público e pode tratar endereços IP e metadados da conexão. As imagens da página inicial são entregues pelo próprio site. A aplicação não integra um processador de pagamentos."],
      ["internacional","Transferências internacionais","A autenticação e a entrega do site podem envolver infraestrutura além do Brasil. A infraestrutura dos fornecedores pode variar. Solicite pelo canal de privacidade informações sobre o tratamento internacional e os mecanismos de transferência aplicáveis ao seu caso."],
      ["retencao","Retenção, backups e segurança","Os dados ficam disponíveis enquanto necessários ao serviço ou à finalidade aplicável. O período depende da finalidade, da categoria do registro e das obrigações aplicáveis. Cópias de segurança podem conservar registros por períodos diferentes e têm acesso restrito. Solicitações de exclusão são analisadas considerando registros compartilhados, obrigações e defesa de direitos. Usamos autenticação, controle de acesso e proteção de transporte no endereço público."],
      ["direitos","Seus direitos","Você pode pedir confirmação, acesso, correção, portabilidade nos termos aplicáveis, informações sobre compartilhamento, oposição, anonimização, bloqueio ou eliminação quando cabíveis. Pode também revogar consentimento quando houver e peticionar perante a ANPD. A central oferece exportação dos dados próprios e acompanhamento; materiais mistos e direitos que exigem verificação são avaliados individualmente pelo canal de contato."],
      ["exclusao","Exclusão de conta","A solicitação exige confirmação e autenticação recente. O responsável analisa e acompanha o pedido, inclusive quando for necessário desativar a conta ou remover a identidade do Firebase. A solicitação pode levar à remoção do perfil, do portfólio e dos contatos, e à substituição do nome da conta em referências mantidas. Contratos e outros registros compartilhados podem ser preservados com justificativa. Uma restauração deve reconciliar as exclusões antes de reabrir o serviço."],
    ],
  },
  terms: {
    titulo: "Termos de Uso",
    secoes: [
      ["servico","A plataforma","Fluxo Serviços permite publicar, encontrar e organizar contratações de serviços entre usuários. O projeto tem caráter acadêmico e demonstrativo enquanto assim apresentado. O aplicativo registra solicitações e evidências e não processa pagamentos nem oferece garantia financeira."],
      ["conta","Cadastro e uso da conta","Use uma conta Google autorizada, informe dados corretos e proteja seu acesso. Use o serviço apenas quando tiver capacidade legal ou autorização aplicável. Comunique acesso indevido. O aceite destes termos é separado da ciência da Política de Privacidade."],
      ["participantes","Contratantes e prestadores","Contratantes devem descrever necessidades e conferir condições. Prestadores devem indicar serviços, unidades, preços, adicionais, disponibilidade e limites com clareza e cumprir as condições que assumirem. Cada parte deve respeitar requisitos legais aplicáveis a sua atuação."],
      ["contratacao","Ofertas, contratação e cancelamento","Revise preço, quantidade, adicionais e condições antes de confirmar. O histórico registra as etapas e evidências informadas. Pagamentos e ajustes financeiros são tratados entre as partes. O cancelamento segue a etapa disponível no sistema e as regras legais aplicáveis, inclusive direitos do consumidor quando cabíveis."],
      ["conteudo","Avaliações, comunicação e propriedade intelectual","Avalie com boa-fé. Use mensagens e anexos para tratar do serviço e respeite a privacidade de terceiros. Publique apenas materiais que possa usar. Você continua titular de seu conteúdo e permite sua exibição e operação conforme as funcionalidades que utilizar."],
      ["conduta","Condutas proibidas","Fraudes, discriminação, assédio, falsidade, conteúdo ilícito, uso de dados alheios sem autorização e tentativas de comprometer o serviço são proibidos. Registros e denúncias podem ser analisados. Suspensão ou encerramento devem considerar a gravidade, a segurança, a revisão aplicável e a possibilidade de contato."],
      ["conflitos","Conflitos e responsabilidades","As partes podem buscar esclarecimento, registrar denúncia e usar os canais administrativos ou judiciais aplicáveis. Limites de responsabilidade são interpretados conforme a legislação. Estes termos preservam direitos inderrogáveis do consumidor e a responsabilidade que a lei atribuir à plataforma."],
      ["mudancas","Alterações e contato",`Mudanças relevantes serão comunicadas. Novo aceite será solicitado quando necessário. Dúvidas podem ser enviadas a ${contatoPrivacidade}.`],
    ],
  },
  cookies: {
    titulo: "Política de Cookies",
    secoes: [
      ["necessarios","Autenticação e segurança","O Firebase usa armazenamento do navegador, como IndexedDB ou armazenamento local, para manter a autenticação. O cookie tcc_admin_page é HttpOnly e usado na área administrativa para verificar acesso. Seu prazo não ultrapassa a validade do token Firebase. Google e Cloudflare podem usar mecanismos próprios de login e segurança conforme o fluxo e a configuração aplicada."],
      ["local","Armazenamento local","O simulador de desenvolvimento pode guardar uma identificação e um perfil sintético no armazenamento local. A versão pública não usa o simulador como meio de autenticação. Preferências de visibilidade são gravadas na conta."],
      ["opcionais","Análise, publicidade e preferências","A implementação revisada não configura scripts de análise ou publicidade pela aplicação. Não há preferências opcionais de rastreamento administradas pelo Fluxo Serviços nesta versão. Se for implantado mecanismo opcional que dependa de consentimento, ele exigirá escolha prévia, rejeição e revogação acessíveis."],
      ["controle","Seu controle",`Você pode limpar dados pelo navegador e sair da conta. Restringir armazenamento essencial pode interromper o login e áreas privadas. Dúvidas podem ser encaminhadas a ${contatoPrivacidade}.`],
    ],
  },
} as const;
