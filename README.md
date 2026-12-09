# Fluxo Serviços

Plataforma web de contratação e gerenciamento de serviços, desenvolvida como Trabalho de Conclusão de Curso (TCC). O projeto busca conectar contratantes e prestadores em um ambiente que centralize a oferta, a contratação e o acompanhamento de serviços.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite)
![Firebase](https://img.shields.io/badge/Firebase-Auth-FFCA28?logo=firebase)

## Sobre o projeto

O Fluxo Serviços propõe uma experiência integrada para divulgar serviços, aproximar clientes e prestadores e organizar as informações de uma contratação. A evolução do sistema busca tornar a execução dos serviços mais transparente e rastreável, desde a solicitação até a conclusão.

O projeto está em desenvolvimento acadêmico e possui uma implantação para homologação. A versão publicada neste repositório pode não corresponder integralmente à versão em execução no ambiente de homologação.

## Funcionalidades

A versão documentada no repositório contempla:

- Autenticação com Google por meio do Firebase e sincronização de usuários com o banco local.
- Consulta e edição do perfil do usuário.
- Interface de navegação e página inicial com categorias de serviços.
- Painel administrativo para moderação de usuários, serviços e denúncias.

O modelo de dados também contempla serviços, categorias, contratações, portfólio, avaliações, notificações e comprovantes de pagamento e conclusão. A presença dessas entidades no banco não implica que todos os respectivos fluxos estejam completos na interface.

### Roadmap funcional

- Adicionais opcionais e personalizados pelo prestador, com cálculo do preço da contratação.
- Modalidades de cobrança por serviço, hora, dia, semana ou mês.
- Acompanhamento das etapas da contratação com indicador visual de progresso.
- Histórico de transições de estado, justificativas e evidências.
- Work Notes para registro de acordos, decisões e ocorrências.
- Chat contextual entre contratante e prestador.
- Otimização de consultas, paginação e controle de acesso aos registros.

Esses itens representam a evolução planejada; sua disponibilidade deve ser confirmada na versão implantada.

## Tecnologias

| Camada | Tecnologia |
| --- | --- |
| Aplicação web e API | Next.js 16, React 19 |
| Linguagem | TypeScript |
| Interface | Tailwind CSS 4, CSS e Lucide React |
| Autenticação | Firebase Auth e Firebase Admin SDK |
| Persistência | Prisma ORM 6 e SQLite |
| Qualidade de código | ESLint |

## Arquitetura

A aplicação adota uma organização modular, separando a interface, os contratos HTTP, as regras de negócio e a persistência.

```mermaid
flowchart TD
    UI[Interface React / Next.js] --> R[API Routes]
    R --> S[Services]
    S --> P[Repositories]
    P --> ORM[Prisma ORM]
    ORM --> DB[(SQLite)]
    UI --> F[Firebase Auth]
    R --> A[Firebase Admin SDK]
    A --> F
```

| Camada | Responsabilidade |
| --- | --- |
| Route | Receber requisições, validar autenticação e encaminhar operações. |
| Service | Centralizar regras de negócio, validações e orquestração. |
| Repository | Encapsular consultas e operações de persistência. |

A manutenção do projeto prioriza responsabilidades claras, reutilização de código, consultas eficientes e evolução incremental, evitando acoplamento e complexidade desnecessários.

## Estrutura do repositório

```text
TCC/
├── fluxo-servicos/          # Aplicação web
│   ├── app/                 # Páginas e rotas de API
│   ├── components/          # Componentes da interface
│   ├── lib/
│   │   ├── auth/            # Autenticação e identificação de usuários
│   │   ├── firebase/        # Integração com Firebase
│   │   ├── repositories/    # Persistência
│   │   ├── services/        # Regras de negócio
│   │   └── prisma.ts        # Cliente Prisma
│   ├── prisma/              # Schema, migrations e seed
│   ├── package.json
│   └── README.md           # Documentação específica da aplicação
├── notes/                   # Notas do projeto
└── README.md                # Visão geral do repositório
```

## Como executar localmente

### Pré-requisitos

- Git e npm.
- Node.js 22 LTS ou versão compatível com as dependências do projeto.
- Projeto Firebase com autenticação Google configurada.

### 1. Clonar e instalar

```bash
git clone https://github.com/Davi-Grego/TCC.git
cd TCC/fluxo-servicos
npm install
```

### 2. Configurar o ambiente

Crie um arquivo `.env` local com os valores do seu ambiente. Os valores abaixo são apenas exemplos.

```dotenv
DATABASE_URL="file:./dev.db"
NEXT_PUBLIC_FIREBASE_API_KEY="..."
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="..."
NEXT_PUBLIC_FIREBASE_PROJECT_ID="..."
NEXT_PUBLIC_FIREBASE_APP_ID="..."
FIREBASE_PROJECT_ID="..."
FIREBASE_CLIENT_EMAIL="..."
FIREBASE_PRIVATE_KEY="..."
```

Habilite o provedor Google no Firebase Authentication e configure os domínios autorizados para o ambiente utilizado. Nunca publique a chave privada do Firebase Admin ou o arquivo de ambiente com segredos.

### 3. Preparar o banco de desenvolvimento

```bash
npx prisma generate
npx prisma migrate dev
```

### 4. Iniciar a aplicação

```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000), ou a porta exibida no terminal.

## Comandos disponíveis

| Comando | Finalidade |
| --- | --- |
| `npm run dev` | Iniciar o ambiente de desenvolvimento. |
| `npm run build` | Gerar o build de produção. |
| `npm run start` | Executar o build de produção. |
| `npm run lint` | Analisar o código com ESLint. |
| `npx prisma generate` | Gerar o cliente Prisma. |
| `npx prisma migrate dev` | Aplicar e desenvolver migrations localmente. |
| `npx prisma migrate deploy` | Aplicar migrations existentes em um ambiente implantado. |

## Implantação e manutenção

O projeto possui um ambiente de homologação em infraestrutura própria. As configurações específicas de rede e credenciais não fazem parte da documentação pública.

Antes de atualizar uma implantação existente, preserve o banco e os arquivos persistentes, valide as migrations e o build em ambiente isolado, e prepare um procedimento de rollback. Não utilize comandos de reset do banco em ambientes com dados existentes.

Consulte também a [documentação da aplicação](./fluxo-servicos/README.md). O README interno registra limitações de versões anteriores, inclusive uma incompatibilidade de tipos no build; verifique o estado da versão atual antes de publicar uma atualização.

## Contexto acadêmico

Este repositório reúne o código e os materiais de desenvolvimento do TCC Fluxo Serviços, com foco em engenharia de software, arquitetura modular, segurança, experiência do usuário e gerenciamento do ciclo de vida de serviços.

**Status:** em desenvolvimento e homologação.
