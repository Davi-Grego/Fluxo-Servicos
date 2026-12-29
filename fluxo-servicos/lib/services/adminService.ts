import { Prisma, StatusDenuncia } from "@prisma/client";
import { ehModulo, modulos } from "@/lib/admin/modulos";
import { NaoAutorizadoError, NaoEncontradoError, RegraDeNegocioError } from "@/lib/errors";
import { adminRepository } from "@/lib/repositories/adminRepository";
import { usuariosAdminRepository } from "@/lib/repositories/admin/usuariosRepository";
import { denunciasAdminRepository } from "@/lib/repositories/admin/denunciasRepository";
import { servicosAdminRepository } from "@/lib/repositories/admin/servicosRepository";
import { contratacoesAdminRepository } from "@/lib/repositories/admin/contratacoesRepository";
import { usuarioRepository } from "@/lib/repositories/usuarioRepository";

const repositorios = {
  usuarios: usuariosAdminRepository,
  prestadores: {
    listar: (consulta: Parameters<typeof usuariosAdminRepository.listar>[0]) => usuariosAdminRepository.listar(consulta, "prestadores"),
    detalhe: (id: string) => usuariosAdminRepository.detalhe(id, "prestadores"),
  },
  contratantes: {
    listar: (consulta: Parameters<typeof usuariosAdminRepository.listar>[0]) => usuariosAdminRepository.listar(consulta, "contratantes"),
    detalhe: (id: string) => usuariosAdminRepository.detalhe(id, "contratantes"),
  },
  servicos: servicosAdminRepository,
  contratacoes: contratacoesAdminRepository,
  denuncias: denunciasAdminRepository,
};

function validarId(id: string) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.:@~-]{0,127}$/.test(id)) {
    throw new RegraDeNegocioError("Identificador inválido.");
  }
  return id;
}

async function atualizar<T>(operacao: Promise<T>) {
  try {
    return await operacao;
  } catch (erro) {
    if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2025") {
      throw new NaoEncontradoError("Registro não encontrado.");
    }
    throw erro;
  }
}

export const adminService = {
  verificarPrivilegios(usuario: { papel: string; bloqueado: boolean }) {
    if (usuario.bloqueado || usuario.papel !== "ADMIN") {
      throw new NaoAutorizadoError("Acesso negado. Requer privilégios de administrador.");
    }
  },

  obterPainel: adminRepository.obterPainel,

  listar(modulo: string, params: URLSearchParams) {
    if (!ehModulo(modulo)) throw new NaoEncontradoError("Seção não encontrada.");
    const limitePadrao = modulo === "denuncias" ? 3 : 15;
    const valorLimite = params.get("limite");
    const limite = valorLimite === null ? limitePadrao : Number(valorLimite);
    if (valorLimite !== null && (!/^\d{1,2}$/.test(valorLimite) || limite < 1 || limite > 30)) {
      throw new RegraDeNegocioError("Use um limite de 1 a 30 registros.");
    }
    const busca = params.get("q")?.trim() ?? "";
    if (busca.length === 1 || busca.length > 80) throw new RegraDeNegocioError("Pesquise com 2 a 80 caracteres.");
    const filtro = params.get("filtro") ?? "";
    if (filtro && !Object.hasOwn(modulos[modulo].filtros, filtro)) throw new RegraDeNegocioError("Filtro inválido.");
    const cursor = params.get("cursor");
    return repositorios[modulo].listar({ busca, filtro, limite, cursor: cursor === null ? undefined : validarId(cursor) });
  },

  async obter(modulo: string, id: string) {
    if (!ehModulo(modulo)) throw new NaoEncontradoError("Seção não encontrada.");
    const registro = await repositorios[modulo].detalhe(validarId(id));
    if (!registro) throw new NaoEncontradoError("Registro não encontrado.");
    return registro;
  },

  atualizar(modulo: string, id: string, body: unknown) {
    validarId(id);
    if (!ehModulo(modulo)) throw new NaoEncontradoError("Seção não encontrada.");
    if (modulo === "contratacoes") throw new NaoAutorizadoError("A seção permite somente consulta.");
    if (!body || typeof body !== "object") throw new RegraDeNegocioError("Alteração inválida.");
    if (modulo === "denuncias" && "status" in body && Object.values(StatusDenuncia).includes(body.status as StatusDenuncia)) {
      return atualizar(denunciasAdminRepository.atualizarStatus(id, body.status as StatusDenuncia));
    }
    if (modulo === "servicos" && "visivel" in body && typeof body.visivel === "boolean") {
      return atualizar(servicosAdminRepository.definirVisibilidade(id, body.visivel));
    }
    if (modulo === "usuarios") {
      if ("acao" in body && body.acao === "promover") return atualizar(usuarioRepository.tornarAdmin(id));
      if ("acao" in body && body.acao === "visibilidade" && "visivel" in body && typeof body.visivel === "boolean") {
        return atualizar(usuarioRepository.definirVisibilidade(id, body.visivel));
      }
    }
    throw new RegraDeNegocioError("Alteração inválida para esta seção.");
  },
};
