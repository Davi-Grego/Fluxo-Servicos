import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";
import { GET as exportarHttp } from "@/app/api/privacy/export/route";
import { GET as painelHttp } from "@/app/api/admin/privacy/route";
import { getAdminAuth } from "@/lib/firebase/admin";
import { authService, ContaBloqueadaError, TermosPendentesError } from "@/lib/services/authService";
import { criarCacheLeitura } from "@/lib/admin/cacheLeitura";
import { abrirPedido, atualizarPedido, executarExclusao, exportarTitular, listarPedidos } from "@/lib/privacy/servico";
import { digestConta, verificarRestauracao } from "@/lib/privacy/ledger";

async function main() {
  assert.match(process.env.DATABASE_URL ?? "", /^file:\/tmp\/privacidade-teste/);
  process.env.FIREBASE_PROJECT_ID = "fixture-privacidade";
  process.env.TCC_LEGAL_VERSION = "1.0";
  const auth = getAdminAuth();
  Object.defineProperty(auth, "verifyIdToken", { value: async (uid: string) => ({
    uid, email: uid + "@example.invalid", name: uid, exp: Math.floor(Date.now()/1000)+1800,
  }) });
  await assert.rejects(authService.autenticarToken("novo"), TermosPendentesError);
  assert.equal(await prisma.usuario.count({where:{firebaseUid:"novo"}}),0);
  await assert.rejects(authService.autenticarToken("novo","0.9"), TermosPendentesError);
  const a = (await authService.autenticarToken("novo","1.0")).usuario;
  await authService.autenticarToken("novo","1.0");
  assert.equal(await prisma.legalAcceptance.count({where:{usuarioId:a.id}}),1);
  const b = await prisma.usuario.create({data:{nome:"B",firebaseUid:"outro",email:"outro@example.invalid",papel:"CONTRATANTE"}});
  await assert.rejects(authService.autenticarToken("outro"), TermosPendentesError);
  assert.equal(await prisma.legalAcceptance.count({where:{usuarioId:b.id}}),0);
  const categoria=await prisma.categoria.create({data:{nome:"Fixture"}});
  const servico=await prisma.servico.create({data:{titulo:"Serviço",descricao:"Privado fixture",preco:5,contratadoId:b.id,categoriaId:categoria.id}});
  const contrato=await prisma.contratacao.create({data:{contratanteId:a.id,servicoId:servico.id,status:"CONCLUIDA"}});
  await prisma.mensagem.create({data:{autorId:b.id,contratacaoId:contrato.id,conteudo:"OUTRO-CONTEUDO-PRIVADO"}});
  const pedidoB=await abrirPedido(b.id,{tipo:"ACESSO"});
  const exportado=await exportarTitular(a.id);
  assert.equal(exportado.contratacoes.length,1);
  assert(!JSON.stringify(exportado).includes("outro@example.invalid"));
  assert(!JSON.stringify(exportado).includes("OUTRO-CONTEUDO-PRIVADO"));
  assert.equal(exportado.mensagens.length,0);
  const own = await exportarHttp(new NextRequest("http://localhost/api/privacy/export?usuarioId="+b.id, {
    headers: { Authorization: "Bearer novo" },
  }));
  assert.equal(own.status,200);
  assert.equal(own.headers.get("cache-control"),"private, no-store");
  assert.equal((await own.json()).conta.id,a.id);
  const guest = await exportarHttp(new NextRequest("http://localhost/api/privacy/export"));
  assert.equal(guest.status,403);
  const notAdmin = await painelHttp(new NextRequest("http://localhost/api/admin/privacy", {
    headers: { Authorization: "Bearer novo" },
  }));
  assert.equal(notAdmin.status,403);
  await assert.rejects(listarPedidos(a.id,new URLSearchParams({cursor:pedidoB.id})));
  assert.equal((await listarPedidos(a.id,new URLSearchParams())).itens.length,0);

  const agora=Math.floor(Date.now()/1000);
  await assert.rejects(abrirPedido(a.id,{tipo:"ELIMINAR_CONTA",confirmacao:"EXCLUIR MINHA CONTA"},agora-301));
  await assert.rejects(abrirPedido(a.id,{tipo:"ELIMINAR_CONTA",confirmacao:"errado"},agora));
  const pedir=()=>abrirPedido(a.id,{tipo:"ELIMINAR_CONTA",confirmacao:"EXCLUIR MINHA CONTA"},agora);
  const p=await pedir();
  await assert.rejects(pedir);
  const dir=await mkdtemp(join(tmpdir(),"privacy-ledger-fixture-"));
  process.env.TCC_PRIVACY_LEDGER=join(dir,"ledger");
  await writeFile(process.env.TCC_PRIVACY_LEDGER,"");
  process.env.TCC_PRIVACY_DELETE_ENABLED="1";
  await atualizarPedido("operador-fixture",p.id,{status:"EM_ANALISE",justificativa:"Revisão sintética",resposta:"Em análise"});
  await assert.rejects(executarExclusao("operador-fixture",p.id,"Revisão documentada",async()=>{throw new Error("Firebase offline");}));
  assert((await prisma.usuario.findUniqueOrThrow({where:{id:a.id}})).bloqueado);
  await assert.rejects(verificarRestauracao,/Restauracao bloqueada/);
  let exclusoes=0;
  await executarExclusao("operador-fixture",p.id,"Revisão documentada",async uid=>{assert.equal(uid,"novo");exclusoes++;});
  assert.equal(exclusoes,1);
  await verificarRestauracao();
  assert.equal((await prisma.privacyRequest.findUniqueOrThrow({where:{id:p.id}})).status,"CONCLUIDO");
  assert.equal(await prisma.perfil.count({where:{usuarioId:a.id}}),0);
  assert.equal(await prisma.contratacao.count({where:{id:contrato.id}}),1);
  await assert.rejects(authService.autenticarToken("novo","1.0"), ContaBloqueadaError);
  await prisma.privacyDeletion.delete({where:{digest:digestConta("novo")}});
  await assert.rejects(verificarRestauracao,/Restauracao bloqueada/);
  console.log("Aceite, exportação isolada, paginação, reautenticação, exclusão com retry e guarda de restauração: OK");

  let chamadas=0;
  let liberar!: (value: string) => void;
  const cache=criarCacheLeitura(async () => { chamadas++;return new Promise(r=>{liberar=r;}); });
  const c=new AbortController();
  const a1=cache.ler("/admin",c.signal), b1=cache.ler("/admin",new AbortController().signal);
  c.abort();
  liberar("dados");
  await assert.rejects(a1);
  assert.equal(await b1,"dados");
  assert.equal(chamadas,1);
  assert.equal(await cache.ler("/admin",new AbortController().signal),"dados");
  cache.invalidar(["/admin"]);
  const nova=cache.ler("/admin",new AbortController().signal); liberar("novos dados"); await nova;
  assert.equal(chamadas,2);
  console.log("Cache do admin: concorrência deduplicada e invalidada");
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>prisma.$disconnect());
