import { prisma } from "@/lib/prisma";
import { StatusDenuncia } from "@prisma/client";
import { NaoAutorizadoError, NaoEncontradoError, RegraDeNegocioError } from "@/lib/errors";
import { adminRepository } from "@/lib/repositories/adminRepository";
import { usuarioRepository } from "@/lib/repositories/usuarioRepository";

function ehStatusDenuncia(status: unknown): status is StatusDenuncia {
  return Object.values(StatusDenuncia).some((statusValido) => statusValido === status);
}

export const adminService = {
  /**
   * Valida se o usuário logado tem o papel de administrador.
   * Chame essa função no início de qualquer rota que precise de privilégios elevados (ex: GET /api/denuncias).
   */
  async verificarPrivilegios(usuarioId: string) {
    const usuario = await prisma.usuario.findUnique({
      where: { id: usuarioId },
      select: { papel: true },
    });

    if (!usuario || usuario.papel !== "ADMIN") {
      throw new NaoAutorizadoError("Acesso negado. Requer privilégios de administrador.");
    }

    return true;
  },

  obterPainel() {
    return adminRepository.obterPainel();
  },

  listarDenuncias() {
    return adminRepository.listarDenuncias();
  },

  async atualizarStatusDenuncia(id: string, status: unknown) {
    if (!ehStatusDenuncia(status)) {
      throw new RegraDeNegocioError("Status de denúncia inválido.");
    }
    const existe = await prisma.denuncia.findUnique({ where: { id }, select: { id: true } });
    if (!existe) throw new NaoEncontradoError("Denúncia não encontrada.");
    return adminRepository.atualizarStatusDenuncia(id, status);
  },

  async definirVisibilidadeUsuario(id: string, visivel: unknown) {
    if (typeof visivel !== "boolean") {
      throw new RegraDeNegocioError("A visibilidade deve ser verdadeira ou falsa.");
    }
    const existe = await usuarioRepository.get_user_by_id(id);
    if (!existe) throw new NaoEncontradoError("Usuário não encontrado.");
    return usuarioRepository.definirVisibilidade(id, visivel);
  },

  async promoverUsuario(id: string) {
    const usuario = await usuarioRepository.get_user_by_id(id);
    if (!usuario) throw new NaoEncontradoError("Usuário não encontrado.");
    return usuarioRepository.tornarAdmin(id);
  },

  async definirVisibilidadeServico(id: string, visivel: unknown) {
    if (typeof visivel !== "boolean") {
      throw new RegraDeNegocioError("A visibilidade deve ser verdadeira ou falsa.");
    }
    const existe = await prisma.servico.findUnique({ where: { id }, select: { id: true } });
    if (!existe) throw new NaoEncontradoError("Serviço não encontrado.");
    return adminRepository.definirVisibilidadeServico(id, visivel);
  },
};