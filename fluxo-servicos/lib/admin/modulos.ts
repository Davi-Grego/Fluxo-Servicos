export const papeis = ["CONTRATANTE", "CONTRATADO", "ADMIN"] as const;
export const statusDenuncia = ["PENDENTE", "ANALISADA", "RESOLVIDA"] as const;
export const statusContratacao = ["PENDENTE", "ACEITA", "AGENDADA", "EM_ANDAMENTO", "EM_VALIDACAO", "CONCLUIDA", "CANCELADA", "REJEITADA"] as const;

const visibilidade = { visivel: "Visíveis", oculto: "Ocultos" };
export const modulos = {
  usuarios: { titulo: "Usuários", busca: "Nome, e-mail ou ID", filtros: { CONTRATANTE: "Contratante", CONTRATADO: "Prestador", ADMIN: "Administrador" } },
  prestadores: { titulo: "Prestadores", busca: "Nome, e-mail ou ID", filtros: visibilidade },
  contratantes: { titulo: "Contratantes", busca: "Nome, e-mail ou ID", filtros: visibilidade },
  servicos: { titulo: "Serviços", busca: "Título ou ID", filtros: visibilidade },
  contratacoes: { titulo: "Contratações", busca: "Título do serviço ou ID", filtros: Object.fromEntries(statusContratacao.map(s => [s, s])) },
  denuncias: { titulo: "Denúncias", busca: "Nome do denunciante, alvo ou ID", filtros: Object.fromEntries(statusDenuncia.map(s => [s, s])) },
};
export type ModuloAdmin = keyof typeof modulos;
export function ehModulo(valor: string): valor is ModuloAdmin {
  return Object.hasOwn(modulos, valor);
}
