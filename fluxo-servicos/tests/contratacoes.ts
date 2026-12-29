// Executar com Prisma já migrado, em um SQLite sintético dedicado.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { GET as detalhe } from "@/app/api/contratacoes/[id]/route";
import { DELETE as retirar } from "@/app/api/servicos/[id]/route";
import { DELETE as removerPortfolio } from "@/app/api/perfil/projetos/[projetoId]/route";
import { GET as listar, POST as solicitar } from "@/app/api/contratacoes/route";
import { servicoService as ofertas } from "@/lib/services/servicoService";
import { contratacaoService as pedidos } from "@/lib/services/contratacaoService";
import { anexar, obterArquivo } from "@/lib/services/comprovanteService";
import { publicar, listarRegistros, confirmarLeitura } from "@/lib/services/registroService";
import { centavos } from "@/lib/services/condicoes";
import { NaoAutorizadoError, RegraDeNegocioError } from "@/lib/errors";

async function testar() {
  assert.match(process.env.DATABASE_URL ?? "", /^file:\/tmp\/teste-tcc-[\w-]+\.db$/);
  assert.equal(process.env.NODE_ENV, "development");
  const [cliente, prestador, terceiro] = Array.from({ length: 3 }, () => randomUUID());
  await prisma.usuario.createMany({ data: [cliente, prestador, terceiro].map(id => ({
    id, nome: "Pessoa sintética", email: id + "@example.invalid", firebaseUid: id, papel: "CONTRATANTE",
  })) });
  const categoria = await prisma.categoria.create({ data: { nome: randomUUID() } });
  const base = { titulo: "Lavanderia", descricao: "Teste sintético", preco: 50, categoriaId: categoria.id, contratadoId: prestador };
  const adicional = { nome: "Dobrar", descricao: "Dobrar roupas", preco: 10, ativo: true };
  const oferta = await ofertas.criarServico({ ...base, unidade: "HORA", adicionais: [adicional] });
  const opcao = oferta.adicionais[0].id;
  assert.equal(centavos("1.005"), 101);
  await assert.rejects(ofertas.atualizarServico(terceiro, oferta.id, { preco: 1 }), NaoAutorizadoError);
  await assert.rejects(pedidos.criar(cliente, oferta.id, 1, [opcao, opcao]), RegraDeNegocioError);
  const outra = await ofertas.criarServico(base);
  await assert.rejects(pedidos.criar(cliente, outra.id, 1, [opcao]), RegraDeNegocioError);
  await assert.rejects(pedidos.criar(cliente, outra.id, 2), RegraDeNegocioError);
  await assert.rejects(ofertas.atualizarServico(prestador, outra.id, { adicionais: [{ ...adicional, id: opcao }] }), RegraDeNegocioError);
  await assert.rejects(pedidos.criar(cliente, oferta.id, 2, [opcao], 5), RegraDeNegocioError);
  for (const unidade of ["FIXO", "DIA", "SEMANA", "MES"]) {
    await ofertas.atualizarServico(prestador, outra.id, { unidade });
    const n = unidade === "FIXO" ? 1 : 3;
    assert.equal((await pedidos.criar(cliente, outra.id, n)).totalCentavos, 5000 * n);
  }
  const resposta = await solicitar(new NextRequest("http://localhost/api/contratacoes", { method: "POST",
    headers: { "x-simulador-id": cliente, "content-type": "application/json" },
    body: JSON.stringify({ servicoId: oferta.id, quantidade: 2, adicionais: [opcao], totalCentavos: 1, unitarioCentavos: 1 }) }));
  assert.equal(resposta.status, 201);
  const { contratacao: pedido } = await resposta.json();
  const id = pedido.id;
  assert.equal(pedido.totalCentavos, 11000);
  await ofertas.atualizarServico(prestador, oferta.id, { preco: 99, adicionais: [{ ...adicional, id: opcao, nome: "Outra opção", ativo: false }] });
  await assert.rejects(pedidos.criar(cliente, oferta.id, 1, [opcao]), RegraDeNegocioError);
  const antigo = await pedidos.obter(cliente, id);
  assert.equal(antigo.totalCentavos, 11000);
  assert.deepEqual(antigo.itens, [{ id: opcao, nome: "Dobrar", descricao: "Dobrar roupas", precoCentavos: 1000 }]);

  const aceitar = () => pedidos.transicionar(prestador, id, "ACEITA", "PENDENTE", "Aceito o pedido", true);
  await assert.rejects(pedidos.transicionar(cliente, id, "ACEITA", "PENDENTE", "Aceito", true), NaoAutorizadoError);
  await assert.rejects(pedidos.transicionar(prestador, id, "AGENDADA", "PENDENTE", "Agendar", true), RegraDeNegocioError);
  await assert.rejects(pedidos.transicionar(prestador, id, "ACEITA", "PENDENTE", " ", true), RegraDeNegocioError);
  await assert.rejects(pedidos.transicionar(prestador, id, "ACEITA", "PENDENTE", "Aceito", false), RegraDeNegocioError);
  await prisma.$executeRawUnsafe("CREATE TRIGGER falha_nota BEFORE INSERT ON Nota WHEN NEW.origem='TRANSICAO' BEGIN SELECT RAISE(ABORT, 'teste'); END");
  try { await assert.rejects(aceitar()); } finally { await prisma.$executeRawUnsafe("DROP TRIGGER falha_nota"); }
  assert.equal((await pedidos.obter(cliente, id)).status, "PENDENTE");
  assert.equal(await prisma.transicao.count({ where: { contratacaoId: id } }), 1);
  await Promise.all([aceitar(), aceitar()]);
  await aceitar();
  await pedidos.transicionar(prestador, id, "AGENDADA", "ACEITA", "Amanhã às 10h", true);
  await pedidos.transicionar(prestador, id, "EM_ANDAMENTO", "AGENDADA", "Iniciado", true);
  await assert.rejects(pedidos.transicionar(prestador, id, "EM_VALIDACAO", "EM_ANDAMENTO", "Pronto", true), RegraDeNegocioError);
  const pdf = "%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF\n";
  const arquivo = (body: string) => new Request("http://localhost", { method: "POST", headers: { "content-type": "application/pdf" }, body });
  await assert.rejects(anexar(terceiro, id, "conclusao", arquivo(pdf)), NaoAutorizadoError);
  await assert.rejects(anexar(prestador, id, "conclusao", arquivo("texto")), RegraDeNegocioError);
  await assert.rejects(anexar(prestador, id, "conclusao", arquivo("x".repeat(5242881))), RegraDeNegocioError);
  await anexar(prestador, id, "conclusao", arquivo(pdf));
  await assert.rejects(anexar(prestador, id, "conclusao", arquivo(pdf)), RegraDeNegocioError);
  await pedidos.transicionar(prestador, id, "EM_VALIDACAO", "EM_ANDAMENTO", "Entregue", true);
  await assert.rejects(pedidos.transicionar(cliente, id, "CONCLUIDA", "EM_VALIDACAO", "Validado", true), RegraDeNegocioError);
  await anexar(cliente, id, "pagamento", arquivo(pdf));
  await pedidos.transicionar(cliente, id, "CONCLUIDA", "EM_VALIDACAO", "Validado", true);
  assert.equal(await new Response((await obterArquivo(cliente, id, "conclusao")).body).text(), pdf);
  await assert.rejects(obterArquivo(terceiro, id, "conclusao"), NaoAutorizadoError);
  const pagina = (u: string, canal: string, query = "") => listarRegistros(u, id, canal, new URLSearchParams(query));
  for (const canal of ["notas", "chat", "historico"]) await assert.rejects(pagina(terceiro, canal), NaoAutorizadoError);
  await assert.rejects(publicar(terceiro, id, "chat", "Teste"), NaoAutorizadoError);
  await assert.rejects(publicar(terceiro, id, "notas", "Teste"), NaoAutorizadoError);
  assert.equal((await pagina(cliente, "historico")).registros.length, 6);
  assert.equal((await pagina(prestador, "notas")).registros.length, 6);
  await publicar(cliente, id, "notas", "Correção registrada");
  assert.equal((await pagina(prestador, "notas")).registros.length, 7);
  for (let i = 0; i < 32; i++) await publicar(cliente, id, "chat", "Mensagem " + i);
  const ultimas = await pagina(prestador, "chat");
  assert.equal(ultimas.registros.length, 30);
  assert.equal(ultimas.temMais, true);
  assert.equal((await pagina(prestador, "chat", "antes=" + ultimas.registros[0].id)).registros.length, 2);
  assert.equal((await pedidos.obter(prestador, id)).naoLidas, 32);
  const fim = ultimas.registros.at(-1)!.id;
  await confirmarLeitura(prestador, id, "chat", fim);
  assert.equal((await pedidos.obter(prestador, id)).naoLidas, 0);
  await publicar(prestador, id, "chat", "Recebido");
  assert.equal((await pagina(cliente, "chat", "depois=" + fim)).registros.length, 1);
  assert.equal((await pedidos.obter(cliente, id)).naoLidas, 1);
  for (const tabela of ["Mensagem", "Transicao", "Nota"]) {
    const plano = await prisma.$queryRawUnsafe<{ detail: string }[]>(
      `EXPLAIN QUERY PLAN SELECT * FROM ${tabela} WHERE contratacaoId=? AND id<? ORDER BY id DESC LIMIT 31`, id, 999);
    assert(plano.some(p => p.detail.includes(tabela + "_contratacaoId_id_idx")));
  }
  const req = (path: string, usuario?: string, method = "GET") => new NextRequest("http://localhost" + path, {
    method, headers: usuario ? { "x-simulador-id": usuario } : undefined,
  });
  const params = { params: Promise.resolve({ id }) };
  const url = "/api/contratacoes/" + id + "?servicoId=";
  for (const [usuario, parte] of [[cliente, "contratante"], [prestador, "contratado"]]) {
    const res = await detalhe(req(url + oferta.id, usuario), params);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).contratacao.parte, parte);
    assert.equal(res.headers.get("cache-control"), "private, no-store");
  }
  assert.equal((await detalhe(req(url + outra.id, cliente), params)).status, 404);
  assert.equal((await detalhe(req(url + oferta.id, terceiro), params)).status, 403);
  assert.equal((await detalhe(req(url + oferta.id), params)).status, 403);
  await assert.rejects(anexar(prestador, id, "pagamento", arquivo(pdf)), NaoAutorizadoError);
  await assert.rejects(anexar(cliente, id, "conclusao", arquivo(pdf)), NaoAutorizadoError);

  await prisma.contratacao.update({ where: { id }, data: { concluidoEm: new Date("2026-11-10T16:00:00Z") } });
  await prisma.contratacao.createMany({ data: Array.from({ length: 22 }, () => ({
    servicoId: outra.id, contratanteId: cliente, status: "CONCLUIDA" as const,
    concluidoEm: new Date("2026-12-10T16:00:00Z"), totalCentavos: 2500,
  })) });
  const painel = (usuario: string, query: string) => listar(req("/api/contratacoes?visao=painel&" + query, usuario));
  const filtro = "papel=contratado&grupo=concluidas&mes=2026-12";
  const painel1 = await (await painel(prestador, filtro)).json();
  assert.equal(painel1.contratacoes.length, 20);
  assert.equal(painel1.temMais, true);
  assert.equal(painel1.resumo.totalCentavos, 22 * 2500);
  assert(!("itens" in painel1.contratacoes[0]) && !("avaliacoes" in painel1.contratacoes[0]));
  const painel2 = await (await painel(prestador, filtro + "&page=2")).json();
  assert(painel2.contratacoes.length >= 2 && !painel2.temMais);
  assert.deepEqual((await (await painel(terceiro, filtro)).json()).contratacoes, []);
  assert.equal((await painel(prestador, "papel=contratado&grupo=concluidas&mes=2026-99")).status, 422);

  const paramsOferta = (id: string) => ({ params: Promise.resolve({ id }) });
  const removerOferta = (id: string, usuario?: string) =>
    retirar(req("/api/servicos/" + id, usuario, "DELETE"), paramsOferta(id));
  assert.equal((await removerOferta(oferta.id)).status, 403);
  assert.equal((await removerOferta(oferta.id, terceiro)).status, 403);
  assert.equal((await removerOferta(oferta.id, prestador)).status, 200);
  assert.equal((await removerOferta(oferta.id, prestador)).status, 200);
  assert.equal(await ofertas.obterServicoPorId(oferta.id), null);
  assert(!(await ofertas.listarServicos({ contratadoId: prestador })).some(s => s.id === oferta.id));
  assert(!(await ofertas.listarDoPrestador(prestador)).some(s => s.id === oferta.id));
  await assert.rejects(pedidos.criar(cliente, oferta.id));
  assert.equal((await detalhe(req(url + oferta.id, cliente), params)).status, 200);
  assert.equal((await pagina(prestador, "historico")).registros.length, 6);
  assert.equal(await new Response((await obterArquivo(cliente, id, "conclusao")).body).text(), pdf);
  const semPedidos = await ofertas.criarServico(base);
  assert.equal((await removerOferta(semPedidos.id, prestador)).status, 200);

  const portfolio = await prisma.projetoPortfolio.create({ data: { usuarioId: prestador, titulo: "Portfólio", descricao: "Teste" } });
  const excluirPortfolio = (usuario: string) => removerPortfolio(
    req("/api/perfil/projetos/" + portfolio.id, usuario, "DELETE"),
    { params: Promise.resolve({ projetoId: portfolio.id }) },
  );
  assert.equal((await excluirPortfolio(terceiro)).status, 404);
  assert.equal((await excluirPortfolio(prestador)).status, 200);
  assert.equal(await prisma.projetoPortfolio.findUnique({ where: { id: portfolio.id } }), null);
  console.log("Condições comerciais, atomicidade, concorrência, evidências, autorização, paginação e índices passaram.");
}
testar().finally(() => prisma.$disconnect()).catch(err => { console.error(err); process.exitCode = 1; });
