import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import { NextRequest } from "next/server";

async function testar() {
  assert.match(process.env.DATABASE_URL ?? "", /^file:\/tmp\/teste-tcc-admin[\w-]*\.db$/);
  assert.equal(process.env.NODE_ENV, "development");
  const db = new PrismaClient({ log: [{ level: "query", emit: "event" }] });
  Object.assign(globalThis, { prisma: db });
  const consultas: string[] = [];
  db.$on("query", evento => consultas.push(evento.query));
  try {
    const { GET: dashboard } = await import("@/app/api/admin/dashboard/route");
    const { GET: listar } = await import("@/app/api/admin/[modulo]/route");
    const { GET: detalhe, PATCH: atualizar } = await import("@/app/api/admin/[modulo]/[id]/route");
    const dia = new Date("2026-12-10T12:00:00Z");
    const usuarios = Array.from({ length: 54 }, (_, i) => ({
      id: `u-${String(i).padStart(2, "0")}`, criadoEm: dia, email: `pessoa-${i}@example.invalid`,
      firebaseUid: `externo-${i}`, nome: i === 4 ? "Nome 100% literal" : i === 2 ? "Nome 100X parecido" : `Pessoa ${i}`,
      papel: i < 2 ? "ADMIN" as const : "CONTRATANTE" as const, bloqueado: i === 1,
    }));
    await db.usuario.createMany({ data: usuarios });
    await db.categoria.create({ data: { id: "cat", nome: "Categoria" } });
    await db.servico.createMany({ data: Array.from({ length: 40 }, (_, i) => ({
      id: `s-${i}`, titulo: i === 0 ? "Lavanderia rara" : "Reparo " + i, descricao: "Detalhes da oferta",
      preco: 75, criadoEm: dia, categoriaId: "cat", contratadoId: "u-02",
      arquivadoEm: i === 1 ? dia : null, visivel: i !== 2,
    })) });
    await db.contratacao.createMany({ data: Array.from({ length: 40 }, (_, i) => ({
      id: `c-${i}`, servicoId: `s-${i}`, contratanteId: "u-03", criadoEm: dia,
      status: i === 0 ? "CONCLUIDA" as const : "PENDENTE" as const,
      comprovantePagamento: Buffer.from("binário sintético"),
    })) });
    await db.denuncia.createMany({ data: Array.from({ length: 36 }, (_, i) => ({
      id: `d-${String(i).padStart(2, "0")}`, denuncianteId: "u-03", criadoEm: dia,
      alvoTipo: i % 2 ? "USUARIO" : "SERVICO", alvoId: i % 2 ? "u-02" : `s-${i}`,
      motivo: "Observação sintética para análise administrativa.",
    })) });

    const req = (caminho: string, usuario: string | null = "u-00", body?: object) => new NextRequest("http://localhost" + caminho, {
      method: body ? "PATCH" : "GET",
      headers: usuario ? { "x-simulador-id": usuario, "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const secao = (modulo: string, q = "", usuario?: string | null) => listar(req("/api/admin/" + modulo + q, usuario), { params: Promise.resolve({ modulo }) });
    const registro = (modulo: string, id: string, usuario?: string | null, body?: object) =>
      (body ? atualizar : detalhe)(req(`/api/admin/${modulo}/${id}`, usuario, body), { params: Promise.resolve({ modulo, id }) });

    const base = process.env.TCC_ADMIN_BASELINE;
    if (base) {
      const { adminRepository } = await import(base);
      consultas.length = 0;
      const payload = JSON.stringify(await adminRepository.obterPainel());
      console.log(`Painel anterior: ${consultas.length} consultas de dados, ${Buffer.byteLength(payload)} bytes JSON.`);
    }
    consultas.length = 0;
    const resposta = await dashboard(req("/api/admin/dashboard"));
    assert.equal(resposta.headers.get("cache-control"), "private, no-store");
    const texto = await resposta.text();
    assert.deepEqual(JSON.parse(texto), { usuariosAtivos: 53, denunciasPendentes: 36, servicosVisiveis: 38 });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(consultas.length, 4, consultas.join("\n"));
    assert.equal(consultas.filter(sql => sql.toLowerCase().includes("count(")).length, 3);
    console.log(`Painel novo: ${consultas.length - 1} consultas de dados, ${Buffer.byteLength(texto)} bytes JSON, além da autenticação.`);

    for (const usuario of [null, "u-01", "u-02"]) {
      assert.equal((await dashboard(req("/api/admin/dashboard", usuario))).status, 403);
      assert.equal((await secao("denuncias", "", usuario)).status, 403);
      assert.equal((await registro("denuncias", "d-00", usuario, { status: "RESOLVIDA" })).status, 403);
      assert.equal((await registro("usuarios", "u-00", usuario)).status, 403);
    }
    consultas.length = 0;
    const primeira = await (await secao("denuncias")).json();
    const consultasPrimeira = consultas.length;
    assert.deepEqual(primeira.itens.map((r: { id: string }) => r.id), ["d-35", "d-34", "d-33"]);
    assert(!("motivo" in primeira.itens[0]) && !("email" in primeira.itens[0].denunciante));
    const vistos: string[] = primeira.itens.map((r: { id: string }) => r.id);
    let cursor = primeira.proximoCursor;
    while (cursor) {
      const seguinte = await (await secao("denuncias", "?cursor=" + cursor)).json();
      assert(seguinte.itens.length <= 3);
      vistos.push(...seguinte.itens.map((r: { id: string }) => r.id));
      cursor = seguinte.proximoCursor;
    }
    assert.equal(new Set(vistos).size, 36);
    assert.equal(vistos.length, 36);
    assert.equal((await (await secao("denuncias", "?q=Lavanderia")).json()).itens[0].id, "d-00");
    assert.deepEqual((await (await secao("usuarios", "?q=Nome%20100%25")).json()).itens.map((r: { id: string }) => r.id), ["u-04"]);
    assert.equal((await (await secao("usuarios", "?q=pessoa-2%40example")).json()).itens[0].id, "u-02");
    assert.equal((await (await secao("prestadores")).json()).itens[0].id, "u-02");
    assert.equal((await (await secao("contratantes")).json()).itens[0].id, "u-03");
    assert.equal((await registro("prestadores", "u-03")).status, 404);
    assert.equal((await (await secao("contratacoes", "?q=Lavanderia&filtro=CONCLUIDA")).json()).itens[0].id, "c-0");
    assert.equal((await (await secao("servicos", "?filtro=oculto")).json()).itens[0].id, "s-2");
    for (const query of ["?limite=31", "?q=a", "?filtro=X", "?cursor=%2F", "?q=" + "x".repeat(81)]) {
      assert.equal((await secao("denuncias", query)).status, 422);
    }
    assert.equal((await secao("desconhecido")).status, 404);
    assert.equal((await registro("denuncias", "d-99")).status, 404);
    const denuncia = await (await registro("denuncias", "d-00")).json();
    assert.equal(denuncia.alvoNome, "Lavanderia rara");
    assert(denuncia.motivo);
    const usuario = await (await registro("usuarios", "u-03")).json();
    assert.equal(usuario.contagens.contratacoes, 40);
    assert.equal(usuario.movimentacoes.length, 5);
    assert(!("firebaseUid" in usuario));
    const contrato = await (await registro("contratacoes", "c-0")).json();
    assert(!("comprovantePagamento" in contrato) && !("mensagens" in contrato));
    assert.equal((await registro("denuncias", "d-00", undefined, { status: "RESOLVIDA" })).status, 200);
    assert.equal((await (await secao("denuncias", "?filtro=RESOLVIDA")).json()).itens[0].id, "d-00");
    assert.deepEqual(await (await registro("servicos", "s-0", undefined, { visivel: false })).json(), { id: "s-0", visivel: false });
    assert.equal((await registro("usuarios", "u-04", undefined, { acao: "visibilidade", visivel: false })).status, 200);
    assert.equal((await registro("usuarios", "u-04", undefined, { acao: "promover" })).status, 200);
    assert.equal((await dashboard(req("/api/admin/dashboard", "u-04"))).status, 200);
    assert.equal((await registro("contratacoes", "c-0", undefined, { status: "CANCELADA" })).status, 403);
    assert.equal((await registro("denuncias", "d-99", undefined, { status: "RESOLVIDA" })).status, 404);
    assert.equal((await registro("denuncias", "d-00", undefined, { status: "INVALIDO" })).status, 422);
    console.log(`Primeira página de denúncias: 3 registros, ${consultasPrimeira} consultas incluindo autenticação.`);
    console.log("Admin: paginação, busca, projeções, autorização e ações passaram.");
  } finally {
    await db.$disconnect();
  }
}
testar().catch(erro => { console.error(erro); process.exitCode = 1; });
