import { servicoRepository } from "@/lib/repositories/servicoRepository";
import { NaoEncontradoError, NaoAutorizadoError, RegraDeNegocioError } from "@/lib/errors";

import { centavos, opcoesOferta, unidadeValida, texto } from "./condicoes";

type CamposOferta = { unidade?: unknown; adicionais?: unknown };
function condicoes(dados: CamposOferta & { preco?: unknown }) {
  const valor = dados.preco === undefined ? undefined : centavos(dados.preco);
  return {
    ...(dados.unidade !== undefined && { unidade: unidadeValida(dados.unidade) }),
    ...(valor !== undefined && { precoCentavos: valor, preco: valor / 100 }),
  };
}

export const servicoService = {
  criarServico(dados: {
    titulo: string;
    descricao: string;
    preco: number;
    contratadoId: string;
    categoriaId: string;
  } & CamposOferta) {
    const titulo = texto(dados.titulo, "Título", 80);
    const descricao = texto(dados.descricao, "Descrição", 10000);
    texto(dados.categoriaId, "Categoria", 100);
    if (!(dados.preco > 0)) throw new RegraDeNegocioError("Preço deve ser maior que zero");
    const adicionais = opcoesOferta(dados.adicionais ?? []);
    if (adicionais.some(a => a.id !== undefined)) throw new RegraDeNegocioError("Novo adicional não pode ter ID.");
    return servicoRepository.create_servico({
      titulo, descricao, contratadoId: dados.contratadoId,
      categoriaId: dados.categoriaId, preco: dados.preco, ...condicoes(dados), adicionais: { create: adicionais },
    });
  },

  listarServicos(opts: { contratadoId?: string; publico?: boolean; page?: number; pageSize?: number } = {}) {
    return servicoRepository.get_servicos(opts);
  },

  listarDoPrestador(usuarioId: string, publico = true) {
    return servicoRepository.get_servicos_do_prestador(usuarioId, publico);
  },

  async obterServicoPorId(servicoId: string) {
    const oferta = await servicoRepository.get_servico_by_id(servicoId);
    return oferta && { ...oferta, precoCentavos: oferta.precoCentavos ?? centavos(oferta.preco) };
  },

  listarPorCategoria(categoriaId: string, page?: number, pageSize?: number) {
    return servicoRepository.get_servicosPorCategoria(categoriaId, page, pageSize);
  },

  async atualizarServico(
    usuarioId: string,
    servicoId: string,
    dados: { titulo?: string; descricao?: string; preco?: number; categoriaId?: string } & CamposOferta
  ) {
    await garantirDono(usuarioId, servicoId);

    // whitelist: sem isso o body inteiro iria pro update e daria pra trocar contratadoId
    const { titulo, descricao, preco } = dados;
    if (titulo !== undefined) texto(titulo, "Título", 80);
    if (descricao !== undefined) texto(descricao, "Descrição", 10000);
    if (dados.categoriaId !== undefined) texto(dados.categoriaId, "Categoria", 100);
    if (preco !== undefined && !(preco > 0)) throw new RegraDeNegocioError("Preço deve ser maior que zero");

    const opcoes = dados.adicionais === undefined ? [] : opcoesOferta(dados.adicionais);
    return servicoRepository.editarOferta(async tx => {
      const existentes = dados.adicionais === undefined ? [] : await tx.adicional.findMany({
        where: { servicoId }, select: { id: true },
      });
      const ids = new Set(existentes.map(opcao => opcao.id));
      const novas = opcoes.filter(a => a.id === undefined);
      const alteradas = opcoes.filter(a => a.id !== undefined);
      if (novas.length + ids.size > 40 || alteradas.some(a => !ids.has(a.id!)) ||
          new Set(alteradas.map(a => a.id)).size !== alteradas.length)
        throw new RegraDeNegocioError("Adicionais inválidos para este serviço.");
      return servicoRepository.update_servico(servicoId, {
        titulo, descricao, categoriaId: dados.categoriaId, ...condicoes(dados),
        adicionais: { create: novas, update: alteradas.map(({ id, ...data }) => ({ where: { id }, data })) },
      }, tx);
    });
  },

  async deletarServico(usuarioId: string, servicoId: string) {
    const servico = await servicoRepository.get_contratadoid_by_id(servicoId);
    if (!servico) throw new NaoEncontradoError("Serviço não encontrado.");
    if (servico.contratadoId !== usuarioId) throw new NaoAutorizadoError("Você não é o dono desse serviço.");
    await servicoRepository.arquivar(servicoId, usuarioId);
  },
};

async function garantirDono(usuarioId: string, servicoId: string) {
  const servico = await servicoRepository.get_contratadoid_by_id(servicoId);
  if (!servico) throw new NaoEncontradoError("Serviço não encontrado");
  if (servico.arquivadoEm || !servico.visivel || !servico.contratado.visivel || servico.contratado.bloqueado) {
    throw new NaoEncontradoError("Serviço não encontrado");
  }
  if (servico.contratadoId !== usuarioId) throw new NaoAutorizadoError("Você não é o dono desse serviço");
}
